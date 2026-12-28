"use client";

import type { RefObject } from "react";
import { ArrowRight, Award, Lightbulb } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { sanitizeStreamingMath } from "../copilotClient";
import { LessonDiagram } from "../LessonDiagram";
import { formatChoiceToMath } from "../MathFormat";
import { MathInputBox } from "../MathInputBox";
import { MathKeypad, type MathKeypadMode } from "../MathKeypad";
import type { MathDoc } from "../mathInputModel";
import {
  SENTINEL_BOSS_SEGMENTS,
  type ResolvedTierSentinel,
  type SentinelBossSlot,
  type SynthesizedSkillTag,
} from "../sentinels";
import type { TransferTagInfo } from "../transferRegistry";
import type { GeneratedProblem, KnowledgeNode } from "../types";
import { GuidedStepCheck } from "./GuidedStepCheck";
import type { QuizOutcomeEntry } from "./useSessionExamController";

export interface SessionDrillAnswerAreaProps {
  problem: GeneratedProblem;
  questionIndex: number;
  activeNode: KnowledgeNode | undefined;
  isQuiz: boolean;
  isBoss: boolean;
  activeSentinel: ResolvedTierSentinel | null;
  activeBossSlot: SentinelBossSlot | undefined;
  synthesizedSkills: SynthesizedSkillTag[];
  synthesisSource: "synthesis" | "fallback" | null;
  quizOutcomes: QuizOutcomeEntry[];
  sessionTotal: number;
  hasFeedback: boolean;
  feedbackCorrect: boolean;
  codexAhaText: string | null;
  showCodexAha: boolean;
  onHideCodexAha: () => void;
  transferTag: TransferTagInfo | null;
  showHint: boolean;
  onToggleHint: () => void;
  guideCursor: number;
  onAdvanceGuide: () => void;
  onStartGuide: () => void;
  onApplyStepAnswer: (value: string) => void;
  answerMode: "type" | "choice";
  mathDoc: MathDoc;
  typed: string;
  onMathDocChange: (next: MathDoc) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  useThumbPad: boolean;
  hardwareKeyboardDetected?: boolean;
  onToggleThumbPad: () => void;
  formatCue: string | null;
  formatNudge: string | null;
  keypadMode: MathKeypadMode;
  functionsPinned: boolean | null;
  onFunctionsPinnedChange: (pinned: boolean | null) => void;
  onInsertToken: (token: string, cursorOffset?: number) => void;
  onBackspaceToken: () => void;
  onSubmitAnswer: (rawInput: string) => void;
}

export function SessionDrillAnswerArea({
  problem,
  questionIndex,
  activeNode,
  isQuiz,
  isBoss,
  activeSentinel,
  activeBossSlot,
  synthesizedSkills,
  synthesisSource,
  quizOutcomes,
  sessionTotal,
  hasFeedback,
  feedbackCorrect,
  codexAhaText,
  showCodexAha,
  onHideCodexAha,
  transferTag,
  showHint,
  onToggleHint,
  guideCursor,
  onAdvanceGuide,
  onStartGuide,
  onApplyStepAnswer,
  answerMode,
  mathDoc,
  typed,
  onMathDocChange,
  inputRef,
  useThumbPad,
  hardwareKeyboardDetected = false,
  onToggleThumbPad,
  formatCue,
  formatNudge,
  keypadMode,
  functionsPinned,
  onFunctionsPinnedChange,
  onInsertToken,
  onBackspaceToken,
  onSubmitAnswer,
}: SessionDrillAnswerAreaProps) {
  return (
    <>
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
              Question{" "}
              {Math.min(SENTINEL_BOSS_SEGMENTS, sessionTotal + (hasFeedback ? 0 : 1))}/
              {SENTINEL_BOSS_SEGMENTS} · {activeNode?.shortTitle ?? activeBossSlot.nodeId}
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
              const isCurrent = idx === sessionTotal && !hasFeedback;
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
            onClick={onHideCodexAha}
            className="inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius)] px-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)] hover:text-[var(--ink)] sm:min-h-8 tablet-touch:min-h-11 tablet-touch:min-w-11"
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
        data-testid="session-problem-stem"
        className="malex-sheet-swap malex-problem-stem mt-3 mb-3.5 min-w-0 max-w-full overflow-x-auto text-center text-[1.4rem] font-medium leading-snug tracking-tight text-[var(--ink)] sm:mt-8 sm:mb-7 sm:text-[1.8rem] landscape-compact:mt-2 landscape-compact:mb-2 landscape-compact:text-[1.35rem]"
      >
        <MathText text={problem.prompt} />
      </div>

      {problem.diagram && (!hasFeedback || feedbackCorrect) ? (
        <div className="mb-6 landscape-compact:mb-2">
          <LessonDiagram diagram={problem.diagram} />
        </div>
      ) : null}

      {showHint && !hasFeedback && !isQuiz ? (
        <div className="mx-auto mb-5 max-w-md rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3.5 text-sm text-[var(--muted)]">
          <span className="font-semibold text-[var(--ink)]">Hint: </span>
          <MathText text={problem.hint} />
        </div>
      ) : null}

      {guideCursor > 0 && !hasFeedback && !isQuiz ? (
        <div className="malex-step-spotlight mx-auto mb-5 min-w-0 max-w-md rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--shelf)] p-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
              Guided step {guideCursor} of {problem.steps.length}
            </p>
            {guideCursor < problem.steps.length ? (
              <button
                type="button"
                onClick={onAdvanceGuide}
                className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-[var(--accent-text)] hover:underline tablet-touch:min-h-11"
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
            onUseAnswer={onApplyStepAnswer}
          />
          {guideCursor >= problem.steps.length ? (
            <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
              Guided solves stay below mastery (99% cap). Solving a fresh variation on your own reaches 100%.
            </p>
          ) : null}
        </div>
      ) : null}

      {!hasFeedback ? (
        answerMode === "type" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (typed.trim()) onSubmitAnswer(typed);
            }}
            className="mx-auto w-full min-w-0 max-w-md space-y-2.5 sm:space-y-3.5 landscape-compact:space-y-2"
          >
            <div className="space-y-2">
              <MathInputBox
                doc={mathDoc}
                onDocChange={onMathDocChange}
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
              onInsert={onInsertToken}
              onBackspace={onBackspaceToken}
              tier={activeNode?.tier}
              mode={keypadMode}
              pinned={functionsPinned}
              onPinnedChange={onFunctionsPinnedChange}
              showDigits={useThumbPad}
            />

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pt-2 landscape-compact:pt-1">
              <div className="flex min-w-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:justify-start">
                {!isQuiz ? (
                  <button
                    type="button"
                    onClick={onToggleHint}
                    className="inline-flex min-h-11 items-center gap-1.5 px-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--accent-text)] sm:min-h-10 sm:px-1 tablet-touch:min-h-11 tablet-touch:px-2"
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
                    <span>{showHint ? "Hide hint" : "Hint"}</span>
                  </button>
                ) : null}
                {!isQuiz && problem.steps.length > 0 ? (
                  <button
                    type="button"
                    onClick={onStartGuide}
                    className="inline-flex min-h-11 items-center gap-1.5 px-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--accent-text)] sm:min-h-10 sm:px-1 tablet-touch:min-h-11 tablet-touch:px-2"
                  >
                    <span>Walk me through</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  data-testid="session-inputmode-toggle"
                  aria-pressed={useThumbPad}
                  onClick={onToggleThumbPad}
                  className={`inline-flex min-h-11 items-center gap-1 px-1.5 font-mono text-[11px] text-[var(--muted)] transition-colors hover:text-[var(--ink)] sm:min-h-10 sm:px-1 tablet-touch:min-h-11 tablet-touch:px-2 ${useThumbPad || hardwareKeyboardDetected ? "" : "sm:hidden"}`}
                >
                  <span>
                    {useThumbPad ? "Thumb Pad" : hardwareKeyboardDetected ? "Show Keypad" : "OS Keys"}
                  </span>
                </button>
              </div>
              <button
                type="submit"
                data-testid="session-check-btn"
                disabled={!typed.trim()}
                className="atelier-press inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius)] border border-transparent bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-[0_1px_2px_rgba(27,21,24,0.12),0_4px_12px_-4px_color-mix(in_srgb,var(--accent)_45%,transparent)] transition-[background-color,border-color,color,box-shadow] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:border-[var(--hairline)] disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-fg)] disabled:shadow-none sm:w-auto"
              >
                <span>Check</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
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
          <div className="mx-auto w-full max-w-lg space-y-4">
            <div className="grid gap-2.5 sm:grid-cols-2">
              {problem.choices.map((ch, idx) => (
                <button
                  key={ch}
                  type="button"
                  aria-label={`Option ${idx + 1}: ${ch}`}
                  onClick={() => onSubmitAnswer(ch)}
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
                    onClick={onToggleHint}
                    className="inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-[var(--radius)] px-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--accent-text)] sm:min-h-10 tablet-touch:min-h-11 tablet-touch:px-2"
                  >
                    <Lightbulb className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden />
                    <span>{showHint ? "Hide hint" : "Hint"}</span>
                    <span className="font-mono text-[10px] text-[var(--muted)]">H</span>
                  </button>
                ) : null}
                {!isQuiz && problem.steps.length > 0 ? (
                  <button
                    type="button"
                    onClick={onStartGuide}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] px-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--accent-text)] sm:min-h-10 tablet-touch:min-h-11 tablet-touch:px-2"
                  >
                    <span>Walk me through</span>
                  </button>
                ) : null}
              </div>
              <span className="font-mono text-[11px] text-[var(--muted)]">Keys 1–4</span>
            </div>
          </div>
        )
      ) : null}
    </>
  );
}
