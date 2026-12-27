"use client";

import type { RefObject } from "react";
import { ArrowRight, CheckCircle2, RotateCcw, Sparkles } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { formatChoiceToMath } from "../MathFormat";
import { preloadCopilotPad } from "../MathWorkbench";
import type { MultistepPartDraft } from "../multistepTypes";

export interface MultistepPartFeedback {
  correct: boolean;
  userAnswer: string;
  assisted: boolean;
  responseMs: number;
  diagnosis: string | null;
}

export function MultistepFeedbackPanel({
  activePart,
  feedback,
  stepCursor,
  onAdvanceStep,
  onShowAllSteps,
  canUseCopilot,
  onOpenCopilot,
  recoveryPrimary,
  nextPartLabel,
  primaryActionRef,
  onFreshVariation,
  onAdvancePart,
}: {
  activePart: MultistepPartDraft;
  feedback: MultistepPartFeedback;
  stepCursor: number;
  onAdvanceStep: () => void;
  onShowAllSteps: () => void;
  canUseCopilot: boolean;
  onOpenCopilot: () => void;
  recoveryPrimary: boolean;
  nextPartLabel: string;
  primaryActionRef: RefObject<HTMLButtonElement | null>;
  onFreshVariation: () => void;
  onAdvancePart: () => void;
}) {
  return (
    <div className="space-y-4">
      <div
        data-testid="multistep-feedback"
        role="status"
        aria-live="polite"
        data-correct={feedback.correct ? "true" : "false"}
        className={[
          "rounded-[var(--radius-lg)] border border-l-[3px] px-4 py-4 sm:px-5 sm:py-5",
          feedback.correct
            ? "border-[color-mix(in_srgb,var(--ok)_26%,var(--hairline))] border-l-[var(--ok)] bg-[color-mix(in_srgb,var(--ok)_4.5%,var(--surface))]"
            : "border-[var(--hairline)] border-l-[var(--ochre)] bg-[var(--shelf)]",
        ].join(" ")}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold">
            {feedback.correct ? (
              <>
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--ok)]" aria-hidden />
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

        {feedback.correct && feedback.assisted ? (
          <p className="mt-3 text-sm leading-relaxed text-[var(--ink)]">
            Solved with guided steps — try a fresh variation on your own to lock it in.
          </p>
        ) : null}

        {!feedback.correct ? (
          <div className="mt-3.5 border-t border-[var(--hairline)] pt-3.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ochre)]">
              Where it slipped
            </p>
            {feedback.userAnswer.trim() ? (
              <div className="mt-2 grid grid-cols-2 divide-x divide-[var(--hairline)] rounded-[var(--radius)] bg-[var(--surface)]/85 py-2 text-xs">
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
                    <MathText text={formatChoiceToMath(activePart.answer)} />
                  </span>
                </div>
              </div>
            ) : null}
            {feedback.diagnosis ? (
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink)]">
                <span className="font-semibold">What likely happened. </span>
                <MathText text={feedback.diagnosis} />
              </p>
            ) : null}
          </div>
        ) : null}

        {!feedback.correct ? (
          <div className="mt-3.5 flex items-baseline justify-between gap-2 border-t border-[var(--hairline)] pt-3.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
              Clean method
            </p>
            <p className="tabular font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
              Step {Math.min(stepCursor, activePart.steps.length)} of {activePart.steps.length}
            </p>
          </div>
        ) : null}

        <ol className="mt-2.5 space-y-1.5 text-sm text-[var(--ink)]">
          {(feedback.correct ? activePart.steps : activePart.steps.slice(0, stepCursor)).map(
            (step, i) => {
              const isNewest = !feedback.correct && i === stepCursor - 1;
              return (
                <li
                  key={i}
                  className={
                    isNewest
                      ? "malex-step-spotlight flex items-start gap-2.5 rounded-r-[var(--radius)] border-l-2 border-[var(--accent)] bg-[var(--surface)]/85 py-2 pr-3 pl-3 text-[var(--ink)]"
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
            },
          )}
        </ol>

        {!feedback.correct && stepCursor < activePart.steps.length ? (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onAdvanceStep}
              className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)] hover:underline sm:min-h-9"
            >
              <span>Next step</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </button>
            {activePart.steps.length > 1 ? (
              <button
                type="button"
                onClick={onShowAllSteps}
                className="inline-flex min-h-11 items-center text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)] sm:min-h-9"
              >
                Show all steps
              </button>
            ) : null}
          </div>
        ) : null}

        {!feedback.correct && stepCursor >= activePart.steps.length ? (
          <p className="mt-2.5 text-xs text-[var(--muted)]">
            That&rsquo;s the full step breakdown. Try a fresh variation to lock in the chain.
          </p>
        ) : null}

        {!feedback.correct && canUseCopilot ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--hairline)] pt-3">
            <button
              type="button"
              onPointerEnter={preloadCopilotPad}
              onFocus={preloadCopilotPad}
              onClick={onOpenCopilot}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] sm:min-h-9"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden />
              <span>Ask Tutor</span>
            </button>
          </div>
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
              onClick={onFreshVariation}
              className="atelier-press inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden />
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
              onClick={onAdvancePart}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
            >
              <span>{nextPartLabel}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            </button>
          ) : (
            <button
              ref={primaryActionRef}
              type="button"
              data-testid="multistep-next-part-btn"
              data-primary-cta="true"
              onClick={onAdvancePart}
              className="atelier-press inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>{nextPartLabel}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
