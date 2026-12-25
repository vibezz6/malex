"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Flag,
  Lightbulb,
  PenTool,
  Sparkles,
  Timer,
  Volume2,
  VolumeX,
} from "lucide-react";
import { pinNote, readNotes, saveNote } from "@/features/prep/study";
import { handleTabListKeyDown } from "@/lib/a11y/tabKeyNav";
import { MathText } from "@/features/stem/desk/StemMath";
import {
  awardCodexPinXp,
  CODEX_PIN_XP,
  sanitizeStreamingMath,
  type CopilotHintTier,
} from "./copilotEngine";
import { checkMathAnswer } from "./answerCheck";
import { LessonDiagram } from "./LessonDiagram";
import { difficultyForMastery } from "./difficulty";
import { generateProblem } from "./generators";
import { LESSON_TRANSFER_PATTERNS } from "./lessonTransfer";
import { drillProblemSeed } from "./quickCheckSeeds";
import {
  advanceFlowCombo,
  computeFlowBonusXp,
  INITIAL_FLOW_COMBO,
  type FlowComboState,
} from "./flowCombo";
import { DOMAIN_LABELS, getNode, getNodeStatus } from "./graph";
import { LockedSectorGate } from "./LockedSectorGate";
import { PrereqRescueCard } from "./PrereqRescueCard";
import {
  applyPrereqRescueCompletion,
  shouldTriggerPrereqRescue,
  type PrereqRescueTarget,
} from "./prereqRescue";
import { generateSentinelBossProblem } from "./sentinelExam";
import { generateFreshTransferTwin, generateTransferOrBridgeProblem } from "./transferExam";
import { hasTransferPack, type TransferTagInfo } from "./transferRegistry";
import {
  awardSentinelCrest,
  getTierSentinel,
  pickSentinelBossQueue,
  SENTINEL_BOSS_SEGMENTS,
  SENTINEL_PASS_THRESHOLD,
  type SynthesizedSkillTag,
} from "./sentinels";
import { MASTERY_THRESHOLD, recordAttempt } from "./mastery";
import {
  isSoundMuted,
  playCorrectChime,
  playMasteryArpeggio,
  playMissSoft,
  setSoundMuted,
} from "./soundEngine";
import { formatQuizCountdown, quizQuestionLimitMs, quizSessionLimitMs, wholeQuizCountdown } from "./quizClock";
import {
  detectFormatOnlyMismatch,
  diagnoseMistake,
  diagnoseMistakeOrFallback,
  generateFreshTwin,
} from "./mentor";
import {
  createKpGateState,
  kpGateStatusLabel,
  recordKpAttempt,
  shouldAutoWeaveTransfer,
  type KpGateState,
} from "./kpGate";
import {
  decrementMistakeSlip,
  listSlipRepairTargets,
  recordBridgeCompletion,
  recordMistakeSlip,
  recordTransferCompletion,
} from "./storage";
import { formatAnswerGuidance } from "./answerFormat";
import { formatChoiceToMath } from "./MathFormat";
import { MathInputBox } from "./MathInputBox";
import {
  createEmptyMathDoc,
  deleteBackward,
  insertKeypadToken,
  parseExpressionToMathDoc,
  serializeMathDoc,
  type MathDoc,
} from "./mathInputModel";
import { MathKeypad } from "./MathKeypad";
import { MathWorkbench, ScratchpadToggle, WorkbenchLayout } from "./MathWorkbench";
import {
  interludeOnAdvance,
  type InterludeStage,
  type SeenInterludes,
} from "./lessonStages";
import {
  isKeyboardActivation,
  sessionKeyAction,
  type SessionPhase,
} from "./sessionKeys";
import {
  parseSeedFromProblemId,
  readFlaggedProblems,
  upsertFlaggedProblem,
} from "./flaggedProblems";
import { useWorkbenchPrefs } from "./workbenchPrefs";
import {
  pickComebackReviewNodeIds,
  pickInterleavedReviewNodeIds,
  pickMixedQuizNodeIds,
} from "./taskFeed";
import type { FireCreditDetail, FluencyBand, GeneratedProblem, MathTier } from "./types";
import { useDeltaMuState } from "./useDeltaMuState";
import {
  describeKeyTarget,
  FlagProblemBar,
  keypadModeForProblem,
  refreshedMemoryLine,
  StudioHud,
  type StudioMobileAction,
} from "./session/SessionChrome";
import { GuidedStepCheck } from "./session/GuidedStepCheck";
import { SessionInterludeStage, SessionLearnStage } from "./session/SessionLearnStage";
import { SessionCompletionView, SlipsCompletionView } from "./session/SessionCompletionCascade";

interface SessionPlayerProps {
  mode: "lesson" | "review" | "quiz" | "slips";
  nodeId?: string;
  tier?: number;
  comeback?: boolean;
  boss?: boolean;
  transfer?: boolean;
  bridgeSlug?: string;
}

interface FeedbackState {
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

const PACE_LABELS: Record<FluencyBand, string> = {
  fast: "Fast pace",
  steady: "Steady pace",
  slow: "Slow pace",
};


/** Lesson item 1 and every third review item. A pinned core pattern still wins. */
const FORCED_OPENER_PATTERN: Record<string, string> = {
  "derivatives-power-chain": "difference-quotient",
  "limits-continuity": "canceled-limit",
  "definite-integrals": "ftc-both-bounds",
  "derivative-applications": "interval-extremum",
};

const EMPTY_PROBLEM: GeneratedProblem = {
  id: "empty",
  nodeId: "",
  prompt: "",
  answer: "",
  acceptableAnswers: [],
  choices: [],
  hint: "",
  steps: [],
  targetSeconds: 30,
};

export function SessionPlayer({ mode, nodeId, tier, comeback = false, boss = false, transfer = false, bridgeSlug }: SessionPlayerProps) {
  const { state, ready, commitState } = useDeltaMuState();
  const {
    open: scratchpadOpen,
    paper: scratchpadPaper,
    tab: workbenchTab,
    setOpen: setScratchpadOpen,
    setPaper: setScratchpadPaper,
    setTab: setWorkbenchTab,
    toggleOpen: toggleScratchpad,
  } = useWorkbenchPrefs();
  const node = nodeId ? getNode(nodeId) : undefined;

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

  // Lessons start on the "learn" card unless already mastered/reviewing.
  // Slip repair starts in the drill so a cleared pattern is never a Learn card.
  const [phase, setPhase] = useState<SessionPhase>(
    isReview || isQuiz || isSlips ? "drill" : "learn",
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
  const [twinTransferTag, setTwinTransferTag] = useState<TransferTagInfo | null>(null);
  const [useThumbPad, setUseThumbPad] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    if (window.matchMedia("(pointer: coarse)").matches) {
      setUseThumbPad(true);
    }
  }, []);
  const [showHint, setShowHint] = useState(false);
  const [formatNudge, setFormatNudge] = useState<string | null>(null);
  const [formatNudgeUsed, setFormatNudgeUsed] = useState(false);
  const [savedTakeawayKey, setSavedTakeawayKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [sessionXp, setSessionXp] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionTotal, setSessionTotal] = useState(0);
  const [fireSummary, setFireSummary] = useState<string[]>([]);
  const [fireDetailsSummary, setFireDetailsSummary] = useState<FireCreditDetail[]>([]);
  const [flowCombo, setFlowCombo] = useState<FlowComboState>(INITIAL_FLOW_COMBO);
  const [soundMuted, setSoundMutedState] = useState<boolean>(false);
  const [pendingReclaim, setPendingReclaim] = useState(false);
  const [seedBase, setSeedBase] = useState(1);

  useEffect(() => {
    setSoundMutedState(isSoundMuted());
    setSeedBase(Math.floor(Math.random() * 100000) + 1);
  }, []);
  const [twin, setTwin] = useState<GeneratedProblem | null>(null);
  const [pinnedPatternId, setPinnedPatternId] = useState<string | null>(null);
  const [stepCursor, setStepCursor] = useState(1);
  const [guideCursor, setGuideCursor] = useState(0);
  const [copilotAssisted, setCopilotAssisted] = useState(false);
  const [consecutiveMisses, setConsecutiveMisses] = useState(0);
  const [consecutiveUnassistedMisses, setConsecutiveUnassistedMisses] = useState(0);
  const [activeRescueTarget, setActiveRescueTarget] = useState<PrereqRescueTarget | null>(null);
  const [rescueSalt, setRescueSalt] = useState(1);
  const [codexAhaText, setCodexAhaText] = useState<string | null>(null);
  const [showCodexAha, setShowCodexAha] = useState(true);
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(() => new Set());
  const [flagNoteDraft, setFlagNoteDraft] = useState("");
  const [flagNoteStatus, setFlagNoteStatus] = useState<string | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const inputRef = useRef<HTMLInputElement | null>(null);
  const nextBtnRef = useRef<HTMLButtonElement | null>(null);
  const focusAnswerRef = useRef(false);
  const twinSalt = useRef(0);
  const attemptLock = useRef(false);
  const depthCompletionRecordedRef = useRef(false);
  const priorScoreRef = useRef(0);
  const submitGestureRef = useRef(false);
  const submitGestureFrameRef = useRef<number | null>(null);
  const [quizStartedAt, setQuizStartedAt] = useState(0);
  const [quizNowMs, setQuizNowMs] = useState(0);
  const [bossCrestAwardedXp, setBossCrestAwardedXp] = useState(0);
  const [quizOutcomes, setQuizOutcomes] = useState<
    Array<{ nodeId: string; correct: boolean; responseMs: number; fluency: FluencyBand }>
  >([]);

  const clearSubmitGesture = useCallback(() => {
    submitGestureRef.current = false;
    if (submitGestureFrameRef.current !== null) {
      cancelAnimationFrame(submitGestureFrameRef.current);
      submitGestureFrameRef.current = null;
    }
  }, []);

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

  const problemBundle = useMemo<{
    problem: GeneratedProblem;
    synthesizedSkills: SynthesizedSkillTag[];
    synthesisSource: "synthesis" | "fallback" | null;
    transferTag: TransferTagInfo | null;
  }>(() => {
    if (!activeNodeId) {
      return { problem: EMPTY_PROBLEM, synthesizedSkills: [], synthesisSource: null, transferTag: null };
    }
    const problemSeed = drillProblemSeed(seedBase, activeNodeId, questionIndex);
    if (isBoss && quizTier && activeBossSlot) {
      const bossResult = generateSentinelBossProblem({
        tier: quizTier,
        slot: activeBossSlot,
        seed: problemSeed,
      });
      return {
        problem: bossResult.problem,
        synthesizedSkills: bossResult.synthesizedSkills,
        synthesisSource: bossResult.source,
        transferTag: null,
      };
    }
    const opensForcedPattern =
      !isQuiz &&
      !isSlips &&
      !isInterleaved &&
      ((mode === "lesson" && questionIndex === 0) ||
        (mode === "review" && questionIndex % 3 === 0));
    const patternId =
      pinnedPatternId ??
      (isSlips ? activeSlipTarget?.problemPatternId : undefined) ??
      (opensForcedPattern ? FORCED_OPENER_PATTERN[activeNodeId] : undefined);
    if (transfer || bridgeSlug || questionAutoTransfer) {
      const transferResult = generateTransferOrBridgeProblem({
        nodeId: activeNodeId,
        seed: problemSeed,
        difficulty: questionDifficulty,
        patternId,
        transfer: transfer || questionAutoTransfer,
        bridgeSlug,
      });
      return {
        problem: transferResult.problem,
        synthesizedSkills: [],
        synthesisSource: null,
        transferTag: transferResult.tag,
      };
    }
    return {
      problem: generateProblem(activeNodeId, problemSeed, questionDifficulty, patternId),
      synthesizedSkills: [],
      synthesisSource: null,
      transferTag: null,
    };
  }, [
    activeBossSlot,
    activeNodeId,
    activeSlipTarget?.problemPatternId,
    bridgeSlug,
    isBoss,
    isInterleaved,
    isQuiz,
    isSlips,
    mode,
    pinnedPatternId,
    questionDifficulty,
    questionAutoTransfer,
    questionIndex,
    quizTier,
    seedBase,
    transfer,
  ]);
  const baseProblem = problemBundle.problem;
  const synthesizedSkills = problemBundle.synthesizedSkills;
  const synthesisSource = problemBundle.synthesisSource;
  const transferTag = twin ? twinTransferTag : problemBundle.transferTag;
  const problem = twin ?? baseProblem;
  const formatCue = formatAnswerGuidance(problem);
  const keypadMode = keypadModeForProblem(activeNode?.tier, problem);

  useEffect(() => {
    setFlaggedIds(new Set(readFlaggedProblems().map((item) => item.id)));
  }, []);

  useEffect(() => {
    setFlagNoteDraft("");
    setFlagNoteStatus(null);
    setFormatNudge(null);
    setFormatNudgeUsed(false);
    setSavedTakeawayKey(null);
  }, [problem.id]);

  useEffect(() => {
    if (phase === "drill" && !feedback) {
      startTimeRef.current = Date.now();
    }
    if (!feedback) {
      attemptLock.current = false;
      clearSubmitGesture();
    }
  }, [clearSubmitGesture, phase, questionIndex, feedback]);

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

  useEffect(() => {
    clearSubmitGesture();
    depthCompletionRecordedRef.current = false;
  }, [bridgeSlug, clearSubmitGesture, mode, nodeId, tier, transfer]);

  const currentMastery = node ? state.mastery[node.id] : undefined;
  const masteryPct = currentMastery?.masteryScore ?? 0;
  const goalReached =
    (isQuiz && sessionTotal >= quizTargetCount) ||
    (isInterleaved && reviewNodes.length > 0 && sessionTotal >= reviewNodes.length) ||
    (isSlips && slipTargets.length > 0 && sessionCorrect >= slipTargets.length) ||
    (isReview && !isInterleaved && sessionCorrect >= 3) ||
    (!isQuiz &&
      !isReview &&
      !isSlips &&
      (activeNodeId
        ? (state.mastery[activeNodeId]?.masteryScore ?? 0) >= MASTERY_THRESHOLD
        : false));

  const submitAnswer = useCallback(
    (rawInput: string, opts?: { timedOut?: boolean }) => {
      if (!activeNodeId || feedback || attemptLock.current) return;
      const timedOut = opts?.timedOut === true;

      // 1-chance calm format nudge on lessons & reviews: equivalent math value that only needs reformatting
      if (!isQuiz && !timedOut && !formatNudgeUsed) {
        const formatMsg = detectFormatOnlyMismatch(problem, rawInput);
        if (formatMsg) {
          setFormatNudge(formatMsg);
          setFormatNudgeUsed(true);
          playMissSoft(true);
          clearSubmitGesture();
          requestAnimationFrame(() => inputRef.current?.focus());
          return;
        }
      }

      setFormatNudge(null);
      attemptLock.current = true;
      const limitMs = quizQuestionLimitMs(problem.targetSeconds);
      const responseMs = timedOut
        ? limitMs
        : Math.max(400, Date.now() - startTimeRef.current);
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
      priorScoreRef.current = priorScore;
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
      });
      if (kpStep) setKpGate(kpStep.nextGate);
      setFlowCombo(nextFlow);
      if (pendingReclaim) setPendingReclaim(false);

      if (outcome.newlyMastered) {
        playMasteryArpeggio();
      } else if (correct) {
        playCorrectChime(Math.max(1, nextFlow.streak), Boolean(outcome.reclaimed));
      } else {
        playMissSoft(nextFlow.shieldAbsorbed);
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
      let crestXpBonus = 0;
      const eventsToPush = persisted.events[0] ? [persisted.events[0]] : [];

      if (
        isBoss &&
        quizTier &&
        nextTotal >= SENTINEL_BOSS_SEGMENTS &&
        nextCorrect >= SENTINEL_PASS_THRESHOLD
      ) {
        const crest = awardSentinelCrest(persisted, quizTier);
        if (crest.awarded) {
          persisted = crest.state;
          crestXpBonus = crest.xpAwarded;
          setBossCrestAwardedXp(crest.xpAwarded);
          const crestEvent = persisted.events[0];
          if (crestEvent && !eventsToPush.some((ev) => ev.id === crestEvent.id)) {
            eventsToPush.push(crestEvent);
          }
          playMasteryArpeggio();
        }
      }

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
        !depthCompletionRecordedRef.current
      ) {
        depthCompletionRecordedRef.current = true;
        const sessionAcc = Math.round((nextCorrect / Math.max(1, nextTotal)) * 100);
        if (bridgeSlug) {
          persisted = recordBridgeCompletion(persisted, bridgeSlug, sessionAcc);
        } else if (transfer && activeNodeId) {
          persisted = recordTransferCompletion(persisted, activeNodeId, sessionAcc);
        }
      }

      commitState(persisted, eventsToPush);

      setSessionXp((x) => x + outcome.xpEarned + crestXpBonus);
      setSessionTotal((t) => t + 1);
      if (correct) {
        setSessionCorrect((c) => c + 1);
        setConsecutiveMisses(0);
        setConsecutiveUnassistedMisses(0);
        setActiveRescueTarget(null);
      } else {
        setConsecutiveMisses((n) => n + 1);
        setConsecutiveUnassistedMisses(nextUnassistedMisses);
        const rescueTarget = shouldTriggerPrereqRescue({
          mode,
          correct,
          assisted,
          consecutiveUnassistedMisses: nextUnassistedMisses,
          nodeId: activeNodeId,
          state: persisted,
        });
        if (rescueTarget) {
          setRescueSalt((s) => s + 1);
          setActiveRescueTarget(rescueTarget);
        }
      }
      if (outcome.fireCreditedNodeIds.length > 0) {
        setFireSummary((prev) =>
          Array.from(new Set([...prev, ...outcome.fireCreditedNodeIds])),
        );
      }
      if (outcome.fireDetails.length > 0) {
        setFireDetailsSummary((prev) => {
          const map = new Map(prev.map((d) => [d.nodeId, d]));
          for (const d of outcome.fireDetails) {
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
        });
      }
      if (isQuiz) {
        setQuizOutcomes((prev) => [
          ...prev,
          {
            nodeId: activeNodeId,
            correct,
            responseMs,
            fluency: outcome.fluency,
          },
        ]);
      }

      setStepCursor(1);
      const rescuedTitles: string[] = [];
      if (!correct && outcome.rescuedNodeIds.length > 0) {
        for (const id of outcome.rescuedNodeIds) {
          const title = getNode(id)?.shortTitle.trim() ?? "";
          if (!title || rescuedTitles.includes(title)) continue;
          rescuedTitles.push(title);
        }
      }
      setFeedback({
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
      });
    },
    [activeNodeId, bridgeSlug, clearSubmitGesture, commitState, consecutiveUnassistedMisses, copilotAssisted, feedback, flowCombo, formatNudgeUsed, guideCursor, isBoss, isInterleaved, isQuiz, isReview, isSlips, kpGate, mode, pendingReclaim, problem, quizTier, sessionCorrect, sessionTotal, state, transfer],
  );

  const quizTotalLimitMs = useMemo(
    () =>
      quizSessionLimitMs(
        quizNodes.map((id) => getNode(id)?.targetSeconds ?? 24),
        { isUnitExam: isBoss },
      ),
    [isBoss, quizNodes],
  );

  const handleNextProblem = useCallback(() => {
    clearSubmitGesture();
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
    setTwin(null);
    setTwinTransferTag(null);
    setActiveRescueTarget(null);
    setStepCursor(1);
    setFeedback(null);
    setShowHint(false);
    setTyped("");
    // Whole-quiz clock runs continuously across the quiz rather than resetting per problem.
    setQuestionIndex((i) => i + 1);
  }, [activeNodeId, clearSubmitGesture, goalReached, mode, seenInterludes, setTyped, state.mastery]);

  const handleContinueInterlude = useCallback(() => {
    clearSubmitGesture();
    const core =
      mode === "lesson" && interludeStage === 2 && activeNodeId
        ? LESSON_TRANSFER_PATTERNS[activeNodeId]?.core
        : undefined;
    setPinnedPatternId(core ?? null);
    setTwin(null);
    setTwinTransferTag(null);
    setFeedback(null);
    setShowHint(false);
    setTyped("");
    setStepCursor(1);
    setGuideCursor(0);
    setCopilotAssisted(false);
    setQuestionIndex((i) => i + 1);
    setPhase("drill");
  }, [activeNodeId, clearSubmitGesture, interludeStage, mode, setTyped]);

  const saveFlag = useCallback(
    (note: string) => {
      if (!activeNodeId || problem.id === EMPTY_PROBLEM.id) return;
      const difficulty = problem.difficulty ?? questionDifficulty;
      const next = upsertFlaggedProblem({
        id: problem.id,
        nodeId: problem.nodeId,
        patternId: problem.patternId ?? null,
        seed: parseSeedFromProblemId(problem.id, problem.nodeId, difficulty),
        difficulty,
        prompt: problem.prompt,
        answer: problem.answer,
        userAnswer: feedback ? feedback.userAnswer : typed,
        note,
        createdAt: Date.now(),
      });
      setFlaggedIds(new Set(next.map((item) => item.id)));
    },
    [activeNodeId, feedback, problem, questionDifficulty, typed],
  );

  const handleFreshTwin = useCallback(() => {
    clearSubmitGesture();
    setPendingReclaim(Boolean(feedback && !feedback.correct));
    twinSalt.current += 1;
    const twinSeed = (seedBase + questionIndex * 7919 + twinSalt.current * 104729) >>> 0;
    if (transfer || bridgeSlug || questionAutoTransfer) {
      const nextTransfer = generateFreshTransferTwin({
        currentPrompt: problem.prompt,
        nodeId: problem.nodeId,
        seed: twinSeed,
        difficulty: problem.difficulty ?? questionDifficulty,
        transfer: transfer || questionAutoTransfer,
        bridgeSlug,
      });
      setTwin(nextTransfer.problem);
      setTwinTransferTag(nextTransfer.tag);
    } else {
      const next = generateFreshTwin(problem, twinSeed);
      setTwin(next);
      setTwinTransferTag(null);
    }
    setActiveRescueTarget(null);
    setGuideCursor(0);
    setCopilotAssisted(false);
    setStepCursor(1);
    setFeedback(null);
    setShowHint(false);
    setTyped("");
  }, [bridgeSlug, clearSubmitGesture, feedback, problem, questionAutoTransfer, questionDifficulty, questionIndex, seedBase, setTyped, transfer]);

  const handleRescueComplete = useCallback(
    (payload: { prereqNodeId: string; totalResponseMs: number }) => {
      const result = applyPrereqRescueCompletion(state, payload);
      commitState(result.state, [result.event]);
      setSessionXp((x) => x + result.xpAwarded);
      setConsecutiveMisses(0);
      setConsecutiveUnassistedMisses(0);
    },
    [commitState, state],
  );

  const handleReturnFromRescue = useCallback(() => {
    setActiveRescueTarget(null);
    setConsecutiveMisses(0);
    setConsecutiveUnassistedMisses(0);
    handleFreshTwin();
  }, [handleFreshTwin]);

  const toggleSoundMute = useCallback(() => {
    setSoundMutedState((prev) => {
      const next = !prev;
      setSoundMuted(next);
      return next;
    });
  }, []);

  // Resurface learner's own pinned Codex Aha! note for the active node (hidden in timed quizzes)
  useEffect(() => {
    if (isQuiz || !activeNodeId) {
      setCodexAhaText(null);
      return;
    }
    const latest = readNotes().find((item) => item.topicId === activeNodeId);
    setCodexAhaText(latest?.text ?? null);
    setShowCodexAha(true);
  }, [activeNodeId, isQuiz]);

  const openCopilotDrawer = useCallback(() => {
    if (isQuiz) return;
    setScratchpadOpen(true);
    setWorkbenchTab("copilot");
  }, [isQuiz, setScratchpadOpen, setWorkbenchTab]);

  const toggleTutorDrawer = useCallback(() => {
    if (isQuiz) return;
    if (scratchpadOpen && workbenchTab === "copilot") {
      setScratchpadOpen(false);
    } else {
      setScratchpadOpen(true);
      setWorkbenchTab("copilot");
    }
  }, [isQuiz, scratchpadOpen, setScratchpadOpen, setWorkbenchTab, workbenchTab]);

  const toggleScratchpadDrawer = useCallback(() => {
    if (scratchpadOpen && !isQuiz && workbenchTab === "copilot") {
      setWorkbenchTab("draw");
      return;
    }
    if (!scratchpadOpen && workbenchTab === "copilot") {
      setWorkbenchTab("draw");
      setScratchpadOpen(true);
      return;
    }
    toggleScratchpad();
  }, [isQuiz, scratchpadOpen, setScratchpadOpen, setWorkbenchTab, toggleScratchpad, workbenchTab]);

  const handleCopilotAssist = useCallback(
    (tier: CopilotHintTier) => {
      if (!isQuiz && tier >= 2) setCopilotAssisted(true);
    },
    [isQuiz],
  );

  const handleCodexPin = useCallback(
    (pinText: string, pinKey: string) => {
      if (!activeNodeId) return;
      const outcome = awardCodexPinXp(state, activeNodeId, pinKey);
      if (outcome.awarded) {
        const latestEvent = outcome.state.events[0];
        commitState(outcome.state, latestEvent ? [latestEvent] : []);
        setSessionXp((x) => x + CODEX_PIN_XP);
      }
      setCodexAhaText(pinText);
      setShowCodexAha(true);
    },
    [activeNodeId, commitState, state],
  );

  useEffect(() => {
    if ((isInterleaved && reviewNodes.length === 0) || activeRescueTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const action = sessionKeyAction({
        key: e.key,
        metaKey: e.metaKey,
        ctrlKey: e.ctrlKey,
        altKey: e.altKey,
        repeat: e.repeat,
        isComposing: e.isComposing,
        phase,
        hasFeedback: feedback !== null,
        answerMode,
        choiceCount: problem.choices.length,
        target: describeKeyTarget(e.target),
        advanceArmed: !submitGestureRef.current,
        hintsEnabled: !isQuiz,
      });
      if (action === "ignore") return;
      e.preventDefault();
      if (action === "check") {
        if (typed.trim()) {
          submitGestureRef.current = true;
          submitAnswer(typed);
        }
        return;
      }
      if (action === "advance") {
        if (submitGestureRef.current) return;
        const recoveryPrimary = !isQuiz && Boolean(feedback && (!feedback.correct || feedback.assisted));
        if (recoveryPrimary) {
          handleFreshTwin();
        } else {
          handleNextProblem();
        }
        return;
      }
      if (action === "continueInterlude") {
        handleContinueInterlude();
        return;
      }
      if (action === "hint") {
        setShowHint((open) => !open);
        return;
      }
      if (action === "toggleScratchpad") {
        toggleScratchpadDrawer();
        return;
      }
      const choice = problem.choices[action.choice];
      if (choice !== undefined) submitAnswer(choice);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeRescueTarget,
    answerMode,
    feedback,
    handleContinueInterlude,
    handleFreshTwin,
    handleNextProblem,
    isInterleaved,
    isQuiz,
    phase,
    problem.choices,
    reviewNodes.length,
    submitAnswer,
    toggleScratchpadDrawer,
    typed,
  ]);

  useEffect(() => {
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key !== "Enter") return;
      if (submitGestureFrameRef.current !== null) {
        cancelAnimationFrame(submitGestureFrameRef.current);
      }
      submitGestureFrameRef.current = requestAnimationFrame(() => {
        submitGestureFrameRef.current = null;
        submitGestureRef.current = false;
      });
    };
    const onBlur = () => {
      clearSubmitGesture();
    };
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      if (submitGestureFrameRef.current !== null) {
        cancelAnimationFrame(submitGestureFrameRef.current);
        submitGestureFrameRef.current = null;
      }
    };
  }, [clearSubmitGesture]);

  useEffect(() => {
    if (!focusAnswerRef.current || answerMode !== "type") return;
    const el = inputRef.current;
    if (!el) return;
    focusAnswerRef.current = false;
    el.focus();
  }, [answerMode, phase, typed]);

  useEffect(() => {
    if (phase === "drill" && feedback) {
      nextBtnRef.current?.focus({ preventScroll: true });
    }
  }, [feedback, phase]);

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

  if (isInterleaved && reviewNodes.length === 0) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
        <div className="mx-auto w-full min-w-0 max-w-xl rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8">
          <p className="prep-meta">Smart Review</p>
          <h1 className="prep-display mt-2">Nothing is ready to mix yet</h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
            Smart review mixes mastered topics in one sitting. Continue on
            Today&rsquo;s Feed, and this queue will be here once a topic is mastered.
          </p>
          <Link
            href="/today"
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <span>Back to Today</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
    );
  }

  if (isSlips && slipTargets.length === 0) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
        <div className="mx-auto w-full min-w-0 max-w-xl rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8">
          <p className="prep-meta">Mistake Practice</p>
          <h1 className="prep-display mt-2">No recurring slips to repair</h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
            Recurring slips show up here after a miss. Keep practicing, and this
            sprint will be ready when a pattern comes back.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/today"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>Back to Today</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href="/map"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
            >
              <span>Knowledge Map</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isQuiz && !isInterleaved && !isSlips && !node) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
        <div className="mx-auto w-full min-w-0 max-w-xl rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)]">
          <h1 className="text-lg font-semibold text-[var(--ink)]">Topic not found</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            That concept ID doesn&rsquo;t exist in the curriculum graph.
          </p>
          <Link
            href="/map"
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--accent-text)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            <span>Back to Knowledge Map</span>
          </Link>
        </div>
      </div>
    );
  }

  if (mode === "lesson" && node && getNodeStatus(node.id, state.mastery) === "locked") {
    return <LockedSectorGate node={node} mastery={state.mastery} />;
  }

  // =========================================================================
  // PHASE 1: LEARN CARD & INTERLUDES (Extracted to session/SessionLearnStage)
  // =========================================================================
  if (phase === "learn" && node) {
    return (
      <SessionLearnStage
        node={node}
        masteryPct={masteryPct}
        scratchpadOpen={scratchpadOpen}
        scratchpadPaper={scratchpadPaper}
        workbenchTab={workbenchTab}
        onScratchpadPaperChange={setScratchpadPaper}
        onWorkbenchTabChange={setWorkbenchTab}
        onToggleScratchpad={toggleScratchpad}
        onCloseScratchpad={() => setScratchpadOpen(false)}
        onApplyStepAnswer={applyStepAnswer}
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
        onContinueInterlude={handleContinueInterlude}
      />
    );
  }

  // =========================================================================
  // PHASE 3: COMPLETE / MASTERY CELEBRATION (Extracted to session/SessionCompletionCascade)
  // =========================================================================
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
          setQuizOutcomes([]);
          setFeedback(null);
          setTyped("");
          const restarted = Date.now();
          setQuizStartedAt(restarted);
          setQuizNowMs(restarted);
        }}
      />
    );
  }

  // =========================================================================
  // PHASE 2: MASTERY DRILL
  // =========================================================================
  const progressValue = isSlips
    ? Math.min(100, Math.round((sessionTotal / Math.max(1, slipTargets.length)) * 100))
    : isQuiz
      ? Math.min(100, Math.round((sessionTotal / quizTargetCount) * 100))
      : isInterleaved
        ? Math.min(100, Math.round((sessionTotal / Math.max(1, reviewNodes.length)) * 100))
        : isReview
          ? Math.min(100, Math.round((sessionCorrect / 3) * 100))
          : masteryPct;
  const problemOrdinal = Math.min(
    reviewNodes.length,
    sessionTotal + (feedback ? 0 : 1),
  );

  const wholeClock = wholeQuizCountdown({
    startedAt: quizStartedAt,
    limitMs: quizTotalLimitMs,
    now: quizNowMs,
  });

  const deltaLabel =
    feedback === null
      ? ""
      : isQuiz
        ? feedback.correct
          ? `Review extended · ${PACE_LABELS[feedback.fluency]}`
          : feedback.scheduledForReview
            ? "Scheduled for review"
            : "Reset interval"
        : isReview
          ? feedback.correct
            ? `Review extended · ${PACE_LABELS[feedback.fluency]}`
            : "Reset interval · Try another"
        : feedback.correct && feedback.assisted
          ? "Guided solve · Try one on your own"
          : feedback.masteryDelta > 0
            ? `+${feedback.masteryDelta}% mastery · ${PACE_LABELS[feedback.fluency]}`
            : feedback.correct
              ? `100% mastered · ${PACE_LABELS[feedback.fluency]}`
              : "Let's lock this in";

  const attemptMemoryLine = feedback?.correct
    ? refreshedMemoryLine(feedback.fireCredited)
    : null;

  const canViewExamples = !isQuiz && !isReview && Boolean(node) && !feedback;
  const canUseCopilot = !isQuiz && Boolean(activeNode) && problem.id !== EMPTY_PROBLEM.id;
  const canFlagProblem =
    Boolean(activeNodeId) && problem.id !== EMPTY_PROBLEM.id && !flaggedIds.has(problem.id);

  const tutorDrawerOpen = scratchpadOpen && canUseCopilot && workbenchTab === "copilot";
  const scratchpadDrawerActive = scratchpadOpen && !tutorDrawerOpen;

  const drillMobileActions: StudioMobileAction[] = [
    {
      id: "scratchpad",
      label: scratchpadDrawerActive ? "Hide Scratchpad" : "Scratchpad",
      icon: <PenTool className="h-3.5 w-3.5 shrink-0" aria-hidden />,
      active: scratchpadDrawerActive,
      onClick: toggleScratchpadDrawer,
    },
    ...(canUseCopilot
      ? [
          {
            id: "copilot",
            label: "Math Tutor",
            icon: <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />,
            active: tutorDrawerOpen,
            onClick: toggleTutorDrawer,
          },
        ]
      : []),
    ...(canViewExamples
      ? [
          {
            id: "examples",
            label: "View Examples",
            icon: <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden />,
            onClick: () => {
              setScratchpadOpen(true);
              setWorkbenchTab("reference");
            },
          },
        ]
      : []),
    ...(canFlagProblem
      ? [
          {
            id: "flag",
            label: "Flag problem",
            icon: <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden />,
            onClick: () => saveFlag(""),
          },
        ]
      : []),
  ];

  return (
    <WorkbenchLayout
      open={scratchpadOpen}
      spacing="space-y-5"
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
                  consecutiveMisses,
                }
              : null
          }
          onCopilotAssist={handleCopilotAssist}
          onCodexPin={handleCodexPin}
          examMode={isQuiz}
        />
      }
      onClose={() => setScratchpadOpen(false)}
      promptRecap={problem.prompt ? <MathText text={problem.prompt} /> : undefined}
      header={
        <StudioHud
          progressPct={progressValue}
          segmentedKp={mode === "lesson"}
          timerBadge={
            isQuiz ? (
              <span
                role="timer"
                aria-label="Quiz time remaining"
                title={wholeClock.overtime ? "Over suggested quiz time — finish at your own pace" : "Whole-quiz suggested time remaining"}
                className={
                  wholeClock.overtime
                    ? "tabular inline-flex shrink-0 items-center gap-1 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ochre)_45%,var(--hairline))] bg-[var(--surface)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--ochre)]"
                    : wholeClock.urgent
                      ? "tabular inline-flex shrink-0 items-center gap-1 rounded-[var(--radius)] border border-[var(--ochre)] bg-[var(--surface)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--ochre)]"
                      : "tabular inline-flex shrink-0 items-center gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--ink)]"
                }
              >
                <Timer className="h-3 w-3" aria-hidden />
                {wholeClock.overtime ? "Overtime" : formatQuizCountdown(wholeClock.remainingMs)}
              </span>
            ) : undefined
          }
          desktopActions={
            <>
              {canViewExamples ? (
                <button
                  type="button"
                  onClick={() => {
                    setScratchpadOpen(true);
                    setWorkbenchTab("reference");
                  }}
                  aria-label="View Examples"
                  className="inline-flex min-h-9 shrink-0 items-center rounded-[var(--radius)] px-2.5 text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                >
                  Examples
                </button>
              ) : null}
              {canUseCopilot ? (
                <button
                  type="button"
                  onClick={toggleTutorDrawer}
                  aria-label="Open Tutor"
                  aria-pressed={tutorDrawerOpen}
                  className={
                    tutorDrawerOpen
                      ? "inline-flex min-h-9 shrink-0 items-center gap-1 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_40%,var(--hairline))] bg-[var(--accent-soft)] px-2.5 text-xs font-medium text-[var(--accent-text)] transition-colors"
                      : "inline-flex min-h-9 shrink-0 items-center gap-1 rounded-[var(--radius)] px-2.5 text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                  }
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span>Tutor</span>
                </button>
              ) : null}
              <ScratchpadToggle pressed={scratchpadDrawerActive} onClick={toggleScratchpadDrawer} />
              <button
                type="button"
                onClick={toggleSoundMute}
                aria-label={soundMuted ? "Unmute studio audio" : "Mute studio audio"}
                title={soundMuted ? "Unmute chimes" : "Mute chimes"}
                className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-[var(--radius)] px-2 text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
              >
                {soundMuted ? (
                  <VolumeX className="h-3.5 w-3.5 shrink-0" aria-hidden />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
                )}
              </button>
              {canFlagProblem ? (
                <button
                  type="button"
                  onClick={() => saveFlag("")}
                  aria-label="Flag problem"
                  className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-[var(--radius)] px-2 text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                >
                  <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden />
                </button>
              ) : null}
            </>
          }
          mobileActions={drillMobileActions}
        />
      }
    >
      {/* Centered Zero-Fog Problem Card */}
      <section className="atelier-hero-sheet malex-card-enter mx-auto w-full min-w-0 max-w-[660px] border-t-2 border-t-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))] p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h1 className="min-w-0 text-sm font-medium text-[var(--muted)]">
              {isSlips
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
                      : activeNode?.title}
            </h1>
            {mode === "lesson" && currentMastery?.status !== "mastered" ? (
              <span
                data-testid="session-kp-gate-status"
                className={
                  kpGate.needsRecovery
                    ? "shrink-0 rounded-full border border-[color-mix(in_srgb,var(--ochre)_40%,var(--hairline))] bg-[var(--surface-2)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ochre)]"
                    : "shrink-0 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--muted)]"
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
                    ? "inline-flex min-h-11 items-center rounded-[calc(var(--radius)-2px)] bg-[var(--surface)] px-3 font-medium text-[var(--ink)] shadow-2xs sm:min-h-9"
                    : "inline-flex min-h-11 items-center rounded-[calc(var(--radius)-2px)] px-3 text-[var(--muted)] hover:text-[var(--ink)] sm:min-h-9"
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
                    ? "inline-flex min-h-11 items-center rounded-[calc(var(--radius)-2px)] bg-[var(--surface)] px-3 font-medium text-[var(--ink)] shadow-2xs sm:min-h-9"
                    : "inline-flex min-h-11 items-center rounded-[calc(var(--radius)-2px)] px-3 text-[var(--muted)] hover:text-[var(--ink)] sm:min-h-9"
                }
              >
                Choices
              </button>
            </div>
          ) : null}
        </div>

        {isBoss && activeSentinel && activeBossSlot ? (
          <div
            aria-label="Unit mastery exam progress"
            className="mt-4 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/75 px-3.5 py-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--accent-text)]">
                <Award className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>{activeBossSlot.phaseTitle}</span>
              </span>
              <span className="tabular font-mono text-[11px] text-[var(--muted)]">
                Question {Math.min(SENTINEL_BOSS_SEGMENTS, sessionTotal + (feedback ? 0 : 1))}/{SENTINEL_BOSS_SEGMENTS} · {activeNode?.shortTitle ?? activeBossSlot.nodeId}
              </span>
            </div>
            {synthesizedSkills.length > 0 ? (
              <div
                data-testid="sentinel-synthesis-tag"
                data-synthesis-source={synthesisSource ?? "fallback"}
                className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]"
              >
                <span className="inline-flex items-center rounded-full border border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--accent-text)]">
                  Cross-Concept Synthesis
                </span>
                <span className="text-[var(--muted)]">
                  {synthesizedSkills.map((skill) => skill.shortTitle).join(" · ")}
                </span>
              </div>
            ) : null}
            <div className="mt-2.5 grid grid-cols-6 gap-1.5" role="list" aria-label="Unit exam questions">
              {Array.from({ length: SENTINEL_BOSS_SEGMENTS }, (_, idx) => {
                const outcome = quizOutcomes[idx];
                const isCurrent = idx === sessionTotal && !feedback;
                const segClass = outcome
                  ? outcome.correct
                    ? "bg-[var(--ok)] border-[var(--ok)]"
                    : "bg-[var(--ochre)]/70 border-[var(--ochre)]"
                  : isCurrent
                    ? "bg-[var(--accent)]/30 border-[var(--accent)] ring-1 ring-[var(--accent)]"
                    : "bg-[var(--sunken)] border-[var(--hairline)]";
                return (
                  <div
                    key={idx}
                    role="listitem"
                    aria-label={`Question ${idx + 1}: ${outcome ? (outcome.correct ? "correct" : "missed") : isCurrent ? "current" : "upcoming"}`}
                    className={`h-2 rounded-full border transition-all duration-300 ${segClass}`}
                  />
                );
              })}
            </div>
          </div>
        ) : null}

        {!isQuiz && codexAhaText && showCodexAha ? (
          <div
            aria-label="Saved study note"
            className="mt-4 flex items-start justify-between gap-2 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_7%,var(--surface))] px-3.5 py-2 text-xs leading-relaxed text-[var(--ink)]"
          >
            <div className="min-w-0">
              <span className="mr-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ok)]">
                Your study note
              </span>
              <MathText text={sanitizeStreamingMath(codexAhaText)} />
            </div>
            <button
              type="button"
              onClick={() => setShowCodexAha(false)}
              className="inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius)] px-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)] hover:text-[var(--ink)] sm:min-h-8"
            >
              Hide
            </button>
          </div>
        ) : null}

        {!isBoss && transferTag ? (
          <div
            data-testid="session-transfer-tag"
            data-transfer-source={transferTag.source}
            className="mt-5 flex flex-wrap items-center justify-center gap-1.5 text-[11px]"
          >
            <span className="inline-flex items-center rounded-full border border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] bg-[var(--surface-2)] px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--accent-text)]">
              {transferTag.source === "bridge" ? "Calculus Preview" : "Extra Challenge"}
            </span>
            <span className="text-[var(--muted)]">{transferTag.detail}</span>
          </div>
        ) : null}

        <div
          key={`prompt-${problem.id}-${questionIndex}`}
          className="malex-sheet-swap mt-5 mb-5 min-w-0 max-w-full overflow-x-auto text-center text-2xl font-medium leading-snug tracking-tight text-[var(--ink)] sm:mt-9 sm:mb-8 sm:text-3xl"
        >
          <MathText text={problem.prompt} />
        </div>

        {problem.diagram && (!feedback || feedback.correct) ? (
          <div className="mb-6">
            <LessonDiagram diagram={problem.diagram} />
          </div>
        ) : null}

        {showHint && !feedback && !isQuiz ? (
          <div className="mx-auto mb-5 max-w-md rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3.5 text-sm text-[var(--muted)]">
            <span className="font-semibold text-[var(--ink)]">Hint: </span>
            <MathText text={problem.hint} />
          </div>
        ) : null}

        {guideCursor > 0 && !feedback && !isQuiz ? (
          <div className="malex-step-spotlight mx-auto mb-5 min-w-0 max-w-md rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--shelf)] p-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                Guided step {guideCursor} of {problem.steps.length}
              </p>
              {guideCursor < problem.steps.length ? (
                <button
                  type="button"
                  onClick={() =>
                    setGuideCursor((n) => Math.min(problem.steps.length, n + 1))
                  }
                  className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-[var(--accent-text)] hover:underline"
                >
                  <span>Reveal next step</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </button>
              ) : null}
            </div>
            <ol
              aria-label="Guided steps"
              aria-live="polite"
              className="mt-2.5 min-w-0 max-w-full space-y-1.5 text-sm text-[var(--ink)]"
            >
              {problem.steps.slice(0, guideCursor).map((step, i) => {
                const isLatest = i === guideCursor - 1;
                return (
                  <li
                    key={i}
                    className={
                      isLatest
                        ? "malex-step-spotlight flex min-w-0 max-w-full items-start gap-2.5 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_28%,var(--hairline))] bg-[var(--surface)] px-3 py-2 text-[var(--ink)]"
                        : "flex min-w-0 max-w-full items-start gap-2.5 px-3 py-1 text-[var(--muted)]"
                    }
                  >
                    <span
                      className={
                        isLatest
                          ? "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] font-mono text-[10px] font-semibold text-[var(--accent-text)]"
                          : "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--surface)] font-mono text-[10px] text-[var(--muted)]"
                      }
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1 overflow-x-auto">
                      <MathText text={step} />
                    </span>
                  </li>
                );
              })}
            </ol>
            <GuidedStepCheck
              key={`guided-check-${problem.id}-${questionIndex}`}
              prompt={problem.prompt}
              onUseAnswer={applyStepAnswer}
            />
            {guideCursor >= problem.steps.length ? (
              <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
                Guided solves stay below mastery (99% cap). Solving a fresh variation on your own reaches 100%.
              </p>
            ) : null}
          </div>
        ) : null}

        {!feedback ? (
          answerMode === "type" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (typed.trim()) submitAnswer(typed);
              }}
              className="mx-auto w-full min-w-0 max-w-md space-y-3.5"
            >
              <div className="space-y-2">
                <MathInputBox
                  doc={mathDoc}
                  onDocChange={(next) => {
                    setMathDoc(next);
                    if (formatNudge) setFormatNudge(null);
                  }}
                  inputRef={inputRef}
                  inputMode={useThumbPad ? "none" : "text"}
                  autoFocus
                  placeholder="Type your answer"
                  ariaLabel="Answer input"
                  ariaDescribedBy={formatCue ? "answer-format-cue" : undefined}
                />
                {formatCue ? (
                  <p id="answer-format-cue" className="text-center text-xs text-[var(--muted)]">
                    {formatCue}
                  </p>
                ) : null}
                {formatNudge ? (
                  <div
                    role="status"
                    aria-live="polite"
                    data-testid="session-format-nudge"
                    className="rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ochre)_42%,var(--hairline))] bg-[color-mix(in_srgb,var(--ochre)_8%,var(--surface))] px-3.5 py-2.5 text-left text-xs leading-relaxed text-[var(--ink)]"
                  >
                    <p className="font-semibold text-[var(--ochre)]">
                      Right value — adjust the form and check again
                    </p>
                    <p className="mt-1">
                      <MathText text={formatNudge} />
                    </p>
                  </div>
                ) : null}
              </div>

              <MathKeypad
                onInsert={insertToken}
                onBackspace={backspaceToken}
                tier={activeNode?.tier}
                mode={keypadMode}
                pinned={functionsPinned}
                onPinnedChange={setFunctionsPinned}
                showDigits={useThumbPad}
              />

              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pt-2">
                <div className="flex min-w-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:justify-start">
                  {!isQuiz ? (
                    <button
                      type="button"
                      onClick={() => setShowHint((h) => !h)}
                      className="inline-flex min-h-11 items-center gap-1.5 px-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--accent-text)] sm:min-h-10 sm:px-1"
                    >
                      <Lightbulb className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
                      <span>{showHint ? "Hide hint" : "Hint"}</span>
                    </button>
                  ) : null}
                  {!isQuiz && problem.steps.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setGuideCursor((n) => (n > 0 ? n : 1))}
                      className="inline-flex min-h-11 items-center gap-1.5 px-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--accent-text)] sm:min-h-10 sm:px-1"
                    >
                      <span>Walk me through</span>
                    </button>
                  ) : null}
                  <button
                    type="button"
                    data-testid="session-inputmode-toggle"
                    aria-pressed={useThumbPad}
                    onClick={() => setUseThumbPad((prev) => !prev)}
                    className={`inline-flex min-h-11 items-center gap-1 px-1.5 font-mono text-[11px] text-[var(--muted)] transition-colors hover:text-[var(--ink)] sm:min-h-10 sm:px-1 ${useThumbPad ? "" : "sm:hidden"}`}
                  >
                    <span>{useThumbPad ? "Thumb Pad" : "OS Keys"}</span>
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={!typed.trim()}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-fg)] sm:w-auto"
                >
                  <span>Check</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </form>
          ) : (
            <div className="mx-auto w-full max-w-lg space-y-4">
              <div className="grid gap-2.5 sm:grid-cols-2">
                {problem.choices.map((ch, idx) => (
                  <button
                    key={ch}
                    type="button"
                    aria-label={`Option ${idx + 1}: ${ch}`}
                    onClick={() => submitAnswer(ch)}
                    className="atelier-press select-none flex min-h-12 items-center gap-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/60 px-4 py-3 text-left text-base font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/50"
                  >
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--hairline)] bg-[var(--surface)] font-mono text-xs text-[var(--muted)]">
                      {idx + 1}
                    </span>
                    <span className="min-w-0">
                      <MathText text={formatChoiceToMath(ch)} />
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex max-w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-1">
                <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                  {!isQuiz ? (
                    <button
                      type="button"
                      onClick={() => setShowHint((h) => !h)}
                      className="inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-[var(--radius)] px-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--accent-text)] sm:min-h-10"
                    >
                      <Lightbulb className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden />
                      <span>{showHint ? "Hide hint" : "Hint"}</span>
                      <span className="font-mono text-[10px] text-[var(--muted)]">H</span>
                    </button>
                  ) : null}
                  {!isQuiz && problem.steps.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setGuideCursor((n) => (n > 0 ? n : 1))}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] px-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--accent-text)] sm:min-h-10"
                    >
                      <span>Walk me through</span>
                    </button>
                  ) : null}
                </div>
                <span className="font-mono text-[11px] text-[var(--muted)]">Keys 1–4</span>
              </div>
            </div>
          )
        ) : (
          <div className="space-y-4">
            {answerMode === "choice" ? (
              <div className="mx-auto grid max-w-lg gap-2.5 sm:grid-cols-2">
                {problem.choices.map((ch, idx) => {
                  const isCorrectChoice = checkMathAnswer(
                    ch,
                    problem.answer,
                    problem.acceptableAnswers,
                    problem.formatConstraint,
                  );
                  const isPickedWrong =
                    !feedback.correct && ch === feedback.userAnswer;
                  return (
                    <button
                      key={ch}
                      type="button"
                      disabled
                      aria-label={`Option ${idx + 1}: ${ch}`}
                      className={[
                        "flex min-h-12 items-center gap-3 rounded-[var(--radius)] border px-4 py-3 text-left text-base font-medium",
                        isCorrectChoice
                          ? "border-[var(--ok)] bg-[color-mix(in_srgb,var(--ok)_6%,var(--surface))] text-[var(--ink)]"
                          : isPickedWrong
                            ? "border-[var(--ochre)] bg-[var(--surface-2)] text-[var(--ink)]"
                            : "border-[var(--hairline)] bg-[var(--surface-2)]/50 text-[var(--muted)]",
                      ].join(" ")}
                    >
                      <span
                        className={[
                          "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs",
                          isCorrectChoice
                            ? "border-[var(--ok)] text-[var(--ok)]"
                            : isPickedWrong
                              ? "border-[var(--ochre)] text-[var(--ochre)]"
                              : "border-[var(--hairline)] bg-[var(--surface)] text-[var(--muted)]",
                        ].join(" ")}
                      >
                        {idx + 1}
                      </span>
                      <span className="min-w-0">
                        <MathText text={formatChoiceToMath(ch)} />
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div
              role="status"
              aria-live="polite"
              className={[
                "rounded-[var(--radius-lg)] border p-5",
                feedback.reclaimed ? "malex-reclaim-pop" : feedback.shieldAbsorbed ? "malex-shield-absorb" : "",
                feedback.correct
                  ? "border-[color-mix(in_srgb,var(--ok)_32%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_5%,var(--surface))]"
                  : "border-[color-mix(in_srgb,var(--ochre)_35%,var(--hairline))] bg-[var(--surface-2)]",
              ].join(" ")}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold">
                  {feedback.correct ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-[var(--ok)]" aria-hidden />
                      <span className="text-[var(--ok)]">Correct</span>
                    </>
                  ) : (
                    <span className="text-[var(--ochre)]">
                      {feedback.timedOut
                        ? "Time's up — correct answer is "
                        : "Not quite — correct answer is "}
                      <MathText text={formatChoiceToMath(problem.answer)} />
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={[
                      "tabular rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium",
                      feedback.correct
                        ? "border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[var(--surface)] text-[var(--ok)]"
                        : "border-[color-mix(in_srgb,var(--ochre)_35%,var(--hairline))] bg-[var(--surface)] text-[var(--ochre)]",
                    ].join(" ")}
                  >
                    {deltaLabel}
                  </span>
                  <span className="tabular font-mono text-xs text-[var(--muted)]">
                    {feedback.responseSec}s
                    {feedback.xpEarned > 0 ? ` · +${feedback.xpEarned} XP` : ""}
                  </span>
                </div>
              </div>

              {feedback.reclaimed ? (
                <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--ok)]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden />
                  <span>Locked in on retry (+4 XP)</span>
                </p>
              ) : feedback.correct && !feedback.assisted && flowCombo.streak >= 3 ? (
                <p
                  data-testid="session-fluency-rhythm"
                  className="mt-2.5 font-mono text-[11px] tracking-[0.06em] text-[var(--ok)]"
                >
                  Steady rhythm · {flowCombo.streak} clean in a row
                </p>
              ) : null}



              {attemptMemoryLine ? (
                <p className="mt-3 text-sm leading-relaxed text-[var(--ink)]">{attemptMemoryLine}</p>
              ) : null}

              {!feedback.correct && feedback.rescuedTitles && feedback.rescuedTitles.length > 0 ? (
                <p className="mt-3 text-sm leading-relaxed text-[var(--ink)]">
                  {`Review next: ${feedback.rescuedTitles.join(", ")}.`}
                </p>
              ) : null}

              {feedback.correct && feedback.assisted ? (
                <p className="mt-3 text-sm leading-relaxed text-[var(--ink)]">
                  Solved with guided steps — try a fresh variation on your own to build mastery.
                </p>
              ) : null}

              {!feedback.correct ? (
                <div
                  data-testid="session-wrong-comparison"
                  className="mt-3.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] p-3.5"
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ochre)]">
                    Where it slipped
                  </p>
                  {feedback.userAnswer.trim() ? (
                    <div className="mt-2 grid grid-cols-2 divide-x divide-[var(--hairline)] rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--shelf)] py-2 text-xs">
                      <div className="min-w-0 px-3">
                        <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
                          Your answer
                        </span>
                        <span className="mt-0.5 block overflow-x-auto font-mono font-medium text-[var(--ink)]">
                          <MathText text={formatChoiceToMath(feedback.userAnswer)} />
                        </span>
                      </div>
                      <div className="min-w-0 px-3">
                        <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
                          Target answer
                        </span>
                        <span className="mt-0.5 block overflow-x-auto font-mono font-semibold text-[var(--ok)]">
                          <MathText text={formatChoiceToMath(problem.answer)} />
                        </span>
                      </div>
                    </div>
                  ) : null}
                  {feedback.timedOut ? (
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink)]">
                      Time ran out before an answer was submitted. Walk through the clean method below, then continue.
                    </p>
                  ) : (
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink)]">
                      <span className="font-semibold">What likely happened. </span>
                      <MathText text={diagnoseMistakeOrFallback(problem, feedback.userAnswer)} />
                    </p>
                  )}
                </div>
              ) : null}

              {!feedback.correct && problem.diagram ? (
                <div className="mt-3">
                  <LessonDiagram diagram={problem.diagram} />
                </div>
              ) : null}

              {!feedback.correct ? (
                <div className="mt-4 flex items-baseline justify-between gap-2">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                    Clean method
                  </p>
                  <p className="tabular font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                    Step {Math.min(stepCursor, problem.steps.length)} of {problem.steps.length}
                  </p>
                </div>
              ) : null}

              <ol className="mt-2.5 space-y-2 text-sm text-[var(--ink)]">
                {(feedback.correct
                  ? problem.steps
                  : problem.steps.slice(0, stepCursor)
                ).map((step, i) => {
                  const isNewest = !feedback.correct && i === stepCursor - 1;
                  return (
                    <li
                      key={i}
                      className={
                        isNewest
                          ? "malex-step-spotlight flex items-start gap-2.5 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_28%,var(--hairline))] bg-[var(--surface)] px-3 py-2 text-[var(--ink)] shadow-[var(--sheet-shadow)]"
                          : "flex items-start gap-2.5 px-2 py-1 text-[var(--ink)]"
                      }
                    >
                      <span
                        className={
                          isNewest
                            ? "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] font-mono text-[10px] font-semibold text-[var(--accent-text)]"
                            : feedback.correct
                              ? "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--ok)_14%,var(--surface))] font-mono text-[10px] font-semibold text-[var(--ok)]"
                              : "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--surface)] font-mono text-[10px] text-[var(--muted)]"
                        }
                      >
                        {i + 1}
                      </span>
                      <span className="min-w-0 flex-1 overflow-x-auto">
                        <MathText text={step} />
                      </span>
                    </li>
                  );
                })}
              </ol>

              {!feedback.correct && stepCursor < problem.steps.length ? (
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStepCursor((n) => Math.min(problem.steps.length, n + 1))}
                    className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)] hover:underline sm:min-h-9"
                  >
                    <span>Next step</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </button>
                  {problem.steps.length > 1 ? (
                    <button
                      type="button"
                      data-testid="session-show-all-steps-btn"
                      onClick={() => setStepCursor(problem.steps.length)}
                      className="inline-flex min-h-11 items-center text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)] sm:min-h-9"
                    >
                      Show all steps
                    </button>
                  ) : null}
                </div>
              ) : null}

              {!feedback.correct && stepCursor >= problem.steps.length ? (
                <p className="mt-2.5 text-xs text-[var(--muted)]">
                  That&rsquo;s the full solution. Try a fresh variation to lock it in.
                </p>
              ) : null}

              {!feedback.correct && !isQuiz && activeNode ? (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--hairline)] pt-3">
                  {canUseCopilot ? (
                    <button
                      type="button"
                      data-testid="session-feedback-ask-tutor-btn"
                      onClick={openCopilotDrawer}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] sm:min-h-9"
                    >
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden />
                      <span>Ask Tutor</span>
                    </button>
                  ) : null}
                  {(() => {
                    const takeawayKey = `${problem.id}:${feedback.userAnswer}`;
                    const isSaved = savedTakeawayKey === takeawayKey;
                    const noteBody = diagnoseMistakeOrFallback(problem, feedback.userAnswer);
                    return (
                      <>
                      <button
                        type="button"
                        data-testid="session-save-takeaway-btn"
                        disabled={isSaved}
                        onClick={() => {
                          if (isSaved) return;
                          const pinText = `${activeNode.shortTitle}: ${noteBody}`;
                          const saved = saveNote(pinText, null, activeNode.id);
                          pinNote(saved);
                          setSavedTakeawayKey(takeawayKey);
                          setCodexAhaText(pinText);
                          setShowCodexAha(true);
                        }}
                        className={
                          isSaved
                            ? "inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] bg-[color-mix(in_srgb,var(--ok)_12%,var(--surface))] px-3 text-xs font-medium text-[var(--ok)] sm:min-h-9"
                            : "inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] sm:min-h-9"
                        }
                      >
                        {isSaved ? (
                          <>
                            <BookmarkCheck className="h-3.5 w-3.5 shrink-0" aria-hidden />
                            <span>Saved to Notes</span>
                          </>
                        ) : (
                          <>
                            <BookmarkPlus className="h-3.5 w-3.5 shrink-0" aria-hidden />
                            <span>Save takeaway</span>
                          </>
                        )}
                      </button>
                      {isSaved ? (
                        <span role="status" aria-live="polite" className="sr-only">
                          Saved takeaway to My Notes.
                        </span>
                      ) : null}
                      </>
                    );
                  })()}
                </div>
              ) : null}
            </div>

            {!feedback.correct && activeRescueTarget ? (
              <PrereqRescueCard
                key={`${activeRescueTarget.targetNode.id}-${rescueSalt}`}
                target={activeRescueTarget}
                seedSalt={seedBase + rescueSalt * 997}
                onComplete={handleRescueComplete}
                onReturnToTwin={handleReturnFromRescue}
                onSkip={handleReturnFromRescue}
              />
            ) : null}

            {(() => {
              const recoveryPrimary = !isQuiz && (!feedback.correct || feedback.assisted);
              return (
                <div className="flex max-w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-1">
                  {recoveryPrimary ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        ref={nextBtnRef}
                        type="button"
                        data-testid="session-fresh-variation-btn"
                        data-primary-cta="true"
                        onClick={(event) => {
                          if (isKeyboardActivation(event.detail, submitGestureRef.current)) return;
                          handleFreshTwin();
                        }}
                        className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
                      >
                        <span>Try a Fresh Variation</span>
                      </button>
                      <span className="hidden font-mono text-[11px] text-[var(--muted)] sm:inline">
                        Enter retries
                      </span>
                    </div>
                  ) : (
                    <span className="font-mono text-[11px] text-[var(--muted)]">
                      Enter continues
                    </span>
                  )}
                  <div className="ml-auto flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                    {recoveryPrimary ? (
                      <button
                        type="button"
                        data-testid="session-next-problem-btn"
                        onClick={handleNextProblem}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
                      >
                        <span>{goalReached ? "Finish Session" : "Next Problem"}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    ) : (
                      <button
                        ref={nextBtnRef}
                        type="button"
                        data-testid="session-next-problem-btn"
                        data-primary-cta="true"
                        onClick={(event) => {
                          if (isKeyboardActivation(event.detail, submitGestureRef.current)) return;
                          handleNextProblem();
                        }}
                        className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
                      >
                        <span>{goalReached ? "Finish Session" : "Next Problem"}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden />
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
        {phase === "drill" && activeNodeId && problem.id !== EMPTY_PROBLEM.id ? (
          <FlagProblemBar
            flagged={flaggedIds.has(problem.id)}
            note={flagNoteDraft}
            noteStatus={flagNoteStatus}
            onFlag={() => saveFlag("")}
            onNoteChange={(value) => {
              setFlagNoteDraft(value);
              setFlagNoteStatus(null);
            }}
            onSaveNote={() => {
              saveFlag(flagNoteDraft);
              setFlagNoteStatus("Note saved");
            }}
          />
        ) : null}
      </section>
    </WorkbenchLayout>
  );
}
