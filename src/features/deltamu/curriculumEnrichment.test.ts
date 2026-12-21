import katex from "katex";
import { describe, expect, it } from "vitest";
import { splitMath } from "../stem/desk/mathText";
import { checkMathAnswer } from "./answerCheck";
import { CURRICULUM_ENRICHMENT } from "./curriculumEnrichment.generated";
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

  it("never includes self-links or invalid node IDs across all 90 nodes", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(90);
    expect(Object.keys(CURRICULUM_ENRICHMENT)).toHaveLength(90);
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

  it("provides 100% curated Wave 1 + Wave 3 fill coverage (including definite-integrals) with zero KaTeX errors", () => {
    for (const node of KNOWLEDGE_GRAPH) {
      const entry = CURRICULUM_ENRICHMENT[node.id];
      expect(entry, node.id).toBeDefined();
      expect(entry?.knowledgePoints, node.id).toHaveLength(3);

      const seenTargets = new Set<string>();
      for (const link of entry?.encompassing ?? []) {
        expect(seenTargets.has(link.targetNodeId), `duplicate encompassing on ${node.id}: ${link.targetNodeId}`).toBe(false);
        seenTargets.add(link.targetNodeId);
      }

      for (const kp of entry?.knowledgePoints ?? []) {
        const texts = [
          kp.intuition,
          kp.workedExample.title,
          kp.workedExample.prompt,
          ...kp.workedExample.steps,
          kp.workedExample.revealPrompt ?? "",
          kp.commonTrap?.wrongMove ?? "",
          kp.commonTrap?.whyItFails ?? "",
          kp.commonTrap?.fix ?? "",
          kp.quickCheck?.prompt ?? "",
          kp.quickCheck?.hint ?? "",
        ].filter(Boolean);
        for (const text of texts) {
          for (const part of splitMath(text)) {
            if (part.kind === "text") {
              const withoutCurrency = part.value.replace(/\$\d[\d,]*(?:\.\d+)?/g, "");
              expect(withoutCurrency, `${node.id} kp${kp.kp}: ${text}`).not.toContain("$");
            } else {
              const html = katex.renderToString(part.latex, { throwOnError: false, displayMode: part.display });
              expect(html, `${node.id} kp${kp.kp}: ${part.latex}`).not.toContain("katex-error");
            }
          }
        }
      }
    }

    const defInt = CURRICULUM_ENRICHMENT["definite-integrals"];
    expect(defInt?.encompassing?.length).toBeGreaterThanOrEqual(4);
    expect(defInt?.knowledgePoints?.[0].title).toBe("Antiderivative from Zero");
  });

  it("provides 100% commonTrap and self-grading quickCheck coverage across all 90 nodes (270/270 KPs)", () => {
    let totalKps = 0;
    for (const node of KNOWLEDGE_GRAPH) {
      const kps = getKnowledgePoints(node.id);
      expect(kps, node.id).toHaveLength(3);
      for (const kp of kps ?? []) {
        totalKps += 1;
        expect(kp.commonTrap?.title?.trim(), node.id + " kp" + kp.kp + " commonTrap.title").toBeTruthy();
        expect(kp.commonTrap?.wrongMove?.trim(), node.id + " kp" + kp.kp + " commonTrap.wrongMove").toBeTruthy();
        expect(kp.commonTrap?.whyItFails?.trim(), node.id + " kp" + kp.kp + " commonTrap.whyItFails").toBeTruthy();
        expect(kp.commonTrap?.fix?.trim(), node.id + " kp" + kp.kp + " commonTrap.fix").toBeTruthy();
        expect(kp.quickCheck?.prompt?.trim(), node.id + " kp" + kp.kp + " quickCheck.prompt").toBeTruthy();
        expect(kp.quickCheck?.answer?.trim(), node.id + " kp" + kp.kp + " quickCheck.answer").toBeTruthy();
        expect(
          checkMathAnswer(kp.quickCheck!.answer, kp.quickCheck!.answer),
          node.id + " kp" + kp.kp + ' quickCheck answer "' + kp.quickCheck!.answer + '" self-grades',
        ).toBe(true);
      }
    }
    expect(totalKps).toBe(270);
  });
});
