"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { handleTabListKeyDown } from "@/lib/a11y/tabKeyNav";
import { MathText } from "@/features/stem/desk/StemMath";
import { formatAnswerGuidance } from "./answerFormat";
import type { CopilotHintTier } from "./copilotClient";
import { difficultyForMastery } from "./difficulty";
import { INITIAL_FLOW_COMBO, type FlowComboState } from "./flowCombo";
import { DOMAIN_LABELS, getFrontierNodes, getNode, getNodeStatus } from "./graph";
import {
  createKpGateState,
  kpGateStatusLabel,
  shouldAutoWeaveTransfer,
  type KpGateState,
} from "./kpGate";
import {
  interludeOnAdvance,
  type InterludeStage,
  type SeenInterludes,
} from "./lessonStages";
import { LESSON_TRANSFER_PATTERNS } from "./lessonTransferPatterns";
import { LockedSectorGate } from "./LockedSectorGate";
import {
  createEmptyMathDoc,
  deleteBackward,
  insertKeypadToken,
  parseExpressionToMathDoc,
  serializeMathDoc,
  type MathDoc,
} from "./mathInputModel";
import { MathWorkbench, WorkbenchLayout } from "./MathWorkbench";
import { diagnoseMistake } from "./mistakeDiagnosis";
import { quizQuestionLimitMs } from "./quizClock";
import type { SessionPhase } from "./sessionKeys";
import {
  playCorrectChime,
  playMasteryArpeggio,
  playMissSoft,
} from "./soundEngine";
import { hasTransferPack } from "./transferRegistry";
import type { FireCreditDetail } from "./types";
import { useDeltaMuState } from "./useDeltaMuState";
import { useWorkbenchPrefs } from "./workbenchPrefs";
import { FlagProblemBar, keypadModeForProblem } from "./session/SessionChrome";
import {
  SessionCompletionView,
  SlipsCompletionView,
} from "./session/SessionCompletionCascade";
import { SessionDrillAnswerArea } from "./session/SessionDrillAnswerArea";
import { SessionDrillFeedbackPanel } from "./session/SessionDrillFeedbackPanel";
import { SessionDrillHud } from "./session/SessionDrillHud";
import {
  EmptyInterleavedReviewState,
  EmptySlipsRepairState,
  TopicNotFoundState,
} from "./session/SessionEmptyStates";
import {
  SessionInterludeStage,
  SessionLearnStage,
} from "./session/SessionLearnStage";
import {
  evaluateSessionSubmission,
  formatFeedbackDeltaLabel,
  mergeFireDetails,
  type FeedbackState,
  type SessionMode,
} from "./session/sessionGrading";
import {
  computeSessionProgress,
  useSessionExamController,
} from "./session/useSessionExamController";
import {
  useSessionKeyboard,
  useSubmitGestureLatch,
} from "./session/useSessionKeyboard";
import {
  EMPTY_SESSION_PROBLEM,
  useSessionProblem,
} from "./session/useSessionProblem";
import { useSessionRecoveryController } from "./session/useSessionRecoveryController";
import { useSessionToolsController } from "./session/useSessionToolsController";
import { useTabletInputMode } from "./session/useTabletInputMode";

interface SessionPlayerProps {
  mode: SessionMode;
  nodeId?: string;
  tier?: number;
  comeback?: boolean;
  boss?: boolean;
  transfer?: boolean;
  bridgeSlug?: string;
}

const EMPTY_PROBLEM = EMPTY_SESSION_PROBLEM;

export function SessionPlayer({
  mode,
  nodeId,
  tier,
  comeback = false,
  boss = false,
  transfer = false,
  bridgeSlug,
}: SessionPlayerProps) {
  const { state, ready, commitState } = useDeltaMuState();
  const {
    open: scratchpadOpen,
    paper: scratchpadPaper,
    tab: workbenchTab,
    splitPct: workbenchSplitPct,
    side: workbenchSide,
    dockHeight: workbenchDockHeight,
    setOpen: setScratchpadOpen,
    setPaper: setScratchpadPaper,
    setTab: setWorkbenchTab,
    toggleOpen: toggleScratchpad,
    setSplitPct: setWorkbenchSplitPct,
    toggleSide: toggleWorkbenchSide,
    setDockHeight: setWorkbenchDockHeight,
  } = useWorkbenchPrefs();
  const node = nodeId ? getNode(nodeId) : undefined;

  // Lessons start on the "learn" card unless already mastered/reviewing.
  // Slip repair starts in the drill so a cleared pattern is never a Learn card.
  const [phase, setPhase] = useState<SessionPhase>(
    mode === "review" || mode === "quiz" || mode === "slips" ? "drill" : "learn",
  );
  const [seenInterludes, setSeenInterludes] = useState<SeenInterludes>({
    point2: false,
    point3: false,
  });
  const [interludeStage, setInterludeStage] = useState<InterludeStage>(2);
  const [answerMode, setAnswerMode] = useState<"type" | "choice">("type");
  const [functionsPinned, setFunctionsPinned] = useState<boolean | null>(null);
  const [mathDoc, setMathDoc] = useState<MathDoc>(() => createEmptyMathDoc());
  const typed = useMemo(() => serializeMathDoc(mathDoc), [mathDoc]);
  const setTyped = useCallback((next: string) => {
    setMathDoc(next ? parseExpressionToMathDoc(next) : createEmptyMathDoc());
  }, []);
  const [kpGate, setKpGate] = useState<KpGateState>(() => createKpGateState(0));
  const kpGateInitializedRef = useRef<string | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const [showHint, setShowHint] = useState(false);
  const [formatNudge, setFormatNudge] = useState<string | null>(null);
  const [formatNudgeUsed, setFormatNudgeUsed] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const {
    useThumbPad,
    hardwareKeyboardDetected,
    toggleThumbPad,
  } = useTabletInputMode(phase === "drill" && !feedback && answerMode === "type");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [sessionXp, setSessionXp] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionTotal, setSessionTotal] = useState(0);
  const [fireSummary, setFireSummary] = useState<string[]>([]);
  const [fireDetailsSummary, setFireDetailsSummary] = useState<FireCreditDetail[]>([]);
  const [flowCombo, setFlowCombo] = useState<FlowComboState>(INITIAL_FLOW_COMBO);
  const [seedBase, setSeedBase] = useState(1);

  useEffect(() => {
    setSeedBase(Math.floor(Math.random() * 100000) + 1);
  }, []);

  const [pinnedPatternId, setPinnedPatternId] = useState<string | null>(null);
  const [stepCursor, setStepCursor] = useState(1);
  const [guideCursor, setGuideCursor] = useState(0);
  const [copilotAssisted, setCopilotAssisted] = useState(false);

  const startTimeRef = useRef<number>(Date.now());
  const inputRef = useRef<HTMLInputElement | null>(null);
  const nextBtnRef = useRef<HTMLButtonElement | null>(null);
  const focusAnswerRef = useRef(false);
  const attemptLock = useRef(false);
  const depthCompletionRecordedRef = useRef(false);
  const priorScoreRef = useRef(0);
  const submitLatch = useSubmitGestureLatch();

  const exam = useSessionExamController({
    mode,
    nodeId,
    tier,
    comeback,
    boss,
    state,
    ready,
    phase,
    questionIndex,
  });

  const {
    isReview,
    isQuiz,
    isSlips,
    isInterleaved,
    quizTier,
    isBoss,
    activeSentinel,
    quizTargetCount,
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
  } = exam;

  useEffect(() => {
    if (!ready || mode !== "lesson" || !activeNodeId) return;
    if (kpGateInitializedRef.current === activeNodeId) return;
    kpGateInitializedRef.current = activeNodeId;
    setKpGate(createKpGateState(state.mastery[activeNodeId]?.masteryScore ?? 0));
  }, [activeNodeId, mode, ready, state.mastery]);

  // Auto-weave Reverse-Transfer hubs into Lesson KP 3 mastery seal and mastered Spaced Reviews.
  // Locked to this question boundary so score/kpGate changes during feedback never swap the prompt.
  const questionAutoTransfer = useMemo(
    () => {
      if (!activeNodeId) return false;
      const record = state.mastery[activeNodeId];
      return shouldAutoWeaveTransfer({
        mode,
        isInterleaved,
        explicitTransfer: transfer,
        explicitBridge: Boolean(bridgeSlug),
        hasTransfer: hasTransferPack(activeNodeId),
        pinnedPatternId,
        kpGate: mode === "lesson" ? kpGate : undefined,
        questionIndex,
        sessionCorrect,
        isMasteredNode: record?.status === "mastered",
        needsRepair: Boolean(record?.needsRepair),
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeNodeId, bridgeSlug, isInterleaved, mode, phase, pinnedPatternId, questionIndex, ready, transfer],
  );

  // Locked to this question. `ready` reads hydrated mastery; a later score
  // change during feedback must not rebuild the problem on screen.
  const questionDifficulty = useMemo(
    () => {
      if (isBoss && activeBossSlot) {
        return activeBossSlot.difficulty;
      }
      const record = activeNodeId ? state.mastery[activeNodeId] : undefined;
      if (isReview || isQuiz || isSlips) {
        return record ? difficultyForMastery(record.masteryScore) : 2;
      }
      return difficultyForMastery(record?.masteryScore ?? 0);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeBossSlot, activeNodeId, isBoss, questionIndex, phase, ready],
  );

  const addSessionXp = useCallback((xp: number) => {
    setSessionXp((prev) => prev + xp);
  }, []);

  const resetDrillForTwin = useCallback(() => {
    setGuideCursor(0);
    setCopilotAssisted(false);
    setStepCursor(1);
    setFeedback(null);
    setShowHint(false);
    setTyped("");
  }, [setTyped]);

  const recovery = useSessionRecoveryController({
    state,
    commitState,
    onAddSessionXp: addSessionXp,
    seedBase,
    questionIndex,
    questionDifficulty,
    transfer,
    bridgeSlug,
    questionAutoTransfer,
    clearSubmitGesture: submitLatch.clear,
    onResetDrillForTwin: resetDrillForTwin,
  });

  const { bundle: problemBundle, loading: problemLoading } = useSessionProblem({
    activeNodeId,
    nextQueuedNodeId,
    seedBase,
    questionIndex,
    questionDifficulty,
    mode,
    isBoss,
    quizTier,
    activeBossSlot,
    isQuiz,
    isSlips,
    isInterleaved,
    pinnedPatternId,
    activeSlipPatternId: activeSlipTarget?.problemPatternId,
    transfer,
    bridgeSlug,
    questionAutoTransfer,
  });

  const problem = recovery.twin ?? problemBundle.problem;
  const transferTag = recovery.twin ? recovery.twinTransferTag : problemBundle.transferTag;
  const formatCue = formatAnswerGuidance(problem);
  const keypadMode = keypadModeForProblem(activeNode?.tier, problem);

  const tools = useSessionToolsController({
    state,
    commitState,
    onAddSessionXp: addSessionXp,
    activeNodeId,
    activeNode,
    problem,
    questionDifficulty,
    typed,
    feedbackUserAnswer: feedback ? feedback.userAnswer : null,
    isQuiz,
    scratchpadOpen,
    workbenchTab,
    setScratchpadOpen,
    setWorkbenchTab,
    toggleScratchpad,
  });

  useEffect(() => {
    setFormatNudge(null);
    setFormatNudgeUsed(false);
  }, [problem.id]);

  useEffect(() => {
    if (phase === "drill" && !feedback) {
      startTimeRef.current = Date.now();
    }
    if (!feedback) {
      attemptLock.current = false;
      submitLatch.clear();
    }
  }, [submitLatch, phase, questionIndex, feedback, problemLoading]);

  useEffect(() => {
    submitLatch.clear();
    depthCompletionRecordedRef.current = false;
  }, [bridgeSlug, submitLatch, mode, nodeId, tier, transfer]);

  const currentMastery = node ? state.mastery[node.id] : undefined;
  const masteryPct = currentMastery?.masteryScore ?? 0;
  const activeNodeMasteryScore = activeNodeId
    ? (state.mastery[activeNodeId]?.masteryScore ?? 0)
    : 0;
  const { progressValue, problemOrdinal, goalReached } = computeSessionProgress({
    isQuiz,
    isReview,
    isInterleaved,
    isSlips,
    quizTargetCount,
    reviewNodesCount: reviewNodes.length,
    slipTargetsCount: slipTargets.length,
    sessionTotal,
    sessionCorrect,
    hasFeedback: Boolean(feedback),
    masteryPct,
    activeNodeMasteryScore,
  });

  const submitAnswer = useCallback(
    (rawInput: string, opts?: { timedOut?: boolean }) => {
      if (!activeNodeId || feedback || attemptLock.current) return;
      const timedOut = opts?.timedOut === true;
      const limitMs = quizQuestionLimitMs(problem.targetSeconds);
      const responseMs = timedOut
        ? limitMs
        : Math.max(400, Date.now() - startTimeRef.current);

      const evaluation = evaluateSessionSubmission({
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
        depthCompletionRecorded: depthCompletionRecordedRef.current,
        guideCursor,
        copilotAssisted,
        flowCombo,
        kpGate,
        pendingReclaim: recovery.pendingReclaim,
        consecutiveUnassistedMisses: recovery.consecutiveUnassistedMisses,
        sessionTotal,
        sessionCorrect,
      });

      if (evaluation.kind === "format-nudge") {
        setFormatNudge(evaluation.message);
        setFormatNudgeUsed(true);
        playMissSoft(true);
        submitLatch.clear();
        requestAnimationFrame(() => inputRef.current?.focus());
        return;
      }

      setFormatNudge(null);
      attemptLock.current = true;
      priorScoreRef.current = evaluation.priorScore;

      if (evaluation.nextKpGate) setKpGate(evaluation.nextKpGate);
      setFlowCombo(evaluation.nextFlow);
      if (recovery.pendingReclaim) recovery.consumePendingReclaim();
      if (evaluation.crestXpAwarded > 0) setBossCrestAwardedXp(evaluation.crestXpAwarded);
      if (evaluation.depthCompletionRecordedNow) depthCompletionRecordedRef.current = true;

      for (const cue of evaluation.soundCues) {
        if (cue.kind === "mastery") {
          playMasteryArpeggio();
        } else if (cue.kind === "correct") {
          playCorrectChime(cue.streak, cue.reclaimed);
        } else {
          playMissSoft(cue.shieldAbsorbed);
        }
      }

      commitState(evaluation.persisted, evaluation.eventsToPush);

      setSessionXp((x) => x + evaluation.xpEarnedTotal);
      setSessionTotal((t) => t + 1);
      if (evaluation.correct) {
        setSessionCorrect((c) => c + 1);
        recovery.recordHit();
      } else {
        recovery.recordMiss(evaluation.nextUnassistedMisses, evaluation.rescueTarget);
      }

      if (evaluation.fireCreditedNodeIds.length > 0) {
        setFireSummary((prev) =>
          Array.from(new Set([...prev, ...evaluation.fireCreditedNodeIds])),
        );
      }
      if (evaluation.fireDetails.length > 0) {
        setFireDetailsSummary((prev) => mergeFireDetails(prev, evaluation.fireDetails));
      }
      if (isQuiz) {
        recordQuizOutcome({
          nodeId: activeNodeId,
          correct: evaluation.correct,
          responseMs,
          fluency: evaluation.fluency,
        });
      }

      setStepCursor(1);
      setFeedback(evaluation.feedback);
    },
    [
      activeNodeId,
      bridgeSlug,
      commitState,
      copilotAssisted,
      feedback,
      flowCombo,
      formatNudgeUsed,
      guideCursor,
      isBoss,
      isInterleaved,
      isQuiz,
      isReview,
      isSlips,
      kpGate,
      mode,
      problem,
      quizTier,
      recordQuizOutcome,
      recovery,
      sessionCorrect,
      sessionTotal,
      setBossCrestAwardedXp,
      state,
      submitLatch,
      transfer,
    ],
  );

  const handleNextProblem = useCallback(() => {
    submitLatch.clear();
    const scoreAfter = activeNodeId ? (state.mastery[activeNodeId]?.masteryScore ?? 0) : 0;
    const advance = interludeOnAdvance({
      mode,
      goalReached,
      scoreBefore: priorScoreRef.current,
      scoreAfter,
      seen: seenInterludes,
    });

    if (advance.kind === "complete") {
      setPinnedPatternId(null);
      setGuideCursor(0);
      setCopilotAssisted(false);
      setPhase("complete");
      return;
    }

    if (advance.kind === "interlude") {
      setPinnedPatternId(null);
      setSeenInterludes(advance.seen);
      setInterludeStage(advance.stage);
      setPhase("interlude");
      return;
    }

    setPinnedPatternId(null);
    setGuideCursor(0);
    setCopilotAssisted(false);
    recovery.clearForNextQuestion();
    setStepCursor(1);
    setFeedback(null);
    setShowHint(false);
    setTyped("");
    // Whole-quiz clock runs continuously across the quiz rather than resetting per problem.
    setQuestionIndex((i) => i + 1);
  }, [
    activeNodeId,
    goalReached,
    mode,
    recovery,
    seenInterludes,
    setTyped,
    state.mastery,
    submitLatch,
  ]);

  const handleContinueInterlude = useCallback(() => {
    submitLatch.clear();
    const core =
      mode === "lesson" && interludeStage === 2 && activeNodeId
        ? LESSON_TRANSFER_PATTERNS[activeNodeId]?.core
        : undefined;
    setPinnedPatternId(core ?? null);
    recovery.clearForNextQuestion();
    setFeedback(null);
    setShowHint(false);
    setTyped("");
    setStepCursor(1);
    setGuideCursor(0);
    setCopilotAssisted(false);
    setQuestionIndex((i) => i + 1);
    setPhase("drill");
  }, [activeNodeId, interludeStage, mode, recovery, setTyped, submitLatch]);

  const handleFreshTwin = useCallback(() => {
    recovery.launchFreshTwin(problem, Boolean(feedback && !feedback.correct));
  }, [feedback, problem, recovery]);

  const handleReturnFromRescue = useCallback(() => {
    recovery.handleReturnFromRescue(problem, Boolean(feedback && !feedback.correct));
  }, [feedback, problem, recovery]);

  const handleCopilotAssist = useCallback(
    (hintTier: CopilotHintTier) => {
      if (!isQuiz && hintTier >= 2) setCopilotAssisted(true);
    },
    [isQuiz],
  );

  const toggleHint = useCallback(() => {
    setShowHint((open) => !open);
  }, []);

  useSessionKeyboard({
    disabled: (isInterleaved && reviewNodes.length === 0) || Boolean(recovery.activeRescueTarget),
    latch: submitLatch,
    phase,
    feedback,
    answerMode,
    choices: problem.choices,
    isQuiz,
    typed,
    inputRef,
    nextBtnRef,
    focusAnswerRef,
    onSubmitAnswer: submitAnswer,
    onFreshTwin: handleFreshTwin,
    onNextProblem: handleNextProblem,
    onContinueInterlude: handleContinueInterlude,
    onToggleHint: toggleHint,
    onGuideStep: () =>
      setGuideCursor((n) =>
        problem.steps.length > 0 ? Math.min(problem.steps.length, n + 1) : n,
      ),
    onToggleScratchpad: tools.toggleScratchpadDrawer,
    onToggleTutor: tools.toggleTutorDrawer,
    onToggleVisual: tools.toggleVisualDrawer,
    onToggleReference: tools.toggleReferenceDrawer,
    onToggleShortcuts: () => setShortcutsOpen((open) => !open),
  });

  const applyStepAnswer = (value: string) => {
    focusAnswerRef.current = true;
    setAnswerMode("type");
    setTyped(value);
  };

  const insertToken = (token: string, cursorOffset?: number) => {
    setMathDoc((prev) => insertKeypadToken(prev, token, cursorOffset));
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const backspaceToken = () => {
    setMathDoc((prev) => deleteBackward(prev));
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const lessonNeedsUnlockCheck = mode === "lesson" && Boolean(node && node.prerequisites.length > 0);
  if ((isInterleaved || isSlips || isQuiz || lessonNeedsUnlockCheck) && !ready) {
    return <div className="min-h-[70vh] min-w-0" aria-busy="true" />;
  }

  if (isInterleaved && reviewNodes.length === 0) return <EmptyInterleavedReviewState />;
  if (isSlips && slipTargets.length === 0) return <EmptySlipsRepairState />;
  if (!isQuiz && !isInterleaved && !isSlips && !node) return <TopicNotFoundState />;
  if (mode === "lesson" && node && getNodeStatus(node.id, state.mastery) === "locked") {
    return <LockedSectorGate node={node} mastery={state.mastery} />;
  }

  // PHASE 1: LEARN CARD & INTERLUDES
  if (phase === "learn" && node) {
    const nextLearnNodeId =
      getFrontierNodes(state.mastery).find((candidate) => candidate.id !== node.id)?.id ??
      nextQueuedNodeId;
    return (
      <SessionLearnStage
        node={node}
        nextNodeId={nextLearnNodeId}
        masteryPct={masteryPct}
        scratchpadOpen={scratchpadOpen}
        scratchpadPaper={scratchpadPaper}
        workbenchTab={workbenchTab}
        onScratchpadPaperChange={setScratchpadPaper}
        onWorkbenchTabChange={setWorkbenchTab}
        onToggleScratchpad={toggleScratchpad}
        onCloseScratchpad={() => setScratchpadOpen(false)}
        onApplyStepAnswer={applyStepAnswer}
        splitPct={workbenchSplitPct}
        onSplitPctChange={setWorkbenchSplitPct}
        side={workbenchSide}
        onToggleSide={toggleWorkbenchSide}
        dockHeight={workbenchDockHeight}
        onDockHeightChange={setWorkbenchDockHeight}
        onStartPractice={() => setPhase("drill")}
      />
    );
  }

  if (phase === "interlude" && node) {
    return (
      <SessionInterludeStage
        node={node}
        masteryPct={masteryPct}
        interludeStage={interludeStage}
        scratchpadOpen={scratchpadOpen}
        scratchpadPaper={scratchpadPaper}
        workbenchTab={workbenchTab}
        onScratchpadPaperChange={setScratchpadPaper}
        onWorkbenchTabChange={setWorkbenchTab}
        onToggleScratchpad={toggleScratchpad}
        onCloseScratchpad={() => setScratchpadOpen(false)}
        onApplyStepAnswer={applyStepAnswer}
        splitPct={workbenchSplitPct}
        onSplitPctChange={setWorkbenchSplitPct}
        side={workbenchSide}
        onToggleSide={toggleWorkbenchSide}
        dockHeight={workbenchDockHeight}
        onDockHeightChange={setWorkbenchDockHeight}
        onContinueInterlude={handleContinueInterlude}
      />
    );
  }

  // PHASE 3: COMPLETE / MASTERY CELEBRATION
  if (phase === "complete" && isSlips) {
    return (
      <SlipsCompletionView
        state={state}
        sessionTotal={sessionTotal}
        sessionCorrect={sessionCorrect}
        sessionXp={sessionXp}
        fireSummary={fireSummary}
        fireDetailsSummary={fireDetailsSummary}
      />
    );
  }

  if (phase === "complete") {
    return (
      <SessionCompletionView
        state={state}
        node={node}
        isQuiz={isQuiz}
        isBoss={isBoss}
        isReview={isReview}
        isInterleaved={isInterleaved}
        isTransfer={transfer}
        bridgeSlug={bridgeSlug}
        quizTier={quizTier}
        activeSentinel={activeSentinel}
        bossCrestAwardedXp={bossCrestAwardedXp}
        sessionTotal={sessionTotal}
        sessionCorrect={sessionCorrect}
        sessionXp={sessionXp}
        fireSummary={fireSummary}
        fireDetailsSummary={fireDetailsSummary}
        quizOutcomes={quizOutcomes}
        onRetryBoss={() => {
          setPhase("drill");
          setQuestionIndex(0);
          setSessionTotal(0);
          setSessionCorrect(0);
          setSessionXp(0);
          resetQuizOutcomes();
          setFeedback(null);
          setTyped("");
          restartQuizClock();
        }}
      />
    );
  }

  // PHASE 2: MASTERY DRILL
  const deltaLabel = formatFeedbackDeltaLabel({ feedback, isQuiz, isReview });
  const canViewExamples = !isQuiz && !isReview && Boolean(node) && !feedback;
  const canUseCopilot = !isQuiz && Boolean(activeNode) && problem.id !== EMPTY_PROBLEM.id;
  const canFlagProblem =
    Boolean(activeNodeId) && problem.id !== EMPTY_PROBLEM.id && !tools.flaggedIds.has(problem.id);
  const tutorDrawerOpen = scratchpadOpen && canUseCopilot && workbenchTab === "copilot";
  const scratchpadDrawerActive = scratchpadOpen && !tutorDrawerOpen;

  const drillHeading = isSlips
    ? `Mistake Practice · ${Math.min(
        slipTargets.length,
        sessionTotal + (feedback ? 0 : 1),
      )} of ${slipTargets.length}`
    : isInterleaved
      ? `${activeNode ? `${activeNode.title} · ${DOMAIN_LABELS[activeNode.domain]}` : "Smart Review"} · ${problemOrdinal}/${reviewNodes.length}`
      : isBoss && activeSentinel
        ? `Unit ${activeSentinel.tier} Mastery Check · ${activeSentinel.shortTitle}`
        : isQuiz
          ? `${quizTier ? `Unit ${quizTier} Checkpoint` : "Mixed Quiz"} · ${Math.min(5, sessionTotal + (feedback ? 0 : 1))} of 5`
          : isReview
            ? `Review · ${activeNode?.title ?? ""}`
            : activeNode?.title;

  return (
    <WorkbenchLayout
      open={scratchpadOpen}
      spacing="space-y-5"
      splitPct={workbenchSplitPct}
      onSplitPctChange={setWorkbenchSplitPct}
      side={workbenchSide}
      onToggleSide={toggleWorkbenchSide}
      dockHeight={workbenchDockHeight}
      onDockHeightChange={setWorkbenchDockHeight}
      workbench={
        <MathWorkbench
          paper={scratchpadPaper}
          onPaperChange={setScratchpadPaper}
          problemKey={`${problem.id}:d${questionDifficulty}`}
          tab={workbenchTab}
          onTabChange={setWorkbenchTab}
          onUseAnswer={applyStepAnswer}
          reference={isQuiz ? undefined : activeNode}
          labNodeId={isQuiz ? null : (activeNode?.id ?? null)}
          graphPreset={isQuiz ? undefined : problem.graphPreset}
          copilot={
            canUseCopilot && activeNode
              ? {
                  node: activeNode,
                  problem,
                  userDraft: typed,
                  matchedSlipDiagnosis:
                    feedback && !feedback.correct
                      ? diagnoseMistake(problem, feedback.userAnswer)?.diagnosis
                      : undefined,
                  consecutiveMisses: recovery.consecutiveMisses,
                }
              : null
          }
          onCopilotAssist={handleCopilotAssist}
          onCodexPin={tools.handleCodexPin}
          examMode={isQuiz}
        />
      }
      onClose={() => setScratchpadOpen(false)}
      promptRecap={problem.prompt ? <MathText text={problem.prompt} /> : undefined}
      header={
        <SessionDrillHud
          progressPct={progressValue}
          segmentedKp={mode === "lesson"}
          isQuiz={isQuiz}
          wholeClock={wholeClock}
          canViewExamples={canViewExamples}
          canUseCopilot={canUseCopilot}
          canFlagProblem={canFlagProblem}
          tutorDrawerOpen={tutorDrawerOpen}
          scratchpadDrawerActive={scratchpadDrawerActive}
          soundMuted={tools.soundMuted}
          onOpenExamples={tools.openExamplesDrawer}
          onToggleTutor={tools.toggleTutorDrawer}
          onToggleScratchpad={tools.toggleScratchpadDrawer}
          onToggleSound={tools.toggleSoundMute}
          onFlagProblem={() => tools.saveFlag("")}
          shortcutsOpen={shortcutsOpen}
          onShortcutsOpenChange={setShortcutsOpen}
        />
      }
    >
      {problemLoading && problem.id === EMPTY_PROBLEM.id ? (
        <section
          role="status"
          aria-live="polite"
          data-testid="session-problem-loading"
          className="atelier-hero-sheet mx-auto flex min-h-[300px] w-full min-w-0 max-w-[660px] flex-col justify-between border-t-2 border-t-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))] p-4 sm:p-8"
        >
          <div className="space-y-3">
            <div className="h-3.5 w-40 rounded bg-[var(--surface-2)]" />
            <div className="h-6 w-3/4 rounded bg-[var(--surface-2)]" />
            <div className="h-6 w-1/2 rounded bg-[var(--surface-2)]" />
          </div>
          <p className="font-mono text-[11px] text-[var(--muted)]">Preparing problem…</p>
        </section>
      ) : (
        <section className="atelier-hero-sheet malex-card-enter mx-auto w-full min-w-0 max-w-[660px] border-t-2 border-t-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))] p-3.5 sm:p-8 landscape-compact:p-4">
          <div
            data-testid="session-drill-header"
            className="flex flex-nowrap items-center justify-between gap-2"
          >
            <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 sm:flex-row sm:items-center sm:gap-2">
              <h1
                title={drillHeading}
                className="min-w-0 truncate text-xs font-medium text-[var(--muted)] sm:text-sm"
              >
                {drillHeading}
              </h1>
              {mode === "lesson" && currentMastery?.status !== "mastered" ? (
                <span
                  data-testid="session-kp-gate-status"
                  className={
                    kpGate.needsRecovery
                      ? "w-fit shrink-0 rounded-full border border-[color-mix(in_srgb,var(--ochre)_40%,var(--hairline))] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] font-medium leading-tight text-[var(--ochre)] sm:px-2.5 sm:text-[11px]"
                      : "w-fit shrink-0 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] leading-tight text-[var(--muted)] sm:px-2.5 sm:text-[11px]"
                  }
                >
                  {kpGateStatusLabel(kpGate)}
                </span>
              ) : null}
            </div>

            {!feedback && !isQuiz ? (
              <div
                role="tablist"
                aria-label="Answer input mode"
                onKeyDown={(event) =>
                  handleTabListKeyDown(
                    event,
                    [{ id: "type" }, { id: "choice" }],
                    answerMode,
                    setAnswerMode,
                    "session-mode-tab",
                  )
                }
                className="flex shrink-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-0.5 text-xs"
              >
                <button
                  id="session-mode-tab-type"
                  type="button"
                  role="tab"
                  tabIndex={answerMode === "type" ? 0 : -1}
                  aria-selected={answerMode === "type"}
                  onClick={() => setAnswerMode("type")}
                  className={
                    answerMode === "type"
                      ? "inline-flex min-h-11 items-center justify-center rounded-[calc(var(--radius)-2px)] bg-[var(--surface)] px-2.5 font-medium text-[var(--ink)] shadow-2xs sm:min-h-9 sm:px-3 tablet-touch:min-h-11 tablet-touch:min-w-11"
                      : "inline-flex min-h-11 items-center justify-center rounded-[calc(var(--radius)-2px)] px-2.5 text-[var(--muted)] hover:text-[var(--ink)] sm:min-h-9 sm:px-3 tablet-touch:min-h-11 tablet-touch:min-w-11"
                  }
                >
                  Type
                </button>
                <button
                  id="session-mode-tab-choice"
                  type="button"
                  role="tab"
                  tabIndex={answerMode === "choice" ? 0 : -1}
                  aria-selected={answerMode === "choice"}
                  onClick={() => setAnswerMode("choice")}
                  className={
                    answerMode === "choice"
                      ? "inline-flex min-h-11 items-center justify-center rounded-[calc(var(--radius)-2px)] bg-[var(--surface)] px-2.5 font-medium text-[var(--ink)] shadow-2xs sm:min-h-9 sm:px-3 tablet-touch:min-h-11 tablet-touch:min-w-11"
                      : "inline-flex min-h-11 items-center justify-center rounded-[calc(var(--radius)-2px)] px-2.5 text-[var(--muted)] hover:text-[var(--ink)] sm:min-h-9 sm:px-3 tablet-touch:min-h-11 tablet-touch:min-w-11"
                  }
                >
                  Choices
                </button>
              </div>
            ) : null}
          </div>

          <SessionDrillAnswerArea
            problem={problem}
            questionIndex={questionIndex}
            activeNode={activeNode}
            isQuiz={isQuiz}
            isBoss={isBoss}
            activeSentinel={activeSentinel}
            activeBossSlot={activeBossSlot}
            synthesizedSkills={problemBundle.synthesizedSkills}
            synthesisSource={problemBundle.synthesisSource}
            quizOutcomes={quizOutcomes}
            sessionTotal={sessionTotal}
            hasFeedback={Boolean(feedback)}
            feedbackCorrect={Boolean(feedback?.correct)}
            codexAhaText={tools.codexAhaText}
            showCodexAha={tools.showCodexAha}
            onHideCodexAha={tools.hideCodexAha}
            transferTag={transferTag}
            showHint={showHint}
            onToggleHint={toggleHint}
            guideCursor={guideCursor}
            onAdvanceGuide={() =>
              setGuideCursor((n) => Math.min(problem.steps.length, n + 1))
            }
            onStartGuide={() => setGuideCursor((n) => (n > 0 ? n : 1))}
            onApplyStepAnswer={applyStepAnswer}
            answerMode={answerMode}
            mathDoc={mathDoc}
            typed={typed}
            onMathDocChange={(next) => {
              setMathDoc(next);
              if (formatNudge) setFormatNudge(null);
            }}
            inputRef={inputRef}
            useThumbPad={useThumbPad}
            hardwareKeyboardDetected={hardwareKeyboardDetected}
            onToggleThumbPad={toggleThumbPad}
            formatCue={formatCue}
            formatNudge={formatNudge}
            keypadMode={keypadMode}
            functionsPinned={functionsPinned}
            onFunctionsPinnedChange={setFunctionsPinned}
            onInsertToken={insertToken}
            onBackspaceToken={backspaceToken}
            onSubmitAnswer={submitAnswer}
          />

          {feedback ? (
            <SessionDrillFeedbackPanel
              problem={problem}
              activeNode={activeNode}
              answerMode={answerMode}
              feedback={feedback}
              deltaLabel={deltaLabel}
              flowCombo={flowCombo}
              isQuiz={isQuiz}
              canUseCopilot={canUseCopilot}
              stepCursor={stepCursor}
              onAdvanceStep={() =>
                setStepCursor((n) => Math.min(problem.steps.length, n + 1))
              }
              onShowAllSteps={() => setStepCursor(problem.steps.length)}
              onOpenCopilot={tools.openCopilotDrawer}
              savedTakeawayKey={tools.savedTakeawayKey}
              onSaveTakeaway={tools.saveTakeaway}
              activeRescueTarget={recovery.activeRescueTarget}
              rescueSalt={recovery.rescueSalt}
              seedBase={seedBase}
              onRescueComplete={recovery.handleRescueComplete}
              onReturnFromRescue={handleReturnFromRescue}
              goalReached={goalReached}
              nextBtnRef={nextBtnRef}
              isSubmitGestureActive={submitLatch.isActive}
              onFreshTwin={handleFreshTwin}
              onNextProblem={handleNextProblem}
            />
          ) : null}

          {phase === "drill" && activeNodeId && problem.id !== EMPTY_PROBLEM.id ? (
            <FlagProblemBar
              flagged={tools.flaggedIds.has(problem.id)}
              note={tools.flagNoteDraft}
              noteStatus={tools.flagNoteStatus}
              onFlag={() => tools.saveFlag("")}
              onNoteChange={(value) => {
                tools.setFlagNoteDraft(value);
                tools.setFlagNoteStatus(null);
              }}
              onSaveNote={() => {
                tools.saveFlag(tools.flagNoteDraft);
                tools.setFlagNoteStatus("Note saved");
              }}
            />
          ) : null}
        </section>
      )}
    </WorkbenchLayout>
  );
}
