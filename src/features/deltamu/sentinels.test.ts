import { describe, expect, it } from "vitest";
import { KNOWLEDGE_GRAPH, NODE_BY_ID } from "./graph";
import { createInitialState } from "./mastery";
import { generateSentinelBossProblem } from "./sentinelExam";
import {
  awardSentinelCrest,
  computeFluencyPace,
  getActiveFireHubMap,
  getSentinelSynthesisEntry,
  getSentinelSynthesizedSkills,
  hasSentinelSynthesisGenerator,
  listRegisteredSentinelSynthesisTiers,
  registerSentinelSynthesis,
  unregisterSentinelSynthesis,
  getAllTierSentinelProgress,
  getNextReadySentinel,
  getSentinelForNode,
  getSentinelNodeSet,
  getTierSentinel,
  getTierSentinelProgress,
  pickSentinelBossQueue,
  SENTINEL_BOSS_SEGMENTS,
  SENTINEL_CREST_XP,
  sentinelBadgeId,
  TIER_SENTINEL_CLUSTERS,
} from "./sentinels";
import { ALL_TIERS, type NodeMastery } from "./types";

function mastered(nodeId: string, now = 10_000): NodeMastery {
  return {
    nodeId,
    status: "mastered",
    masteryScore: 100,
    stabilityDays: 5,
    reps: 4,
    lapses: 0,
    lastReviewedAt: now,
    dueAt: now + 86_400_000,
    avgResponseMs: 9_000,
    updatedAt: now,
  };
}

describe("Tier Sentinel Boss Clusters (Phase 2.2)", () => {
  it("resolves all 10 Tier Sentinel clusters to valid active graph nodes", () => {
    expect(TIER_SENTINEL_CLUSTERS).toHaveLength(10);
    for (const tier of ALL_TIERS) {
      const sentinel = getTierSentinel(tier);
      expect(sentinel.tier).toBe(tier);
      expect(sentinel.activeBossNodeIds.length).toBeGreaterThanOrEqual(3);
      for (const id of sentinel.activeBossNodeIds) {
        expect(NODE_BY_ID.has(id), `tier ${tier} -> ${id}`).toBe(true);
        expect(NODE_BY_ID.get(id)?.tier, `tier ${tier} -> ${id}`).toBe(tier);
      }
    }

    const sentinelSet = getSentinelNodeSet();
    expect(sentinelSet.size).toBe(30);
    expect(getSentinelForNode("order-of-ops")?.tier).toBe(1);
    expect(getSentinelForNode("definite-integrals")?.tier).toBe(9);
    expect(getTierSentinel(9).activeBossNodeIds).toContain("taylor-maclaurin-series");
    expect(getTierSentinel(10).activeBossNodeIds).toContain("orthogonality-projections");
    expect(getTierSentinel(10).activeBossNodeIds).toContain("diagonalization-matrix-powers");
  });

  it("exposes active FIRe hub nodes scoped to the live graph", () => {
    const hubs = getActiveFireHubMap();
    expect(hubs.size).toBe(10);
    expect(hubs.has("place-value")).toBe(true);
    expect(hubs.has("signed-arithmetic")).toBe(true);
    expect(hubs.has("polynomial-division-roots")).toBe(true);
    for (const id of hubs.keys()) {
      expect(NODE_BY_ID.has(id)).toBe(true);
    }
  });

  it("transitions tier sentinel status from locked -> ready at >=80% mastery -> cleared after crest", () => {
    const now = 50_000;
    const state = createInitialState(now);
    const tier1Nodes = KNOWLEDGE_GRAPH.filter((n) => n.tier === 1);
    expect(getTierSentinelProgress(1, state).status).toBe("locked");
    expect(getNextReadySentinel(state)).toBeNull();

    // Master 4 of 5 Tier 1 nodes (80%)
    for (const node of tier1Nodes.slice(0, 4)) {
      state.mastery[node.id] = mastered(node.id, now);
    }
    const readyProgress = getTierSentinelProgress(1, state);
    expect(readyProgress.status).toBe("ready");
    expect(readyProgress.pct).toBe(80);
    expect(readyProgress.href).toBe("/session/quiz?tier=1&boss=1");
    expect(getNextReadySentinel(state)?.tier).toBe(1);

    // Award crest idempotently
    const firstAward = awardSentinelCrest(state, 1, now + 5000);
    expect(firstAward.awarded).toBe(true);
    expect(firstAward.xpAwarded).toBe(SENTINEL_CREST_XP);
    expect(firstAward.state.lifetimeXp).toBe(SENTINEL_CREST_XP);
    expect(firstAward.state.earnedBadges?.[sentinelBadgeId(1)]).toBe(now + 5000);
    expect(getTierSentinelProgress(1, firstAward.state).status).toBe("cleared");
    expect(getNextReadySentinel(firstAward.state)).toBeNull();

    // Rematch does not double-farm +50 XP
    const secondAward = awardSentinelCrest(firstAward.state, 1, now + 10_000);
    expect(secondAward.awarded).toBe(false);
    expect(secondAward.xpAwarded).toBe(0);
    expect(secondAward.state.lifetimeXp).toBe(SENTINEL_CREST_XP);
  });

  it("builds a 3-phase 6-segment boss queue that respects unlocked tier nodes", () => {
    const now = 100_000;
    const state = createInitialState(now);
    const tier1Nodes = KNOWLEDGE_GRAPH.filter((n) => n.tier === 1);
    for (const node of tier1Nodes) {
      state.mastery[node.id] = mastered(node.id, now);
    }

    const queue = pickSentinelBossQueue(1, state, now);
    expect(queue).toHaveLength(SENTINEL_BOSS_SEGMENTS);
    expect(queue.map((s) => s.phase)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(queue.map((s) => s.difficulty)).toEqual([2, 2, 2, 3, 3, 3]);
    for (const slot of queue) {
      expect(NODE_BY_ID.get(slot.nodeId)?.tier).toBe(1);
    }

    // All 10 tiers produce valid 6-segment queues even on empty state
    for (const p of getAllTierSentinelProgress(createInitialState(now))) {
      const q = pickSentinelBossQueue(p.tier, createInitialState(now), now);
      expect(q).toHaveLength(SENTINEL_BOSS_SEGMENTS);
      for (const slot of q) {
        expect(NODE_BY_ID.has(slot.nodeId)).toBe(true);
      }
    }
  });

  it("computes calm anti-anxiety fluency pace bands cleanly", () => {
    expect(computeFluencyPace(10_000, 25).band).toBe("fluent");
    expect(computeFluencyPace(32_000, 25).band).toBe("steady");
    expect(computeFluencyPace(60_000, 25).band).toBe("focus");
    expect(computeFluencyPace(60_000, 25).label).toContain("No timeout");
  });

  it("falls back gracefully to activeBossNodeIds when no synthesis generator is registered and routes to registered Wave 7B generators cleanly", () => {
    const now = 200_000;
    const state = createInitialState(now);
    const queue = pickSentinelBossQueue(1, state, now);

    // Ensure clean unregistered baseline for Tier 1
    unregisterSentinelSynthesis(1);
    expect(hasSentinelSynthesisGenerator(1)).toBe(false);
    expect(getSentinelSynthesisEntry(1)).toBeNull();
    expect(listRegisteredSentinelSynthesisTiers()).not.toContain(1);

    const fallback = generateSentinelBossProblem({
      tier: 1,
      slot: queue[0]!,
      seed: 12345,
    });
    expect(fallback.source).toBe("fallback");
    expect(fallback.problem.nodeId).toBe(queue[0]!.nodeId);
    expect(fallback.synthesizedSkills.length).toBeGreaterThanOrEqual(3);
    expect(fallback.synthesizedSkills.map((s) => s.nodeId)).toEqual(
      getTierSentinel(1).activeBossNodeIds,
    );

    // Register a Wave-7B-compatible synthesis generator for Tier 1
    try {
      registerSentinelSynthesis({
        tier: 1,
        slug: "tier1-arithmetic-sentinel-mock",
        synthesizedNodeIds: ["order-of-ops", "factors-multiples", "integers-negatives"],
        targetSeconds: 36,
        createGenerator: (tools) => (rng, difficulty) => {
          const level = difficulty ?? 2;
          const a = tools.randInt(rng, 2, 6);
          const ans = String(a * level);
          return tools.attachMentor(
            `sentinel-t1-mock-d${level}`,
            {
              prompt: `Evaluate the synthesis expression $${a} \\times ${level}$.`,
              answer: ans,
              acceptableAnswers: [ans],
              choices: tools.makeChoices(rng, ans, [String(a + level), String(a * level + 1), String(a * level - 1)]),
              hint: "Multiply cleanly.",
              steps: [`Compute $${a} \\times ${level} = ${ans}$.`],
              formatConstraint: "evaluated-integer",
            },
            [
              {
                id: "added-instead",
                answer: String(a + level),
                diagnosis: "Multiply the factors instead of adding them.",
              },
            ],
          );
        },
      });

      expect(hasSentinelSynthesisGenerator(1)).toBe(true);
      expect(listRegisteredSentinelSynthesisTiers()).toContain(1);
      expect(getSentinelSynthesizedSkills(1).map((s) => s.nodeId)).toEqual([
        "order-of-ops",
        "factors-multiples",
        "integers-negatives",
      ]);

      // Phases I, II, III map to synthesis difficulties 1, 2, 3 cleanly
      const p1 = generateSentinelBossProblem({ tier: 1, slot: queue[0]!, seed: 42 });
      const p2 = generateSentinelBossProblem({ tier: 1, slot: queue[2]!, seed: 42 });
      const p3 = generateSentinelBossProblem({ tier: 1, slot: queue[4]!, seed: 42 });

      expect(p1.source).toBe("synthesis");
      expect(p1.problem.difficulty).toBe(1);
      expect(p1.problem.patternId).toBe("sentinel-t1-mock-d1");
      expect(p1.problem.targetSeconds).toBe(36);
      expect(p1.problem.id).toMatch(/^sentinel-t1-s1-/);
      expect(NODE_BY_ID.has(p1.problem.nodeId)).toBe(true);

      expect(p2.problem.difficulty).toBe(2);
      expect(p2.problem.patternId).toBe("sentinel-t1-mock-d2");
      expect(p3.problem.difficulty).toBe(3);
      expect(p3.problem.patternId).toBe("sentinel-t1-mock-d3");
    } finally {
      unregisterSentinelSynthesis(1);
    }

    expect(hasSentinelSynthesisGenerator(1)).toBe(false);
    const restored = generateSentinelBossProblem({ tier: 1, slot: queue[0]!, seed: 12345 });
    expect(restored.source).toBe("fallback");
  });
});
