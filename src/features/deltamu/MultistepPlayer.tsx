"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PenTool, Sparkles, Volume2, VolumeX } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { checkMathAnswer } from "./answerCheck";
import { formatAnswerGuidance } from "./answerFormat";
import { getNode } from "./graph";
import { recordMultistepSynthesis } from "./mastery";
import {
  createEmptyMathDoc,
  deleteBackward,
  insertKeypadToken,
  parseExpressionToMathDoc,
  serializeMathDoc,
  type MathDoc,
} from "./mathInputModel";
import { MathWorkbench, ScratchpadToggle, WorkbenchLayout } from "./MathWorkbench";
import { diagnoseMistake, diagnoseMistakeOrFallback } from "./mistakeDiagnosis";
import { MultistepAnswerArea } from "./multistep/MultistepAnswerArea";
import { MultistepCarryForward, MultistepHeader } from "./multistep/MultistepCarryForward";
import {
  MultistepCompletionView,
  type MultistepCompletionSummary,
} from "./multistep/MultistepCompletionView";
import {
  MultistepFeedbackPanel,
  type MultistepPartFeedback,
} from "./multistep/MultistepFeedbackPanel";
import {
  MultistepEmptyView,
  MultistepLoadingView,
  MultistepLockedGate,
  MultistepNotFoundView,
} from "./multistep/MultistepGates";
import {
  loadFreshMultistepVariationAsync,
  loadMultistepTaskAsync,
  tryGenerateLoadedFreshMultistepVariation,
  tryGenerateLoadedMultistepTask,
} from "./multistepLoader";
import {
  getMissingMultistepPrereqs,
  getMultistepCatalogBySlug,
  listUnlockedMultistepTasks,
  pickScheduledMultistepTask,
} from "./multistepRegistry";
import type { GeneratedMultistepTask, MultistepPartDraft } from "./multistepTypes";
import { KeyboardShortcutsPopover } from "./session/KeyboardShortcutsPopover";
import {
  keypadModeForProblem,
  StudioHud,
  type StudioMobileAction,
} from "./session/SessionChrome";
import {
  useSessionKeyboard,
  useSubmitGestureLatch,
} from "./session/useSessionKeyboard";
import { useTabletInputMode } from "./session/useTabletInputMode";
import {
  isSoundMuted,
  playCorrectChime,
  playMasteryArpeggio,
  playMissSoft,
  setSoundMuted,
} from "./soundEngine";
import { recordMistakeSlip, recordMultistepCompletion } from "./storage";
import type { GeneratedProblem } from "./types";
import { useDeltaMuState } from "./useDeltaMuState";
import { useWorkbenchPrefs } from "./workbenchPrefs";

interface MultistepPlayerProps {
  /** Specific Multistep slug from /session/multistep/[slug]. Omit on /session/multistep to auto-pick next unlocked. */
  slug?: string;
  /** Optional deterministic seed for unit/E2E tests. */
  initialSeed?: number;
}

function partToProblemShim(
  task: GeneratedMultistepTask,
  part: MultistepPartDraft,
): GeneratedProblem {
  return {
    id: `${task.id}-part-${part.label}`,
    nodeId: task.primaryNodeId,
    prompt: `${task.setup} ${part.prompt}`,
    answer: part.answer,
    acceptableAnswers: part.acceptableAnswers,
    choices: [part.answer],
    hint: part.hint,
    steps: part.steps,
    targetSeconds: 45,
    formatConstraint: part.formatConstraint,
    mistakePatterns: part.mistakePatterns,
  };
}

export function MultistepPlayer({ slug, initialSeed }: MultistepPlayerProps) {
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

  const [seed, setSeed] = useState<number>(() => initialSeed ?? 1);
  const [variationCount, setVariationCount] = useState(0);
  const [partIndex, setPartIndex] = useState<0 | 1 | 2>(0);
  const [mathDoc, setMathDoc] = useState<MathDoc>(() => createEmptyMathDoc());
  const typed = useMemo(() => serializeMathDoc(mathDoc), [mathDoc]);
  const setTyped = useCallback((next: string) => {
    setMathDoc(next ? parseExpressionToMathDoc(next) : createEmptyMathDoc());
  }, []);
  const [functionsPinned, setFunctionsPinned] = useState<boolean | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [guideCursor, setGuideCursor] = useState(0);
  const [stepCursor, setStepCursor] = useState(1);
  const [copilotAssisted, setCopilotAssisted] = useState(false);
  const [soundMuted, setSoundMutedState] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [feedback, setFeedback] = useState<MultistepPartFeedback | null>(null);
  const [partOutcomes, setPartOutcomes] = useState<
    Array<{ clean: boolean; assisted: boolean; responseMs: number }>
  >([]);
  const [completion, setCompletion] = useState<MultistepCompletionSummary | null>(null);

  const {
    useThumbPad,
    hardwareKeyboardDetected,
    toggleThumbPad,
  } = useTabletInputMode(!feedback && !completion);

  const partStartRef = useRef<number>(Date.now());
  const inputRef = useRef<HTMLInputElement | null>(null);
  const primaryActionRef = useRef<HTMLButtonElement | null>(null);
  const focusAnswerRef = useRef(false);
  const attemptLockRef = useRef(false);
  const submitLatch = useSubmitGestureLatch();

  useEffect(() => {
    setSoundMutedState(isSoundMuted());
    if (initialSeed === undefined) {
      setSeed(Math.floor(Math.random() * 100_000) + 1);
    }
  }, [initialSeed]);

  const resolvedSlug = useMemo(() => {
    if (slug) return slug;
    if (!ready) return undefined;
    const scheduled = pickScheduledMultistepTask(state);
    if (scheduled) return scheduled.task.slug;
    return listUnlockedMultistepTasks(state)[0]?.slug;
  }, [ready, slug, state]);

  const catalogItem = useMemo(
    () => (resolvedSlug ? getMultistepCatalogBySlug(resolvedSlug) : null),
    [resolvedSlug],
  );

  const missingPrereqs = useMemo(
    () => (ready && catalogItem ? getMissingMultistepPrereqs(catalogItem, state) : []),
    [catalogItem, ready, state],
  );

  const syncTask = useMemo<GeneratedMultistepTask | null>(() => {
    if (!resolvedSlug) return null;
    return tryGenerateLoadedMultistepTask(resolvedSlug, seed);
  }, [resolvedSlug, seed]);
  const [asyncTaskState, setAsyncTaskState] = useState<{
    key: string;
    task: GeneratedMultistepTask | null;
  } | null>(null);
  const taskKey = resolvedSlug ? `${resolvedSlug}:${seed}` : "";

  useEffect(() => {
    if (!resolvedSlug || syncTask) return;
    let cancelled = false;
    void loadMultistepTaskAsync(resolvedSlug, seed).then((loaded) => {
      if (!cancelled) setAsyncTaskState({ key: taskKey, task: loaded });
    });
    return () => {
      cancelled = true;
    };
  }, [resolvedSlug, seed, syncTask, taskKey]);

  const task = syncTask ?? (asyncTaskState?.key === taskKey ? asyncTaskState.task : null);
  const taskLoading = Boolean(catalogItem && !task);

  const activePart = task ? task.parts[partIndex] : null;
  const primaryNode = task ? getNode(task.primaryNodeId) ?? null : null;
  const partShim = useMemo(
    () => (task && activePart ? partToProblemShim(task, activePart) : null),
    [activePart, task],
  );
  const formatCue = activePart ? formatAnswerGuidance(activePart) : null;
  const keypadMode =
    task && partShim ? keypadModeForProblem(task.tier, partShim) : "algebra";

  const clearSubmitGesture = submitLatch.clear;

  useEffect(() => {
    if (!feedback && !completion) {
      partStartRef.current = Date.now();
      attemptLockRef.current = false;
      clearSubmitGesture();
    }
  }, [clearSubmitGesture, completion, feedback, partIndex, variationCount]);

  const toggleSound = useCallback(() => {
    setSoundMutedState((prev) => {
      const next = !prev;
      setSoundMuted(next);
      return next;
    });
  }, []);

  const toggleTutorDrawer = useCallback(() => {
    if (scratchpadOpen && workbenchTab === "copilot") {
      setScratchpadOpen(false);
    } else {
      setScratchpadOpen(true);
      setWorkbenchTab("copilot");
    }
  }, [scratchpadOpen, setScratchpadOpen, setWorkbenchTab, workbenchTab]);

  const toggleVisualDrawer = useCallback(() => {
    if (scratchpadOpen && workbenchTab === "lab") {
      setScratchpadOpen(false);
    } else {
      setScratchpadOpen(true);
      setWorkbenchTab("lab");
    }
  }, [scratchpadOpen, setScratchpadOpen, setWorkbenchTab, workbenchTab]);

  const toggleReferenceDrawer = useCallback(() => {
    if (scratchpadOpen && workbenchTab === "reference") {
      setScratchpadOpen(false);
    } else {
      setScratchpadOpen(true);
      setWorkbenchTab("reference");
    }
  }, [scratchpadOpen, setScratchpadOpen, setWorkbenchTab, workbenchTab]);

  const toggleScratchpadDrawer = useCallback(() => {
    if (scratchpadOpen && workbenchTab === "copilot") {
      setWorkbenchTab("draw");
      return;
    }
    if (!scratchpadOpen && workbenchTab === "copilot") {
      setWorkbenchTab("draw");
      setScratchpadOpen(true);
      return;
    }
    toggleScratchpad();
  }, [scratchpadOpen, setScratchpadOpen, setWorkbenchTab, toggleScratchpad, workbenchTab]);

  const insertToken = useCallback((token: string, cursorOffset?: number) => {
    setMathDoc((prev) => insertKeypadToken(prev, token, cursorOffset));
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const backspaceToken = useCallback(() => {
    setMathDoc((prev) => deleteBackward(prev));
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const resetPartInput = useCallback(() => {
    setMathDoc(createEmptyMathDoc());
    setFeedback(null);
    setShowHint(false);
    setGuideCursor(0);
    setStepCursor(1);
    setCopilotAssisted(false);
  }, []);

  const submitCurrentPart = useCallback(
    (rawInput: string) => {
      if (!task || !activePart || !partShim || feedback || attemptLockRef.current) return;
      const trimmed = rawInput.trim();
      if (!trimmed) return;
      attemptLockRef.current = true;
      submitLatch.markSubmitted();

      const responseMs = Math.max(400, Date.now() - partStartRef.current);
      const correct = checkMathAnswer(
        trimmed,
        activePart.answer,
        activePart.acceptableAnswers,
        activePart.formatConstraint,
      );
      const assisted = guideCursor > 0 || copilotAssisted;

      if (correct) {
        playCorrectChime(partIndex + 1, variationCount > 0);
      } else {
        playMissSoft(false);
        const specificSlip = diagnoseMistake(partShim, trimmed);
        if (specificSlip) {
          const nextState = recordMistakeSlip(state, {
            patternId: specificSlip.patternId,
            nodeId: task.primaryNodeId,
            diagnosis: specificSlip.diagnosis,
          });
          commitState(nextState);
        }
      }

      const diagnosis = correct
        ? null
        : diagnoseMistakeOrFallback(partShim, trimmed);

      setStepCursor(1);
      setFeedback({
        correct,
        userAnswer: trimmed,
        assisted,
        responseMs,
        diagnosis,
      });
    },
    [
      activePart,
      commitState,
      copilotAssisted,
      feedback,
      guideCursor,
      partIndex,
      partShim,
      state,
      submitLatch,
      task,
      variationCount,
    ],
  );

  const handleFreshVariation = useCallback(() => {
    if (!task) return;
    clearSubmitGesture();
    const nextSeed = (seed + (variationCount + 1) * 7919 + (partIndex + 1) * 101) >>> 0;
    const applyFresh = (fresh: GeneratedMultistepTask) => {
      setSeed(fresh.seed);
      setVariationCount((c) => c + 1);
      setPartIndex(0);
      setPartOutcomes([]);
      setCompletion(null);
      resetPartInput();
      requestAnimationFrame(() => inputRef.current?.focus());
    };
    const syncFresh = tryGenerateLoadedFreshMultistepVariation(task, nextSeed);
    if (syncFresh) {
      applyFresh(syncFresh);
      return;
    }
    void loadFreshMultistepVariationAsync(task, nextSeed).then(applyFresh);
  }, [clearSubmitGesture, partIndex, resetPartInput, seed, task, variationCount]);

  const handleAdvancePart = useCallback(() => {
    if (!task || !feedback) return;
    clearSubmitGesture();

    const currentOutcome = {
      clean: feedback.correct && !feedback.assisted,
      assisted: feedback.assisted || !feedback.correct,
      responseMs: feedback.responseMs,
    };
    const nextOutcomes = [...partOutcomes, currentOutcome];

    if (partIndex < 2) {
      setPartOutcomes(nextOutcomes);
      setPartIndex((partIndex + 1) as 1 | 2);
      resetPartInput();
      requestAnimationFrame(() => inputRef.current?.focus());
      return;
    }

    const totalResponseMs = nextOutcomes.reduce((sum, o) => sum + o.responseMs, 0);
    const cleanParts = nextOutcomes.filter((o) => o.clean).length;
    const anyAssisted = nextOutcomes.some((o) => o.assisted);
    const accuracyPct = Math.round((cleanParts / 3) * 100);
    const now = Date.now();

    const synthesisOutcome = recordMultistepSynthesis(state, {
      primaryNodeId: task.primaryNodeId,
      synthesizedNodeIds: task.synthesizedNodeIds,
      xpReward: task.xpReward,
      totalResponseMs,
      assisted: anyAssisted,
      now,
    });
    const persisted = recordMultistepCompletion(
      synthesisOutcome.state,
      task.slug,
      accuracyPct,
      now,
    );
    commitState(persisted, [synthesisOutcome.event]);
    playMasteryArpeggio();

    setPartOutcomes(nextOutcomes);
    setCompletion({
      xpEarned: synthesisOutcome.xpEarned,
      cleanParts,
      accuracyPct,
      assisted: anyAssisted,
      fireCreditedNodeIds: synthesisOutcome.fireCreditedNodeIds,
      fireDetails: synthesisOutcome.fireDetails,
    });
  }, [clearSubmitGesture, commitState, feedback, partIndex, partOutcomes, resetPartInput, state, task]);

  useSessionKeyboard({
    disabled: !ready || !task || !activePart || Boolean(completion) || missingPrereqs.length > 0,
    latch: submitLatch,
    phase: "drill",
    feedback,
    answerMode: "type",
    choices: [],
    isQuiz: false,
    typed,
    inputRef,
    nextBtnRef: primaryActionRef,
    focusAnswerRef,
    onSubmitAnswer: submitCurrentPart,
    onFreshTwin: handleFreshVariation,
    onNextProblem: handleAdvancePart,
    onContinueInterlude: () => {},
    onToggleHint: () => setShowHint((h) => !h),
    onGuideStep: () =>
      setGuideCursor((n) =>
        activePart && activePart.steps.length > 0
          ? Math.min(activePart.steps.length, n + 1)
          : n,
      ),
    onToggleScratchpad: toggleScratchpadDrawer,
    onToggleTutor: toggleTutorDrawer,
    onToggleVisual: toggleVisualDrawer,
    onToggleReference: toggleReferenceDrawer,
    onToggleShortcuts: () => setShortcutsOpen((open) => !open),
  });

  if (!ready) {
    return <div className="min-h-[70vh] min-w-0" aria-busy="true" />;
  }

  if (!slug && !resolvedSlug) return <MultistepEmptyView />;
  if (catalogItem && taskLoading) return <MultistepLoadingView />;
  if (!catalogItem || !task || !activePart) return <MultistepNotFoundView />;
  if (missingPrereqs.length > 0) {
    return <MultistepLockedGate catalogItem={catalogItem} missingPrereqs={missingPrereqs} />;
  }

  if (completion) {
    return (
      <MultistepCompletionView
        state={state}
        task={task}
        completion={completion}
        onFreshVariation={handleFreshVariation}
      />
    );
  }

  const completedCount = partIndex + (feedback?.correct ? 1 : 0);
  const progressPct = Math.round((completedCount / 3) * 100);
  const previousParts = task.parts.slice(0, partIndex);
  const recoveryPrimary = Boolean(feedback && (!feedback.correct || feedback.assisted));
  const canUseCopilot = Boolean(primaryNode && partShim);

  const mobileActions: StudioMobileAction[] = [
    {
      id: "scratchpad",
      label: scratchpadOpen ? "Hide Scratchpad" : "Scratchpad",
      icon: <PenTool className="h-3.5 w-3.5" aria-hidden />,
      active: scratchpadOpen && workbenchTab !== "copilot",
      onClick: toggleScratchpadDrawer,
    },
    ...(canUseCopilot
      ? [
          {
            id: "copilot",
            label: "Math Tutor",
            icon: <Sparkles className="h-3.5 w-3.5" aria-hidden />,
            active: scratchpadOpen && workbenchTab === "copilot",
            onClick: toggleTutorDrawer,
          },
        ]
      : []),
    {
      id: "sound",
      label: soundMuted ? "Unmute sound" : "Mute sound",
      icon: soundMuted ? (
        <VolumeX className="h-3.5 w-3.5" aria-hidden />
      ) : (
        <Volume2 className="h-3.5 w-3.5" aria-hidden />
      ),
      onClick: toggleSound,
    },
  ];

  const nextPartLabel =
    partIndex === 0
      ? "Continue to Part (b)"
      : partIndex === 1
        ? "Continue to Part (c)"
        : "Finish";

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
      onClose={() => setScratchpadOpen(false)}
      promptRecap={activePart ? <MathText text={activePart.prompt} /> : undefined}
      header={
        <StudioHud
          progressPct={progressPct}
          exitHref="/today"
          exitLabel="← Today"
          exitAria="Back to Today"
          desktopActions={
            <>
              {canUseCopilot ? (
                <button
                  type="button"
                  onClick={toggleTutorDrawer}
                  aria-label="Open Tutor"
                  aria-pressed={scratchpadOpen && workbenchTab === "copilot"}
                  className={
                    scratchpadOpen && workbenchTab === "copilot"
                      ? "inline-flex min-h-9 shrink-0 items-center gap-1 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_40%,var(--hairline))] bg-[var(--accent-soft)] px-2.5 text-xs font-medium text-[var(--accent-text)] transition-colors tablet-touch:min-h-11 tablet-touch:min-w-11"
                      : "inline-flex min-h-9 shrink-0 items-center gap-1 rounded-[var(--radius)] px-2.5 text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] tablet-touch:min-h-11 tablet-touch:min-w-11"
                  }
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span>Tutor</span>
                </button>
              ) : null}
              <ScratchpadToggle
                pressed={scratchpadOpen && (!canUseCopilot || workbenchTab !== "copilot")}
                onClick={toggleScratchpadDrawer}
              />
              <KeyboardShortcutsPopover open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
              <button
                type="button"
                aria-label={soundMuted ? "Unmute sound effects" : "Mute sound effects"}
                onClick={toggleSound}
                className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-[var(--radius)] text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] tablet-touch:min-h-11 tablet-touch:min-w-11"
              >
                {soundMuted ? (
                  <VolumeX className="h-3.5 w-3.5" aria-hidden />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" aria-hidden />
                )}
              </button>
            </>
          }
          mobileActions={mobileActions}
        />
      }
      workbench={
        <MathWorkbench
          paper={scratchpadPaper}
          onPaperChange={setScratchpadPaper}
          problemKey={`${task.id}-${variationCount}-${activePart.label}`}
          tab={workbenchTab}
          onTabChange={setWorkbenchTab}
          onUseAnswer={(value) => {
            setTyped(value);
            requestAnimationFrame(() => inputRef.current?.focus());
          }}
          reference={primaryNode}
          labNodeId={task.primaryNodeId}
          copilot={
            primaryNode && partShim
              ? {
                  node: primaryNode,
                  problem: partShim,
                  userDraft: feedback ? feedback.userAnswer : typed,
                  matchedSlipDiagnosis:
                    feedback && !feedback.correct ? (feedback.diagnosis ?? undefined) : undefined,
                  consecutiveMisses: feedback && !feedback.correct ? 1 : 0,
                }
              : null
          }
          onCopilotAssist={(tier) => {
            if (tier >= 2) setCopilotAssisted(true);
          }}
        />
      }
    >
      <section className="atelier-hero-sheet malex-card-enter mx-auto w-full min-w-0 max-w-[660px] border-t-2 border-t-[color-mix(in_srgb,var(--accent)_48%,var(--hairline))] p-3.5 sm:p-8 landscape-compact:p-4">
        <MultistepHeader
          task={task}
          partIndex={partIndex}
          activeCorrect={Boolean(feedback?.correct)}
        />

        <MultistepCarryForward previousParts={previousParts} />

        <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {partIndex > 0 ? `Now on Part (${activePart.label}) of 3: ${activePart.title}.` : ""}
        </p>

        {/* Active Part Card */}
        <div
          key={`part-${activePart.label}-${seed}`}
          data-testid="multistep-active-part"
          data-part={activePart.label}
          className="malex-sheet-swap mt-3.5 border-t border-[var(--hairline)] pt-3.5 sm:mt-6 sm:pt-5 landscape-compact:mt-2.5 landscape-compact:pt-2.5"
        >
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--accent-text)]">
            Part ({activePart.label}) of 3 · {activePart.title}
          </p>

          <div
            data-testid="multistep-part-stem"
            className="malex-problem-stem mt-2 mb-3.5 min-w-0 max-w-full overflow-x-auto text-center text-[1.2rem] font-medium leading-snug tracking-tight text-[var(--ink)] sm:mt-3 sm:mb-6 sm:text-[1.6rem] landscape-compact:mt-1.5 landscape-compact:mb-2 landscape-compact:text-[1.3rem]"
          >
            <MathText text={activePart.prompt} />
          </div>

          {!feedback ? (
            <MultistepAnswerArea
              activePart={activePart}
              tier={task.tier}
              mathDoc={mathDoc}
              typed={typed}
              onMathDocChange={setMathDoc}
              inputRef={inputRef}
              useThumbPad={useThumbPad}
              hardwareKeyboardDetected={hardwareKeyboardDetected}
              onToggleThumbPad={toggleThumbPad}
              formatCue={formatCue}
              keypadMode={keypadMode}
              functionsPinned={functionsPinned}
              onFunctionsPinnedChange={setFunctionsPinned}
              onInsertToken={insertToken}
              onBackspaceToken={backspaceToken}
              showHint={showHint}
              onToggleHint={() => setShowHint((h) => !h)}
              guideCursor={guideCursor}
              onStartGuide={() => setGuideCursor((n) => (n > 0 ? n : 1))}
              onAdvanceGuide={() =>
                setGuideCursor((n) => Math.min(activePart.steps.length, n + 1))
              }
              onSubmit={submitCurrentPart}
            />
          ) : (
            <MultistepFeedbackPanel
              activePart={activePart}
              feedback={feedback}
              stepCursor={stepCursor}
              onAdvanceStep={() =>
                setStepCursor((n) => Math.min(activePart.steps.length, n + 1))
              }
              onShowAllSteps={() => setStepCursor(activePart.steps.length)}
              canUseCopilot={canUseCopilot}
              onOpenCopilot={toggleTutorDrawer}
              recoveryPrimary={recoveryPrimary}
              nextPartLabel={nextPartLabel}
              primaryActionRef={primaryActionRef}
              onFreshVariation={handleFreshVariation}
              onAdvancePart={handleAdvancePart}
            />
          )}
        </div>
      </section>
    </WorkbenchLayout>
  );
}
