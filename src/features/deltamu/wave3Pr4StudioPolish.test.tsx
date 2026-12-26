// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const mockReplace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/labs",
  useSearchParams: () => new URLSearchParams(),
}));

import { createInitialState } from "./mastery";
import { writeLocalDeltaMuState } from "./storage";
import { MentorClient } from "./MentorClient";
import { ConceptLabsGalleryClient } from "./ConceptLabsGalleryClient";
import { NotebookClient } from "@/app/(app)/notebook/NotebookClient";
import { SettingsTabs, parseSettingsHash } from "@/app/(app)/settings/SettingsTabs";

function makeStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
  };
}

describe("Wave 3 PR 4 — Focused Tutor Studio, Searchable Visuals, Notes & Tabbed Settings", () => {
  beforeEach(() => {
    Object.defineProperty(window, "localStorage", { value: makeStorage(), configurable: true });
    Object.defineProperty(window, "sessionStorage", { value: makeStorage(), configurable: true });
    vi.stubGlobal("localStorage", window.localStorage);
    vi.stubGlobal("sessionStorage", window.sessionStorage);
    mockReplace.mockClear();
    window.history.replaceState(null, "", "/");
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation(() => ({
        matches: false,
        media: "",
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    Element.prototype.scrollTo = vi.fn();
    Element.prototype.scrollIntoView = vi.fn();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ source: "local", authenticated: false }),
      }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("MentorClient tucks Recurring Mistakes into a collapsible strip collapsed by default", async () => {
    const state = createInitialState(1000);
    state.mistakeHistory = [
      {
        nodeId: "two-step-equations",
        patternId: "sign-error",
        diagnosis: "Add $7$ to both sides before dividing.",
        count: 3,
        repaired: 1,
        lastSeenAt: 2000,
      },
    ];
    writeLocalDeltaMuState(state);

    render(<MentorClient />);

    const toggle = await screen.findByTestId("mentor-recurring-toggle");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    const list = document.getElementById("mentor-recurring-list");
    expect(list).toBeTruthy();
    expect(list?.hasAttribute("hidden")).toBe(true);

    // Clicking expands the misconception repair items
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(list?.hasAttribute("hidden")).toBe(false);
    expect(screen.getByText("2-Step Equations")).toBeTruthy();
  });

  it("ConceptLabsGalleryClient searches across all 42 visuals and mirrors pagination at bottom", async () => {
    writeLocalDeltaMuState(createInitialState(1000));
    render(<ConceptLabsGalleryClient />);

    const search = await screen.findByTestId("labs-search-input");
    expect(search.getAttribute("placeholder")).toBe("Search 42 interactive visuals…");

    // Search finds upcoming Unit 10 visual immediately even before toggling Show upcoming
    fireEvent.change(search, { target: { value: "matrix" } });
    expect(await screen.findByText("Matrix Operations")).toBeTruthy();
    expect(screen.getByTestId("labs-search-count").textContent).toContain("across 42 visuals");

    // Empty search query shows calm recovery state
    fireEvent.change(search, { target: { value: "zzzz-no-such-visual" } });
    expect(await screen.findByTestId("labs-empty-search")).toBeTruthy();

    // Clearing search and enabling Show upcoming mirrors pagination at bottom
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    fireEvent.click(screen.getByTestId("labs-show-upcoming-toggle"));
    const bottomPagination = await screen.findByTestId("labs-bottom-pagination");
    expect(bottomPagination.textContent).toContain("Page 1 of");
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(bottomPagination.textContent).toContain("Page 2 of");
  });

  it("NotebookClient keeps the unlocked footer hint non-clipped (shrink-0) and gives actions breathing room", async () => {
    writeLocalDeltaMuState(createInitialState(1000));
    render(<NotebookClient />);

    const hint = await screen.findByTestId("notebook-unlocked-hint");
    expect(hint.className).toContain("shrink-0");
    expect(hint.className).toContain("leading-relaxed");

    const actions = screen.getByTestId("notebook-primary-actions");
    expect(actions.className).toContain("pb-2");
  });

  it("SettingsTabs provides WAI-ARIA tab switching, keyboard navigation, and #hash deep linking", () => {
    expect(parseSettingsHash("#appearance")).toBe("appearance");
    expect(parseSettingsHash("#account")).toBe("account");
    expect(parseSettingsHash("#data")).toBe("data");
    expect(parseSettingsHash("#archive")).toBe("data");
    expect(parseSettingsHash("")).toBe("appearance");

    window.history.replaceState(null, "", "/settings#account");

    render(
      <SettingsTabs
        appearancePanel={<div>Appearance Panel Body</div>}
        accountPanel={<div>Account Panel Body</div>}
        dataPanel={<div>Data Panel Body</div>}
      />,
    );

    const appearanceTab = screen.getByRole("tab", { name: "Appearance" });
    const accountTab = screen.getByRole("tab", { name: "Account" });
    const dataTab = screen.getByRole("tab", { name: "Data & Reset" });

    // Initial #account hash activates Account tab
    expect(accountTab.getAttribute("aria-selected")).toBe("true");
    expect(document.getElementById("settings-panel-account")?.hasAttribute("hidden")).toBe(false);
    expect(document.getElementById("settings-panel-appearance")?.hasAttribute("hidden")).toBe(true);

    // ArrowRight moves to Data & Reset and updates URL hash
    const tablist = screen.getByTestId("settings-tablist");
    fireEvent.keyDown(tablist, { key: "ArrowRight" });
    expect(dataTab.getAttribute("aria-selected")).toBe("true");
    expect(document.getElementById("settings-panel-data")?.hasAttribute("hidden")).toBe(false);
    expect(window.location.hash).toBe("#data");

    // Clicking Appearance returns to Appearance tab
    fireEvent.click(appearanceTab);
    expect(appearanceTab.getAttribute("aria-selected")).toBe("true");
    expect(document.getElementById("settings-panel-appearance")?.hasAttribute("hidden")).toBe(false);
    expect(window.location.hash).toBe("#appearance");
  });
});
