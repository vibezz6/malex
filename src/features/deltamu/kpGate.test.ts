import { describe, expect, it } from "vitest";
import {
  createKpGateState,
  kpGateStatusLabel,
  MIN_CLEAN_SOLVES_PER_KP,
  recordKpAttempt,
  shouldAutoWeaveTransfer,
} from "./kpGate";
import { createInitialState, MASTERY_THRESHOLD, recordAttempt } from "./mastery";

describe("kpGate — True Adaptive Per-KP Mastery Gating", () => {
  it("requires at least 2 consecutive clean unassisted solves per KP (6 total) to seal mastery", () => {
    let gate = createKpGateState(0);
    let score = 0;

    // KP 1: solve 1 -> stays in KP 1 (18%)
    let r = recordKpAttempt(gate, { correct: true, assisted: false, currentScore: score });
    expect(r.advancedKp).toBe(false);
    expect(r.nextGate.activeKp).toBe(1);
    expect(r.nextGate.cleanStreakInKp).toBe(1);
    expect(r.targetMasteryScore).toBe(18);
    gate = r.nextGate;
    score = r.targetMasteryScore;

    // KP 1: solve 2 -> advances cleanly to KP 2 (35%)
    r = recordKpAttempt(gate, { correct: true, assisted: false, currentScore: score });
    expect(r.advancedKp).toBe(true);
    expect(r.completedLesson).toBe(false);
    expect(r.nextGate.activeKp).toBe(2);
    expect(r.nextGate.cleanStreakInKp).toBe(0);
    expect(r.targetMasteryScore).toBe(35);
    gate = r.nextGate;
    score = r.targetMasteryScore;

    // KP 2: solve 1 -> 55%, solve 2 -> 75% (KP 3)
    r = recordKpAttempt(gate, { correct: true, assisted: false, currentScore: score });
    expect(r.nextGate.activeKp).toBe(2);
    expect(r.targetMasteryScore).toBe(55);
    gate = r.nextGate;
    score = r.targetMasteryScore;

    r = recordKpAttempt(gate, { correct: true, assisted: false, currentScore: score });
    expect(r.advancedKp).toBe(true);
    expect(r.nextGate.activeKp).toBe(3);
    expect(r.targetMasteryScore).toBe(75);
    gate = r.nextGate;
    score = r.targetMasteryScore;

    // KP 3: solve 1 -> 88%, solve 2 -> 100% mastered
    r = recordKpAttempt(gate, { correct: true, assisted: false, currentScore: score });
    expect(r.completedLesson).toBe(false);
    expect(r.targetMasteryScore).toBe(88);
    gate = r.nextGate;
    score = r.targetMasteryScore;

    r = recordKpAttempt(gate, { correct: true, assisted: false, currentScore: score });
    expect(r.completedLesson).toBe(true);
    expect(r.targetMasteryScore).toBe(MASTERY_THRESHOLD);
  });

  it("resets clean streak on miss, protects KP soft floor, and requires 2 clean solves to recover", () => {
    let gate = createKpGateState(35); // KP 2
    let r = recordKpAttempt(gate, { correct: true, assisted: false, currentScore: 35 });
    expect(r.targetMasteryScore).toBe(55);
    gate = r.nextGate;

    // Miss on solve 2 of KP 2 -> resets streak to 0, marks recovery, keeps floor at 35
    r = recordKpAttempt(gate, { correct: false, assisted: false, currentScore: 55 });
    expect(r.nextGate.activeKp).toBe(2);
    expect(r.nextGate.cleanStreakInKp).toBe(0);
    expect(r.nextGate.needsRecovery).toBe(true);
    expect(r.targetMasteryScore).toBe(35);
    expect(kpGateStatusLabel(r.nextGate)).toBe(`Point 2 of 3 · Recovery 0/${MIN_CLEAN_SOLVES_PER_KP}`);
    gate = r.nextGate;

    // 1 clean recovery solve is not enough yet -> stays in KP 2 at 55%
    r = recordKpAttempt(gate, { correct: true, assisted: false, currentScore: 35 });
    expect(r.advancedKp).toBe(false);
    expect(r.nextGate.cleanStreakInKp).toBe(1);
    expect(r.nextGate.needsRecovery).toBe(true);
    expect(r.targetMasteryScore).toBe(55);
    gate = r.nextGate;

    // 2nd consecutive clean solve recovers & advances cleanly to KP 3
    r = recordKpAttempt(gate, { correct: true, assisted: false, currentScore: 55 });
    expect(r.advancedKp).toBe(true);
    expect(r.nextGate.activeKp).toBe(3);
    expect(r.nextGate.needsRecovery).toBe(false);
    expect(r.targetMasteryScore).toBe(75);
  });

  it("never advances a KP boundary or mastery on assisted solves", () => {
    const gate = createKpGateState(88); // KP 3 with 1 clean
    const r = recordKpAttempt(gate, { correct: true, assisted: true, currentScore: 88 });
    expect(r.advancedKp).toBe(false);
    expect(r.completedLesson).toBe(false);
    expect(r.nextGate.cleanStreakInKp).toBe(1);
    expect(r.targetMasteryScore).toBe(88);
  });

  it("integrates cleanly with recordAttempt via nextMasteryScoreOverride without losing FIRe credit", () => {
    const now = 50_000_000;
    let state = createInitialState(now);
    state.mastery["place-value"] = {
      nodeId: "place-value",
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 4,
      reps: 6,
      lapses: 0,
      lastReviewedAt: now - 3 * 86_400_000,
      dueAt: now,
      avgResponseMs: 9000,
      updatedAt: now - 3 * 86_400_000,
    };

    let gate = createKpGateState(0);
    for (let i = 0; i < 6; i += 1) {
      const currentScore = state.mastery["multi-digit-ops"]?.masteryScore ?? 0;
      const kp = recordKpAttempt(gate, { correct: true, assisted: false, currentScore });
      const out = recordAttempt(state, "multi-digit-ops", {
        correct: true,
        responseMs: 8000,
        kind: "lesson",
        now: now + i * 5000,
        nextMasteryScoreOverride: kp.targetMasteryScore,
      });
      gate = kp.nextGate;
      state = out.state;
      if (i < 5) {
        expect(out.newlyMastered).toBe(false);
      } else {
        expect(out.newlyMastered).toBe(true);
        expect(out.updatedNode.masteryScore).toBe(100);
        expect(out.fireCreditedNodeIds).toContain("place-value");
      }
    }
  });
});

describe("shouldAutoWeaveTransfer — Auto-Woven Reverse-Transfer Policy", () => {
  it("weaves Reverse-Transfer on the KP 3 mastery-sealing check (after 1st clean KP 3 solve)", () => {
    expect(
      shouldAutoWeaveTransfer({
        mode: "lesson",
        isInterleaved: false,
        explicitTransfer: false,
        explicitBridge: false,
        hasTransfer: true,
        pinnedPatternId: null,
        kpGate: { activeKp: 3, cleanStreakInKp: 0, missesInKp: 0, needsRecovery: false },
        questionIndex: 4,
        sessionCorrect: 4,
        isMasteredNode: false,
        needsRepair: false,
      }),
    ).toBe(false);

    expect(
      shouldAutoWeaveTransfer({
        mode: "lesson",
        isInterleaved: false,
        explicitTransfer: false,
        explicitBridge: false,
        hasTransfer: true,
        pinnedPatternId: null,
        kpGate: { activeKp: 3, cleanStreakInKp: 1, missesInKp: 0, needsRecovery: false },
        questionIndex: 5,
        sessionCorrect: 5,
        isMasteredNode: false,
        needsRepair: false,
      }),
    ).toBe(true);
  });

  it("weaves Reverse-Transfer into mastered single-node and interleaved Spaced Reviews, never on lapse repair or quizzes", () => {
    // Single-node review rep 3
    expect(
      shouldAutoWeaveTransfer({
        mode: "review",
        isInterleaved: false,
        explicitTransfer: false,
        explicitBridge: false,
        hasTransfer: true,
        pinnedPatternId: null,
        questionIndex: 2,
        sessionCorrect: 2,
        isMasteredNode: true,
        needsRepair: false,
      }),
    ).toBe(true);

    // Mastered node needing repair gets procedural refresh first
    expect(
      shouldAutoWeaveTransfer({
        mode: "review",
        isInterleaved: false,
        explicitTransfer: false,
        explicitBridge: false,
        hasTransfer: true,
        pinnedPatternId: null,
        questionIndex: 2,
        sessionCorrect: 2,
        isMasteredNode: true,
        needsRepair: true,
      }),
    ).toBe(false);

    // Interleaved review weaves every 2nd mastered item
    expect(
      shouldAutoWeaveTransfer({
        mode: "review",
        isInterleaved: true,
        explicitTransfer: false,
        explicitBridge: false,
        hasTransfer: true,
        pinnedPatternId: null,
        questionIndex: 1,
        sessionCorrect: 1,
        isMasteredNode: true,
        needsRepair: false,
      }),
    ).toBe(true);

    // Quizzes stay pure closed-book standard checks
    expect(
      shouldAutoWeaveTransfer({
        mode: "quiz",
        isInterleaved: false,
        explicitTransfer: false,
        explicitBridge: false,
        hasTransfer: true,
        pinnedPatternId: null,
        questionIndex: 1,
        sessionCorrect: 1,
        isMasteredNode: true,
        needsRepair: false,
      }),
    ).toBe(false);
  });
});
