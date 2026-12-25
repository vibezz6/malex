"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, LifeBuoy, Sparkles } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { checkMathAnswer } from "./answerCheck";
import { loadProblemAsync, tryGenerateLoadedProblem } from "./problemLoader";
import type { GeneratedProblem } from "./types";
import { LessonDiagram } from "./LessonDiagram";
import { formatChoiceToMath } from "./MathFormat";
import { MathInputBox } from "./MathInputBox";
import { createEmptyMathDoc, serializeMathDoc, type MathDoc } from "./mathInputModel";
import {
  PREREQ_RESCUE_QUESTIONS,
  PREREQ_RESCUE_XP,
  type PrereqRescueTarget,
} from "./prereqRescue";
import { playCorrectChime, playMasteryArpeggio, playMissSoft } from "./soundEngine";

interface PrereqRescueCardProps {
  target: PrereqRescueTarget;
  seedSalt: number;
  onComplete: (payload: { prereqNodeId: string; totalResponseMs: number }) => void;
  onReturnToTwin: () => void;
  onSkip: () => void;
}

/**
 * Inline 2-question Quick Foundation Review.
 * Appears inside a lesson after >= 2 consecutive unassisted misses to steady
 * the underlying prerequisite skill before returning to a fresh variation.
 */
export function PrereqRescueCard({
  target,
  seedSalt,
  onComplete,
  onReturnToTwin,
  onSkip,
}: PrereqRescueCardProps) {
  const [step, setStep] = useState(0);
  const [mathDoc, setMathDoc] = useState<MathDoc>(() => createEmptyMathDoc());
  const typed = useMemo(() => serializeMathDoc(mathDoc), [mathDoc]);
  const [missNote, setMissNote] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const startedAtRef = useRef<number>(Date.now());

  const rescueDifficulty = step === 0 ? 1 : 2;
  const rescueSeed = (seedSalt * 3571 + step * 7919 + 17) >>> 0;
  const rescueKey = `${target.targetNode.id}:${rescueSeed}:${rescueDifficulty}`;
  const syncProblem = useMemo(
    () => tryGenerateLoadedProblem(target.targetNode.id, rescueSeed, rescueDifficulty),
    [rescueDifficulty, rescueSeed, target.targetNode.id],
  );
  const [asyncProblem, setAsyncProblem] = useState<{ key: string; problem: GeneratedProblem } | null>(null);

  useEffect(() => {
    if (syncProblem) return;
    let cancelled = false;
    void loadProblemAsync(target.targetNode.id, rescueSeed, rescueDifficulty).then((loaded) => {
      if (!cancelled) setAsyncProblem({ key: rescueKey, problem: loaded });
    });
    return () => {
      cancelled = true;
    };
  }, [rescueDifficulty, rescueKey, rescueSeed, syncProblem, target.targetNode.id]);

  const problem = syncProblem ?? (asyncProblem?.key === rescueKey ? asyncProblem.problem : null);

  const evaluate = useCallback(
    (rawValue: string) => {
      if (completed || !problem) return;
      const trimmed = rawValue.trim();
      if (!trimmed) return;

      const isCorrect = checkMathAnswer(
        trimmed,
        problem.answer,
        problem.acceptableAnswers,
        problem.formatConstraint,
      );

      if (!isCorrect) {
        playMissSoft(false);
        setMissNote(
          problem.steps[0] ??
            problem.hint ??
            "Check the sign and operation order, then try again.",
        );
        setMathDoc(createEmptyMathDoc());
        return;
      }

      setMissNote(null);
      setMathDoc(createEmptyMathDoc());

      if (step + 1 >= PREREQ_RESCUE_QUESTIONS) {
        setCompleted(true);
        playMasteryArpeggio();
        onComplete({
          prereqNodeId: target.targetNode.id,
          totalResponseMs: Math.max(1000, Date.now() - startedAtRef.current),
        });
      } else {
        playCorrectChime(step + 2, false);
        setStep((s) => s + 1);
      }
    },
    [completed, onComplete, problem, step, target.targetNode.id],
  );

  if (!problem && !completed) {
    return (
      <section
        role="status"
        aria-live="polite"
        className="mt-4 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5"
      >
        <p className="font-mono text-[11px] text-[var(--muted)]">Preparing foundation review…</p>
      </section>
    );
  }

  if (completed) {
    return (
      <section
        role="region"
        aria-label="Quick foundation review"
        className="mt-4 rounded-[var(--radius-lg)] border border-[color-mix(in_srgb,var(--ok)_42%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_7%,var(--surface))] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ok)]">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
            <span>Foundation Refreshed · +{PREREQ_RESCUE_XP} XP</span>
          </span>
          <span className="rounded-full border border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ok)]">
            2 / 2 Clean
          </span>
        </div>

        <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink)]">
          <span className="font-semibold">{target.targetNode.title}</span> is steady again.
          You&rsquo;re ready to retry{" "}
          <span className="font-semibold">{target.parentNode.shortTitle}</span> on a fresh variation.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onReturnToTwin}
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <Sparkles className="h-4 w-4" aria-hidden />
            <span>Return to Fresh Variation</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </section>
    );
  }

  if (!problem) return null;

  return (
    <section
      role="region"
      aria-label="Quick foundation review"
      className="mt-4 rounded-[var(--radius-lg)] border border-[color-mix(in_srgb,var(--accent)_42%,var(--hairline))] bg-[color-mix(in_srgb,var(--accent)_5%,var(--surface))] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-text)]">
          <LifeBuoy className="h-4 w-4 shrink-0" aria-hidden />
          <span>Quick Foundation Review · +{PREREQ_RESCUE_XP} XP</span>
        </span>
        <div className="flex items-center gap-3">
          <span className="tabular rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--muted)]">
            Question {step + 1} of {PREREQ_RESCUE_QUESTIONS}
          </span>
          <button
            type="button"
            onClick={onSkip}
            className="inline-flex min-h-11 items-center text-xs font-medium text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)] sm:min-h-8"
          >
            Skip to Fresh Variation
          </button>
        </div>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
        {target.reason}
      </p>

      <div className="mt-3.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] p-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
          Unit {target.targetNode.tier} · {target.targetNode.title}
        </p>
        <div className="mt-1.5 text-base font-medium leading-relaxed text-[var(--ink)]">
          <MathText text={problem.prompt} />
        </div>
        {problem.diagram ? (
          <div className="mt-3">
            <LessonDiagram diagram={problem.diagram} />
          </div>
        ) : null}

        {missNote ? (
          <p
            role="status"
            className="mt-3 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ochre)_35%,var(--hairline))] bg-[var(--surface-2)] px-3 py-2 text-xs leading-relaxed text-[var(--ink)]"
          >
            <span className="font-semibold text-[var(--ochre)]">Quick nudge: </span>
            <MathText text={missNote} />
          </p>
        ) : null}

        <form
          className="mt-3.5 flex flex-col gap-2 sm:flex-row sm:items-stretch"
          onSubmit={(event) => {
            event.preventDefault();
            evaluate(typed);
          }}
        >
          <div className="min-w-0 flex-1">
            <MathInputBox
              doc={mathDoc}
              onDocChange={setMathDoc}
              placeholder="Type your answer..."
              ariaLabel="Foundation review answer"
            />
          </div>
          <button
            type="submit"
            disabled={!typed.trim()}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius)] bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-fg)]"
          >
            <span>Check</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
        </form>

        {problem.choices.length > 0 ? (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {problem.choices.map((choice, idx) => (
              <button
                key={`${problem.id}-rc-${idx}`}
                type="button"
                aria-label={`Choose ${choice}`}
                onClick={() => evaluate(choice)}
                className="flex min-h-11 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/50"
              >
                <MathText text={formatChoiceToMath(choice)} />
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
