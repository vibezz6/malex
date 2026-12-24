// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

let mockSearchParams = new URLSearchParams();
const mockReplace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn() }),
  usePathname: () => "/map",
  useSearchParams: () => mockSearchParams,
}));

import { CharacterClient } from "./CharacterClient";
import { KnowledgeMapClient } from "./KnowledgeMapClient";
import { createInitialState } from "./mastery";
import {
  computeMultistepSummary,
  getMultistepsForNode,
  hasMultistepCatalogForNode,
  listMultistepCatalog,
} from "./multistepRegistry";
import { ReviewQueueClient } from "./ReviewQueueClient";
import { recordMultistepCompletion, writeLocalDeltaMuState } from "./storage";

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

function makeMastered(nodeId: string, now: number) {
  return {
    nodeId,
    status: "mastered" as const,
    masteryScore: 100,
    stabilityDays: 14,
    reps: 4,
    lapses: 0,
    lastReviewedAt: now - 86_400_000,
    dueAt: now + 10 * 86_400_000,
    avgResponseMs: 5000,
    updatedAt: now,
    everMastered: true,
  };
}

describe("Malex 2.0 Step 4 — Multistep Depth Visibility (/character, /map, /review)", () => {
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

  it("computes pure Multistep summary counts, anchored node queries, and unlocked-only recommendations", () => {
    const all = listMultistepCatalog();
    expect(all.length).toBe(49);
    expect(hasMultistepCatalogForNode("slope-intercept")).toBe(true);
    expect(getMultistepsForNode("slope-intercept").map((t) => t.slug)).toEqual([
      "ms-t5-parallel-line-construction",
      "multistep-t5-linear-model-intersection",
    ]);
    expect(hasMultistepCatalogForNode("place-value")).toBe(true);
    expect(hasMultistepCatalogForNode("matrix-operations")).toBe(false);

    const now = 1_750_000_000_000;
    const beginner = createInitialState(now);
    beginner.mastery["place-value"] = makeMastered("place-value", now);
    const freshSummary = computeMultistepSummary(beginner);
    expect(freshSummary.totalMultisteps).toBe(49);
    expect(freshSummary.unlockedMultisteps).toBe(0);
    expect(freshSummary.completedMultisteps).toBe(0);
    expect(freshSummary.recommendedMultistep).toBeNull();
    expect(freshSummary.byTier[1]?.total).toBe(5);
    expect(freshSummary.byTier[2]?.total).toBe(5);
    expect(freshSummary.byTier[3]?.total).toBe(5);
    expect(freshSummary.byTier[4]?.total).toBe(5);
    expect(freshSummary.byTier[5]?.total).toBe(6);
    expect(freshSummary.byTier[9]?.total).toBe(6);

    // Master Unit V linear prereqs -> unlocks both slope-intercept Multisteps
    let progressed = createInitialState(now);
    for (const id of ["two-step-equations", "slope-intercept", "graphing-lines"]) {
      progressed.mastery[id] = makeMastered(id, now);
    }
    const unlockedSummary = computeMultistepSummary(progressed);
    expect(unlockedSummary.unlockedMultisteps).toBe(2);
    expect(unlockedSummary.completedMultisteps).toBe(0);
    expect(unlockedSummary.recommendedMultistep?.slug).toBe("ms-t5-parallel-line-construction");
    expect(unlockedSummary.recommendedMultistep?.completed).toBe(false);

    // Complete first unlocked -> recommendation rotates to remaining uncompleted
    progressed = recordMultistepCompletion(
      progressed,
      "ms-t5-parallel-line-construction",
      100,
      now,
    );
    const afterOne = computeMultistepSummary(progressed);
    expect(afterOne.completedMultisteps).toBe(1);
    expect(afterOne.byTier[5]?.completed).toBe(1);
    expect(afterOne.recommendedMultistep?.slug).toBe("multistep-t5-linear-model-intersection");

    // Complete second unlocked with lower accuracy -> revisit recommends softest accuracy first
    progressed = recordMultistepCompletion(
      progressed,
      "multistep-t5-linear-model-intersection",
      67,
      now + 1000,
    );
    const allDone = computeMultistepSummary(progressed);
    expect(allDone.completedMultisteps).toBe(2);
    expect(allDone.recommendedMultistep?.slug).toBe("multistep-t5-linear-model-intersection");
    expect(allDone.recommendedMultistep?.completed).toBe(true);
  });

  it("surfaces Multistep Synthesis progress and Unit IV–IX tier counts on /character", async () => {
    const now = Date.now();
    let state = createInitialState(now);
    for (const id of ["two-step-equations", "slope-intercept", "graphing-lines"]) {
      state.mastery[id] = makeMastered(id, now);
    }
    state = recordMultistepCompletion(state, "ms-t5-parallel-line-construction", 100, now);
    writeLocalDeltaMuState(state);

    render(<CharacterClient />);

    const msRow = await screen.findByTestId("character-multistep-synthesis");
    expect(msRow.textContent).toContain("Multi-Step Problems");
    expect(msRow.textContent).toContain("1 / 49 Cleared");

    const browseLink = screen.getByTestId("character-browse-multistep-link");
    expect(browseLink.getAttribute("href")).toBe("/map?view=tree&filter=has-multistep");

    fireEvent.click(screen.getByTestId("character-spine-tier-5"));
    const tier5Detail = screen.getByTestId("character-spine-focus-detail");
    expect(tier5Detail.textContent).toContain("1/6 Multi-Step");

    fireEvent.click(screen.getByTestId("character-spine-tier-1"));
    const tier1Detail = screen.getByTestId("character-spine-focus-detail");
    expect(tier1Detail.textContent).not.toContain("0/5");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("supports ?filter=has-multistep and displays Cleared, Unlocked, and Prereq states in /map folios", async () => {
    const now = Date.now();
    let state = createInitialState(now);
    // Unlock Tier I–V path enough that slope-intercept & integer-exponents are visible & unlocked
    for (const id of [
      "place-value",
      "order-of-ops",
      "integers-negatives",
      "fractions-decimals-conv",
      "fractions-ops",
      "decimals-percents",
      "ratios-rates",
      "proportions",
      "signed-arithmetic",
      "algebra-expressions",
      "exponents-roots",
      "integer-exponents",
      "one-step-equations",
      "two-step-equations",
      "slope-intercept",
      "graphing-lines",
    ]) {
      state.mastery[id] = makeMastered(id, now);
    }
    // Note: like-terms-distributive intentionally NOT mastered -> integer-exponents seed Multistep stays 2/3 Prereqs
    state = recordMultistepCompletion(state, "ms-t5-parallel-line-construction", 100, now);
    writeLocalDeltaMuState(state);

    mockSearchParams = new URLSearchParams("view=tree&filter=has-multistep");
    render(<KnowledgeMapClient />);

    const banner = await screen.findByTestId("map-active-mode-banner");
    expect(banner.textContent).toContain("Multi-Step");

    // Select Slope-Intercept -> 2 Multistep links (1 cleared, 1 unlocked)
    const slopeBtn = screen.getAllByRole("button", { name: /Slope & Lines|Coordinate Plane, Slope/i })[0]!;
    fireEvent.click(slopeBtn);
    const firstMs = (await screen.findAllByTestId("map-folio-multistep-link"))[0]!;
    const secondMs = screen.getAllByTestId("map-folio-multistep-link-1")[0]!;
    expect(firstMs.getAttribute("href")).toBe("/session/multistep/ms-t5-parallel-line-construction");
    expect(firstMs.getAttribute("data-completed")).toBe("true");
    expect(firstMs.textContent).toContain("Cleared · 100%");
    expect(secondMs.getAttribute("href")).toBe(
      "/session/multistep/multistep-t5-linear-model-intersection",
    );
    expect(secondMs.getAttribute("data-completed")).toBe("false");
    expect(secondMs.getAttribute("data-unlocked")).toBe("true");
    expect(secondMs.textContent).toContain("Multi-Step");

    // Select Integer Exponents -> seed task requires like-terms-distributive (2/3 Prereqs)
    const expBtn = screen.getAllByRole("button", { name: /Integer Exponents|Exponent Rules/i })[0]!;
    fireEvent.click(expBtn);
    const expMsLinks = screen.getAllByTestId(/map-folio-multistep-link/);
    expect(expMsLinks.some((el) => el.textContent?.includes("2/3 prereqs"))).toBe(true);
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  }, 15_000);

  it("hides locked Multistep noise for beginners on /review and surfaces unlocked recommendations cleanly", async () => {
    const now = Date.now();
    const beginner = createInitialState(now);
    beginner.mastery["place-value"] = makeMastered("place-value", now);
    writeLocalDeltaMuState(beginner);

    render(<ReviewQueueClient />);
    const beginnerDepth = await screen.findByTestId("review-depth-suggestions");
    expect(beginnerDepth.textContent).not.toContain("0/82");
    expect(beginnerDepth.textContent).not.toContain("0/15");
    expect(beginnerDepth.textContent).not.toContain("Multi-Step");
    expect(screen.queryByTestId("review-multistep-suggestion")).toBeNull();
    expect(screen.queryByTestId("review-bridge-suggestion")).toBeNull();
    cleanup();

    // Unlock Unit 5 Multi-Step & clear one -> /review recommends the remaining uncompleted one
    let progressed = createInitialState(now);
    for (const id of ["two-step-equations", "slope-intercept", "graphing-lines"]) {
      progressed.mastery[id] = makeMastered(id, now);
    }
    progressed = recordMultistepCompletion(
      progressed,
      "ms-t5-parallel-line-construction",
      100,
      now,
    );
    writeLocalDeltaMuState(progressed);

    render(<ReviewQueueClient />);
    const progDepth = await screen.findByTestId("review-depth-suggestions");
    expect(progDepth.textContent).toContain("1/49 Multi-Step");
    const msRec = screen.getByTestId("review-multistep-suggestion");
    expect(msRec.getAttribute("href")).toBe(
      "/session/multistep/multistep-t5-linear-model-intersection",
    );
    expect(msRec.textContent).toContain("Start →");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });
});
