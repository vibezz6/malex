import { checkMathAnswer } from "../answerCheck";
import {
  advanceFlowCombo,
  computeFlowBonusXp,
  type FlowComboState,
} from "../flowCombo";
import { getNode } from "../graph";
import { recordKpAttempt, type KpGateState } from "../kpGate";
import { MASTERY_THRESHOLD, recordAttempt } from "../mastery";
import {
  detectFormatOnlyMismatch,
  diagnoseMistake,
} from "../mistakeDiagnosis";
import { shouldTriggerPrereqRescue, type PrereqRescueTarget } from "../prereqRescue";
import {
  awardSentinelCrest,
  SENTINEL_BOSS_SEGMENTS,
  SENTINEL_PASS_THRESHOLD,
} from "../sentinels";
import {
  decrementMistakeSlip,
  recordBridgeCompletion,
  recordMistakeSlip,
  recordTransferCompletion,
} from "../storage";
import type {
  DeltaMuState,
  FireCreditDetail,
  FluencyBand,
  GeneratedProblem,
  MathTier,
  StudyEvent,
} from "../types";

export type SessionMode = "lesson" | "review" | "quiz" | "slips";

export interface FeedbackState {
  correct: boolean;
  fluency: FluencyBand;
  xpEarned: number;
  masteryDelta: number;
  responseSec: number;
  userAnswer: string;
  fireCredited: string[];
  assisted: boolean;
  reclaimed?: boolean;
  shieldAbsorbed?: boolean;
  rescuedTitles?: string[];
  timedOut?: boolean;
  scheduledForReview?: boolean;
}

export type SessionSoundCue =
  | { kind: "mastery" }
  | { kind: "correct"; streak: number; reclaimed: boolean }
  | { kind: "miss"; shieldAbsorbed: boolean };

export const PACE_LABELS: Record<FluencyBand, string> = {
  fast: "Fast pace",
  steady: "Steady pace",
  slow: "Slow pace",
};

/** Merge incremental FIRe credit updates across a multi-question sitting without losing earlier baselines. */
export function mergeFireDetails(
  prev: FireCreditDetail[],
  incoming: FireCreditDetail[],
): FireCreditDetail[] {
  if (incoming.length === 0) return prev;
  const map = new Map(prev.map((d) => [d.nodeId, d]));
  for (const d of incoming) {
    const existing = map.get(d.nodeId);
    if (!existing) {
      map.set(d.nodeId, d);
    } else {
      map.set(d.nodeId, {
        ...d,
        stabilityBefore: existing.stabilityBefore,
        deltaDays: Number((d.stabilityAfter - existing.stabilityBefore).toFixed(1)),
        wasDueBefore: existing.wasDueBefore || d.wasDueBefore,
        clearedFromDue: existing.clearedFromDue || d.clearedFromDue,
        savedReviewMinutes: Number(
          Math.max(existing.savedReviewMinutes, d.savedReviewMinutes).toFixed(1),
        ),
      });
    }
  }
  return Array.from(map.values());
}

/** Build the calm, plain-English feedback status pill shown beside response time and XP. */
export function formatFeedbackDeltaLabel(params: {
  feedback: FeedbackState | null;
  isQuiz: boolean;
  isReview: boolean;
}): string {
  const { feedback, isQuiz, isReview } = params;
  if (feedback === null) return "";
  if (isQuiz) {
    if (feedback.correct) return `Review extended · ${PACE_LABELS[feedback.fluency]}`;
    return feedback.scheduledForReview ? "Scheduled for review" : "Reset interval";
  }
  if (isReview) {
    return feedback.correct
      ? `Review extended · ${PACE_LABELS[feedback.fluency]}`
      : "Reset interval · Try another";
  }
  if (feedback.correct && feedback.assisted) {
    return "Guided solve · Try one on your own";
  }
  if (feedback.masteryDelta > 0) {
    return `+${feedback.masteryDelta}% mastery · ${PACE_LABELS[feedback.fluency]}`;
  }
  if (feedback.correct) {
    return `100% mastered · ${PACE_LABELS[feedback.fluency]}`;
  }
  return "Let's lock this in";
}

export interface EvaluateSessionSubmissionParams {
  state: DeltaMuState;
  activeNodeId: string;
  problem: GeneratedProblem;
  rawInput: string;
  timedOut: boolean;
  formatNudgeUsed: boolean;
  responseMs: number;
  mode: SessionMode;
  isQuiz: boolean;
  isReview: boolean;
  isInterleaved: boolean;
  isSlips: boolean;
  isBoss: boolean;
  quizTier: MathTier | undefined;
  bridgeSlug: string | undefined;
  transfer: boolean;
  depthCompletionRecorded: boolean;
  guideCursor: number;
  copilotAssisted: boolean;
  flowCombo: FlowComboState;
  kpGate: KpGateState;
  pendingReclaim: boolean;
  consecutiveUnassistedMisses: number;
  sessionTotal: number;
  sessionCorrect: number;
  now?: number;
}

export type SessionSubmissionEvaluation =
  | {
      kind: "format-nudge";
      message: string;
    }
  | {
      kind: "graded";
      correct: boolean;
      assisted: boolean;
      priorScore: number;
      persisted: DeltaMuState;
      eventsToPush: StudyEvent[];
      xpEarnedTotal: number;
      crestXpAwarded: number;
      nextFlow: FlowComboState;
      nextKpGate: KpGateState | null;
      nextUnassistedMisses: number;
      rescueTarget: PrereqRescueTarget | null;
      depthCompletionRecordedNow: boolean;
      fireCreditedNodeIds: string[];
      fireDetails: FireCreditDetail[];
      fluency: FluencyBand;
      soundCues: SessionSoundCue[];
      feedback: FeedbackState;
    };

/**
 * Pure grading engine for a single session answer submission.
 * Handles 1-chance format nudges, symbolic equivalence, fluency, flow combos, KP gates,
 * FSRS+FIRe mastery updates, mistake-slip recording/clearing, Sentinel Boss crests,
 * Transfer/Bridge completion recording, and Prerequisite Rescue triggering.
 */
export function evaluateSessionSubmission(
  params: EvaluateSessionSubmissionParams,
): SessionSubmissionEvaluation {
  const {
    state,
    activeNodeId,
    problem,
    rawInput,
    timedOut,
    formatNudgeUsed,
    responseMs,
    mode,
    isQuiz,
    isReview,
    isInterleaved,
    isSlips,
    isBoss,
    quizTier,
    bridgeSlug,
    transfer,
    depthCompletionRecorded,
    guideCursor,
    copilotAssisted,
    flowCombo,
    kpGate,
    pendingReclaim,
    consecutiveUnassistedMisses,
    sessionTotal,
    sessionCorrect,
    now,
  } = params;

  // 1-chance calm format nudge on lessons & reviews: equivalent math value that only needs reformatting
  if (!isQuiz && !timedOut && !formatNudgeUsed) {
    const formatMsg = detectFormatOnlyMismatch(problem, rawInput);
    if (formatMsg) {
      return { kind: "format-nudge", message: formatMsg };
    }
  }

  const correct = timedOut
    ? false
    : checkMathAnswer(
        rawInput,
        problem.answer,
        problem.acceptableAnswers,
        problem.formatConstraint,
      );

  const priorScore = state.mastery[activeNodeId]?.masteryScore ?? 0;
  const wasMastered = state.mastery[activeNodeId]?.status === "mastered";
  const assisted = isQuiz ? false : guideCursor > 0 || copilotAssisted;
  const isSingleNodeReview = isReview && !isInterleaved;
  const estFluency: FluencyBand =
    responseMs <= Math.max(5, problem.targetSeconds) * 1000
      ? "fast"
      : responseMs <= Math.max(5, problem.targetSeconds) * 1800
        ? "steady"
        : "slow";
  const nextFlow = advanceFlowCombo(flowCombo, {
    correct,
    assisted,
    fluency: estFluency,
  });
  const baseProblemXp = isReview || isSlips ? 6 : 4;
  const flowBonusXp =
    correct && !assisted && !isQuiz
      ? computeFlowBonusXp(baseProblemXp, nextFlow.multiplier)
      : 0;
  const nextUnassistedMisses = !correct && !assisted ? consecutiveUnassistedMisses + 1 : 0;
  const kpStep =
    mode === "lesson" && !wasMastered
      ? recordKpAttempt(kpGate, { correct, assisted, currentScore: priorScore })
      : null;

  const outcome = recordAttempt(state, activeNodeId, {
    correct,
    responseMs,
    kind: isQuiz ? "quiz" : isReview || isSlips ? "review" : "lesson",
    assisted,
    reviewWeight: isSingleNodeReview ? 1 / 3 : 1,
    softFloor: mode === "lesson" && !assisted,
    reclaimBonus: pendingReclaim && correct && !assisted,
    flowBonusXp,
    confirmedWeakness: nextUnassistedMisses >= 2,
    ...(kpStep ? { nextMasteryScoreOverride: kpStep.targetMasteryScore } : {}),
    ...(now !== undefined ? { now } : {}),
  });

  const soundCues: SessionSoundCue[] = [];
  if (outcome.newlyMastered) {
    soundCues.push({ kind: "mastery" });
  } else if (correct) {
    soundCues.push({
      kind: "correct",
      streak: Math.max(1, nextFlow.streak),
      reclaimed: Boolean(outcome.reclaimed),
    });
  } else {
    soundCues.push({ kind: "miss", shieldAbsorbed: nextFlow.shieldAbsorbed });
  }

  let persisted = outcome.state;
  if (!correct && rawInput.trim()) {
    const slip = diagnoseMistake(problem, rawInput);
    if (slip) {
      persisted = recordMistakeSlip(persisted, {
        patternId: slip.patternId,
        nodeId: activeNodeId,
        diagnosis: slip.diagnosis,
        problemPatternId: problem.patternId,
      });
    }
  } else if (correct && !assisted) {
    // Any clean unassisted solve on a node with an open slip counts toward clearing it.
    persisted = decrementMistakeSlip(persisted, activeNodeId);
  }

  const nextTotal = sessionTotal + 1;
  const nextCorrect = sessionCorrect + (correct ? 1 : 0);
  let crestXpAwarded = 0;
  const eventsToPush = persisted.events[0] ? [persisted.events[0]] : [];

  if (
    isBoss &&
    quizTier &&
    nextTotal >= SENTINEL_BOSS_SEGMENTS &&
    nextCorrect >= SENTINEL_PASS_THRESHOLD
  ) {
    const crest = awardSentinelCrest(persisted, quizTier, now);
    if (crest.awarded) {
      persisted = crest.state;
      crestXpAwarded = crest.xpAwarded;
      const crestEvent = persisted.events[0];
      if (crestEvent && !eventsToPush.some((ev) => ev.id === crestEvent.id)) {
        eventsToPush.push(crestEvent);
      }
      soundCues.push({ kind: "mastery" });
    }
  }

  let depthCompletionRecordedNow = false;
  const reachedDepthGoal = isSingleNodeReview
    ? nextCorrect >= 3
    : !isQuiz &&
      !isSlips &&
      !isInterleaved &&
      outcome.updatedNode.masteryScore >= MASTERY_THRESHOLD;
  if (
    reachedDepthGoal &&
    correct &&
    Boolean(bridgeSlug || transfer) &&
    !depthCompletionRecorded
  ) {
    depthCompletionRecordedNow = true;
    const sessionAcc = Math.round((nextCorrect / Math.max(1, nextTotal)) * 100);
    if (bridgeSlug) {
      persisted = recordBridgeCompletion(persisted, bridgeSlug, sessionAcc);
    } else if (transfer && activeNodeId) {
      persisted = recordTransferCompletion(persisted, activeNodeId, sessionAcc);
    }
  }

  const rescueTarget = !correct
    ? shouldTriggerPrereqRescue({
        mode,
        correct,
        assisted,
        consecutiveUnassistedMisses: nextUnassistedMisses,
        nodeId: activeNodeId,
        state: persisted,
        ...(now !== undefined ? { now } : {}),
      })
    : null;

  const rescuedTitles: string[] = [];
  if (!correct && outcome.rescuedNodeIds.length > 0) {
    for (const id of outcome.rescuedNodeIds) {
      const title = getNode(id)?.shortTitle.trim() ?? "";
      if (!title || rescuedTitles.includes(title)) continue;
      rescuedTitles.push(title);
    }
  }

  const feedback: FeedbackState = {
    correct,
    fluency: outcome.fluency,
    xpEarned: outcome.xpEarned,
    masteryDelta: outcome.updatedNode.masteryScore - priorScore,
    responseSec: Number((responseMs / 1000).toFixed(1)),
    userAnswer: rawInput,
    fireCredited: outcome.fireCreditedNodeIds,
    assisted,
    ...(outcome.reclaimed ? { reclaimed: true } : {}),
    ...(nextFlow.shieldAbsorbed ? { shieldAbsorbed: true } : {}),
    ...(rescuedTitles.length > 0 ? { rescuedTitles } : {}),
    ...(timedOut ? { timedOut: true } : {}),
    ...(isQuiz && !correct && wasMastered ? { scheduledForReview: true } : {}),
  };

  return {
    kind: "graded",
    correct,
    assisted,
    priorScore,
    persisted,
    eventsToPush,
    xpEarnedTotal: outcome.xpEarned + crestXpAwarded,
    crestXpAwarded,
    nextFlow,
    nextKpGate: kpStep ? kpStep.nextGate : null,
    nextUnassistedMisses,
    rescueTarget,
    depthCompletionRecordedNow,
    fireCreditedNodeIds: outcome.fireCreditedNodeIds,
    fireDetails: outcome.fireDetails,
    fluency: outcome.fluency,
    soundCues,
    feedback,
  };
}
