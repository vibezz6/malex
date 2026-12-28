"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PenTool, Sparkles, Volume2, VolumeX } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { checkMathAnswer } from "./answerCheck";
import { formatAnswerGuidance } from "./answerFormat";
import {
  ClinicCompletionView,
  type ClinicCompletionSummary,
} from "./clinic/ClinicCompletionView";
import {
  ClinicFeedbackPanel,
  type ClinicRepairFeedback,
} from "./clinic/ClinicFeedbackPanel";
import { ClinicLockedGate, ClinicNotFoundView } from "./clinic/ClinicGates";
import { ClinicRepairArea } from "./clinic/ClinicRepairArea";
import { ClinicHeader, ClinicSpotStage } from "./clinic/ClinicSpotStage";
import { ClinicDirectoryClient } from "./ClinicDirectoryClient";
import { generateClinicProblem, generateFreshClinicVariation } from "./clinicGenerators";
import { getClinicBySlug, isClinicUnlocked } from "./clinicRegistry";
import type { GeneratedClinicProblem } from "./clinicTypes";
import { getNode } from "./graph";
import { recordClinicRepair } from "./mastery";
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
import { recordClinicCompletion, recordMistakeSlip } from "./storage";
import type { GeneratedProblem } from "./types";
import { useDeltaMuState } from "./useDeltaMuState";
import { useWorkbenchPrefs } from "./workbenchPrefs";

interface ClinicPlayerProps {
  /** Specific clinic slug from /session/clinic/[slug]. Omit on /session/clinic to show directory. */
  slug?: string;
  /** Deterministic seed for unit/E2E tests. */
  initialSeed?: number;
}

function clinicToProblemShim(problem: GeneratedClinicProblem): GeneratedProblem {
  return {
    id: problem.id,
    nodeId: problem.nodeId,
    prompt: `${problem.problemStatement} ${problem.repairPrompt}`,
    answer: problem.repairAnswer,
    acceptableAnswers: problem.acceptableAnswers,
    choices: [problem.repairAnswer],
    hint: problem.repairHint,
    steps: problem.repairSteps,
    targetSeconds: 45,
    formatConstraint: problem.formatConstraint,
    mistakePatterns: problem.mistakePatterns,
  };
}

export function ClinicPlayer({ slug, initialSeed }: ClinicPlayerProps) {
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
  } = useWorkbenchPrefs({ defaultClosed: true });

  const [seed, setSeed] = useState<number>(() => initialSeed ?? 1);
  const [variationCount, setVariationCount] = useState(0);
  const [stage, setStage] = useState<"spot" | "repair">("spot");
  const [wrongLines, setWrongLines] = useState<number[]>([]);
  const [spotNote, setSpotNote] = useState<string | null>(null);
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
  const [feedback, setFeedback] = useState<ClinicRepairFeedback | null>(null);
  const [completion, setCompletion] = useState<ClinicCompletionSummary | null>(null);

  const {
    useThumbPad,
    hardwareKeyboardDetected,
    toggleThumbPad,
  } = useTabletInputMode(stage === "repair" && !feedback && !completion);

  const startTimeRef = useRef<number>(Date.now());
  const inputRef = useRef<HTMLInputElement | null>(null);
  const primaryActionRef = useRef<HTMLButtonElement | null>(null);
  const focusAnswerRef = useRef(false);
  const attemptLockRef = useRef(false);
  const submitLatch = useSubmitGestureLatch();
  const clearSubmitGesture = submitLatch.clear;

  useEffect(() => {
    setSoundMutedState(isSoundMuted());
    if (initialSeed === undefined) {
      setSeed(Math.floor(Math.random() * 100_000) + 1);
    }
  }, [initialSeed]);

  const meta = useMemo(() => (slug ? getClinicBySlug(slug) : null), [slug]);
  const problem = useMemo<GeneratedClinicProblem | null>(() => {
    if (!meta) return null;
    return generateClinicProblem(meta.slug, seed);
  }, [meta, seed]);
  const node = useMemo(() => (problem ? getNode(problem.nodeId) : undefined), [problem]);
  const problemShim = useMemo(
    () => (problem ? clinicToProblemShim(problem) : null),
    [problem],
  );
  const formatCue = useMemo(
    () => (problemShim ? formatAnswerGuidance(problemShim) : null),
    [problemShim],
  );
  const keypadMode = useMemo(
    () => (problemShim && problem ? keypadModeForProblem(problem.tier, problemShim) : "algebra"),
    [problem, problemShim],
  );

  useEffect(() => {
    if (!feedback && !completion) {
      attemptLockRef.current = false;
      clearSubmitGesture();
    }
  }, [clearSubmitGesture, completion, feedback, stage, variationCount]);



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

  const insertToken = useCallback((token: string) => {
    setMathDoc((current) => insertKeypadToken(current, token));
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const backspaceToken = useCallback(() => {
    setMathDoc((current) => deleteBackward(current));
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const handleSelectLine = useCallback(
    (lineNumber: 1 | 2 | 3) => {
      if (!problem || stage !== "spot") return;
      if (lineNumber === problem.flawedLine) {
        playCorrectChime();
        setSpotNote(null);
        setStage("repair");
        requestAnimationFrame(() => inputRef.current?.focus());
        return;
      }
      playMissSoft();
      setWrongLines((prev) => (prev.includes(lineNumber) ? prev : [...prev, lineNumber]));
      setSpotNote(
        `Line ${lineNumber} is mathematically valid here — look closely at another line to find where the rule breaks.`,
      );
    },
    [problem, stage],
  );

  const submitRepair = useCallback(
    (rawInput: string) => {
      if (!problem || !problemShim || stage !== "repair" || feedback || attemptLockRef.current) return;
      const trimmed = rawInput.trim();
      if (!trimmed) return;
      attemptLockRef.current = true;
      submitLatch.markSubmitted();

      const responseMs = Math.max(400, Date.now() - startTimeRef.current);
      const correct = checkMathAnswer(
        trimmed,
        problem.repairAnswer,
        problem.acceptableAnswers,
        problem.formatConstraint,
      );
      const assisted = guideCursor > 0 || copilotAssisted;

      let diagnosis: string | null = null;
      if (!correct) {
        const matched = diagnoseMistake(problemShim, trimmed);
        diagnosis = diagnoseMistakeOrFallback(problemShim, trimmed);
        if (matched) {
          const withSlip = recordMistakeSlip(state, {
            patternId: matched.patternId,
            nodeId: problem.nodeId,
            diagnosis: matched.diagnosis,
            lastSeenAt: Date.now(),
          });
          commitState(withSlip);
        }
        playMissSoft();
      } else {
        playCorrectChime();
      }

      setStepCursor(1);
      setFeedback({
        correct,
        userAnswer: trimmed,
        assisted,
        responseMs,
        diagnosis,
      });
    },
    [commitState, copilotAssisted, feedback, guideCursor, problem, problemShim, stage, state, submitLatch],
  );

  const handleFreshVariation = useCallback(() => {
    if (!problem) return;
    clearSubmitGesture();
    const nextSeed = (seed + (variationCount + 1) * 7919 + 131) >>> 0;
    const fresh = generateFreshClinicVariation(problem, nextSeed);
    setSeed(fresh.seed);
    setVariationCount((c) => c + 1);
    setStage("spot");
    setWrongLines([]);
    setSpotNote(null);
    setMathDoc(createEmptyMathDoc());
    setShowHint(false);
    setGuideCursor(0);
    setStepCursor(1);
    setCopilotAssisted(false);
    setFeedback(null);
    setCompletion(null);
    startTimeRef.current = Date.now();
  }, [clearSubmitGesture, problem, seed, variationCount]);

  const handleFinishClinic = useCallback(() => {
    if (!problem || !feedback) return;
    clearSubmitGesture();
    const spottedClean = wrongLines.length === 0;
    const repairedClean = feedback.correct && !feedback.assisted;
    const scoreCount = (spottedClean ? 1 : 0) + (repairedClean ? 1 : 0);
    const accuracyPct = Math.round((scoreCount / 2) * 100);
    const now = Date.now();

    const repairOutcome = recordClinicRepair(state, {
      nodeId: problem.nodeId,
      xpReward: problem.xpReward,
      totalResponseMs: Math.max(1_000, now - startTimeRef.current),
      spottedClean,
      repairedClean,
      now,
    });
    const persisted = recordClinicCompletion(
      repairOutcome.state,
      problem.slug,
      accuracyPct,
      now,
    );
    commitState(persisted, [repairOutcome.event]);
    playMasteryArpeggio();

    setCompletion({
      xpEarned: repairOutcome.xpEarned,
      accuracyPct,
      spottedClean,
      repairedClean,
      fireCreditedNodeIds: repairOutcome.fireCreditedNodeIds,
      fireDetails: repairOutcome.fireDetails,
    });
  }, [clearSubmitGesture, commitState, feedback, problem, state, wrongLines.length]);

  useSessionKeyboard({
    disabled: !ready || !slug || !meta || !problem || Boolean(completion) || !isClinicUnlocked(meta, state),
    latch: submitLatch,
    phase: "drill",
    feedback,
    answerMode: stage === "repair" ? "type" : "choice",
    choices: [],
    isQuiz: false,
    typed,
    inputRef,
    nextBtnRef: primaryActionRef,
    focusAnswerRef,
    onSubmitAnswer: submitRepair,
    onFreshTwin: handleFreshVariation,
    onNextProblem: handleFinishClinic,
    onContinueInterlude: () => {},
    onToggleHint: () => {
      if (stage === "repair") setShowHint((h) => !h);
    },
    onGuideStep: () => {
      if (stage === "repair" && problem && problem.repairSteps.length > 0) {
        setGuideCursor((n) => Math.min(problem.repairSteps.length, n + 1));
      }
    },
    onToggleScratchpad: toggleScratchpadDrawer,
    onToggleTutor: toggleTutorDrawer,
    onToggleVisual: toggleVisualDrawer,
    onToggleReference: toggleReferenceDrawer,
    onToggleShortcuts: () => setShortcutsOpen((open) => !open),
  });

  if (!ready) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-12" aria-busy="true">
        <div className="mx-auto max-w-2xl" />
      </div>
    );
  }

  if (!slug) return <ClinicDirectoryClient />;
  if (!meta || !problem) return <ClinicNotFoundView />;
  if (!isClinicUnlocked(meta, state)) return <ClinicLockedGate meta={meta} node={node} />;

  if (completion) {
    return (
      <ClinicCompletionView
        state={state}
        problem={problem}
        completion={completion}
        onFreshVariation={handleFreshVariation}
      />
    );
  }

  const progressPct = stage === "spot" ? 15 : feedback?.correct ? 100 : 55;
  const recoveryPrimary = Boolean(feedback && (!feedback.correct || feedback.assisted));
  const canUseCopilot = Boolean(node && problemShim);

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
      promptRecap={problem ? <MathText text={problem.problemStatement} /> : undefined}
      header={
        <StudioHud
          progressPct={progressPct}
          exitHref="/session/clinic"
          exitLabel="← Back"
          exitAria="Back to Spot the Mistake"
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
          problemKey={`${problem.id}-${variationCount}`}
          tab={workbenchTab}
          onTabChange={setWorkbenchTab}
          onUseAnswer={(value) => {
            setTyped(value);
            requestAnimationFrame(() => inputRef.current?.focus());
          }}
          reference={node}
          labNodeId={problem.nodeId}
          copilot={
            node && problemShim
              ? {
                  node,
                  problem: problemShim,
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
      <section
        data-testid="clinic-sheet"
        data-clinic-desk={stage === "repair" && !scratchpadOpen ? "two-col" : "single"}
        className={[
          "atelier-hero-sheet malex-card-enter mx-auto w-full min-w-0 border-t-2 border-t-[color-mix(in_srgb,var(--ochre)_55%,var(--hairline))] p-3.5 transition-[max-width] duration-200 sm:p-8 landscape-compact:p-4",
          stage === "repair" && !scratchpadOpen
            ? "max-w-[660px] xl:max-w-[1120px]"
            : "max-w-[660px]",
        ].join(" ")}
      >
        <ClinicHeader
          problem={problem}
          stage={stage}
          repairedCorrect={Boolean(feedback?.correct)}
        />

        <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {stage === "repair"
            ? `Mistake spotted on Line ${problem.flawedLine}. Now solve for the repaired answer.`
            : ""}
        </p>

        <div
          className={
            stage === "repair" && !scratchpadOpen
              ? "xl:mt-5 xl:grid xl:grid-cols-[minmax(0,48fr)_minmax(0,52fr)] xl:items-start xl:gap-8"
              : ""
          }
        >
          <div className={stage === "repair" && !scratchpadOpen ? "min-w-0 xl:sticky xl:top-4" : "min-w-0"}>
            <ClinicSpotStage
              problem={problem}
              stage={stage}
              wrongLines={wrongLines}
              spotNote={spotNote}
              onSelectLine={handleSelectLine}
            />

            {stage === "repair" ? (
              <div
                data-testid="clinic-flaw-breakdown"
                className="malex-step-spotlight mt-3.5 space-y-1.5 rounded-[var(--radius)] border border-[var(--hairline)] border-l-[3px] border-l-[var(--accent)] bg-[var(--shelf)] px-3.5 py-3 text-sm sm:mt-4 sm:space-y-2 sm:p-4 landscape-compact:mt-2.5 landscape-compact:py-2.5"
              >
                <p className="font-semibold text-[var(--ink)]">
                  Why Line {problem.flawedLine} breaks — {problem.flawName}
                </p>
                <p className="leading-relaxed text-[var(--ink)]">
                  <MathText text={problem.flawExplanation} />
                </p>
                <p className="text-xs leading-relaxed text-[var(--muted)]">
                  <span className="font-mono font-medium uppercase tracking-[0.08em] text-[var(--ink)]">
                    Quick check:{" "}
                  </span>
                  <MathText text={problem.counterexample} />
                </p>
                {problem.tier >= 7 ? (
                  <p className="text-xs leading-relaxed text-[var(--muted)]">
                    <span className="font-mono font-medium uppercase tracking-[0.08em] text-[var(--accent-text)]">
                      Why it matters in Calculus:{" "}
                    </span>
                    <MathText text={problem.calcImpact} />
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Stage 2: Repair Input & Feedback (right column at xl: when Workbench is closed) */}
          {stage === "repair" ? (
            <div
              data-testid="clinic-repair-stage"
              className={[
                "malex-step-spotlight mt-3.5 min-w-0 border-t border-[var(--hairline)] pt-3.5 sm:mt-5 sm:pt-5 landscape-compact:mt-2.5 landscape-compact:pt-2.5",
                !scratchpadOpen
                  ? "xl:mt-0 xl:border-t-0 xl:border-l xl:pt-0 xl:pl-8"
                  : "",
              ].join(" ")}
            >
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--accent-text)]">
                Step 2 of 2 · Solve It Correctly
              </p>
              <div
                data-testid="clinic-repair-stem"
                className="malex-problem-stem mt-2 mb-3.5 min-w-0 max-w-full overflow-x-auto text-center text-[1.2rem] font-medium leading-snug text-[var(--ink)] sm:mt-2.5 sm:mb-5 sm:text-[1.45rem] landscape-compact:mt-1.5 landscape-compact:mb-2 landscape-compact:text-[1.25rem]"
              >
                <MathText text={problem.repairPrompt} />
              </div>

              {!feedback ? (
                <ClinicRepairArea
                  problem={problem}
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
                    setGuideCursor((n) => Math.min(problem.repairSteps.length, n + 1))
                  }
                  onSubmit={submitRepair}
                />
              ) : (
                <ClinicFeedbackPanel
                  problem={problem}
                  feedback={feedback}
                  stepCursor={stepCursor}
                  onAdvanceStep={() =>
                    setStepCursor((n) => Math.min(problem.repairSteps.length, n + 1))
                  }
                  onShowAllSteps={() => setStepCursor(problem.repairSteps.length)}
                  canUseCopilot={canUseCopilot}
                  onOpenCopilot={toggleTutorDrawer}
                  recoveryPrimary={recoveryPrimary}
                  primaryActionRef={primaryActionRef}
                  onFreshVariation={handleFreshVariation}
                  onFinish={handleFinishClinic}
                />
              )}
            </div>
          ) : null}
        </div>
      </section>
    </WorkbenchLayout>
  );
}
