"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Lightbulb,
  Lock,
  PenTool,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { checkMathAnswer } from "./answerCheck";
import { formatAnswerGuidance } from "./answerFormat";
import { getNode } from "./graph";
import { recordMultistepSynthesis } from "./mastery";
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
import { diagnoseMistake, diagnoseMistakeOrFallback } from "./mistakeDiagnosis";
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
import { AtelierCompletionSheet } from "./session/AtelierCompletionSheet";
import {
  FireCreditNote,
  keypadModeForProblem,
  StudioHud,
  type StudioMobileAction,
} from "./session/SessionChrome";
import {
  isSoundMuted,
  playCorrectChime,
  playMasteryArpeggio,
  playMissSoft,
  setSoundMuted,
} from "./soundEngine";
import { recordMistakeSlip, recordMultistepCompletion } from "./storage";
import type { FireCreditDetail, GeneratedProblem } from "./types";
import { useDeltaMuState } from "./useDeltaMuState";
import { useWorkbenchPrefs } from "./workbenchPrefs";

interface MultistepPlayerProps {
  /** Specific Multistep slug from /session/multistep/[slug]. Omit on /session/multistep to auto-pick next unlocked. */
  slug?: string;
  /** Optional deterministic seed for unit/E2E tests. */
  initialSeed?: number;
}

interface PartFeedback {
  correct: boolean;
  userAnswer: string;
  assisted: boolean;
  responseMs: number;
  diagnosis: string | null;
}

interface CompletionSummary {
  xpEarned: number;
  cleanParts: number;
  accuracyPct: number;
  assisted: boolean;
  fireCreditedNodeIds: string[];
  fireDetails: FireCreditDetail[];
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
    setOpen: setScratchpadOpen,
    setPaper: setScratchpadPaper,
    setTab: setWorkbenchTab,
    toggleOpen: toggleScratchpad,
  } = useWorkbenchPrefs();

  const [seed, setSeed] = useState<number>(() => initialSeed ?? 1);
  const [variationCount, setVariationCount] = useState(0);
  const [partIndex, setPartIndex] = useState<0 | 1 | 2>(0);
  const [mathDoc, setMathDoc] = useState<MathDoc>(() => createEmptyMathDoc());
  const typed = useMemo(() => serializeMathDoc(mathDoc), [mathDoc]);
  const setTyped = useCallback((next: string) => {
    setMathDoc(next ? parseExpressionToMathDoc(next) : createEmptyMathDoc());
  }, []);
  const [useThumbPad, setUseThumbPad] = useState(false);
  const [functionsPinned, setFunctionsPinned] = useState<boolean | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [guideCursor, setGuideCursor] = useState(0);
  const [stepCursor, setStepCursor] = useState(1);
  const [copilotAssisted, setCopilotAssisted] = useState(false);
  const [soundMuted, setSoundMutedState] = useState(false);
  const [feedback, setFeedback] = useState<PartFeedback | null>(null);
  const [partOutcomes, setPartOutcomes] = useState<
    Array<{ clean: boolean; assisted: boolean; responseMs: number }>
  >([]);
  const [completion, setCompletion] = useState<CompletionSummary | null>(null);

  const partStartRef = useRef<number>(Date.now());
  const inputRef = useRef<HTMLInputElement | null>(null);
  const primaryActionRef = useRef<HTMLButtonElement | null>(null);
  const attemptLockRef = useRef(false);
  const submitGestureRef = useRef(false);
  const submitGestureFrameRef = useRef<number | null>(null);

  useEffect(() => {
    setSoundMutedState(isSoundMuted());
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      if (window.matchMedia("(pointer: coarse)").matches) {
        setUseThumbPad(true);
      }
    }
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

  const clearSubmitGesture = useCallback(() => {
    submitGestureRef.current = false;
    if (submitGestureFrameRef.current !== null) {
      cancelAnimationFrame(submitGestureFrameRef.current);
      submitGestureFrameRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!feedback && !completion) {
      partStartRef.current = Date.now();
      attemptLockRef.current = false;
      clearSubmitGesture();
    }
  }, [clearSubmitGesture, completion, feedback, partIndex, variationCount]);

  useEffect(() => {
    if (feedback && !completion) {
      primaryActionRef.current?.focus({ preventScroll: true });
    }
  }, [completion, feedback]);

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
    const onBlur = () => clearSubmitGesture();
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      clearSubmitGesture();
    };
  }, [clearSubmitGesture]);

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
      submitGestureRef.current = true;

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

    // Completed all 3 parts (a -> b -> c): apply FIRe credit & persist completion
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

  // Enter-to-continue when feedback is open on a clean correct answer
  useEffect(() => {
    if (!feedback || completion) return;
    const recoveryPrimary = !feedback.correct || feedback.assisted;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || event.repeat || submitGestureRef.current) return;
      const target = event.target as HTMLElement | null;
      if (target && target.closest("[data-workbench], input, textarea, button, a")) return;
      event.preventDefault();
      if (recoveryPrimary) {
        handleFreshVariation();
      } else {
        handleAdvancePart();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [completion, feedback, handleAdvancePart, handleFreshVariation]);

  if (!ready) {
    return <div className="min-h-[70vh] min-w-0" aria-busy="true" />;
  }

  // Empty state when /session/multistep has no unlocked tasks yet
  if (!slug && !resolvedSlug) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
        <div className="mx-auto w-full min-w-0 max-w-xl rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8">
          <p className="os-kicker text-[var(--muted)]">Multi-Step Practice</p>
          <h1 className="atelier-serif mt-2 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
            Unlocks as you master topics
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
            Multi-step problems connect three mastered skills into one Part (a) → Part (b) → Part (c) problem. Finish your current lessons to unlock your first one.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/today"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>Back to Today</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href="/map?view=tree"
              className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
            >
              Course Map
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Calm loading state while the wave chunk for a valid slug resolves
  if (catalogItem && taskLoading) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
        <div
          role="status"
          aria-live="polite"
          data-testid="multistep-loading"
          className="mx-auto flex min-h-[320px] w-full min-w-0 max-w-2xl flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8"
        >
          <div className="space-y-3">
            <div className="h-3.5 w-32 rounded bg-[var(--surface-2)]" />
            <div className="h-7 w-2/3 rounded bg-[var(--surface-2)]" />
            <div className="h-4 w-5/6 rounded bg-[var(--surface-2)]" />
          </div>
          <p className="font-mono text-[11px] text-[var(--muted)]">Preparing multi-step problem…</p>
        </div>
      </div>
    );
  }

  // Unknown task slug
  if (!catalogItem || !task || !activePart) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
        <div className="mx-auto w-full min-w-0 max-w-xl rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)]">
          <h1 className="atelier-serif text-xl font-normal text-[var(--ink)]">
            Multi-step problem not found
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            That link does not match an available Multi-Step problem.
          </p>
          <Link
            href="/today"
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--accent-text)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            <span>Back to Today</span>
          </Link>
        </div>
      </div>
    );
  }

  // Locked prerequisite gate
  if (missingPrereqs.length > 0) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
        <section
          data-testid="multistep-locked-gate"
          className="mx-auto w-full min-w-0 max-w-xl rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
            <Lock className="h-3.5 w-3.5" aria-hidden />
            <span>Unit {catalogItem.tier} · Multi-Step · Locked</span>
          </div>
          <h1 className="atelier-serif mt-3 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
            {catalogItem.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            Master these prerequisite topics first so every step in the Part (a) → Part (b) → Part (c) chain rests on solid ground:
          </p>
          <ul className="mt-4 space-y-2">
            {missingPrereqs.map((nodeId) => {
              const prereqNode = getNode(nodeId);
              return (
                <li
                  key={nodeId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-2.5"
                >
                  <span className="text-sm font-medium text-[var(--ink)]">
                    {prereqNode?.title ?? nodeId}
                  </span>
                  <Link
                    href={`/session/${encodeURIComponent(nodeId)}`}
                    className="inline-flex min-h-9 items-center gap-1 rounded-[var(--radius)] bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    <span>Study topic</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-6">
            <Link
              href="/today"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              <span>Back to Today</span>
            </Link>
          </div>
        </section>
      </div>
    );
  }

  // Completion View
  if (completion) {
    return (
      <AtelierCompletionSheet
        testId="multistep-complete"
        badge={`Multi-Step Complete · Unit ${task.tier}`}
        title={task.title}
        subtitle={
          completion.assisted
            ? "You worked through all three parts. Try a fresh variation on your own anytime to lock it in."
            : "You solved all three parts cleanly — every connected skill has been refreshed."
        }
        metrics={[
          { label: "XP Earned", value: `+${completion.xpEarned}`, accent: true },
          { label: "Parts Cleared", value: "3 / 3" },
          { label: "Clean Accuracy", value: `${completion.accuracyPct}%` },
        ]}
        actions={
          <>
            <Link
              href="/today"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>Back to Today</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <button
              type="button"
              onClick={handleFreshVariation}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              <span>Try Another Variation</span>
            </button>
            <Link
              href="/map?view=tree&filter=has-multistep"
              data-testid="multistep-browse-map-link"
              className="inline-flex min-h-11 items-center px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
            >
              More Multi-Step Problems
            </Link>
          </>
        }
      >
        <div className="mt-5 flex flex-wrap gap-1.5">
          {task.synthesizedNodeIds.map((nodeId) => (
            <span
              key={nodeId}
              className="inline-flex items-center rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-1 text-xs font-medium text-[var(--ink)]"
            >
              {getNode(nodeId)?.shortTitle ?? nodeId}
            </span>
          ))}
        </div>
        <FireCreditNote
          nodeIds={completion.fireCreditedNodeIds}
          details={completion.fireDetails}
        />
      </AtelierCompletionSheet>
    );
  }

  // Active Sequential Part (a) -> Part (b) -> Part (c) Player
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
                      ? "inline-flex min-h-9 shrink-0 items-center gap-1 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_40%,var(--hairline))] bg-[var(--accent-soft)] px-2.5 text-xs font-medium text-[var(--accent-text)] transition-colors"
                      : "inline-flex min-h-9 shrink-0 items-center gap-1 rounded-[var(--radius)] px-2.5 text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                  }
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span>Tutor</span>
                </button>
              ) : null}
              <ScratchpadToggle pressed={scratchpadOpen && (!canUseCopilot || workbenchTab !== "copilot")} onClick={toggleScratchpadDrawer} />
              <button
                type="button"
                aria-label={soundMuted ? "Unmute sound effects" : "Mute sound effects"}
                onClick={toggleSound}
                className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-[var(--radius)] text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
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
                  matchedSlipDiagnosis: feedback && !feedback.correct ? (feedback.diagnosis ?? undefined) : undefined,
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
      <section className="atelier-hero-sheet malex-card-enter mx-auto w-full min-w-0 max-w-2xl border-t-2 border-t-[color-mix(in_srgb,var(--accent)_52%,var(--hairline))] p-4 sm:p-8">
        {/* Header & Sequential Part (a) -> (b) -> (c) Stepper */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="min-w-0">
            <p className="os-kicker text-[var(--muted)]">
              Multi-Step Practice · Unit {task.tier}
            </p>
            <h1 className="atelier-serif mt-0.5 text-lg font-normal tracking-tight text-[var(--ink)] sm:mt-1 sm:text-2xl">
              {task.title}
            </h1>
          </div>

          <nav
            aria-label="Multistep part progress"
            className="flex shrink-0 items-center gap-1.5"
          >
            {task.parts.map((part, idx) => {
              const done = idx < partIndex || (idx === partIndex && Boolean(feedback?.correct));
              const active = idx === partIndex && !done;
              return (
                <span
                  key={part.label}
                  data-testid={`multistep-step-${part.label}`}
                  data-state={done ? "done" : active ? "active" : "upcoming"}
                  className={[
                    "inline-flex h-8 items-center gap-1 rounded-full border px-2.5 font-mono text-xs font-medium transition-colors",
                    done
                      ? "border-[color-mix(in_srgb,var(--ok)_40%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_10%,var(--surface))] text-[var(--ok)]"
                      : active
                        ? "border-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                        : "border-[var(--hairline)] bg-[var(--surface-2)] text-[var(--muted)]",
                  ].join(" ")}
                >
                  {done ? <Check className="h-3.5 w-3.5" aria-hidden /> : null}
                  <span>({part.label})</span>
                </span>
              );
            })}
          </nav>
        </div>

        {/* Synthesized topic tags (shown on sm+ to preserve mobile fold space) */}
        <div className="mt-2.5 hidden flex-wrap gap-1.5 sm:mt-3 sm:flex">
          {task.synthesizedNodeIds.map((nodeId) => (
            <span
              key={nodeId}
              className="rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--muted)]"
            >
              {getNode(nodeId)?.shortTitle ?? nodeId}
            </span>
          ))}
        </div>

        {/* Shared Scenario Setup */}
        <div
          data-testid="multistep-setup"
          className="mt-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--shelf)] px-4 py-3 text-sm leading-relaxed text-[var(--ink)] sm:mt-5 sm:px-5 sm:py-4 sm:text-base"
        >
          <p className="mb-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] sm:mb-1">
            Shared Setup
          </p>
          <MathText text={task.setup} />
        </div>

        {/* Pinned "Known so far" Solved-Parts Strip */}
        {previousParts.length > 0 ? (
          <div
            data-testid="multistep-carry-forward"
            aria-label="Known so far from previous parts"
            className="malex-step-spotlight mt-4 overflow-hidden rounded-[var(--radius-lg)] border border-[color-mix(in_srgb,var(--ok)_30%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_5%,var(--surface))]"
          >
            <div className="flex items-center justify-between border-b border-[color-mix(in_srgb,var(--ok)_20%,var(--hairline))] px-4 py-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ok)]">
                Known so far
              </span>
              <span className="tabular font-mono text-[10px] text-[var(--muted)]">
                {previousParts.length} of 3 solved
              </span>
            </div>
            <ul className="divide-y divide-[color-mix(in_srgb,var(--ok)_16%,var(--hairline))]">
              {previousParts.map((prev) => (
                <li
                  key={prev.label}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs text-[var(--ink)]"
                >
                  <div className="flex min-w-0 flex-1 items-baseline gap-2">
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono font-semibold text-[var(--ok)]">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                      <span>Part ({prev.label})</span>
                    </span>
                    <span className="min-w-0 flex-1 text-[var(--ink)]">
                      <MathText text={prev.carryForwardNote} />
                    </span>
                  </div>
                  <span className="shrink-0 rounded-md border border-[color-mix(in_srgb,var(--ok)_30%,var(--hairline))] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ok)]">
                    <MathText text={formatChoiceToMath(prev.answer)} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {partIndex > 0 ? `Now on Part (${activePart.label}) of 3: ${activePart.title}.` : ""}
        </p>

        {/* Active Part Card */}
        <div
          key={`part-${activePart.label}-${seed}`}
          data-testid="multistep-active-part"
          data-part={activePart.label}
          className="malex-sheet-swap mt-4 border-t border-[var(--hairline)] pt-4 sm:mt-6 sm:pt-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--accent-text)]">
              Part ({activePart.label}) of 3 · {activePart.title}
            </p>
          </div>

          <div className="mt-2 mb-3.5 min-w-0 max-w-full overflow-x-auto text-center text-lg font-medium leading-snug tracking-tight text-[var(--ink)] sm:mt-3 sm:mb-6 sm:text-2xl">
            <MathText text={activePart.prompt} />
          </div>

          {showHint && !feedback ? (
            <div className="mx-auto mb-5 max-w-md rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3.5 text-sm text-[var(--muted)]">
              <span className="font-semibold text-[var(--ink)]">Hint: </span>
              <MathText text={activePart.hint} />
            </div>
          ) : null}

          {guideCursor > 0 && !feedback ? (
            <div className="mx-auto mb-5 min-w-0 max-w-md rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                Guided step {guideCursor} of {activePart.steps.length}
              </p>
              <ol className="mt-2 min-w-0 max-w-full list-decimal space-y-1.5 pl-5 text-sm text-[var(--ink)]">
                {activePart.steps.slice(0, guideCursor).map((step, i) => (
                  <li key={i} className="min-w-0 max-w-full overflow-x-auto">
                    <MathText text={step} />
                  </li>
                ))}
              </ol>
              {guideCursor < activePart.steps.length ? (
                <button
                  type="button"
                  onClick={() =>
                    setGuideCursor((n) => Math.min(activePart.steps.length, n + 1))
                  }
                  className="mt-2.5 inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)] hover:underline"
                >
                  <span>Reveal next step</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </button>
              ) : (
                <p className="mt-2.5 text-xs leading-relaxed text-[var(--muted)]">
                  Guided steps help you see the path — try a fresh variation on your own to lock it in.
                </p>
              )}
            </div>
          ) : null}

          {!feedback ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (typed.trim()) submitCurrentPart(typed);
              }}
              className="mx-auto w-full min-w-0 max-w-md space-y-3.5"
            >
              <div className="space-y-2">
                <MathInputBox
                  doc={mathDoc}
                  onDocChange={setMathDoc}
                  inputRef={inputRef}
                  inputMode={useThumbPad ? "none" : "text"}
                  autoFocus
                  placeholder={`Answer for Part (${activePart.label})`}
                  ariaLabel={`Answer input for Part (${activePart.label})`}
                  ariaDescribedBy={formatCue ? "multistep-format-cue" : undefined}
                />
                {formatCue ? (
                  <p id="multistep-format-cue" className="text-center text-xs text-[var(--muted)]">
                    {formatCue}
                  </p>
                ) : null}
              </div>

              <MathKeypad
                onInsert={insertToken}
                onBackspace={backspaceToken}
                tier={task.tier}
                mode={keypadMode}
                pinned={functionsPinned}
                onPinnedChange={setFunctionsPinned}
                showDigits={useThumbPad}
              />

              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pt-2">
                <div className="flex min-w-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:justify-start">
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="inline-flex min-h-11 items-center gap-1.5 px-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--accent-text)] sm:min-h-10 sm:px-1"
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
                    <span>{showHint ? "Hide hint" : "Hint"}</span>
                  </button>
                  {activePart.steps.length > 0 ? (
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
                    data-testid="multistep-inputmode-toggle"
                    aria-pressed={useThumbPad}
                    onClick={() => setUseThumbPad((prev) => !prev)}
                    className={`inline-flex min-h-11 items-center gap-1 px-1.5 font-mono text-[11px] text-[var(--muted)] transition-colors hover:text-[var(--ink)] sm:min-h-10 sm:px-1 ${useThumbPad ? "" : "sm:hidden"}`}
                  >
                    <span>{useThumbPad ? "Thumb Pad" : "OS Keys"}</span>
                  </button>
                </div>
                <button
                  type="submit"
                  data-testid="multistep-check-btn"
                  disabled={!typed.trim()}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-fg)] sm:w-auto"
                >
                  <span>Check Part ({activePart.label})</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div
                data-testid="multistep-feedback"
                role="status"
                aria-live="polite"
                data-correct={feedback.correct ? "true" : "false"}
                className={[
                  "rounded-[var(--radius-lg)] border p-5",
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
                        <span className="text-[var(--ok)]">
                          Part ({activePart.label}) correct
                        </span>
                      </>
                    ) : (
                      <span className="text-[var(--ochre)]">
                        Not quite — Part ({activePart.label}) answer is{" "}
                        <MathText text={formatChoiceToMath(activePart.answer)} />
                      </span>
                    )}
                  </div>
                  <span className="tabular font-mono text-xs text-[var(--muted)]">
                    {(feedback.responseMs / 1000).toFixed(1)}s
                  </span>
                </div>

                {!feedback.correct && feedback.userAnswer ? (
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    Your answer:{" "}
                    <span className="font-mono text-[var(--ink)]">
                      <MathText text={formatChoiceToMath(feedback.userAnswer)} />
                    </span>
                  </p>
                ) : null}

                {feedback.correct && feedback.assisted ? (
                  <p className="mt-3 text-sm leading-relaxed text-[var(--ink)]">
                    Solved with guided steps — try a fresh variation on your own to lock it in.
                  </p>
                ) : null}

                {!feedback.correct && feedback.diagnosis ? (
                  <p className="mt-3 text-sm leading-relaxed text-[var(--ink)]">
                    <span className="font-semibold">What likely happened. </span>
                    <MathText text={feedback.diagnosis} />
                  </p>
                ) : null}

                {!feedback.correct ? (
                  <p className="mt-3.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                    Step {Math.min(stepCursor, activePart.steps.length)} of {activePart.steps.length}
                  </p>
                ) : null}

                <ol className="mt-2.5 space-y-1.5 border-l-2 border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] pl-3.5 text-sm text-[var(--ink)]">
                  {(feedback.correct
                    ? activePart.steps
                    : activePart.steps.slice(0, stepCursor)
                  ).map((step, i) => (
                    <li key={i}>
                      <MathText text={step} />
                    </li>
                  ))}
                </ol>

                {!feedback.correct && stepCursor < activePart.steps.length ? (
                  <button
                    type="button"
                    onClick={() =>
                      setStepCursor((n) => Math.min(activePart.steps.length, n + 1))
                    }
                    className="mt-2 inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)] hover:underline"
                  >
                    <span>Next step</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </button>
                ) : null}

                {!feedback.correct && stepCursor >= activePart.steps.length ? (
                  <p className="mt-2.5 text-xs text-[var(--muted)]">
                    That&rsquo;s the full step breakdown. Try a fresh variation to lock in the chain.
                  </p>
                ) : null}
              </div>

              {/* Clean Single-CTA Recovery & Progression Bar */}
              <div className="flex max-w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-1">
                {recoveryPrimary ? (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      ref={primaryActionRef}
                      type="button"
                      data-testid="multistep-fresh-variation-btn"
                      data-primary-cta="true"
                      onClick={handleFreshVariation}
                      className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden />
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

                <div className="ml-auto flex items-center gap-2">
                  {recoveryPrimary ? (
                    <button
                      type="button"
                      data-testid="multistep-next-part-btn"
                      onClick={handleAdvancePart}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
                    >
                      <span>{nextPartLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  ) : (
                    <button
                      ref={primaryActionRef}
                      type="button"
                      data-testid="multistep-next-part-btn"
                      data-primary-cta="true"
                      onClick={handleAdvancePart}
                      className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
                    >
                      <span>{nextPartLabel}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </WorkbenchLayout>
  );
}
