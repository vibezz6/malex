import { describe, expect, it } from "vitest";
import {
  advanceDiagnostic,
  applyDiagnosticToState,
  binaryEntropy,
  computeGraphEntropy,
  createDiagnosticSession,
  DIAGNOSTIC_MAX_QUESTIONS,
  expectedInformationGain,
  pickNextDiagnosticNodeId,
  propagateDiagnosticBeliefs,
  summarizePlacement,
} from "./diagnostic";
import { buildFogOfWarConstellation } from "./fogOfWar";
import { getAncestors, getNode, KNOWLEDGE_GRAPH } from "./graph";
import { createInitialState } from "./mastery";

function assertDagMonotonicity(beliefs: Record<string, number>) {
  for (const node of KNOWLEDGE_GRAPH) {
    const p = beliefs[node.id];
    expect(p, `${node.id} belief defined`).toBeDefined();
    expect(p, `${node.id} belief in (0,1)`).toBeGreaterThan(0);
    expect(p, `${node.id} belief in (0,1)`).toBeLessThan(1);
    for (const pid of node.prerequisites) {
      expect(
        p,
        `P(${node.id})=${p} must be <= P(${pid})=${beliefs[pid]}`,
      ).toBeLessThanOrEqual(beliefs[pid]! + 1e-9);
    }
  }
}

function assertStrictPrereqClosure(masteredNodeIds: readonly string[]) {
  const mastered = new Set(masteredNodeIds);
  for (const id of mastered) {
    const node = getNode(id);
    expect(node, `known node ${id}`).toBeTruthy();
    for (const pid of node!.prerequisites) {
      expect(
        mastered.has(pid),
        `credited node ${id} requires mastered prerequisite ${pid}`,
      ).toBe(true);
    }
  }
}

describe("DeltaMu 90-Node Information-Theoretic Entropy DAG Diagnostic", () => {
  it("initializes calibrated monotone beliefs across all 90 nodes and probes a high-EIG central splitter first", () => {
    const eng = createDiagnosticSession();
    expect(Object.keys(eng.beliefs)).toHaveLength(KNOWLEDGE_GRAPH.length);
    expect(KNOWLEDGE_GRAPH).toHaveLength(90);
    assertDagMonotonicity(eng.beliefs);
    expect(eng.entropyBits).toBeGreaterThan(50);
    expect(eng.done).toBe(false);

    const first = pickNextDiagnosticNodeId(eng);
    expect(first).toBeTruthy();
    const firstNode = getNode(first!);
    expect(firstNode).toBeTruthy();
    expect(firstNode!.tier).toBeGreaterThanOrEqual(4);
    expect(firstNode!.tier).toBeLessThanOrEqual(7);
    expect(expectedInformationGain(eng.beliefs, first!)).toBeGreaterThan(2);
    expect(binaryEntropy(0)).toBe(0);
    expect(binaryEntropy(1)).toBe(0);
    expect(binaryEntropy(0.5)).toBeCloseTo(1, 6);
  });

  it("propagates upward on fast pass, downward on skip, and preserves DAG monotonicity on every step", () => {
    let eng = createDiagnosticSession();
    const initialEntropy = eng.entropyBits;
    const first = pickNextDiagnosticNodeId(eng)!;
    const firstTier = getNode(first)!.tier;

    // Fast pass raises ancestors and jumps upward
    eng = advanceDiagnostic(eng, first, { correct: true, responseMs: 3000 });
    assertDagMonotonicity(eng.beliefs);
    expect(eng.beliefs[first]).toBeGreaterThanOrEqual(0.95);
    expect(eng.entropyBits).toBeLessThan(initialEntropy);
    expect(eng.currentTier).toBeGreaterThan(firstTier);
    for (const anc of getAncestors(first)) {
      expect(eng.beliefs[anc.nodeId]).toBeGreaterThanOrEqual(0.8);
    }

    // Skip on higher probe collapses its descendants and drops tier downward
    const second = pickNextDiagnosticNodeId(eng)!;
    expect(second).not.toBe(first);
    const secondTier = getNode(second)!.tier;
    eng = advanceDiagnostic(eng, second, { correct: false, skipped: true, responseMs: 2000 });
    assertDagMonotonicity(eng.beliefs);
    expect(eng.beliefs[second]).toBeLessThanOrEqual(0.05);
    expect(eng.currentTier).toBeLessThan(secondTier);
  });

  it("enforces DAG monotonicity even on contradictory observations (pass child after failing prerequisite)", () => {
    const beliefs = propagateDiagnosticBeliefs([
      { nodeId: "algebra-expressions", tier: 4, outcome: "incorrect", responseMs: 12_000 },
      { nodeId: "two-step-equations", tier: 5, outcome: "correct-fast", responseMs: 5_000 },
    ]);
    assertDagMonotonicity(beliefs);
    expect(beliefs["algebra-expressions"]).toBeLessThanOrEqual(0.1);
    expect(beliefs["two-step-equations"]).toBeLessThanOrEqual(beliefs["algebra-expressions"]!);
  });

  it("climbs cleanly across distinct branches into Calculus & Linear Algebra and early-stops for an expert", () => {
    let eng = createDiagnosticSession();
    const seenIds: string[] = [];
    const seenDomains = new Set<string>();
    const seenTiers: number[] = [];

    while (!eng.done) {
      const id = pickNextDiagnosticNodeId(eng);
      expect(id).toBeTruthy();
      expect(seenIds).not.toContain(id);
      const node = getNode(id!)!;
      seenIds.push(id!);
      seenDomains.add(node.domain);
      seenTiers.push(node.tier);
      eng = advanceDiagnostic(eng, id!, { correct: true, responseMs: 2000 });
      assertDagMonotonicity(eng.beliefs);
    }

    expect(eng.done).toBe(true);
    expect(eng.records.length).toBeLessThan(DIAGNOSTIC_MAX_QUESTIONS);
    expect(seenDomains.size).toBeGreaterThanOrEqual(4);
    expect(seenTiers.some((t) => t === 9)).toBe(true);
    expect(seenTiers.some((t) => t === 10)).toBe(true);
    expect(pickNextDiagnosticNodeId(eng)).toBeNull();

    const { result } = applyDiagnosticToState(createInitialState(1000), eng.records, 8000);
    assertStrictPrereqClosure(result.masteredNodeIds);
    expect(result.masteredNodeIds).toHaveLength(KNOWLEDGE_GRAPH.length);
    expect(result.frontierNodeIds).toHaveLength(0);
  });

  it("early-stops cleanly on all skips with nothing credited and Tier 1 frontier unlocked", () => {
    let eng = createDiagnosticSession();
    const askedTiers: number[] = [];

    while (!eng.done) {
      const id = pickNextDiagnosticNodeId(eng);
      expect(id).toBeTruthy();
      askedTiers.push(getNode(id!)!.tier);
      eng = advanceDiagnostic(eng, id!, {
        correct: false,
        skipped: true,
        responseMs: 1800,
      });
      assertDagMonotonicity(eng.beliefs);
    }

    expect(eng.done).toBe(true);
    expect(eng.records.length).toBeLessThanOrEqual(6);
    expect(askedTiers[askedTiers.length - 1]).toBe(1);

    const { result } = applyDiagnosticToState(createInitialState(1000), eng.records, 8000);
    assertStrictPrereqClosure(result.masteredNodeIds);
    const summary = summarizePlacement(result);

    expect(summary.answeredCount).toBe(eng.records.length);
    expect(summary.correctCount).toBe(0);
    expect(summary.creditedCount).toBe(0);
    expect(summary.totalNodes).toBe(90);
    expect(summary.tiers).toHaveLength(10);
    expect(summary.tiers.every((row) => row.creditedCount === 0)).toBe(true);
    expect(summary.frontier.length).toBeGreaterThan(0);
    expect(summary.frontier.every((item) => item.tier === 1)).toBe(true);
    expect(summary.frontier.map((item) => item.id)).toContain("place-value");

    // FogOfWarReveal compatibility
    const constellation = buildFogOfWarConstellation(result);
    expect(constellation.nodes).toHaveLength(90);
    expect(constellation.creditedCount).toBe(0);
    expect(constellation.breachTier).toBe(1);
  });

  it("places a mid-level Tiers 1–5 learner accurately with Tier 6 frontier and branch diversity", () => {
    let eng = createDiagnosticSession();
    const domains = new Set<string>();
    while (!eng.done) {
      const id = pickNextDiagnosticNodeId(eng)!;
      const node = getNode(id)!;
      domains.add(node.domain);
      eng = advanceDiagnostic(eng, id, {
        correct: node.tier <= 5,
        responseMs: 8000,
      });
    }

    expect(eng.records.length).toBeLessThanOrEqual(DIAGNOSTIC_MAX_QUESTIONS);
    expect(domains.size).toBeGreaterThanOrEqual(4);

    const { result } = applyDiagnosticToState(createInitialState(1000), eng.records, 9000);
    assertStrictPrereqClosure(result.masteredNodeIds);
    const summary = summarizePlacement(result);

    // Tiers 1-5 have 31 nodes total; all credited, Tier 6+ uncredited
    const t1To5Count = summary.tiers
      .filter((t) => t.tier <= 5)
      .reduce((sum, t) => sum + t.totalCount, 0);
    expect(summary.creditedCount).toBe(t1To5Count);
    expect(summary.frontier.some((item) => item.tier === 6)).toBe(true);
    expect(summary.tiers.filter((t) => t.tier >= 6).every((t) => t.creditedCount === 0)).toBe(true);
  });

  it("places a Calculus-ready Tiers 1–8 learner right at limits-continuity and matrix-operations", () => {
    let eng = createDiagnosticSession();
    while (!eng.done) {
      const id = pickNextDiagnosticNodeId(eng)!;
      const node = getNode(id)!;
      eng = advanceDiagnostic(eng, id, {
        correct: node.tier <= 8,
        responseMs: 6000,
      });
    }

    const { result } = applyDiagnosticToState(createInitialState(1000), eng.records, 9000);
    assertStrictPrereqClosure(result.masteredNodeIds);
    expect(result.frontierNodeIds).toContain("limits-continuity");
    expect(result.frontierNodeIds).toContain("matrix-operations");
    expect(result.masteredNodeIds).not.toContain("limits-continuity");
    expect(result.masteredNodeIds).not.toContain("derivatives-power-chain");
  });

  it("credits passed nodes + valid ancestors while strictly blocking missed nodes and their dependents", () => {
    const state = createInitialState(1000);
    const { state: next, result } = applyDiagnosticToState(
      state,
      [
        { nodeId: "percent-basics", tier: 3, outcome: "correct-fast", responseMs: 8000 },
        { nodeId: "algebra-expressions", tier: 4, outcome: "skipped", responseMs: 3000 },
        // Even if learner somehow passes a dependent of the missed node, strict closure blocks it
        { nodeId: "two-step-equations", tier: 5, outcome: "correct-fast", responseMs: 6000 },
      ],
      5000,
    );

    assertStrictPrereqClosure(result.masteredNodeIds);
    expect(next.diagnosticCompletedAt).toBe(5000);
    expect(result.masteredNodeIds).toContain("percent-basics");
    expect(result.masteredNodeIds).toContain("place-value");
    expect(result.masteredNodeIds).not.toContain("algebra-expressions");
    expect(result.masteredNodeIds).not.toContain("two-step-equations");
    expect(result.frontierNodeIds).toContain("algebra-expressions");
  });

  it("credits a calculus pass down through earlier tiers, stops above, and produces clean placement summary", () => {
    const { result } = applyDiagnosticToState(
      createInitialState(1000),
      [{ nodeId: "limits-continuity", tier: 9, outcome: "correct-fast", responseMs: 5000 }],
      9000,
    );
    assertStrictPrereqClosure(result.masteredNodeIds);
    expect(result.masteredNodeIds).toContain("limits-continuity");
    expect(result.masteredNodeIds).toContain("rational-radical-expressions");
    expect(result.masteredNodeIds).toContain("place-value");
    expect(result.masteredNodeIds).not.toContain("eigenvalues-transformations");

    const summary = summarizePlacement(result);
    expect(summary.tiers).toHaveLength(10);
    expect(summary.answeredCount).toBe(1);
    expect(summary.correctCount).toBe(1);
    expect(summary.maxQuestions).toBe(DIAGNOSTIC_MAX_QUESTIONS);
    expect(summary.totalNodes).toBe(90);

    const tier1 = summary.tiers.find((row) => row.tier === 1)!;
    expect(tier1.creditedCount).toBe(tier1.totalCount);
    expect(tier1.label).toBe("Foundations");
    const tier10 = summary.tiers.find((row) => row.tier === 10)!;
    expect(tier10.creditedCount).toBe(0);

    const constellation = buildFogOfWarConstellation(result);
    expect(constellation.creditedCount).toBe(summary.creditedCount);
    expect(constellation.frontierCount).toBe(summary.frontier.length);
  });

  it("awards +25 diagnostic XP once and scales initial stabilityDays by fluency and inference certainty", () => {
    const fresh = createInitialState(1000);
    // place-value targetSeconds = 18 -> 60s = slow (3d)
    // multi-digit-ops targetSeconds = 20 -> 26s = steady (6d)
    // order-of-ops targetSeconds = 22 -> 5s = fast (9d)
    // percent-basics (tier 3) -> fast (9d), infers fraction-meaning (tier 2) with stability in [3, 6]
    const { state: after } = applyDiagnosticToState(
      fresh,
      [
        { nodeId: "place-value", tier: 1, outcome: "correct-slow", responseMs: 60_000 },
        { nodeId: "multi-digit-ops", tier: 1, outcome: "correct-fast", responseMs: 26_000 },
        { nodeId: "order-of-ops", tier: 1, outcome: "correct-fast", responseMs: 5_000 },
        { nodeId: "percent-basics", tier: 3, outcome: "correct-fast", responseMs: 6_000 },
      ],
      9000,
    );

    expect(after.lifetimeXp).toBe(25);
    expect(after.events[0]).toMatchObject({ kind: "diagnostic", xpEarned: 25 });
    expect(after.earnedBadges?.["diagnostic-calibrated"]).toBe(9000);

    const slowStab = after.mastery["place-value"]!.stabilityDays;
    const steadyStab = after.mastery["multi-digit-ops"]!.stabilityDays;
    const fastStab = after.mastery["order-of-ops"]!.stabilityDays;
    const inferredStab = after.mastery["fraction-meaning"]!.stabilityDays;

    expect(slowStab).toBe(3);
    expect(steadyStab).toBe(6);
    expect(fastStab).toBe(9);
    expect(inferredStab).toBeGreaterThanOrEqual(3);
    expect(inferredStab).toBeLessThanOrEqual(6);
    expect(fastStab).toBeGreaterThan(steadyStab);
    expect(steadyStab).toBeGreaterThan(slowStab);
    expect(fastStab).toBeGreaterThan(inferredStab);

    // Retaking diagnostic does not double-award the +25 XP
    const { state: retake } = applyDiagnosticToState(after, [], 15_000);
    expect(retake.lifetimeXp).toBe(25);

    // Total graph entropy helper returns finite non-negative bits
    const h = computeGraphEntropy(propagateDiagnosticBeliefs([]));
    expect(Number.isFinite(h)).toBe(true);
    expect(h).toBeGreaterThan(0);
  });
});
