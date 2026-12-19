import type { FluencyBand } from "./types";

export type FlowMultiplier = 1 | 1.25 | 1.5 | 2;

export interface FlowComboState {
  streak: number;
  multiplier: FlowMultiplier;
  /** True at streak >= 4: absorbs the next miss by halving streak instead of resetting to 0. */
  shieldActive: boolean;
  /** True on the immediate attempt where Flow Shield absorbed a miss. */
  shieldAbsorbed: boolean;
  maxStreak: number;
}

export const INITIAL_FLOW_COMBO: FlowComboState = {
  streak: 0,
  multiplier: 1,
  shieldActive: false,
  shieldAbsorbed: false,
  maxStreak: 0,
};

export function multiplierForStreak(streak: number): FlowMultiplier {
  if (streak >= 6) return 2;
  if (streak >= 4) return 1.5;
  if (streak >= 2) return 1.25;
  return 1;
}

/**
 * Pure state machine for in-session Flow Combo & Flow Shield.
 * - Unassisted fast/steady solves escalate streak and multiplier.
 * - Assisted or slow correct solves preserve current streak without escalating.
 * - Misses while Flow Shield is active (streak >= 4) halve streak instead of shattering to 0.
 */
export function advanceFlowCombo(
  prev: FlowComboState,
  input: {
    correct: boolean;
    assisted?: boolean;
    fluency: FluencyBand;
  },
): FlowComboState {
  if (input.correct) {
    const qualifies = !input.assisted && (input.fluency === "fast" || input.fluency === "steady");
    const nextStreak = qualifies ? prev.streak + 1 : prev.streak;
    return {
      streak: nextStreak,
      multiplier: multiplierForStreak(nextStreak),
      shieldActive: nextStreak >= 4,
      shieldAbsorbed: false,
      maxStreak: Math.max(prev.maxStreak, nextStreak),
    };
  }

  if (prev.shieldActive && prev.streak >= 4) {
    const cushioned = Math.floor(prev.streak / 2);
    return {
      streak: cushioned,
      multiplier: multiplierForStreak(cushioned),
      shieldActive: cushioned >= 4,
      shieldAbsorbed: true,
      maxStreak: prev.maxStreak,
    };
  }

  return {
    streak: 0,
    multiplier: 1,
    shieldActive: false,
    shieldAbsorbed: false,
    maxStreak: prev.maxStreak,
  };
}

/**
 * Calibrated Flow XP bonus on top of base problem XP.
 * Capped conservatively so fluency feels rewarding without distorting XP economy.
 */
export function computeFlowBonusXp(baseXp: number, multiplier: FlowMultiplier): number {
  if (multiplier <= 1 || baseXp <= 0) return 0;
  return Math.min(4, Math.max(1, Math.round(baseXp * (multiplier - 1))));
}
