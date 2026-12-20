import { describe, expect, it } from "vitest";
import { createInitialState } from "./mastery";
import {
  computePrerequisiteMasteryHealth,
  summarizeRecurringMisconceptions,
} from "./misconceptionSummary";
import type { NodeMastery } from "./types";

function mastered(
  nodeId: string,
  overrides: Partial<NodeMastery> = {},
): NodeMastery {
  const now = 1_700_000_000_000;
  return {
    nodeId,
    status: "mastered",
    masteryScore: 100,
    stabilityDays: 10,
    reps: 4,
    lapses: 0,
    lastReviewedAt: now - 86_400_000,
    dueAt: now + 9 * 86_400_000,
    avgResponseMs: 5500,
    updatedAt: now,
    everMastered: true,
    ...overrides,
  };
}

describe("summarizeRecurringMisconceptions", () => {
  it("groups mistakeHistory by (nodeId, patternId), skips repaired patterns, and attaches repair + lab links", () => {
    const state = createInitialState(1000);
    state.mistakeHistory = [
      {
        nodeId: "two-step-equations",
        patternId: "sign-flip",
        diagnosis: "Watch the sign when adding $7$ to both sides.",
        count: 2,
        repaired: 0,
        lastSeenAt: 2000,
      },
      // Duplicate entry with same (nodeId, patternId) should aggregate cleanly
      {
        nodeId: "two-step-equations",
        patternId: "sign-flip",
        diagnosis: "Add $7$ to both sides before dividing by $3$.",
        count: 2,
        repaired: 1,
        lastSeenAt: 3000,
      },
      // Fully repaired pattern should be omitted from open items but counted in totalRepairedCount
      {
        nodeId: "slope-intercept",
        patternId: "inverted-rise-run",
        diagnosis: "Slope is rise over run, not run over rise.",
        count: 2,
        repaired: 2,
        lastSeenAt: 2500,
      },
      // Non-lab node with 1 open slip
      {
        nodeId: "place-value",
        patternId: "tens-hundreds-swap",
        diagnosis: "Count place values from right to left.",
        count: 1,
        repaired: 0,
        lastSeenAt: 4000,
      },
    ];

    const summary = summarizeRecurringMisconceptions(state, 4);
    expect(summary.totalOpenCount).toBe(4);
    expect(summary.totalPatternsOpen).toBe(2);
    expect(summary.totalRepairedCount).toBe(3);
    expect(summary.items).toHaveLength(2);

    // Highest open count first: two-step-equations sign-flip (3 open)
    expect(summary.items[0]).toMatchObject({
      nodeId: "two-step-equations",
      patternId: "sign-flip",
      totalCount: 4,
      repairedCount: 1,
      openCount: 3,
      diagnosis: "Add $7$ to both sides before dividing by $3$.",
      hasLab: true,
      labHref: "/labs?lab=two-step-equations",
      repairHref: "/session/two-step-equations",
    });

    // Second: place-value (Wave 7A Concept Lab)
    expect(summary.items[1]).toMatchObject({
      nodeId: "place-value",
      patternId: "tens-hundreds-swap",
      openCount: 1,
      hasLab: true,
      labHref: "/labs?lab=place-value",
      repairHref: "/session/place-value",
    });
  });

  it("returns empty items when mistakeHistory is empty or fully repaired", () => {
    const empty = createInitialState(1000);
    const res = summarizeRecurringMisconceptions(empty);
    expect(res.items).toEqual([]);
    expect(res.totalOpenCount).toBe(0);
    expect(res.totalPatternsOpen).toBe(0);
  });
});

describe("computePrerequisiteMasteryHealth", () => {
  it("reports Foundations Ready on a clean Day-0 state", () => {
    const state = createInitialState(1_700_000_000_000);
    const health = computePrerequisiteMasteryHealth(state, 1_700_000_000_000);
    expect(health.status).toBe("starting");
    expect(health.healthPct).toBe(0);
    expect(health.totalPrereqs).toBe(5);
    expect(health.weakestPrereq?.nodeId).toBe("place-value");
  });

  it("detects strong vs decaying prerequisites and flags the weakest link for refresh", () => {
    const now = 1_700_000_000_000;
    const state = createInitialState(now);
    state.mastery = {
      "place-value": mastered("place-value", {
        stabilityDays: 20,
        lastReviewedAt: now - 86_400_000,
      }),
      "multi-digit-ops": mastered("multi-digit-ops", {
        stabilityDays: 1,
        lastReviewedAt: now - 14 * 86_400_000,
        needsRepair: true,
      }),
      "order-of-ops": {
        ...mastered("order-of-ops"),
        status: "learning",
        masteryScore: 40,
      },
    };

    const health = computePrerequisiteMasteryHealth(state, now);
    expect(health.strongCount).toBe(1);
    expect(health.decayingCount).toBe(1);
    expect(health.gapCount).toBe(0);
    expect(health.healthPct).toBe(50);
    expect(health.status).toBe("needs-refresh");
    expect(health.weakestPrereq?.nodeId).toBe("multi-digit-ops");
    expect(health.weakestPrereq?.href).toBe("/session/multi-digit-ops?mode=review");
  });

  it("reports Solid (100%) when all active prerequisites have strong retention", () => {
    const now = 1_700_000_000_000;
    const state = createInitialState(now);
    state.mastery = {
      "place-value": mastered("place-value", { stabilityDays: 30, lastReviewedAt: now - 86_400_000 }),
      "multi-digit-ops": mastered("multi-digit-ops", { stabilityDays: 30, lastReviewedAt: now - 86_400_000 }),
    };

    const health = computePrerequisiteMasteryHealth(state, now);
    expect(health.status).toBe("strong");
    expect(health.healthPct).toBe(100);
    expect(health.decayingCount).toBe(0);
    expect(health.gapCount).toBe(0);
    expect(health.weakestPrereq).toBeNull();
  });
});
