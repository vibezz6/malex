// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const mockReplace = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn() }),
  usePathname: () => "/map",
  useSearchParams: () => mockSearchParams,
}));

import { CharacterClient } from "./CharacterClient";
import { ConceptLab } from "./ConceptLab";
import { KNOWLEDGE_GRAPH } from "./graph";
import { KnowledgeMapClient } from "./KnowledgeMapClient";
import { createInitialState } from "./mastery";
import {
  BONUS_NODES,
  computeMasterySpine,
  isSpineTier,
  SPINE_NODES,
  SPINE_TIERS,
} from "./masterySpine";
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

describe("Foundations → Calculus 1 Mastery Spine (Tiers I–IX)", () => {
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

  it("partitions all 90 graph nodes cleanly into 82 Spine (Tiers 1–9) + 8 Bonus (Tier 10) without mutating nodeIds", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(90);
    expect(SPINE_TIERS).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(SPINE_NODES.length + BONUS_NODES.length).toBe(KNOWLEDGE_GRAPH.length);
    expect(SPINE_NODES.every((node) => isSpineTier(node.tier))).toBe(true);
    expect(BONUS_NODES.every((node) => node.tier === 10)).toBe(true);
    expect(isSpineTier(1)).toBe(true);
    expect(isSpineTier(9)).toBe(true);
    expect(isSpineTier(10)).toBe(false);
    expect(isSpineTier(0)).toBe(false);
  });

  it("computes exact tier-by-tier mastery, active tier progression, and bonus counts", () => {
    const now = Date.now();
    const state = createInitialState(now);
    const tier1Nodes = SPINE_NODES.filter((n) => n.tier === 1);
    for (const node of tier1Nodes) {
      state.mastery[node.id] = makeMastered(node.id, now);
    }
    state.mastery["matrix-operations"] = makeMastered("matrix-operations", now);

    const summary = computeMasterySpine(state);
    expect(summary.totalNodes).toBe(SPINE_NODES.length);
    expect(summary.masteredNodes).toBe(tier1Nodes.length);
    expect(summary.completedTiers).toBe(1);
    expect(summary.totalTiers).toBe(9);
    expect(summary.tiers[0]?.state).toBe("complete");
    expect(summary.tiers[0]?.pct).toBe(100);
    expect(summary.tiers[0]?.nextNodeId).toBeNull();
    expect(summary.tiers[1]?.state).toBe("active");
    expect(summary.activeTier?.tier).toBe(2);
    expect(summary.tiers[1]?.nextNodeId).toBeTruthy();
    expect(summary.bonusNodesCount).toBe(BONUS_NODES.length);
    expect(summary.bonusMasteredCount).toBe(1);
  });

  it("renders Foundations → Calculus 1 Spine on CharacterClient with tier-focus & active filter toggle", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    state.mastery["place-value"] = makeMastered("place-value", now);
    writeLocalDeltaMuState(state);

    render(<CharacterClient />);

    const spineCard = await screen.findByTestId("character-mastery-spine");
    expect(spineCard.textContent).toContain("Units I–IX · Foundations → Calculus I");
    expect(spineCard.textContent).toContain(`1 / ${SPINE_NODES.length} Mastered`);
    expect(spineCard.textContent).toContain(`Optional Extension (Unit X · Linear Algebra): 0/${BONUS_NODES.length}`);

    // Click Unit IX to focus Calculus I details (without linking directly into a locked session)
    const tier9Btn = screen.getByTestId("character-spine-tier-9");
    fireEvent.click(tier9Btn);
    expect(tier9Btn.getAttribute("aria-pressed")).toBe("true");
    const detail = screen.getByTestId("character-spine-focus-detail");
    expect(detail.textContent).toContain("Unit IX · Calculus I");
    const mapLink = screen.getByRole("link", { name: /Open Unit IX on Map/i });
    expect(mapLink.getAttribute("href")).toBe("/map?view=tree&spine=1&tier=9");

    // Toggle Active Units filter cleanly
    const filterToggle = screen.getByTestId("character-spine-filter-toggle");
    fireEvent.click(filterToggle);
    expect(filterToggle.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("character-spine-tier-1")).toBeTruthy();
    expect(screen.getByTestId("character-spine-tier-9")).toBeTruthy();
    expect(screen.queryByTestId("character-spine-tier-5")).toBeNull();
  });

  it("renders a single clean toolbar and non-destructive Units I–IX toggle on KnowledgeMapClient (/map?view=tree)", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    writeLocalDeltaMuState(state);
    mockSearchParams = new URLSearchParams("view=tree");

    render(<KnowledgeMapClient />);

    const masteryCount = await screen.findByTestId("map-mastery-count");
    expect(masteryCount.textContent).toContain(`0/${KNOWLEDGE_GRAPH.length} Mastered`);
    expect(screen.queryByTestId("map-mastery-spine")).toBeNull();

    // Open calm View popover and toggle Units 1–9 only ON: switches non-destructively to 82 spine nodes
    fireEvent.click(screen.getByTestId("map-view-options-toggle"));
    const spineSwitch = screen.getByTestId("map-spine-focus-toggle");
    expect(spineSwitch.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(spineSwitch);
    expect(spineSwitch.getAttribute("aria-checked")).toBe("true");
    await waitFor(() => {
      expect(screen.getByTestId("map-mastery-count").textContent).toContain(`0/${SPINE_NODES.length} Mastered`);
    });

    // Unit dropdown focuses Unit 1 cleanly
    const tierSelect = screen.getByLabelText("Unit filter") as HTMLSelectElement;
    fireEvent.change(tierSelect, { target: { value: "1" } });
    expect(tierSelect.value).toBe("1");
    fireEvent.change(tierSelect, { target: { value: "all" } });
    expect(tierSelect.value).toBe("all");

    // Toggle Units I–IX focus OFF: restores all 90 nodes cleanly
    fireEvent.click(spineSwitch);
    await waitFor(() => {
      expect(screen.getByTestId("map-mastery-count").textContent).toContain(`0/${KNOWLEDGE_GRAPH.length} Mastered`);
    });
  });

  it("modularized ConceptLab dispatcher renders extracted core Algebra/Precalc and Calculus labs cleanly", () => {
    for (const nodeId of [
      "slope-intercept",
      "quadratic-formula",
      "unit-circle-radians",
      "right-triangle-trig",
      "exponentials-logarithms",
      "function-composition-inverses",
      "rational-radical-expressions",
      "limits-continuity",
      "derivatives-power-chain",
      "derivative-applications",
      "definite-integrals",
    ]) {
      const { container, unmount } = render(<ConceptLab nodeId={nodeId} />);
      expect(container.querySelector("svg"), `${nodeId} missing SVG`).toBeTruthy();
      expect(container.querySelector(".katex-error"), `${nodeId} had .katex-error`).toBeNull();
      unmount();
    }
  });
});
