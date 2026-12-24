// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/map",
  useSearchParams: () => mockSearchParams,
}));

import { CharacterClient } from "./CharacterClient";
import { KnowledgeMapClient } from "./KnowledgeMapClient";
import { createInitialState } from "./mastery";
import { ReviewQueueClient } from "./ReviewQueueClient";
import { SessionPlayer } from "./SessionPlayer";
import {
  composeDeltaMuCloudState,
  exportDeltaMuBackupJson,
  mergeDeltaMuStates,
  parseDeltaMuBackupJson,
  readLocalDeltaMuState,
  recordBridgeCompletion,
  recordTransferCompletion,
  writeLocalDeltaMuState,
} from "./storage";
import { TodayFeedClient } from "./TodayFeedClient";
import { registerWave8Bridges, registerWave8TransferPacks } from "./transferExam";
import {
  computeTransferBridgeSummary,
  getBridgeCompletion,
  getTransferCompletion,
  isBridgeCompleted,
  isTransferCompleted,
  registerCalculusBridge,
  registerTransferPack,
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
      matches: false,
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

describe("Sprint 9C — Transfer & Bridge Completion Persistence + Review Integration", () => {
  beforeEach(() => {
    installMemoryStorage();
    mockSearchParams = new URLSearchParams();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ source: "local", authenticated: false }),
      }),
    );
  });

  afterEach(() => {
    registerWave8TransferPacks();
    registerWave8Bridges();
    cleanup();
    vi.unstubAllGlobals();
  });

  it("persists, sanitizes, round-trips, and merges completedTransfers and completedBridges", () => {
    let state = createInitialState(1000);
    state = recordTransferCompletion(state, "order-of-ops", 100, 2000);
    state = recordTransferCompletion(state, "order-of-ops", 75, 3000);
    state = recordTransferCompletion(state, "not-a-real-node", 100, 3500);
    state = recordBridgeCompletion(state, "bridge-exponents-to-power-rule", 75, 4000);
    state = recordBridgeCompletion(state, "bridge-exponents-to-power-rule", 100, 5000);
    state = recordBridgeCompletion(state, "INVALID SLUG!!", 100, 5500);

    expect(state.completedTransfers).toEqual({
      "order-of-ops": { completions: 2, lastCompletedAt: 3000, bestAccuracyPct: 100 },
    });
    expect(state.completedBridges).toEqual({
      "bridge-exponents-to-power-rule": {
        completions: 2,
        lastCompletedAt: 5000,
        bestAccuracyPct: 100,
      },
    });
    expect(isTransferCompleted(state, "order-of-ops")).toBe(true);
    expect(isTransferCompleted(state, "place-value")).toBe(false);
    expect(isBridgeCompleted(state, "bridge-exponents-to-power-rule")).toBe(true);

    // Backup export + parse round-trip preserves records and drops invalid keys
    const exported = JSON.parse(exportDeltaMuBackupJson(state));
    exported.state.completedTransfers["bogus-node"] = {
      completions: 3,
      lastCompletedAt: 9999,
      bestAccuracyPct: 250,
    };
    const parsed = parseDeltaMuBackupJson(exported);
    expect(parsed?.completedTransfers).toEqual(state.completedTransfers);
    expect(parsed?.completedBridges).toEqual(state.completedBridges);

    // Backward-compatible with older v1 backups omitting both fields
    const legacy = parseDeltaMuBackupJson({
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: null,
      mastery: {},
      events: [],
      updatedAt: 1000,
    });
    expect(legacy?.completedTransfers).toEqual({});
    expect(legacy?.completedBridges).toEqual({});

    // Merge unions local and remote monotonically
    const remote = recordBridgeCompletion(
      recordTransferCompletion(createInitialState(1000), "place-value", 80, 6000),
      "bridge-exponents-to-power-rule",
      60,
      7000,
    );
    const merged = mergeDeltaMuStates(state, remote);
    expect(merged.completedTransfers?.["order-of-ops"]?.completions).toBe(2);
    expect(merged.completedTransfers?.["place-value"]?.bestAccuracyPct).toBe(80);
    expect(merged.completedBridges?.["bridge-exponents-to-power-rule"]).toEqual({
      completions: 2,
      lastCompletedAt: 7000,
      bestAccuracyPct: 100,
    });

    // Cloud composition retains snapshot depth completions alongside dm_* rows
    const composed = composeDeltaMuCloudState(merged, {
      mastery: { "place-value": makeMastered("place-value", 8000) },
      events: [],
    });
    expect(composed?.completedTransfers?.["order-of-ops"]?.completions).toBe(2);
    expect(composed?.completedBridges?.["bridge-exponents-to-power-rule"]?.bestAccuracyPct).toBe(100);
  });

  it("prioritizes uncompleted Transfer Hubs and uncompleted ready Bridges in computeTransferBridgeSummary", () => {
    const now = Date.now();
    let state = createInitialState(now);
    state.mastery["place-value"] = makeMastered("place-value", now);
    state.mastery["order-of-ops"] = makeMastered("order-of-ops", now);
    state.mastery["integer-exponents"] = makeMastered("integer-exponents", now);
    state.mastery["exponents-roots"] = makeMastered("exponents-roots", now);
    state.mastery["factoring-quadratics"] = makeMastered("factoring-quadratics", now);
    state.mastery["rational-radical-expressions"] = makeMastered(
      "rational-radical-expressions",
      now,
    );

    const before = computeTransferBridgeSummary(state);
    expect(before.completedTransferHubs).toBe(0);
    expect(before.completedBridges).toBe(0);
    const firstTransferNode = before.recommendedTransfer!.nodeId;
    const firstBridgeSlug = before.recommendedBridge!.slug;
    expect(before.recommendedTransfer?.completed).toBe(false);
    expect(before.recommendedBridge?.completed).toBe(false);

    state = recordTransferCompletion(state, firstTransferNode, 100, now + 1000);
    state = recordBridgeCompletion(state, firstBridgeSlug, 100, now + 2000);

    const after = computeTransferBridgeSummary(state);
    expect(after.completedTransferHubs).toBe(1);
    expect(after.completedBridges).toBe(1);
    expect(after.recommendedTransfer?.nodeId).not.toBe(firstTransferNode);
    expect(after.recommendedTransfer?.completed).toBe(false);
    expect(after.recommendedBridge?.slug).not.toBe(firstBridgeSlug);
    expect(after.recommendedBridge?.completed).toBe(false);
  });

  it("records Transfer and Bridge completions idempotently in SessionPlayer and shows calm Cleared callouts", async () => {
    registerTransferPack({
      nodeId: "order-of-ops",
      slug: "order-of-ops-transfer",
      title: "Order of Operations Reverse-Transfer",
      createGenerator: (tools) => (rng) => ({
        prompt: "Find $k$ if $5 + 2k = 17$.",
        answer: "6",
        acceptableAnswers: ["6"],
        choices: tools.makeChoices(rng, "6", ["5", "7", "11"]),
        hint: "Subtract $5$ first.",
        steps: ["$2k = 12 \Rightarrow k = 6$."],
        patternId: "test-transfer-oop",
        formatConstraint: "evaluated-integer",
      }),
    });

    registerCalculusBridge({
      slug: "bridge-exponents-to-power-rule",
      title: "Exponent Laws → Power Rule",
      prereqNodeIds: ["integer-exponents", "exponents-roots"],
      calcNodeId: "derivatives-power-chain",
      createGenerator: (tools) => (rng) => ({
        prompt: "If $f(x) = \frac{4}{x}$, find $f'(2)$.",
        answer: "-1",
        acceptableAnswers: ["-1"],
        choices: tools.makeChoices(rng, "-1", ["1", "-2", "2"]),
        hint: "Write $f(x) = 4x^{-1}$.",
        steps: ["$f'(x) = -4x^{-2} \Rightarrow f'(2) = -1$."],
        patternId: "test-bridge-exp",
        formatConstraint: "evaluated-integer",
      }),
    });

    writeLocalDeltaMuState(createInitialState(Date.now()));

    // 1. Complete a 3-problem Structural Transfer sitting at 100% accuracy
    render(<SessionPlayer mode="review" nodeId="order-of-ops" transfer />);
    for (let i = 0; i < 3; i += 1) {
      const input = await screen.findByPlaceholderText(/type your answer/i);
      fireEvent.change(input, { target: { value: "6" } });
      fireEvent.click(screen.getByRole("button", { name: /^check$/i }));
      const advanceBtn = await screen.findByRole("button", {
        name: /Next Problem|Finish Session/i,
      });
      fireEvent.click(advanceBtn);
    }

    const transferCleared = await screen.findByTestId("completion-depth-cleared");
    expect(transferCleared.textContent).toContain("Extra Challenge Cleared");
    expect(transferCleared.textContent).toContain("1 / 82 Extra Challenges cleared");
    expect(transferCleared.textContent).toContain("Best 100% accuracy");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);

    const afterTransfer = readLocalDeltaMuState();
    expect(getTransferCompletion(afterTransfer, "order-of-ops")).toMatchObject({
      completions: 1,
      bestAccuracyPct: 100,
    });

    cleanup();

    // 2. Complete a Calculus 1 Bridge sitting with 1 miss + 3 solves -> 75% accuracy
    render(
      <SessionPlayer
        mode="review"
        nodeId="derivatives-power-chain"
        bridgeSlug="bridge-exponents-to-power-rule"
      />,
    );
    const firstInput = await screen.findByPlaceholderText(/type your answer/i);
    fireEvent.change(firstInput, { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: /^check$/i }));
    fireEvent.click(await screen.findByRole("button", { name: /Next Problem/i }));

    for (let i = 0; i < 3; i += 1) {
      const input = await screen.findByPlaceholderText(/type your answer/i);
      fireEvent.change(input, { target: { value: "-1" } });
      fireEvent.click(screen.getByRole("button", { name: /^check$/i }));
      const advanceBtn = await screen.findByRole("button", {
        name: /Next Problem|Finish Session/i,
      });
      fireEvent.click(advanceBtn);
    }

    const bridgeCleared = await screen.findByTestId("completion-depth-cleared");
    expect(bridgeCleared.textContent).toContain("Calculus Preview Cleared");
    expect(bridgeCleared.textContent).toContain("1 / 15 Calculus Previews cleared");
    expect(bridgeCleared.textContent).toContain("Best 75% accuracy");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);

    const afterBridge = readLocalDeltaMuState();
    expect(getBridgeCompletion(afterBridge, "bridge-exponents-to-power-rule")).toMatchObject({
      completions: 1,
      bestAccuracyPct: 75,
    });
  });

  it("surfaces real Cleared counts on /character, checkmarks on /map folio, and natural suggestions on /review and /today", async () => {
    const now = Date.now();
    let state = createInitialState(now);
    state.diagnosticCompletedAt = now - 60_000;
    state.mastery["place-value"] = makeMastered("place-value", now);
    state.mastery["integers-negatives"] = makeMastered("integers-negatives", now);
    state.mastery["integer-exponents"] = makeMastered("integer-exponents", now);
    state.mastery["exponents-roots"] = makeMastered("exponents-roots", now);
    state.mastery["derivatives-power-chain"] = makeMastered("derivatives-power-chain", now);
    state = recordTransferCompletion(state, "place-value", 100, now + 1000);
    state = recordBridgeCompletion(state, "bridge-exponents-to-power-rule", 75, now + 2000);
    writeLocalDeltaMuState(state);

    // /character shows real 1 / 82 and 1 / 15 Cleared progress
    render(<CharacterClient />);
    const transferCard = await screen.findByTestId("character-transfer-hubs");
    const bridgeCard = screen.getByTestId("character-calc-bridges");
    expect(transferCard.textContent).toContain("1 / 82");
    expect(transferCard.textContent).toContain("Cleared");
    expect(bridgeCard.textContent).toContain("1 / 15");
    expect(bridgeCard.textContent).toContain("Cleared");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
    cleanup();

    // /map Node Inspector Folio shows checkmarks & accuracy on cleared Transfer & Bridge links
    mockSearchParams = new URLSearchParams("view=tree&filter=has-transfer");
    render(<KnowledgeMapClient />);
    const pvBtn = (await screen.findAllByRole("button", { name: /Place Value/i }))[0]!;
    fireEvent.click(pvBtn);
    const folioTransfer = (await screen.findAllByTestId("map-folio-transfer-link"))[0]!;
    expect(folioTransfer.getAttribute("data-completed")).toBe("true");
    expect(folioTransfer.textContent).toContain("Cleared · 100%");

    // Unit 4 stays free of Calculus Preview links; Unit 9 Derivatives shows the cleared Calculus Preview
    const expBtn = screen.getAllByRole("button", { name: /Integer Exponents|Exponent Rules/i })[0]!;
    fireEvent.click(expBtn);
    expect(screen.queryByTestId("map-folio-bridge-link")).toBeNull();

    fireEvent.click(screen.getByTestId("map-view-options-toggle"));
    fireEvent.click(screen.getByTestId("map-show-locked-toggle"));
    const derivBtn = screen.getAllByRole("button", { name: /Derivatives/i })[0]!;
    fireEvent.click(derivBtn);
    const folioBridge = (await screen.findAllByTestId("map-folio-bridge-link"))[0]!;
    expect(folioBridge.getAttribute("data-completed")).toBe("true");
    expect(folioBridge.textContent).toContain("Cleared · 75%");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
    cleanup();

    // /review shows natural Deepen Mastery suggestions with real counts
    render(<ReviewQueueClient />);
    const reviewDepth = await screen.findByTestId("review-depth-suggestions");
    expect(reviewDepth.textContent).toContain("1/82 Extra Challenges");
    expect(reviewDepth.textContent).toContain("1/15 Calculus Previews");
    expect(screen.getByTestId("review-transfer-suggestion").getAttribute("href")).not.toBe(
      "/session/place-value?mode=review&transfer=1",
    );
    expect(screen.getByTestId("review-bridge-suggestion").getAttribute("href")).not.toContain(
      "bridge-exponents-to-power-rule",
    );
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
    cleanup();

    // /today stays clean (no stacked depth chip clutter) and shows Course Progress + Scheduled Quiz
    render(<TodayFeedClient />);
    await screen.findByTestId("today-calculus-eta");
    expect(screen.queryByTestId("today-transfer-bridge-chip")).toBeNull();
    expect(screen.getByTestId("today-task-quiz").textContent).toContain("Cumulative Quiz");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });
});
