"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getNode } from "../graph";
import { MASTERY_THRESHOLD } from "../mastery";
import { quizSessionLimitMs, wholeQuizCountdown, type WholeQuizClock } from "../quizClock";
import {
  getTierSentinel,
  pickSentinelBossQueue,
  SENTINEL_BOSS_SEGMENTS,
  type ResolvedTierSentinel,
  type SentinelBossSlot,
} from "../sentinels";
import type { SessionPhase } from "../sessionKeys";
import { listSlipRepairTargets } from "../storage";
import {
  pickComebackReviewNodeIds,
  pickInterleavedReviewNodeIds,
  pickMixedQuizNodeIds,
} from "../taskFeed";
import type { DeltaMuState, FluencyBand, KnowledgeNode, MathTier, MistakeSlip } from "../types";
import type { SessionMode } from "./sessionGrading";

export interface QuizOutcomeEntry {
  nodeId: string;
  correct: boolean;
  responseMs: number;
  fluency: FluencyBand;
}

export interface SessionProgressSummary {
  progressValue: number;
  problemOrdinal: number;
  goalReached: boolean;
}

/** Pure progress & completion-goal computation across lessons, reviews, quizzes, and slip sprints. */
export function computeSessionProgress(params: {
  isQuiz: boolean;
  isReview: boolean;
  isInterleaved: boolean;
  isSlips: boolean;
  quizTargetCount: number;
  reviewNodesCount: number;
  slipTargetsCount: number;
  sessionTotal: number;
  sessionCorrect: number;
  hasFeedback: boolean;
  masteryPct: number;
  activeNodeMasteryScore: number;
}): SessionProgressSummary {
  const {
    isQuiz,
    isReview,
    isInterleaved,
    isSlips,
    quizTargetCount,
    reviewNodesCount,
    slipTargetsCount,
    sessionTotal,
    sessionCorrect,
    hasFeedback,
    masteryPct,
    activeNodeMasteryScore,
  } = params;

  const progressValue = isSlips
    ? Math.min(100, Math.round((sessionTotal / Math.max(1, slipTargetsCount)) * 100))
    : isQuiz
      ? Math.min(100, Math.round((sessionTotal / Math.max(1, quizTargetCount)) * 100))
      : isInterleaved
        ? Math.min(100, Math.round((sessionTotal / Math.max(1, reviewNodesCount)) * 100))
        : isReview
          ? Math.min(100, Math.round((sessionCorrect / 3) * 100))
          : masteryPct;

  const problemOrdinal = Math.min(
    reviewNodesCount,
    sessionTotal + (hasFeedback ? 0 : 1),
  );

  const goalReached =
    (isQuiz && sessionTotal >= quizTargetCount) ||
    (isInterleaved && reviewNodesCount > 0 && sessionTotal >= reviewNodesCount) ||
    (isSlips && slipTargetsCount > 0 && sessionCorrect >= slipTargetsCount) ||
    (isReview && !isInterleaved && sessionCorrect >= 3) ||
    (!isQuiz && !isReview && !isSlips && activeNodeMasteryScore >= MASTERY_THRESHOLD);

  return { progressValue, problemOrdinal, goalReached };
}

export interface UseSessionExamControllerArgs {
  mode: SessionMode;
  nodeId: string | undefined;
  tier: number | undefined;
  comeback: boolean;
  boss: boolean;
  state: DeltaMuState;
  ready: boolean;
  phase: SessionPhase;
  questionIndex: number;
}

export interface SessionExamController {
  isReview: boolean;
  isQuiz: boolean;
  isSlips: boolean;
  isInterleaved: boolean;
  quizTier: MathTier | undefined;
  isBoss: boolean;
  activeSentinel: ResolvedTierSentinel | null;
  quizTargetCount: number;
  bossQueue: SentinelBossSlot[];
  quizNodes: string[];
  activeBossSlot: SentinelBossSlot | undefined;
  reviewNodes: string[];
  slipTargets: MistakeSlip[];
  activeSlipTarget: MistakeSlip | undefined;
  activeNodeId: string | undefined;
  activeNode: KnowledgeNode | undefined;
  nextQueuedNodeId: string | undefined;
  wholeClock: WholeQuizClock;
  quizOutcomes: QuizOutcomeEntry[];
  bossCrestAwardedXp: number;
  recordQuizOutcome: (entry: QuizOutcomeEntry) => void;
  setBossCrestAwardedXp: (xp: number) => void;
  restartQuizClock: () => void;
  resetQuizOutcomes: () => void;
}

/**
 * Owns session queue resolution (Sentinel Boss, Mixed Quiz, Interleaved/Comeback Review,
 * Mistake Slips, Single-Node Lesson/Review), calm whole-quiz timer ticks, and exam outcomes.
 */
export function useSessionExamController({
  mode,
  nodeId,
  tier,
  comeback,
  boss,
  state,
  ready,
  phase,
  questionIndex,
}: UseSessionExamControllerArgs): SessionExamController {
  const isReview = mode === "review";
  const isQuiz = mode === "quiz";
  const isSlips = mode === "slips";
  const isInterleaved = isReview && nodeId === undefined;
  const quizTier =
    typeof tier === "number" && Number.isInteger(tier) && tier >= 1 && tier <= 10
      ? (tier as MathTier)
      : undefined;
  const isBoss = isQuiz && Boolean(boss) && quizTier !== undefined;
  const activeSentinel = isBoss && quizTier ? getTierSentinel(quizTier) : null;
  const quizTargetCount = isBoss ? SENTINEL_BOSS_SEGMENTS : 5;

  const [quizStartedAt, setQuizStartedAt] = useState(0);
  const [quizNowMs, setQuizNowMs] = useState(0);
  const [bossCrestAwardedXp, setBossCrestAwardedXp] = useState(0);
  const [quizOutcomes, setQuizOutcomes] = useState<QuizOutcomeEntry[]>([]);

  const bossQueue = useMemo(
    () => (isBoss && quizTier ? pickSentinelBossQueue(quizTier, state) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isBoss, quizTier, ready],
  );

  const quizNodes = useMemo(
    () =>
      isBoss
        ? bossQueue.map((slot) => slot.nodeId)
        : isQuiz
          ? pickMixedQuizNodeIds(state, 5, quizTier)
          : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bossQueue, isBoss, isQuiz, ready, quizTier],
  );

  const activeBossSlot = isBoss
    ? bossQueue[Math.min(questionIndex, Math.max(0, bossQueue.length - 1))]
    : undefined;

  const reviewNodes = useMemo(
    () =>
      isInterleaved
        ? comeback
          ? pickComebackReviewNodeIds(state)
          : pickInterleavedReviewNodeIds(state)
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [comeback, isInterleaved, ready],
  );

  const slipTargets = useMemo(
    () => (isSlips && ready ? listSlipRepairTargets(state) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isSlips, ready],
  );

  const activeSlipTarget =
    isSlips && slipTargets.length > 0
      ? slipTargets[questionIndex % slipTargets.length]
      : undefined;

  const activeNodeId: string | undefined = isSlips
    ? activeSlipTarget?.nodeId
    : isInterleaved
      ? reviewNodes[questionIndex]
      : isQuiz
        ? quizNodes[questionIndex % Math.max(1, quizNodes.length)] ?? "place-value"
        : nodeId ?? "place-value";

  const activeNode = activeNodeId ? getNode(activeNodeId) : undefined;

  const nextQueuedNodeId = isSlips
    ? slipTargets.length > 1
      ? slipTargets[(questionIndex + 1) % slipTargets.length]?.nodeId
      : undefined
    : isInterleaved
      ? reviewNodes[questionIndex + 1]
      : isQuiz
        ? quizNodes[(questionIndex + 1) % Math.max(1, quizNodes.length)]
        : activeNode?.prerequisites[0];

  // Calm whole-quiz timer: starts once when entering a quiz/exam and never sudden-death fails mid-problem.
  useEffect(() => {
    if (!isQuiz || phase !== "drill") return;
    const started = Date.now();
    setQuizStartedAt(started);
    setQuizNowMs(started);
  }, [isBoss, isQuiz, mode, phase, tier]);

  useEffect(() => {
    if (!isQuiz || phase !== "drill" || quizStartedAt === 0) return;
    const id = window.setInterval(() => {
      setQuizNowMs(Date.now());
    }, 500);
    return () => window.clearInterval(id);
  }, [isQuiz, phase, quizStartedAt]);

  const quizTotalLimitMs = useMemo(
    () =>
      quizSessionLimitMs(
        quizNodes.map((id) => getNode(id)?.targetSeconds ?? 24),
        { isUnitExam: isBoss },
      ),
    [isBoss, quizNodes],
  );

  const wholeClock = wholeQuizCountdown({
    startedAt: quizStartedAt,
    limitMs: quizTotalLimitMs,
    now: quizNowMs,
  });

  const recordQuizOutcome = useCallback((entry: QuizOutcomeEntry) => {
    setQuizOutcomes((prev) => [...prev, entry]);
  }, []);

  const restartQuizClock = useCallback(() => {
    const restarted = Date.now();
    setQuizStartedAt(restarted);
    setQuizNowMs(restarted);
  }, []);

  const resetQuizOutcomes = useCallback(() => {
    setQuizOutcomes([]);
  }, []);

  return {
    isReview,
    isQuiz,
    isSlips,
    isInterleaved,
    quizTier,
    isBoss,
    activeSentinel,
    quizTargetCount,
    bossQueue,
    quizNodes,
    activeBossSlot,
    reviewNodes,
    slipTargets,
    activeSlipTarget,
    activeNodeId,
    activeNode,
    nextQueuedNodeId,
    wholeClock,
    quizOutcomes,
    bossCrestAwardedXp,
    recordQuizOutcome,
    setBossCrestAwardedXp,
    restartQuizClock,
    resetQuizOutcomes,
  };
}
