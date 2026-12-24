// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const mockReplace = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn() }),
  usePathname: () => "/map",
  useSearchParams: () => mockSearchParams,
}));

import { KnowledgeMapClient } from "./KnowledgeMapClient";
import { createInitialState } from "./mastery";
import { writeLocalDeltaMuState } from "./storage";

function installMemoryStorage() {
  const make = (): Storage => {
    const map = new Map<string, string>();
    return {
      get length() {
        return map.size;
      },
      clear() {
        map.clear();
      },
      getItem(key) {
        return map.has(key) ? map.get(key)! : null;
      },
      key(idx) {
        return Array.from(map.keys())[idx] ?? null;
      },
      removeItem(key) {
        map.delete(key);
      },
      setItem(key, value) {
        map.set(key, String(value));
      },
    };
  };
  Object.defineProperty(window, "localStorage", { configurable: true, value: make() });
  Object.defineProperty(window, "sessionStorage", { configurable: true, value: make() });
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
  if (!HTMLElement.prototype.scrollTo) {
    HTMLElement.prototype.scrollTo = () => {};
  }
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = () => {};
  }
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  }
}

describe("Knowledge Map & Mobile Touch Ergonomics (PR 3)", () => {
  beforeEach(() => {
    installMemoryStorage();
    mockSearchParams = new URLSearchParams();
    mockReplace.mockReset();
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

  it("toggles the mobile filters tray and updates active filter count badge cleanly", async () => {
    writeLocalDeltaMuState(createInitialState(Date.now()));
    mockSearchParams = new URLSearchParams("view=tree");
    render(<KnowledgeMapClient />);

    const toggle = await screen.findByTestId("map-mobile-filters-toggle");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.textContent).toBe("Filters");
    expect(screen.queryByTestId("map-mobile-filters-panel")).toBeNull();

    // Open mobile filters panel
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    const panel = screen.getByTestId("map-mobile-filters-panel");
    expect(panel).toBeTruthy();

    // Change mobile status filter and verify badge increments
    const mobileStatus = screen.getByLabelText("Mobile status filter") as HTMLSelectElement;
    fireEvent.change(mobileStatus, { target: { value: "ready" } });
    expect(toggle.textContent).toBe("Filters (1)");

    // Also enable Units I-IX spine switch inside mobile tray
    const mobileSpine = panel.querySelector("button[role=switch]") as HTMLButtonElement;
    fireEvent.click(mobileSpine);
    expect(toggle.textContent).toBe("Filters (2)");

    // Close mobile tray
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByTestId("map-mobile-filters-panel")).toBeNull();
  });

  it("keeps desktop inline filters and 0/90 default mastery count intact", async () => {
    writeLocalDeltaMuState(createInitialState(Date.now()));
    mockSearchParams = new URLSearchParams("view=tree");
    render(<KnowledgeMapClient />);

    const masteryCount = await screen.findByTestId("map-mastery-count");
    expect(masteryCount.textContent).toBe("0/90 Mastered");
    expect(screen.getByLabelText("Tier filter")).toBeTruthy();
    expect(screen.getByLabelText("Status filter")).toBeTruthy();
    expect(screen.getByTestId("map-spine-focus-toggle").getAttribute("aria-checked")).toBe("false");
  });

  it("renders compact sealed tier labels and z-30 active node badge in Universe view", async () => {
    writeLocalDeltaMuState(createInitialState(Date.now()));
    mockSearchParams = new URLSearchParams("view=universe");
    const { container } = render(<KnowledgeMapClient />);

    // Wait for ready
    await screen.findByTestId("map-mastery-count");

    const sealedTier8 = container.querySelector("[data-sealed-tier=\"8\"]");
    expect(sealedTier8).toBeTruthy();
    expect(sealedTier8?.getAttribute("aria-label")).toBe("Unit VIII · Trig & Precalc — 11 upcoming topics");
    expect(sealedTier8?.textContent).toContain("VIII");

    const activeBadge = container.querySelector("[data-active-node-badge]");
    expect(activeBadge).toBeTruthy();
    expect(activeBadge?.className).toContain("z-30");
  });
});
