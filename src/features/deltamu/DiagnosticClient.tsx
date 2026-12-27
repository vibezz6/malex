"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { handleTabListKeyDown } from "@/lib/a11y/tabKeyNav";
import { MathText } from "@/features/stem/desk/StemMath";
import { prefetchStudyTopic, scheduleIdlePrefetch } from "./adaptivePrefetch";
import { checkMathAnswer } from "./answerCheck";
import {
  advanceDiagnostic,
  applyDiagnosticToState,
  createDiagnosticSession,
  DIAGNOSTIC_MAX_QUESTIONS,
  pickNextDiagnosticNodeId,
  summarizePlacement,
  type DiagnosticEngineState,
} from "./diagnostic";
import { loadProblemAsync, tryGenerateLoadedProblem } from "./problemLoader";
import { DOMAIN_LABELS, getNode } from "./graph";
import { formatAnswerGuidance } from "./answerFormat";
import { LessonDiagram } from "./LessonDiagram";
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
import { keypadModeForProblem } from "./session/SessionChrome";
import { useTabletInputMode } from "./session/useTabletInputMode";
import { MathWorkbench, ScratchpadToggle, WorkbenchLayout } from "./MathWorkbench";
import type { DiagnosticResult, GeneratedProblem } from "./types";
import { isTextEntryTarget, type SessionKeyTarget } from "./sessionKeys";
import { FogOfWarReveal } from "./FogOfWarReveal";
import {
  bankWarmupHookXp,
  buildCalibrationPulse,
  LANDING_WARMUP_FLAG,
  WARMUP_HOOK_EVENT_ID,
  type CalibrationPulse,
} from "./fogOfWar";
import { playCorrectChime, playMasteryArpeggio, playMissSoft } from "./soundEngine";
import { useDeltaMuState } from "./useDeltaMuState";
import { useWorkbenchPrefs } from "./workbenchPrefs";

function diagnosticKeyTarget(target: EventTarget | null): SessionKeyTarget | null {
  if (!(target instanceof HTMLElement)) return null;
  if (target instanceof HTMLInputElement) {
    return {
      tagName: target.tagName,
      inputType: target.type,
      isContentEditable: target.isContentEditable,
    };
  }
  return {
    tagName: target.tagName,
    isContentEditable: target.isContentEditable,
  };
}

export function DiagnosticClient() {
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
  const [engine, setEngine] = useState<DiagnosticEngineState>(() =>
    createDiagnosticSession(),
  );
  const [seedNonce, setSeedNonce] = useState(1);
  const [answerMode, setAnswerMode] = useState<"type" | "choice">("type");
  const [functionsPinned, setFunctionsPinned] = useState<boolean | null>(null);
  const [mathDoc, setMathDoc] = useState<MathDoc>(() => createEmptyMathDoc());
  const typed = useMemo(() => serializeMathDoc(mathDoc), [mathDoc]);
  const setTyped = useCallback((next: string) => {
    setMathDoc(next ? parseExpressionToMathDoc(next) : createEmptyMathDoc());
  }, []);
  const [result, setResult] = useState<DiagnosticResult | null>(null);
  const {
    useThumbPad,
    hardwareKeyboardDetected,
    toggleThumbPad,
  } = useTabletInputMode(!result && answerMode === "type");
  const [warmupBanked, setWarmupBanked] = useState(false);
  const [calibrationPulse, setCalibrationPulse] = useState<CalibrationPulse | null>(null);
  const questionStartRef = useRef<number>(Date.now());
  const lastSubmitAtRef = useRef<number>(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const stepAnswerRef = useRef<string | null>(null);
  const warmupHandledRef = useRef(false);
  const streakRef = useRef(0);
  const pulseTimerRef = useRef<number | null>(null);

  const currentNodeId = useMemo(
    () => (result ? null : pickNextDiagnosticNodeId(engine)),
    [engine, result],
  );

  const diagSeed = (engine.records.length + 1) * 9973 + seedNonce * 131;
  const diagProblemKey = currentNodeId ? `${currentNodeId}:${diagSeed}` : "";
  const syncProblem = useMemo(
    () => (currentNodeId ? tryGenerateLoadedProblem(currentNodeId, diagSeed) : null),
    [currentNodeId, diagSeed],
  );
  const [asyncProblem, setAsyncProblem] = useState<{
    key: string;
    problem: GeneratedProblem;
  } | null>(null);

  useEffect(() => {
    if (!currentNodeId || syncProblem) return;
    let cancelled = false;
    void loadProblemAsync(currentNodeId, diagSeed).then((loaded) => {
      if (!cancelled) {
        setAsyncProblem({ key: diagProblemKey, problem: loaded });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [currentNodeId, diagProblemKey, diagSeed, syncProblem]);

  const problem = syncProblem ?? (asyncProblem?.key === diagProblemKey ? asyncProblem.problem : null);

  const currentNode = currentNodeId ? getNode(currentNodeId) : undefined;
  const formatCue = problem ? formatAnswerGuidance(problem) : null;

  const applyStepAnswer = useCallback(
    (value: string) => {
      setTyped(value);
      setAnswerMode("type");
      if (answerMode === "type") {
        requestAnimationFrame(() => inputRef.current?.focus());
        return;
      }
      stepAnswerRef.current = value;
    },
    [answerMode, setTyped],
  );

  // Carry Move 01 (+5 XP) from the landing warm-up hook idempotently on entry
  useEffect(() => {
    if (!ready || warmupHandledRef.current) return;
    warmupHandledRef.current = true;
    let fromWarmup = false;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("warmup") === "1") fromWarmup = true;
      if (window.sessionStorage.getItem(LANDING_WARMUP_FLAG) === "1") {
        fromWarmup = true;
        window.sessionStorage.removeItem(LANDING_WARMUP_FLAG);
      }
    } catch {
      // ignore unavailable window/storage
    }
    if (!fromWarmup) return;

    const alreadyHas = state.events.some((ev) => ev.id === WARMUP_HOOK_EVENT_ID);
    if (!alreadyHas) {
      const banked = bankWarmupHookXp(state);
      if (banked.awarded) commitState(banked.state);
    }
    setWarmupBanked(true);
  }, [commitState, ready, state]);

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const carried = stepAnswerRef.current;
    stepAnswerRef.current = null;
    if (carried !== null) {
      setTyped(carried);
      requestAnimationFrame(() => inputRef.current?.focus());
      return;
    }
    questionStartRef.current = Date.now();
    setTyped("");
    if (answerMode === "type") {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [answerMode, currentNodeId, engine.records.length, setTyped]);

  const handleStep = useCallback(
    (opts: { skipped?: boolean; overrideValue?: string }) => {
      if (!currentNodeId || !problem) return;
      const nowMs = Date.now();
      if (nowMs - lastSubmitAtRef.current < 250) return;
      lastSubmitAtRef.current = nowMs;
      const responseMs = Math.max(500, nowMs - questionStartRef.current);
      const val = opts.overrideValue ?? typed;
      const correct = opts.skipped
        ? false
        : checkMathAnswer(
            val,
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          );

      const prevTier = currentNode?.tier ?? engine.currentTier;
      const nextEngine = advanceDiagnostic(engine, currentNodeId, {
        correct,
        skipped: opts.skipped,
        responseMs,
      });
      setEngine(nextEngine);

      const lastRec = nextEngine.records[nextEngine.records.length - 1];
      const finished = nextEngine.done || !pickNextDiagnosticNodeId(nextEngine);

      if (lastRec) {
        const nextPulse = buildCalibrationPulse(prevTier, nextEngine.currentTier, lastRec.outcome);
        setCalibrationPulse(nextPulse);
        if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
        pulseTimerRef.current = window.setTimeout(() => {
          setCalibrationPulse(null);
        }, 1800);

        if (finished) {
          playMasteryArpeggio();
        } else if (lastRec.outcome === "correct-fast" || lastRec.outcome === "correct-slow") {
          streakRef.current += 1;
          playCorrectChime(streakRef.current);
        } else {
          streakRef.current = 0;
          playMissSoft(false);
        }
      }

      if (finished) {
        const applied = applyDiagnosticToState(state, nextEngine.records);
        commitState(applied.state);
        setResult(applied.result);
      }
    },
    [commitState, currentNode?.tier, currentNodeId, engine, problem, state, typed],
  );

  useEffect(() => {
    if (result || answerMode !== "choice" || !problem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.repeat || e.isComposing) return;
      if (e.target instanceof Element && e.target.closest("[data-workbench]")) return;
      if (isTextEntryTarget(diagnosticKeyTarget(e.target))) return;
      if (["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const ch = problem.choices[idx];
        if (ch !== undefined) {
          e.preventDefault();
          handleStep({ overrideValue: ch });
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [answerMode, handleStep, problem, result]);

  const insertToken = (token: string, cursorOffset?: number) => {
    setMathDoc((prev) => insertKeypadToken(prev, token, cursorOffset));
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const backspaceToken = () => {
    setMathDoc((prev) => deleteBackward(prev));
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const firstResultLessonId = useMemo(
    () => (result ? (summarizePlacement(result).frontier[0]?.id ?? null) : null),
    [result],
  );

  useEffect(() => {
    if (!firstResultLessonId) return;
    return scheduleIdlePrefetch(
      () => prefetchStudyTopic(firstResultLessonId, { includeLab: true }),
      { dwellMs: 250 },
    );
  }, [firstResultLessonId]);

  const restartDiagnostic = () => {
    setEngine(createDiagnosticSession());
    setSeedNonce((n) => n + 1);
    setResult(null);
    setTyped("");
    setCalibrationPulse(null);
    streakRef.current = 0;
  };

  if (result) {
    const summary = summarizePlacement(result);
    const firstLesson = summary.frontier[0] ?? null;
    const startingTier = firstLesson?.tier ?? 1;
    const startingTierRow =
      summary.tiers.find((row) => row.tier === startingTier) ?? summary.tiers[0];
    const reachedTiers = summary.tiers.filter((row) => row.creditedCount > 0);
    const higherUnreachedCount = summary.tiers.filter(
      (row) => row.creditedCount === 0 && row.tier > startingTier,
    ).length;

    return (
      <div className="atelier-canvas flex min-h-dvh w-full min-w-0 flex-col">
        <header className="sticky top-0 z-[var(--z-sticky)] border-b border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_94%,transparent)] backdrop-blur-sm">
          <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
            <Link
              href="/today"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] px-2 text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)] sm:min-h-10 tablet-touch:min-h-11"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              <span>Today</span>
            </Link>
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
              Placement Complete
            </span>
            <button
              type="button"
              onClick={restartDiagnostic}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] px-2 text-xs text-[var(--muted)] transition-colors hover:text-[var(--ink)] sm:min-h-10 tablet-touch:min-h-11"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              <span>Retake</span>
            </button>
          </div>
        </header>

        <div className="mx-auto flex w-full min-w-0 max-w-2xl flex-1 items-center px-3.5 py-5 sm:px-6 sm:py-10">
          <section
            aria-label="Placement result"
            className="atelier-hero-sheet malex-card-enter w-full min-w-0 border-t-2 border-t-[color-mix(in_srgb,var(--ok)_60%,var(--hairline))] p-4 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--accent-text)]">
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>Placement Complete</span>
              </span>
              <span className="tabular font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
                {summary.answeredCount} of {summary.maxQuestions} checked
              </span>
            </div>

            <h1 className="atelier-serif prep-display mt-4">
              Your Starting Point Is Ready
            </h1>

            <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
              {summary.creditedCount > 0
                ? `You're credited with ${summary.creditedCount} mastered ${summary.creditedCount === 1 ? "topic" : "topics"}, so you can skip what you already know and start right where it counts.`
                : "You're set to begin cleanly in Unit 1 — every topic you finish opens the next step forward."}
            </p>

            {/* Fog-of-War Constellation Breach Reveal */}
            <FogOfWarReveal result={result} />

            {/* Two encouraging summary tiles */}
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-4">
                <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ok)]" aria-hidden />
                  <span className="min-w-0">Topics Credited</span>
                </div>
                <p className="tabular mt-1.5 font-mono text-2xl font-semibold text-[var(--ink)]">
                  {summary.creditedCount > 0
                    ? `${summary.creditedCount} / ${summary.totalNodes}`
                    : "Fresh start"}
                </p>
                {summary.creditedCount === 0 ? (
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    Every mastery step counts from here
                  </p>
                ) : null}
              </div>

              <div className="min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-4">
                <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                  <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden />
                  <span className="min-w-0">Starting Unit</span>
                </div>
                <p className="mt-1.5 text-base font-semibold text-[var(--ink)]">
                  Unit {startingTier}
                  {startingTierRow ? ` · ${startingTierRow.label}` : ""}
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  {summary.frontier.length}{" "}
                  {summary.frontier.length === 1 ? "topic" : "topics"} ready to learn
                </p>
              </div>
            </div>

            {/* Highlighted Next Lesson */}
            {firstLesson ? (
              <div className="mt-5 rounded-[var(--radius)] border border-[var(--accent)]/35 bg-[var(--accent-soft)]/55 p-4 sm:p-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                  Up Next · Unit {firstLesson.tier}
                </p>
                <p className="mt-1 text-lg font-semibold text-[var(--ink)]">
                  {firstLesson.title}
                </p>

                {summary.frontier.length > 1 ? (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-xs text-[var(--muted)]">Also unlocked:</span>
                    {summary.frontier.slice(1, 5).map((item) => (
                      <Link
                        key={item.id}
                        href={`/session/${item.id}`}
                        data-prefetch-node={item.id}
                        onPointerEnter={() => prefetchStudyTopic(item.id, { includeLab: true })}
                        onFocus={() => prefetchStudyTopic(item.id, { includeLab: true })}
                        className="inline-flex min-h-11 max-w-full items-center gap-1 rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] sm:min-h-8 sm:px-2.5 tablet-touch:min-h-11"
                      >
                        <span className="truncate">{item.title}</span>
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Only celebrate reached tiers with credit; collapse unreached future tiers into ONE calm line */}
            {reachedTiers.length > 0 ? (
              <div className="mt-5 min-w-0">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
                  Credited Units
                </p>
                <ol className="mt-2 grid gap-2 sm:grid-cols-2">
                  {reachedTiers.map((row) => (
                    <li
                      key={row.tier}
                      className="min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="min-w-0 truncate text-[var(--ink)]">
                          Unit {row.tier} · {row.label}
                        </span>
                        <span className="tabular shrink-0 font-mono text-[var(--ok)]">
                          {row.creditedCount} / {row.totalCount}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--hairline)]">
                        <div
                          className="h-full rounded-full bg-[var(--ok)]"
                          style={{
                            width: `${row.totalCount > 0 ? Math.round((row.creditedCount / row.totalCount) * 100) : 0}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}

            {higherUnreachedCount > 0 ? (
              <p className="mt-5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3.5 py-2.5 text-xs text-[var(--muted)]">
                {higherUnreachedCount} more {higherUnreachedCount === 1 ? "unit" : "units"}{" "}
                ahead — unlock as you go.
              </p>
            ) : null}

            {/* One clear primary CTA + calm secondary links */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[var(--hairline)] pt-5 sm:mt-7 sm:gap-3 sm:pt-6">
              {firstLesson ? (
                <Link
                  href={`/session/${firstLesson.id}`}
                  data-testid="diagnostic-start-first-lesson"
                  data-prefetch-node={firstLesson.id}
                  onPointerEnter={() => prefetchStudyTopic(firstLesson.id, { includeLab: true })}
                  onFocus={() => prefetchStudyTopic(firstLesson.id, { includeLab: true })}
                  className="atelier-press inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)] sm:w-auto"
                >
                  <span>Start First Lesson</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
                </Link>
              ) : (
                <Link
                  href="/today"
                  data-testid="diagnostic-start-first-lesson"
                  className="atelier-press inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)] sm:w-auto"
                >
                  <span>Go to Today</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
                </Link>
              )}

              <Link
                href="/map"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
              >
                <span>Explore Map</span>
              </Link>

              {firstLesson ? (
                <Link
                  href="/today"
                  className="inline-flex min-h-11 items-center px-2.5 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
                >
                  <span>Go to Today</span>
                </Link>
              ) : null}
            </div>
          </section>
        </div>
      </div>
    );
  }

  const stepNum = engine.records.length + 1;
  const pct = Math.round(((stepNum - 1) / DIAGNOSTIC_MAX_QUESTIONS) * 100);
  const canSubmit = typed.trim().length > 0;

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
      promptRecap={problem ? <MathText text={problem.prompt} /> : undefined}
      workbench={
        <MathWorkbench
          paper={scratchpadPaper}
          onPaperChange={setScratchpadPaper}
          problemKey={problem?.id ?? "diagnostic"}
          tab={workbenchTab}
          onTabChange={setWorkbenchTab}
          onUseAnswer={applyStepAnswer}
          examMode
        />
      }
      header={
        <div className="mx-auto flex w-full min-w-0 max-w-4xl items-center justify-between gap-3 py-1 sm:gap-5">
          <Link
            href="/today"
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius)] px-2 text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)] sm:min-h-10 sm:min-w-0 tablet-touch:min-h-11 tablet-touch:min-w-11"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            <span>Exit</span>
          </Link>

          <div
            className="flex min-w-0 flex-1 items-center gap-3"
            aria-label={`Question ${stepNum} of ${DIAGNOSTIC_MAX_QUESTIONS}`}
          >
            <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--hairline)]">
              <div
                className="malex-progress-glide h-full rounded-full bg-[var(--progress-fill)]"
                style={{ width: `${Math.max(8, pct)}%` }}
              />
            </div>
            <span className="tabular shrink-0 font-mono text-xs font-medium text-[var(--muted)]">
              Q{stepNum} of {DIAGNOSTIC_MAX_QUESTIONS}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {warmupBanked ? (
              <span className="hidden items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--ok)_14%,var(--surface))] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ok)] sm:inline-flex">
                <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden />
                <span>Warm-up complete</span>
              </span>
            ) : (
              <span className="hidden text-xs text-[var(--muted)] sm:inline">Skip anytime</span>
            )}
            <ScratchpadToggle pressed={scratchpadOpen} onClick={toggleScratchpad} />
          </div>
        </div>
      }
    >
      {problem && currentNode ? (
        <div className="mx-auto w-full min-w-0 max-w-[660px] py-0 sm:py-4 landscape-compact:py-0">
          <section className="atelier-hero-sheet malex-card-enter min-w-0 border-t-2 border-t-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))] p-3.5 sm:p-8 landscape-compact:p-4">
            {calibrationPulse ? (
              <div
                role="status"
                aria-live="polite"
                className={
                  calibrationPulse.tone === "ok"
                    ? "mb-2.5 flex items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--ok)]/35 bg-[color-mix(in_srgb,var(--ok)_8%,var(--surface))] px-3 py-1.5 text-xs sm:mb-4"
                    : calibrationPulse.tone === "accent"
                      ? "mb-2.5 flex items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--accent)]/35 bg-[var(--accent-soft)]/60 px-3 py-1.5 text-xs sm:mb-4"
                      : "mb-2.5 flex items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-1.5 text-xs sm:mb-4"
                }
              >
                <span
                  className={
                    calibrationPulse.tone === "ok"
                      ? "font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ok)]"
                      : calibrationPulse.tone === "accent"
                        ? "font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent-text)]"
                        : "font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]"
                  }
                >
                  {calibrationPulse.label}
                </span>
                <span className="truncate text-[var(--ink)]">{calibrationPulse.detail}</span>
              </div>
            ) : null}

            <div className="flex flex-nowrap items-center justify-between gap-2">
              <h1
                title={`Unit ${currentNode.tier} · ${DOMAIN_LABELS[currentNode.domain]} · ${currentNode.shortTitle}`}
                className="min-w-0 flex-1 truncate text-xs font-medium text-[var(--muted)] sm:text-sm"
              >
                Unit {currentNode.tier} · {currentNode.shortTitle}
                <span className="hidden sm:inline"> · {DOMAIN_LABELS[currentNode.domain]}</span>
              </h1>
              <div
                role="tablist"
                aria-label="Answer input mode"
                onKeyDown={(event) =>
                  handleTabListKeyDown(
                    event,
                    [{ id: "type" }, { id: "choice" }],
                    answerMode,
                    setAnswerMode,
                    "diagnostic-mode-tab",
                  )
                }
                className="flex shrink-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-0.5 text-xs"
              >
                <button
                  id="diagnostic-mode-tab-type"
                  type="button"
                  role="tab"
                  tabIndex={answerMode === "type" ? 0 : -1}
                  aria-selected={answerMode === "type"}
                  onClick={() => setAnswerMode("type")}
                  className={
                    answerMode === "type"
                      ? "inline-flex min-h-11 min-w-11 items-center justify-center rounded-[calc(var(--radius)-2px)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-medium text-[var(--ink)] shadow-xs sm:min-h-9 sm:min-w-10 tablet-touch:min-h-11 tablet-touch:min-w-11"
                      : "inline-flex min-h-11 min-w-11 items-center justify-center rounded-[calc(var(--radius)-2px)] border border-transparent px-3 text-[var(--muted)] hover:text-[var(--ink)] sm:min-h-9 sm:min-w-10 tablet-touch:min-h-11 tablet-touch:min-w-11"
                  }
                >
                  Type
                </button>
                <button
                  id="diagnostic-mode-tab-choice"
                  type="button"
                  role="tab"
                  tabIndex={answerMode === "choice" ? 0 : -1}
                  aria-selected={answerMode === "choice"}
                  onClick={() => setAnswerMode("choice")}
                  className={
                    answerMode === "choice"
                      ? "inline-flex min-h-11 min-w-11 items-center justify-center rounded-[calc(var(--radius)-2px)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-medium text-[var(--ink)] shadow-xs sm:min-h-9 sm:min-w-10 tablet-touch:min-h-11 tablet-touch:min-w-11"
                      : "inline-flex min-h-11 min-w-11 items-center justify-center rounded-[calc(var(--radius)-2px)] border border-transparent px-3 text-[var(--muted)] hover:text-[var(--ink)] sm:min-h-9 sm:min-w-10 tablet-touch:min-h-11 tablet-touch:min-w-11"
                  }
                >
                  Choices
                </button>
              </div>
            </div>

            <div
              key={`diag-prompt-${problem.id}-${engine.records.length}`}
              data-testid="diagnostic-problem-stem"
              className="malex-sheet-swap malex-problem-stem mt-3 mb-3.5 min-w-0 max-w-full overflow-x-auto text-center text-[1.35rem] font-medium leading-snug tracking-tight text-[var(--ink)] sm:mt-7 sm:mb-6 sm:text-[1.75rem] landscape-compact:mt-2 landscape-compact:mb-2 landscape-compact:text-[1.35rem]"
            >
              <MathText text={problem.prompt} />
            </div>

            {problem.diagram ? (
              <div className="mb-3.5 sm:mb-5 landscape-compact:mb-2" data-testid="diagnostic-problem-diagram">
                <LessonDiagram diagram={problem.diagram} />
              </div>
            ) : null}

            {answerMode === "type" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (typed.trim()) handleStep({});
                }}
                className="mx-auto w-full min-w-0 max-w-md space-y-2.5 sm:space-y-3.5 landscape-compact:space-y-2"
              >
                <div className="space-y-2">
                  <MathInputBox
                    doc={mathDoc}
                    onDocChange={setMathDoc}
                    inputRef={inputRef}
                    inputMode={useThumbPad ? "none" : "text"}
                    autoFocus
                    placeholder="Type your answer"
                    ariaLabel="Your answer"
                    ariaDescribedBy={formatCue ? "answer-format-cue" : undefined}
                  />
                  {formatCue ? (
                    <p id="answer-format-cue" className="text-center text-xs text-[var(--muted)]">
                      {formatCue}
                    </p>
                  ) : null}
                </div>

                <MathKeypad
                  onInsert={insertToken}
                  onBackspace={backspaceToken}
                  tier={currentNode?.tier}
                  mode={keypadModeForProblem(currentNode?.tier, problem)}
                  pinned={functionsPinned}
                  onPinnedChange={setFunctionsPinned}
                  showDigits={useThumbPad}
                />

                <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:border-t sm:border-[var(--hairline)] sm:pt-4 landscape-compact:pt-2">
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 sm:justify-start">
                    <button
                      type="button"
                      onClick={() => handleStep({ skipped: true })}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 py-2 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)]/50 hover:text-[var(--ink)] sm:flex-none sm:justify-start sm:px-3.5"
                    >
                      <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
                      <span>I haven&rsquo;t learned this yet</span>
                    </button>
                    <button
                      type="button"
                      data-testid="diagnostic-inputmode-toggle"
                      aria-pressed={useThumbPad}
                      onClick={toggleThumbPad}
                      className={`inline-flex min-h-11 shrink-0 items-center gap-1 rounded-[var(--radius)] px-2 font-mono text-[11px] text-[var(--muted)] transition-colors hover:text-[var(--ink)] sm:min-h-10 tablet-touch:min-h-11 ${useThumbPad || hardwareKeyboardDetected ? "" : "sm:hidden"}`}
                    >
                      <span>
                        {useThumbPad
                          ? "Thumb Pad"
                          : hardwareKeyboardDetected
                            ? "Show Keypad"
                            : "OS Keys"}
                      </span>
                    </button>
                  </div>
                  <button
                    type="submit"
                    data-testid="diagnostic-submit-btn"
                    disabled={!canSubmit}
                    data-can-submit={canSubmit ? "true" : "false"}
                    className="atelier-press inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius)] border border-transparent bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-[0_1px_2px_rgba(27,21,24,0.12),0_4px_12px_-4px_color-mix(in_srgb,var(--accent)_45%,transparent)] transition-[background-color,border-color,color,box-shadow] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:border-[var(--hairline)] disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-fg)] disabled:shadow-none sm:w-auto"
                  >
                    <span>Submit</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
                    <kbd
                      aria-hidden="true"
                      className="hidden items-center rounded border border-current/25 px-1 font-mono text-[10px] leading-tight opacity-75 desktop-fine:inline-flex"
                    >
                      ↵
                    </kbd>
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-2 space-y-3 sm:mt-4 sm:space-y-4">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {problem.choices.map((ch, idx) => (
                    <button
                      key={ch}
                      type="button"
                      aria-label={`Option ${idx + 1}: ${ch}`}
                      onClick={() => handleStep({ overrideValue: ch })}
                      className="atelier-press select-none flex min-h-12 items-center gap-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-4 py-3 text-left text-base font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface)]"
                    >
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[calc(var(--radius)-2px)] border border-[var(--hairline)] bg-[var(--surface)] font-mono text-xs text-[var(--muted)]">
                        {idx + 1}
                      </span>
                      <span className="min-w-0">
                        <MathText text={formatChoiceToMath(ch)} />
                      </span>
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] pt-4">
                  <button
                    type="button"
                    onClick={() => handleStep({ skipped: true })}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)]/50 hover:text-[var(--ink)] sm:w-auto sm:justify-start"
                  >
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden />
                    <span>I haven&rsquo;t learned this yet</span>
                  </button>
                  <span className="hidden font-mono text-[11px] text-[var(--muted)] sm:inline">
                    Keys 1–4 to pick
                  </span>
                </div>
              </div>
            )}

            <p className="mt-2.5 text-center text-[11px] leading-snug text-[var(--muted)] sm:mt-4 sm:text-left sm:text-xs landscape-compact:mt-2">
              Don&rsquo;t guess if you aren&rsquo;t sure — clicking &ldquo;I haven&rsquo;t learned
              this yet&rdquo; keeps your placement accurate.
            </p>
          </section>
        </div>
      ) : currentNodeId ? (
        <div className="mx-auto w-full min-w-0 max-w-2xl py-2 sm:py-6">
          <section
            role="status"
            aria-live="polite"
            data-testid="diagnostic-problem-loading"
            className="atelier-hero-sheet flex min-h-[280px] min-w-0 flex-col justify-between border-t-2 border-t-[color-mix(in_srgb,var(--accent)_48%,var(--hairline))] p-6 sm:p-8"
          >
            <div className="space-y-3">
              <div className="h-3.5 w-36 rounded bg-[var(--surface-2)]" />
              <div className="h-6 w-3/4 rounded bg-[var(--surface-2)]" />
            </div>
            <p className="font-mono text-[11px] text-[var(--muted)]">Preparing placement question…</p>
          </section>
        </div>
      ) : null}
    </WorkbenchLayout>
  );
}
