import type { KnowledgePoint } from "./lessonStages";
import { MASTERY_THRESHOLD } from "./mastery";

/** Minimum consecutive clean unassisted solves required to pass each Knowledge Point. */
export const MIN_CLEAN_SOLVES_PER_KP = 2;

export interface KpGateState {
  activeKp: KnowledgePoint;
  /** Consecutive clean unassisted solves in `activeKp` (resets to 0 on miss). */
  cleanStreakInKp: number;
  /** Total misses recorded in `activeKp`. */
  missesInKp: number;
  /** True after a miss inside `activeKp` until the learner recovers with clean unassisted solves. */
  needsRecovery: boolean;
}

export interface KpAttemptResult {
  nextGate: KpGateState;
  targetMasteryScore: number;
  advancedKp: boolean;
  completedLesson: boolean;
}

/** Soft mastery score boundary for the start of each KP (aligned with `lessonStages.ts`). */
export function kpFloorScore(kp: KnowledgePoint): number {
  if (kp === 1) return 0;
  if (kp === 2) return 35;
  return 75;
}

/** Midpoint score after 1 clean unassisted solve inside a KP (before crossing boundary). */
function kpMidpointScore(kp: KnowledgePoint): number {
  if (kp === 1) return 18;
  if (kp === 2) return 55;
  return 88;
}

/** Initialize adaptive KP gate from persisted `masteryScore` so resuming mid-lesson is seamless. */
export function createKpGateState(initialMasteryScore = 0): KpGateState {
  const score = Math.max(0, Math.min(MASTERY_THRESHOLD, initialMasteryScore));
  if (score >= 75) {
    return {
      activeKp: 3,
      cleanStreakInKp: score >= 88 && score < MASTERY_THRESHOLD ? 1 : 0,
      missesInKp: 0,
      needsRecovery: false,
    };
  }
  if (score >= 35) {
    return {
      activeKp: 2,
      cleanStreakInKp: score >= 55 ? 1 : 0,
      missesInKp: 0,
      needsRecovery: false,
    };
  }
  return {
    activeKp: 1,
    cleanStreakInKp: score >= 18 ? 1 : 0,
    missesInKp: 0,
    needsRecovery: false,
  };
}

/** Compute canonical mastery score (0..100) for a given KP gate state. */
export function masteryScoreForKpGate(gate: KpGateState, completed = false): number {
  if (completed) return MASTERY_THRESHOLD;
  if (gate.cleanStreakInKp >= 1) return kpMidpointScore(gate.activeKp);
  return kpFloorScore(gate.activeKp);
}

/**
 * Advance the adaptive per-KP mastery gate after one lesson attempt:
 * - Clean unassisted solves increment `cleanStreakInKp`; reaching 2 advances KP 1 -> 2 -> 3 -> Mastered.
 * - Assisted solves never increment `cleanStreakInKp` or cross a KP boundary.
 * - Misses reset `cleanStreakInKp` to 0 and mark `needsRecovery`, requiring 2 consecutive clean
 *   unassisted solves to lock in recovery, while never dropping below the KP's soft floor (0/35/75).
 */
export function recordKpAttempt(
  gate: KpGateState,
  input: {
    correct: boolean;
    assisted: boolean;
    currentScore: number;
  },
): KpAttemptResult {
  if (input.correct && !input.assisted) {
    const nextStreak = gate.cleanStreakInKp + 1;
    if (nextStreak >= MIN_CLEAN_SOLVES_PER_KP) {
      if (gate.activeKp === 1) {
        const nextGate: KpGateState = {
          activeKp: 2,
          cleanStreakInKp: 0,
          missesInKp: 0,
          needsRecovery: false,
        };
        return {
          nextGate,
          targetMasteryScore: 35,
          advancedKp: true,
          completedLesson: false,
        };
      }
      if (gate.activeKp === 2) {
        const nextGate: KpGateState = {
          activeKp: 3,
          cleanStreakInKp: 0,
          missesInKp: 0,
          needsRecovery: false,
        };
        return {
          nextGate,
          targetMasteryScore: 75,
          advancedKp: true,
          completedLesson: false,
        };
      }
      const nextGate: KpGateState = {
        activeKp: 3,
        cleanStreakInKp: MIN_CLEAN_SOLVES_PER_KP,
        missesInKp: gate.missesInKp,
        needsRecovery: false,
      };
      return {
        nextGate,
        targetMasteryScore: MASTERY_THRESHOLD,
        advancedKp: true,
        completedLesson: true,
      };
    }

    const nextGate: KpGateState = {
      ...gate,
      cleanStreakInKp: nextStreak,
    };
    return {
      nextGate,
      targetMasteryScore: masteryScoreForKpGate(nextGate),
      advancedKp: false,
      completedLesson: false,
    };
  }

  if (input.correct && input.assisted) {
    // Guided walkthrough never earns clean KP credit or crosses a boundary.
    const cap = gate.activeKp === 1 ? 34 : gate.activeKp === 2 ? 74 : MASTERY_THRESHOLD - 1;
    return {
      nextGate: gate,
      targetMasteryScore: Math.min(cap, Math.max(kpFloorScore(gate.activeKp), input.currentScore)),
      advancedKp: false,
      completedLesson: false,
    };
  }

  // Miss: reset clean streak inside this KP and require clean unassisted recovery
  const nextGate: KpGateState = {
    activeKp: gate.activeKp,
    cleanStreakInKp: 0,
    missesInKp: gate.missesInKp + 1,
    needsRecovery: true,
  };
  return {
    nextGate,
    targetMasteryScore: kpFloorScore(gate.activeKp),
    advancedKp: false,
    completedLesson: false,
  };
}

/** Calm academic readout for the drill header pill. */
export function kpGateStatusLabel(gate: KpGateState): string {
  if (gate.needsRecovery) {
    return `Point ${gate.activeKp} of 3 · Recovery ${gate.cleanStreakInKp}/${MIN_CLEAN_SOLVES_PER_KP}`;
  }
  return `Point ${gate.activeKp} of 3 · ${gate.cleanStreakInKp}/${MIN_CLEAN_SOLVES_PER_KP} clean`;
}

/**
 * Policy for automatically weaving our 82 Reverse-Transfer Hubs into:
 * 1. Lesson KP 3 mastery-sealing checks (`activeKp === 3 && cleanStreakInKp >= 1`), and
 * 2. Mastered Spaced Reviews (both single-node rep 3 and every 2nd interleaved rep),
 * without requiring manual `?transfer=1` links and without interfering with lapse repairs or quizzes.
 */
export function shouldAutoWeaveTransfer(input: {
  mode: "lesson" | "review" | "quiz" | "slips";
  isInterleaved: boolean;
  explicitTransfer: boolean;
  explicitBridge: boolean;
  hasTransfer: boolean;
  pinnedPatternId: string | null;
  kpGate?: KpGateState;
  questionIndex: number;
  sessionCorrect: number;
  isMasteredNode: boolean;
  needsRepair: boolean;
}): boolean {
  if (!input.hasTransfer || input.explicitBridge || input.explicitTransfer) return false;
  if (input.pinnedPatternId) return false;
  if (input.mode === "quiz" || input.mode === "slips") return false;

  if (input.mode === "lesson") {
    return Boolean(
      input.kpGate &&
        input.kpGate.activeKp === 3 &&
        input.kpGate.cleanStreakInKp >= MIN_CLEAN_SOLVES_PER_KP - 1,
    );
  }

  // Spaced Review: weave into mastered, non-repair items
  if (input.mode === "review" && input.isMasteredNode && !input.needsRepair) {
    if (input.isInterleaved) {
      return input.questionIndex % 2 === 1;
    }
    return input.sessionCorrect >= 2 || input.questionIndex % 3 === 2;
  }

  return false;
}
