"use client";

import type { RefObject } from "react";
import {
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { checkMathAnswer } from "../answerCheck";
import type { FlowComboState } from "../flowCombo";
import { LessonDiagram } from "../LessonDiagram";
import { preloadCopilotPad } from "../MathWorkbench";
import { formatChoiceToMath } from "../MathFormat";
import { diagnoseMistakeOrFallback } from "../mistakeDiagnosis";
import { PrereqRescueCard } from "../PrereqRescueCard";
import type { PrereqRescueTarget } from "../prereqRescue";
import { isKeyboardActivation } from "../sessionKeys";
import type { GeneratedProblem, KnowledgeNode } from "../types";
import { refreshedMemoryLine } from "./SessionChrome";
import type { FeedbackState } from "./sessionGrading";

export interface SessionDrillFeedbackPanelProps {
  problem: GeneratedProblem;
  activeNode: KnowledgeNode | undefined;
  answerMode: "type" | "choice";
  feedback: FeedbackState;
  deltaLabel: string;
  flowCombo: FlowComboState;
  isQuiz: boolean;
  canUseCopilot: boolean;
  stepCursor: number;
  onAdvanceStep: () => void;
  onShowAllSteps: () => void;
  onOpenCopilot: () => void;
  savedTakeawayKey: string | null;
  onSaveTakeaway: (takeawayKey: string, noteBody: string) => void;
  activeRescueTarget: PrereqRescueTarget | null;
  rescueSalt: number;
  seedBase: number;
  onRescueComplete: (payload: { prereqNodeId: string; totalResponseMs: number }) => void;
  onReturnFromRescue: () => void;
  goalReached: boolean;
  nextBtnRef: RefObject<HTMLButtonElement | null>;
  isSubmitGestureActive: () => boolean;
  onFreshTwin: () => void;
  onNextProblem: () => void;
}

export function SessionDrillFeedbackPanel({
  problem,
  activeNode,
  answerMode,
  feedback,
  deltaLabel,
  flowCombo,
  isQuiz,
  canUseCopilot,
  stepCursor,
  onAdvanceStep,
  onShowAllSteps,
  onOpenCopilot,
  savedTakeawayKey,
  onSaveTakeaway,
  activeRescueTarget,
  rescueSalt,
  seedBase,
  onRescueComplete,
  onReturnFromRescue,
  goalReached,
  nextBtnRef,
  isSubmitGestureActive,
  onFreshTwin,
  onNextProblem,
}: SessionDrillFeedbackPanelProps) {
  const attemptMemoryLine = feedback.correct
    ? refreshedMemoryLine(feedback.fireCredited)
    : null;
  const recoveryPrimary = !isQuiz && (!feedback.correct || feedback.assisted);
  const takeawayKey = `${problem.id}:${feedback.userAnswer}`;
  const isTakeawaySaved = savedTakeawayKey === takeawayKey;

  return (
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
            const isPickedWrong = !feedback.correct && ch === feedback.userAnswer;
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
        data-testid="session-feedback-panel"
        className={[
          "rounded-[var(--radius-lg)] border border-l-[3px] px-4 py-4 sm:px-5 sm:py-5",
          feedback.reclaimed
            ? "malex-reclaim-pop"
            : feedback.shieldAbsorbed
              ? "malex-shield-absorb"
              : "",
          feedback.correct
            ? "border-[color-mix(in_srgb,var(--ok)_26%,var(--hairline))] border-l-[var(--ok)] bg-[color-mix(in_srgb,var(--ok)_4.5%,var(--surface))]"
            : "border-[var(--hairline)] border-l-[var(--ochre)] bg-[var(--shelf)]",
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
            className="mt-3.5 border-t border-[var(--hairline)] pt-3.5"
          >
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
          <div className="mt-3.5 flex items-baseline justify-between gap-2 border-t border-[var(--hairline)] pt-3.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
              Clean method
            </p>
            <p className="tabular font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
              Step {Math.min(stepCursor, problem.steps.length)} of {problem.steps.length}
            </p>
          </div>
        ) : null}

        <ol className="mt-2.5 space-y-1.5 text-sm text-[var(--ink)]">
          {(feedback.correct ? problem.steps : problem.steps.slice(0, stepCursor)).map(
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

        {!feedback.correct && stepCursor < problem.steps.length ? (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onAdvanceStep}
              className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)] hover:underline sm:min-h-9 tablet-touch:min-h-11"
            >
              <span>Next step</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </button>
            {problem.steps.length > 1 ? (
              <button
                type="button"
                data-testid="session-show-all-steps-btn"
                onClick={onShowAllSteps}
                className="inline-flex min-h-11 items-center text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)] sm:min-h-9 tablet-touch:min-h-11"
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
                onPointerEnter={preloadCopilotPad}
                onFocus={preloadCopilotPad}
                onClick={onOpenCopilot}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] sm:min-h-9 tablet-touch:min-h-11"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden />
                <span>Ask Tutor</span>
              </button>
            ) : null}
            <button
              type="button"
              data-testid="session-save-takeaway-btn"
              disabled={isTakeawaySaved}
              onClick={() => {
                if (isTakeawaySaved) return;
                onSaveTakeaway(takeawayKey, diagnoseMistakeOrFallback(problem, feedback.userAnswer));
              }}
              className={
                isTakeawaySaved
                  ? "inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] bg-[color-mix(in_srgb,var(--ok)_12%,var(--surface))] px-3 text-xs font-medium text-[var(--ok)] sm:min-h-9 tablet-touch:min-h-11"
                  : "inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] sm:min-h-9 tablet-touch:min-h-11"
              }
            >
              {isTakeawaySaved ? (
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
            {isTakeawaySaved ? (
              <span role="status" aria-live="polite" className="sr-only">
                Saved takeaway to My Notes.
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      {!feedback.correct && activeRescueTarget ? (
        <PrereqRescueCard
          key={`${activeRescueTarget.targetNode.id}-${rescueSalt}`}
          target={activeRescueTarget}
          seedSalt={seedBase + rescueSalt * 997}
          onComplete={onRescueComplete}
          onReturnToTwin={onReturnFromRescue}
          onSkip={onReturnFromRescue}
        />
      ) : null}

      <div className="flex max-w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-1">
        {recoveryPrimary ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              ref={nextBtnRef}
              type="button"
              data-testid="session-fresh-variation-btn"
              data-primary-cta="true"
              onClick={(event) => {
                if (isKeyboardActivation(event.detail, isSubmitGestureActive())) return;
                onFreshTwin();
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
          <span className="font-mono text-[11px] text-[var(--muted)]">Enter continues</span>
        )}
        <div className="ml-auto flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          {recoveryPrimary ? (
            <button
              type="button"
              data-testid="session-next-problem-btn"
              onClick={onNextProblem}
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
                if (isKeyboardActivation(event.detail, isSubmitGestureActive())) return;
                onNextProblem();
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>{goalReached ? "Finish Session" : "Next Problem"}</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
