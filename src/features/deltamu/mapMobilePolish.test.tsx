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

describe("Knowledge Map & Mobile Touch Ergonomics (PR 4)", () => {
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

  it("defaults /map to Course Path (Tree) view with units collapsed by default and puts Start Lesson CTA above the fold in the Topic Drawer", async () => {
    writeLocalDeltaMuState(createInitialState(Date.now()));
    render(<KnowledgeMapClient />);

    expect(await screen.findByRole("region", { name: "Skill tree" })).toBeTruthy();

    // Units start automatically collapsed by default for a calm overview
    const expandUnit1 = screen.getByRole("button", { name: /Expand Unit 1 · Foundations/i });
    expect(expandUnit1.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("button", { name: /Place Value/i })).toBeNull();

    // Clicking the Unit 1 row expands its topics cleanly
    fireEvent.click(expandUnit1);
    const pvBtn = screen.getAllByRole("button", { name: /Place Value/i })[0]!;
    fireEvent.click(pvBtn);

    const drawer = (await screen.findAllByTestId("map-topic-drawer"))[0]!;
    const primaryCta = drawer.querySelector('[data-testid="map-drawer-primary-cta"]');
    expect(primaryCta?.textContent).toContain("Start Lesson");
    expect(drawer.textContent).not.toContain("Enter Study Studio");
    expect(drawer.textContent).not.toContain("FIRe reach");
    expect(drawer.textContent).not.toContain("Paper-First");
    expect(drawer.textContent).not.toContain("Frontier");
  });

  it("toggles the mobile View drawer and updates active option count cleanly", async () => {
    writeLocalDeltaMuState(createInitialState(Date.now()));
    mockSearchParams = new URLSearchParams("view=tree");
    render(<KnowledgeMapClient />);

    const toggle = await screen.findByTestId("map-mobile-filters-toggle");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.textContent).toBe("View");
    expect(screen.queryByTestId("map-mobile-filters-panel")).toBeNull();

    // Open mobile View drawer
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    const panel = screen.getByTestId("map-mobile-filters-panel");
    expect(panel).toBeTruthy();

    // Change mobile status filter and verify badge increments
    const mobileStatus = screen.getByLabelText("Mobile status filter") as HTMLSelectElement;
    fireEvent.change(mobileStatus, { target: { value: "ready" } });
    expect(toggle.textContent).toBe("View (1)");

    // Enable Units 1-9 only switch inside mobile drawer
    const mobileSpine = panel.querySelector("button[role=switch]") as HTMLButtonElement;
    fireEvent.click(mobileSpine);
    expect(toggle.textContent).toBe("View (2)");

    // Close mobile drawer
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByTestId("map-mobile-filters-panel")).toBeNull();
  });

  it("keeps desktop simplified toolbar and View popover controls intact", async () => {
    writeLocalDeltaMuState(createInitialState(Date.now()));
    render(<KnowledgeMapClient />);

    const masteryCount = await screen.findByTestId("map-mastery-count");
    expect(masteryCount.textContent).toBe("0/90 Mastered");
    expect(screen.getByLabelText("Unit filter")).toBeTruthy();
    expect(screen.getByLabelText("Status filter")).toBeTruthy();

    fireEvent.click(screen.getByTestId("map-view-options-toggle"));
    expect(screen.getByTestId("map-spine-focus-toggle").getAttribute("aria-checked")).toBe("false");
  });

  it("renders plain Arabic sealed unit labels and z-30 active node badge in Star Map (Universe) view", async () => {
    writeLocalDeltaMuState(createInitialState(Date.now()));
    mockSearchParams = new URLSearchParams("view=universe");
    const { container } = render(<KnowledgeMapClient />);

    await screen.findByTestId("map-mastery-count");

    const sealedTier8 = container.querySelector('[data-sealed-tier="8"]');
    expect(sealedTier8).toBeTruthy();
    expect(sealedTier8?.getAttribute("aria-label")).toBe("Unit 8 · Trig & Precalc — 11 upcoming topics");
    expect(sealedTier8?.textContent).toContain("U8");

    const activeBadge = container.querySelector("[data-active-node-badge]");
    expect(activeBadge).toBeTruthy();
    expect(activeBadge?.className).toContain("z-30");

    const sealedTier6 = container.querySelector('[data-sealed-tier="6"]');
    expect(sealedTier6).toBeTruthy();
  });

  it("flows upcoming units directly inside skill-tree-scroll and matches desktop unit totals on mobile", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    state.mastery["place-value"] = {
      nodeId: "place-value",
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 2,
      reps: 3,
      lapses: 0,
      lastReviewedAt: now - 3 * 86400000,
      dueAt: now - 1000,
      avgResponseMs: 9000,
      updatedAt: now - 3 * 86400000,
      everMastered: true,
    };
    writeLocalDeltaMuState(state);

    render(<KnowledgeMapClient />);

    const scrollRegion = await screen.findByTestId("skill-tree-scroll");
    const upcoming = screen.getByTestId("map-upcoming-units");
    expect(scrollRegion.contains(upcoming)).toBe(true);

    // Mobile unit count shows full Unit 1 denominator (1/5) even when 1 review is due
    const mobileCount = screen.getByTestId("mobile-tier-count-1");
    expect(mobileCount.textContent).toBe("1/5");

    // Expand Unit 1 and open Place Value drawer -> verify plain-English copy and 44px mobile targets
    fireEvent.click(screen.getByRole("button", { name: /Expand Unit 1 · Foundations/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /Place Value/i })[0]!);
    const drawer = (await screen.findAllByTestId("map-topic-drawer"))[0]!;
    expect(drawer.textContent).not.toMatch(/prereqs/i);
    const closeBtn = drawer.querySelector('button[aria-label="Close topic details"]');
    expect(closeBtn?.className).toContain("h-11");
  });
});
