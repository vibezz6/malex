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
import { writeLocalDeltaMuState } from "./storage";
import { TodayFeedClient } from "./TodayFeedClient";
import {
  computeTransferBridgeSummary,
  hasCalculusBridgeForNode,
  hasTransferCatalogForNode,
  listCalculusBridgeCatalog,
  listTransferCatalog,
} from "./transferRegistry";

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

describe("Sprint 9A — Whisper-Clean Transfer & Bridge Mastery Visibility", () => {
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

  it("exposes pure catalog counts (71 Transfer Hubs, 9 Calculus 1 Bridges) and mastery summary without importing generators", () => {
    const transfers = listTransferCatalog();
    const bridges = listCalculusBridgeCatalog();
    expect(transfers.length).toBeGreaterThanOrEqual(82);
    expect(bridges.length).toBeGreaterThanOrEqual(15);
    expect(hasTransferCatalogForNode("place-value")).toBe(true);
    expect(hasTransferCatalogForNode("matrix-operations")).toBe(false);
    expect(hasCalculusBridgeForNode("slope-intercept")).toBe(true);
    expect(hasCalculusBridgeForNode("place-value")).toBe(false);

    const now = Date.now();
    const fresh = createInitialState(now);
    const freshSummary = computeTransferBridgeSummary(fresh);
    expect(freshSummary.totalTransferHubs).toBe(transfers.length);
    expect(freshSummary.totalBridges).toBe(bridges.length);
    expect(freshSummary.masteredTransferHubs).toBe(0);
    expect(freshSummary.unlockedTransferHubs).toBeGreaterThanOrEqual(1);
    expect(freshSummary.recommendedTransfer?.nodeId).toBe("place-value");
    expect(freshSummary.recommendedBridge?.slug).toBeTruthy();
    expect(freshSummary.byTier[1]?.transferCount).toBe(5);
    expect(freshSummary.byTier[9]?.bridgeCount).toBeGreaterThanOrEqual(8);

    const progressed = createInitialState(now);
    progressed.mastery["integer-exponents"] = makeMastered("integer-exponents", now);
    progressed.mastery["exponents-roots"] = makeMastered("exponents-roots", now);
    const progSummary = computeTransferBridgeSummary(progressed);
    expect(progSummary.masteredTransferHubs).toBe(2);
    expect(progSummary.masteredBridges).toBeGreaterThanOrEqual(1);
    expect(progSummary.recommendedBridge?.slug).toBe("bridge-exponents-to-power-rule");
  });

  it("renders Structural Transfer Hubs & Calculus 1 Bridges mastery cards and tier depth on CharacterClient", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    state.mastery["place-value"] = makeMastered("place-value", now);
    writeLocalDeltaMuState(state);

    render(<CharacterClient />);

    const strip = await screen.findByTestId("character-transfer-bridges");
    expect(strip.textContent).toContain("Extra Challenges");
    expect(strip.textContent).toContain("0 / 82");
    // Early Unit 1 learners do not see Calculus Previews clutter
    expect(screen.queryByTestId("character-calc-bridges")).toBeNull();

    // Focused Unit 9 detail stays clean (no 0/19 or 0/15 noise before progress)
    fireEvent.click(screen.getByTestId("character-spine-tier-9"));
    const detail = screen.getByTestId("character-spine-focus-detail");
    expect(detail.textContent).toContain("Unit 9 · Calculus I");
    expect(detail.textContent).not.toContain("0/19");
    expect(detail.textContent).not.toContain("0/15");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("supports ?filter=has-transfer and ?filter=has-bridge on KnowledgeMapClient and shows all bridges in inspector", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    writeLocalDeltaMuState(state);
    mockSearchParams = new URLSearchParams("view=tree&filter=has-transfer");

    render(<KnowledgeMapClient />);

    const banner = await screen.findByTestId("map-active-mode-banner");
    expect(banner.textContent).toContain("Extra Challenges");

    fireEvent.click(screen.getByTestId("map-view-options-toggle"));
    const bridgeBtn = screen.getByTestId("map-filter-mode-has-bridge");
    fireEvent.click(bridgeBtn);
    expect(screen.getByTestId("map-active-mode-banner").textContent).toContain("Calculus Previews");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("keeps TodayFeedClient study desk clean without stacked Transfer/Bridge side chips", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    state.diagnosticCompletedAt = now - 60_000;
    writeLocalDeltaMuState(state);

    render(<TodayFeedClient />);

    await screen.findByTestId("today-header");
    expect(screen.queryByTestId("today-transfer-bridge-chip")).toBeNull();
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });
});
