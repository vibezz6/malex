import { describe, expect, it } from "vitest";
import {
  getEncompassingLinks,
  getKnowledgePoints,
  getTransitiveEncompassing,
} from "./curriculumEnrichment";
import { KNOWLEDGE_GRAPH } from "./graph";
import { applyFireCredit, computeFireLeverage, createInitialState, recordAttempt } from "./mastery";

describe("curriculumEnrichment (Weighted Transitive FIRe + 3-KP Micro-Lessons)", () => {
  it("walks transitive encompassing ancestors beyond hop depth 2", () => {
    const chain = getTransitiveEncompassing("definite-integrals");
    expect(chain.length).toBeGreaterThan(2);
    const maxDepth = Math.max(...chain.map((e) => e.minDepth));
    expect(maxDepth).toBeGreaterThanOrEqual(3);
    for (const entry of chain) {
      expect(entry.weight).toBeGreaterThanOrEqual(0.08);
      expect(entry.weight).toBeLessThanOrEqual(1);
    }
  });

  it("never includes self-links or invalid node IDs across all 63 nodes", () => {
    const validIds = new Set(KNOWLEDGE_GRAPH.map((n) => n.id));
    for (const node of KNOWLEDGE_GRAPH) {
      const links = getEncompassingLinks(node.id);
      for (const link of links) {
        expect(validIds.has(link.targetNodeId)).toBe(true);
        expect(link.targetNodeId).not.toBe(node.id);
        expect(link.weight).toBeGreaterThanOrEqual(0.08);
        expect(link.weight).toBeLessThanOrEqual(1);
      }
    }
  });

  it("provides 3 progressive Knowledge Points for every curriculum node", () => {
    for (const node of KNOWLEDGE_GRAPH) {
      const kps = getKnowledgePoints(node.id);
      expect(kps).not.toBeNull();
      expect(kps?.map((k) => k.kp)).toEqual([1, 2, 3]);
      expect(kps?.map((k) => k.label)).toEqual(["Warm-up", "Core", "Mastery"]);
      expect(kps?.[0].workedExample.revealPrompt).toBeTruthy();
    }
  });

  it("scores higher FIRe leverage for downstream nodes covering due ancestors", () => {
    const now = 100_000_000;
    const state = createInitialState(now);
    const oldTime = now - 10 * 86_400_000;

    for (const id of ["place-value", "multi-digit-ops", "order-of-ops"]) {
      state.mastery[id] = {
        nodeId: id,
        status: "mastered",
        masteryScore: 100,
        stabilityDays: 4,
        reps: 4,
        lapses: 0,
        lastReviewedAt: oldTime,
        dueAt: now - 86_400_000,
        avgResponseMs: 10_000,
        updatedAt: oldTime,
      };
    }

    const rootLev = computeFireLeverage(state, "place-value", now);
    const downstreamLev = computeFireLeverage(state, "order-of-ops", now);
    expect(downstreamLev.score).toBeGreaterThan(rootLev.score);
    expect(downstreamLev.dueAncestorsCovered).toContain("place-value");
    expect(downstreamLev.dueAncestorsCovered).toContain("multi-digit-ops");

    const fire = applyFireCredit(state.mastery, "order-of-ops", now);
    expect(fire.fireDetails.length).toBeGreaterThanOrEqual(2);
    expect(fire.fireDetails.every((d) => d.deltaDays > 0 && d.savedReviewMinutes > 0)).toBe(true);
  });

  it("protects KP soft floor during lesson drills and awards Fresh Twin reclaim bonus", () => {
    const now = 50_000_000;
    let state = createInitialState(now);
    state.mastery["place-value"] = {
      nodeId: "place-value",
      status: "learning",
      masteryScore: 75,
      stabilityDays: 1,
      reps: 3,
      lapses: 0,
      lastReviewedAt: now - 10_000,
      dueAt: now + 86_400_000,
      avgResponseMs: 8000,
      updatedAt: now - 10_000,
    };

    const miss = recordAttempt(state, "place-value", {
      correct: false,
      responseMs: 9000,
      kind: "lesson",
      softFloor: true,
      now,
    });
    expect(miss.updatedNode.masteryScore).toBe(75);
    state = miss.state;

    const reclaim = recordAttempt(state, "place-value", {
      correct: true,
      responseMs: 8000,
      kind: "lesson",
      reclaimBonus: true,
      now: now + 5000,
    });
    expect(reclaim.reclaimed).toBe(true);
    // 4 base + 1 fast + 15 mastery + 4 reclaim = 24
    expect(reclaim.xpEarned).toBe(24);
  });
});
