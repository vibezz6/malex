"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Lightbulb,
  Lock,
  ChevronDown,
  PenTool,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { checkMathAnswer } from "./answerCheck";
import { formatAnswerGuidance } from "./answerFormat";
import { generateClinicProblem, generateFreshClinicVariation } from "./clinicGenerators";
import {
  computeClinicSummary,
  getClinicBySlug,
  getClinicCompletion,
  isClinicUnlocked,
  listClinicCatalog,
} from "./clinicRegistry";
import type { GeneratedClinicProblem } from "./clinicTypes";
import { getNode } from "./graph";
import { recordClinicRepair } from "./mastery";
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
import { diagnoseMistake, diagnoseMistakeOrFallback } from "./mentor";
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
import { recordClinicCompletion, recordMistakeSlip } from "./storage";
import type { FireCreditDetail, GeneratedProblem } from "./types";
import { useDeltaMuState } from "./useDeltaMuState";
import { useWorkbenchPrefs } from "./workbenchPrefs";

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;

interface ClinicPlayerProps {
  /** Specific clinic slug from /session/clinic/[slug]. Omit on /session/clinic to show directory. */
  slug?: string;
  /** Deterministic seed for unit/E2E tests. */
  initialSeed?: number;
}

interface RepairFeedback {
  correct: boolean;
  userAnswer: string;
  assisted: boolean;
  responseMs: number;
  diagnosis: string | null;
}

interface ClinicCompletionSummary {
  xpEarned: number;
  accuracyPct: number;
  spottedClean: boolean;
  repairedClean: boolean;
  fireCreditedNodeIds: string[];
  fireDetails: FireCreditDetail[];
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
    setOpen: setScratchpadOpen,
    setPaper: setScratchpadPaper,
    setTab: setWorkbenchTab,
    toggleOpen: toggleScratchpad,
  } = useWorkbenchPrefs();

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
  const [useThumbPad, setUseThumbPad] = useState(false);
  const [functionsPinned, setFunctionsPinned] = useState<boolean | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [guideCursor, setGuideCursor] = useState(0);
  const [stepCursor, setStepCursor] = useState(1);
  const [copilotAssisted, setCopilotAssisted] = useState(false);
  const [soundMuted, setSoundMutedState] = useState(false);
  const [feedback, setFeedback] = useState<RepairFeedback | null>(null);
  const [completion, setCompletion] = useState<ClinicCompletionSummary | null>(null);

  const startTimeRef = useRef<number>(Date.now());
  const inputRef = useRef<HTMLInputElement | null>(null);
  const primaryActionRef = useRef<HTMLButtonElement | null>(null);
  const attemptLockRef = useRef(false);
  const submitGestureRef = useRef(false);
  const submitGestureFrameRef = useRef<number | null>(null);

  const clearSubmitGesture = useCallback(() => {
    submitGestureRef.current = false;
    if (submitGestureFrameRef.current !== null) {
      cancelAnimationFrame(submitGestureFrameRef.current);
      submitGestureFrameRef.current = null;
    }
  }, []);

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

  const openCopilotDrawer = useCallback(() => {
    setScratchpadOpen(true);
    setWorkbenchTab("copilot");
  }, [setScratchpadOpen, setWorkbenchTab]);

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
      submitGestureRef.current = true;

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
    [commitState, copilotAssisted, feedback, guideCursor, problem, problemShim, stage, state],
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

  useEffect(() => {
    if (!feedback || completion) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat || submitGestureRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest("[data-workbench], input, textarea, button, a")) return;
      e.preventDefault();
      if (feedback.correct && !feedback.assisted) {
        handleFinishClinic();
      } else {
        handleFreshVariation();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [completion, feedback, handleFinishClinic, handleFreshVariation]);

  if (!ready) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-12" aria-busy="true">
        <div className="mx-auto max-w-2xl" />
      </div>
    );
  }

  // Directory view on /session/clinic (no slug)
  if (!slug) {
    const clinics = listClinicCatalog();
    const summary = computeClinicSummary(state);
    const pct =
      summary.totalClinics > 0
        ? Math.round((summary.completedClinics / summary.totalClinics) * 100)
        : 0;

    return (
      <div className="mx-auto w-full min-w-0 max-w-3xl space-y-5 pb-12" data-testid="clinic-directory">
        <header className="rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)] sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="os-kicker text-[var(--muted)]">Foundations → Calculus I</p>
              <h1 className="atelier-serif mt-1 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
                Algebraic Flaw Clinic
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">
                Spot the single broken move in a worked solution, inspect why it fails with a concrete counterexample, and repair the exact answer.
              </p>
            </div>
            <Link
              href="/review"
              className="inline-flex min-h-10 shrink-0 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 text-xs font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] focus-visible:shadow-[var(--focus-ring)]"
            >
              Back to Review
            </Link>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              <span className="atelier-serif tabular text-xl text-[var(--ink)]">
                {summary.completedClinics} / {summary.totalClinics} Cleared
              </span>
              <span className="tabular font-mono text-xs text-[var(--muted)]">
                · {summary.unlockedClinics} unlocked
              </span>
            </div>
            {summary.recommendedClinic ? (
              <Link
                href={summary.recommendedClinic.href}
                data-testid="clinic-directory-recommended-cta"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                <span>
                  {summary.recommendedClinic.matchesActiveSlip
                    ? "Repair Matched Slip →"
                    : summary.recommendedClinic.completed
                      ? "Revisit Clinic →"
                      : "Start Recommended Clinic →"}
                </span>
              </Link>
            ) : null}
          </div>

          <div
            className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--sunken)]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-label="Algebraic Flaw Clinic completion progress"
          >
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </header>

        <section
          aria-label="All 12 Algebraic Flaw Clinics"
          className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] shadow-[var(--sheet-shadow)]"
        >
          <ul className="divide-y divide-[var(--hairline)]">
            {clinics.map((clinic) => {
              const unlocked = isClinicUnlocked(clinic, state);
              const rec = getClinicCompletion(state, clinic.slug);
              const linkedNode = getNode(clinic.nodeId);
              return (
                <li key={clinic.slug}>
                  <Link
                    href={
                      unlocked
                        ? `/session/clinic/${encodeURIComponent(clinic.slug)}`
                        : `/session/${encodeURIComponent(clinic.nodeId)}`
                    }
                    data-testid={`clinic-dir-item-${clinic.slug}`}
                    data-unlocked={unlocked ? "true" : "false"}
                    data-completed={rec ? "true" : "false"}
                    className="group flex min-h-16 flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[var(--surface-2)]/70 sm:flex-nowrap"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent-text)]">
                          Unit {ROMAN[clinic.tier]} · {clinic.flawTag}
                        </span>
                        {rec ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_8%,var(--surface))] px-2 py-0.5 font-mono text-[10px] text-[var(--ok)]">
                            <CheckCircle2 className="h-3 w-3" aria-hidden />
                            <span>Cleared · {rec.bestAccuracyPct}%</span>
                          </span>
                        ) : !unlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted)]">
                            <Lock className="h-3 w-3" aria-hidden />
                            <span>Unlock {linkedNode?.shortTitle ?? clinic.nodeId}</span>
                          </span>
                        ) : null}
                      </div>
                      <p className="text-sm font-medium text-[var(--ink)]">{clinic.title}</p>
                      <p className="text-xs leading-relaxed text-[var(--muted)]">
                        <MathText text={clinic.subtitle} />
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-[var(--accent-text)] transition-transform group-hover:translate-x-0.5">
                      {rec ? "Revisit →" : unlocked ? "Inspect →" : "Study Topic →"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    );
  }

  // Unknown slug
  if (!meta || !problem) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-12">
        <div className="mx-auto w-full min-w-0 max-w-xl rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)]">
          <h1 className="atelier-serif text-xl font-normal text-[var(--ink)]">
            Flaw Clinic not found
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            That clinic slug does not match an available Algebraic Flaw Clinic.
          </p>
          <Link
            href="/session/clinic"
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--accent-text)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            <span>Browse Flaw Clinics</span>
          </Link>
        </div>
      </div>
    );
  }

  // Locked gate
  if (!isClinicUnlocked(meta, state)) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
        <section
          data-testid="clinic-locked-gate"
          className="mx-auto w-full min-w-0 max-w-xl rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
            <Lock className="h-3.5 w-3.5" aria-hidden />
            <span>Unit {ROMAN[meta.tier]} Flaw Clinic · Locked</span>
          </div>
          <h1 className="atelier-serif mt-3 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
            {meta.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            Unlock <span className="font-medium text-[var(--ink)]">{node?.title ?? meta.nodeId}</span> first so you can inspect and repair this flaw with the right foundation in place.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href={`/session/${encodeURIComponent(meta.nodeId)}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>View {node?.shortTitle ?? meta.nodeId}</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href="/session/clinic"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              <span>All Flaw Clinics</span>
            </Link>
          </div>
        </section>
      </div>
    );
  }

  // Completion View
  if (completion) {
    const summaryAfter = computeClinicSummary(state);
    const nextRec =
      summaryAfter.recommendedClinic && summaryAfter.recommendedClinic.slug !== problem.slug
        ? summaryAfter.recommendedClinic
        : null;

    return (
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
        <section
          data-testid="clinic-complete"
          className="mx-auto w-full min-w-0 max-w-[620px] rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-7 shadow-[var(--sheet-shadow)] sm:p-9"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--ok)_30%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_8%,var(--surface))] px-3 py-1 text-xs font-medium text-[var(--ok)]">
            <CheckCircle2 className="h-4 w-4" aria-hidden />
            <span>Flaw Repaired · Unit {ROMAN[problem.tier]}</span>
          </div>
          <h1 className="atelier-serif mt-3 text-3xl font-normal tracking-tight text-[var(--ink)]">
            {problem.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            <MathText text={problem.calcImpact} />
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3.5 text-center">
              <div className="text-xs text-[var(--muted)]">XP Earned</div>
              <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--accent-text)]">
                +{completion.xpEarned}
              </div>
            </div>
            <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3.5 text-center">
              <div className="text-xs text-[var(--muted)]">Clean Accuracy</div>
              <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--ink)]">
                {completion.accuracyPct}%
              </div>
            </div>
            <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3.5 text-center">
              <div className="text-xs text-[var(--muted)]">Clinics Cleared</div>
              <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--ink)]">
                {summaryAfter.completedClinics} / {summaryAfter.totalClinics}
              </div>
            </div>
          </div>

          <FireCreditNote
            nodeIds={completion.fireCreditedNodeIds}
            details={completion.fireDetails}
          />

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {nextRec ? (
              <Link
                href={nextRec.href}
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                <span>Next Clinic: {nextRec.flawTag}</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            ) : (
              <Link
                href="/review"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                <span>Back to Review</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            )}
            <button
              type="button"
              onClick={handleFreshVariation}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              <span>Try Another Variation</span>
            </button>
            <Link
              href="/session/clinic"
              className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
            >
              All Flaw Clinics
            </Link>
          </div>
        </section>
      </div>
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
      onClick: toggleScratchpad,
    },
    ...(canUseCopilot
      ? [
          {
            id: "copilot",
            label: "Socratic Co-Pilot",
            icon: <Sparkles className="h-3.5 w-3.5" aria-hidden />,
            active: scratchpadOpen && workbenchTab === "copilot",
            onClick: openCopilotDrawer,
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
      onClose={() => setScratchpadOpen(false)}
      header={
        <StudioHud
          progressPct={progressPct}
          exitHref="/session/clinic"
          exitLabel="← Clinics"
          exitAria="Back to Algebraic Flaw Clinics"
          desktopActions={
            <>
              {canUseCopilot ? (
                <button
                  type="button"
                  onClick={openCopilotDrawer}
                  aria-label="Open Co-Pilot"
                  className={
                    scratchpadOpen && workbenchTab === "copilot"
                      ? "inline-flex min-h-9 shrink-0 items-center gap-1 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_40%,var(--hairline))] bg-[var(--accent-soft)] px-2.5 text-xs font-medium text-[var(--accent-text)] transition-colors"
                      : "inline-flex min-h-9 shrink-0 items-center gap-1 rounded-[var(--radius)] px-2.5 text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                  }
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span>Co-Pilot</span>
                </button>
              ) : null}
              <ScratchpadToggle pressed={scratchpadOpen} onClick={toggleScratchpad} />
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
      <section className="mx-auto w-full min-w-0 max-w-2xl rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4 shadow-[var(--sheet-shadow)] sm:p-8">
        {/* Header + 2-Stage Stepper */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="min-w-0">
            <p className="os-kicker text-[var(--muted)]">
              Algebraic Flaw Clinic · Unit {ROMAN[problem.tier]} · {problem.flawTag}
            </p>
            <h1 className="atelier-serif mt-0.5 text-lg font-normal tracking-tight text-[var(--ink)] sm:mt-1 sm:text-2xl">
              {problem.title}
            </h1>
          </div>
          <nav aria-label="Flaw Clinic stages" className="flex shrink-0 items-center gap-1.5">
            <span
              data-testid="clinic-stage-spot"
              data-state={stage === "repair" ? "done" : "active"}
              className={[
                "inline-flex h-8 items-center gap-1 rounded-full border px-2.5 font-mono text-xs font-medium",
                stage === "repair"
                  ? "border-[color-mix(in_srgb,var(--ok)_40%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_10%,var(--surface))] text-[var(--ok)]"
                  : "border-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))] bg-[var(--accent-soft)] text-[var(--accent-text)]",
              ].join(" ")}
            >
              {stage === "repair" ? <Check className="h-3.5 w-3.5" aria-hidden /> : null}
              <span>1. Spot</span>
            </span>
            <span
              data-testid="clinic-stage-repair"
              data-state={feedback?.correct ? "done" : stage === "repair" ? "active" : "upcoming"}
              className={[
                "inline-flex h-8 items-center gap-1 rounded-full border px-2.5 font-mono text-xs font-medium",
                feedback?.correct
                  ? "border-[color-mix(in_srgb,var(--ok)_40%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_10%,var(--surface))] text-[var(--ok)]"
                  : stage === "repair"
                    ? "border-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                    : "border-[var(--hairline)] bg-[var(--surface-2)] text-[var(--muted)]",
              ].join(" ")}
            >
              {feedback?.correct ? <Check className="h-3.5 w-3.5" aria-hidden /> : null}
              <span>2. Repair</span>
            </span>
          </nav>
        </div>

        {/* Problem Statement */}
        <div
          data-testid="clinic-problem-statement"
          className="mt-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/80 px-3.5 py-2.5 text-sm leading-relaxed text-[var(--ink)] sm:mt-5 sm:px-4 sm:py-3.5 sm:text-base"
        >
          <p className="mb-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] sm:mb-1">
            Problem
          </p>
          <MathText text={problem.problemStatement} />
        </div>

        {/* Student Solution Lines (Clickable in Stage 1; focused flagged line + collapsible full work in Stage 2) */}
        <div className="mt-3.5 sm:mt-5">
          {stage === "spot" ? (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--accent-text)]">
                  Step 1 of 2 · Click the line where the mathematical flaw occurs
                </p>
              </div>
              <div className="mt-2.5 space-y-2 sm:mt-3 sm:space-y-2.5">
                {problem.studentLines.map((line) => {
                  const wasWrongGuess = wrongLines.includes(line.lineNumber);
                  return (
                    <button
                      key={line.lineNumber}
                      type="button"
                      data-testid={`clinic-line-${line.lineNumber}`}
                      disabled={wasWrongGuess}
                      onClick={() => handleSelectLine(line.lineNumber)}
                      className={[
                        "flex min-h-14 w-full items-start justify-between gap-3 rounded-[var(--radius)] border px-3.5 py-2.5 text-left outline-none transition-colors focus-visible:shadow-[var(--focus-ring)] sm:px-4 sm:py-3",
                        wasWrongGuess
                          ? "cursor-default border-[var(--hairline)] bg-[var(--surface-2)]/60 text-[var(--muted)] opacity-75"
                          : "border-[var(--hairline)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--accent)] hover:bg-[var(--surface-2)]/70",
                      ].join(" ")}
                    >
                      <div className="min-w-0 flex-1">
                        <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                          {line.label}
                        </span>
                        <div className="mt-1 overflow-x-auto text-sm leading-relaxed sm:text-base">
                          <MathText text={line.math} />
                        </div>
                      </div>
                      <span className="shrink-0 self-center font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
                        {wasWrongGuess ? "Valid ✓" : "Flag →"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-2">
              {problem.studentLines
                .filter((line) => line.lineNumber === problem.flawedLine)
                .map((line) => (
                  <div
                    key={line.lineNumber}
                    data-testid={`clinic-line-${line.lineNumber}`}
                    data-flawed="true"
                    className="flex items-start justify-between gap-3 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ochre)_48%,var(--hairline))] bg-[color-mix(in_srgb,var(--ochre)_8%,var(--surface))] px-3.5 py-2.5 sm:px-4 sm:py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ochre)]">
                        {line.label} · Flaw Spotted
                      </span>
                      <div className="mt-0.5 overflow-x-auto text-sm leading-relaxed text-[var(--ink)] sm:text-base">
                        <MathText text={line.math} />
                      </div>
                    </div>
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ochre)]" aria-hidden />
                  </div>
                ))}
              <details
                data-testid="clinic-other-lines-disclosure"
                className="group rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/40"
              >
                <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] [&::-webkit-details-marker]:hidden">
                  <span>Show other student lines</span>
                  <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <div className="space-y-1.5 border-t border-[var(--hairline)] p-2.5">
                  {problem.studentLines
                    .filter((line) => line.lineNumber !== problem.flawedLine)
                    .map((line) => (
                      <div
                        key={line.lineNumber}
                        data-testid={`clinic-line-${line.lineNumber}`}
                        data-flawed="false"
                        className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--muted)]"
                      >
                        <span className="block font-mono text-[10px] uppercase tracking-[0.1em]">
                          {line.label} · Valid
                        </span>
                        <div className="mt-0.5 overflow-x-auto text-sm">
                          <MathText text={line.math} />
                        </div>
                      </div>
                    ))}
                </div>
              </details>
            </div>
          )}

          {spotNote && stage === "spot" ? (
            <p
              data-testid="clinic-spot-note"
              role="status"
              className="mt-3 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ochre)_35%,var(--hairline))] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink)]"
            >
              {spotNote}
            </p>
          ) : null}
        </div>

        {/* Stage 2: Flaw Diagnosis + Counterexample + Repair Input */}
        {stage === "repair" ? (
          <div data-testid="clinic-repair-stage" className="mt-4 space-y-4 border-t border-[var(--hairline)] pt-4 sm:mt-5 sm:space-y-5 sm:pt-5">
            <div
              data-testid="clinic-flaw-breakdown"
              className="space-y-2 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_30%,var(--hairline))] bg-[var(--surface-2)]/70 p-3.5 text-sm sm:p-4"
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
              <p className="text-xs leading-relaxed text-[var(--muted)]">
                <span className="font-mono font-medium uppercase tracking-[0.08em] text-[var(--accent-text)]">
                  Calculus I impact:{" "}
                </span>
                <MathText text={problem.calcImpact} />
              </p>
            </div>

            <div>
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--accent-text)]">
                Step 2 of 2 · Repair &amp; Solve Correctly
              </p>
              <div className="mt-2 mb-3.5 min-w-0 max-w-full overflow-x-auto text-center text-lg font-medium leading-snug text-[var(--ink)] sm:mt-2.5 sm:mb-5 sm:text-xl">
                <MathText text={problem.repairPrompt} />
              </div>

              {showHint && !feedback ? (
                <div className="mx-auto mb-5 max-w-md rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3.5 text-sm text-[var(--muted)]">
                  <span className="font-semibold text-[var(--ink)]">Hint: </span>
                  <MathText text={problem.repairHint} />
                </div>
              ) : null}

              {guideCursor > 0 && !feedback ? (
                <div className="mx-auto mb-5 max-w-md rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-4">
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                    Guided step {guideCursor} of {problem.repairSteps.length}
                  </p>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-[var(--ink)]">
                    {problem.repairSteps.slice(0, guideCursor).map((step, i) => (
                      <li key={i}>
                        <MathText text={step} />
                      </li>
                    ))}
                  </ol>
                  {guideCursor < problem.repairSteps.length ? (
                    <button
                      type="button"
                      onClick={() =>
                        setGuideCursor((n) => Math.min(problem.repairSteps.length, n + 1))
                      }
                      className="mt-2.5 inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)] hover:underline"
                    >
                      <span>Reveal next step</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  ) : null}
                </div>
              ) : null}

              {!feedback ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (typed.trim()) submitRepair(typed);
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
                      placeholder="Enter the repaired answer"
                      ariaLabel="Repair answer input"
                      ariaDescribedBy={formatCue ? "clinic-format-cue" : undefined}
                    />
                    {formatCue ? (
                      <p id="clinic-format-cue" className="text-center text-xs text-[var(--muted)]">
                        {formatCue}
                      </p>
                    ) : null}
                  </div>

                  <MathKeypad
                    onInsert={insertToken}
                    onBackspace={backspaceToken}
                    tier={problem.tier}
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
                      <button
                        type="button"
                        onClick={() => setGuideCursor((n) => (n > 0 ? n : 1))}
                        className="inline-flex min-h-11 items-center gap-1.5 px-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--accent-text)] sm:min-h-10 sm:px-1"
                      >
                        <span>Walk me through</span>
                      </button>
                      <button
                        type="button"
                        data-testid="clinic-inputmode-toggle"
                        aria-pressed={useThumbPad}
                        onClick={() => setUseThumbPad((prev) => !prev)}
                        className={`inline-flex min-h-11 items-center gap-1 px-1.5 font-mono text-[11px] text-[var(--muted)] transition-colors hover:text-[var(--ink)] sm:min-h-10 sm:px-1 ${useThumbPad ? "" : "sm:hidden"}`}
                      >
                        <span>{useThumbPad ? "Thumb Pad" : "OS Keys"}</span>
                      </button>
                    </div>
                    <button
                      type="submit"
                      data-testid="clinic-check-btn"
                      disabled={!typed.trim()}
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-fg)] sm:w-auto"
                    >
                      <span>Check Repair</span>
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <div
                    data-testid="clinic-feedback"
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
                            <span className="text-[var(--ok)]">Flaw cleanly repaired</span>
                          </>
                        ) : (
                          <span className="text-[var(--ochre)]">
                            Not quite — exact repaired answer is{" "}
                            <MathText text={formatChoiceToMath(problem.repairAnswer)} />
                          </span>
                        )}
                      </div>
                      <span className="tabular font-mono text-xs text-[var(--muted)]">
                        {(feedback.responseMs / 1000).toFixed(1)}s
                      </span>
                    </div>

                    {!feedback.correct && feedback.diagnosis ? (
                      <p className="mt-3 text-sm leading-relaxed text-[var(--ink)]">
                        <span className="font-semibold">What likely happened. </span>
                        <MathText text={feedback.diagnosis} />
                      </p>
                    ) : null}

                    <ol className="mt-3 space-y-1.5 border-l-2 border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] pl-3.5 text-sm text-[var(--ink)]">
                      {(feedback.correct
                        ? problem.repairSteps
                        : problem.repairSteps.slice(0, stepCursor)
                      ).map((step, i) => (
                        <li key={i}>
                          <MathText text={step} />
                        </li>
                      ))}
                    </ol>

                    {!feedback.correct && stepCursor < problem.repairSteps.length ? (
                      <button
                        type="button"
                        onClick={() =>
                          setStepCursor((n) => Math.min(problem.repairSteps.length, n + 1))
                        }
                        className="mt-2 inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)] hover:underline"
                      >
                        <span>Next step</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    ) : null}
                  </div>

                  {/* Single-CTA Recovery & Finish Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {recoveryPrimary ? (
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          ref={primaryActionRef}
                          type="button"
                          data-testid="clinic-fresh-variation-btn"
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
                        Enter finishes clinic
                      </span>
                    )}

                    <div className="ml-auto flex items-center gap-2">
                      {recoveryPrimary ? (
                        <button
                          type="button"
                          data-testid="clinic-finish-btn"
                          onClick={handleFinishClinic}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
                        >
                          <span>Finish Clinic</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                        </button>
                      ) : (
                        <button
                          ref={primaryActionRef}
                          type="button"
                          data-testid="clinic-finish-btn"
                          data-primary-cta="true"
                          onClick={handleFinishClinic}
                          className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
                        >
                          <span>Finish Clinic</span>
                          <ArrowRight className="h-4 w-4" aria-hidden />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </section>
    </WorkbenchLayout>
  );
}
