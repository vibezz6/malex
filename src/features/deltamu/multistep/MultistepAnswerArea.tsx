"use client";

import type { RefObject } from "react";
import { ArrowRight, Lightbulb } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { MathInputBox } from "../MathInputBox";
import { MathKeypad, type MathKeypadMode } from "../MathKeypad";
import type { MathDoc } from "../mathInputModel";
import type { MultistepPartDraft } from "../multistepTypes";

export function MultistepAnswerArea({
  activePart,
  tier,
  mathDoc,
  typed,
  onMathDocChange,
  inputRef,
  useThumbPad,
  hardwareKeyboardDetected = false,
  onToggleThumbPad,
  formatCue,
  keypadMode,
  functionsPinned,
  onFunctionsPinnedChange,
  onInsertToken,
  onBackspaceToken,
  showHint,
  onToggleHint,
  guideCursor,
  onStartGuide,
  onAdvanceGuide,
  onSubmit,
}: {
  activePart: MultistepPartDraft;
  tier: number;
  mathDoc: MathDoc;
  typed: string;
  onMathDocChange: (next: MathDoc) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  useThumbPad: boolean;
  hardwareKeyboardDetected?: boolean;
  onToggleThumbPad: () => void;
  formatCue: string | null;
  keypadMode: MathKeypadMode;
  functionsPinned: boolean | null;
  onFunctionsPinnedChange: (pinned: boolean | null) => void;
  onInsertToken: (token: string, cursorOffset?: number) => void;
  onBackspaceToken: () => void;
  showHint: boolean;
  onToggleHint: () => void;
  guideCursor: number;
  onStartGuide: () => void;
  onAdvanceGuide: () => void;
  onSubmit: (rawInput: string) => void;
}) {
  return (
    <>
      {showHint ? (
        <div className="mx-auto mb-4 max-w-md rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3.5 text-sm text-[var(--muted)]">
          <span className="font-semibold text-[var(--ink)]">Hint: </span>
          <MathText text={activePart.hint} />
        </div>
      ) : null}

      {guideCursor > 0 ? (
        <div className="malex-step-spotlight mx-auto mb-4 min-w-0 max-w-md rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--shelf)] p-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
              Guided step {guideCursor} of {activePart.steps.length}
            </p>
            {guideCursor < activePart.steps.length ? (
              <button
                type="button"
                onClick={onAdvanceGuide}
                className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-[var(--accent-text)] hover:underline sm:min-h-9 tablet-touch:min-h-11"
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
            {activePart.steps.slice(0, guideCursor).map((step, i) => {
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
          {guideCursor >= activePart.steps.length ? (
            <p className="mt-2.5 text-xs leading-relaxed text-[var(--muted)]">
              Guided steps help you see the path — try a fresh variation on your own to lock it in.
            </p>
          ) : null}
        </div>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (typed.trim()) onSubmit(typed);
        }}
        className="mx-auto w-full min-w-0 max-w-md space-y-2.5 sm:space-y-3.5 landscape-compact:space-y-2"
      >
        <div className="space-y-1.5 sm:space-y-2">
          <MathInputBox
            doc={mathDoc}
            onDocChange={onMathDocChange}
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
          onInsert={onInsertToken}
          onBackspace={onBackspaceToken}
          tier={tier}
          mode={keypadMode}
          pinned={functionsPinned}
          onPinnedChange={onFunctionsPinnedChange}
          showDigits={useThumbPad}
        />

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pt-2 landscape-compact:pt-1">
          <div className="flex min-w-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:justify-start">
            <button
              type="button"
              onClick={onToggleHint}
              className="inline-flex min-h-11 items-center gap-1.5 px-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--accent-text)] sm:min-h-10 sm:px-1 tablet-touch:min-h-11 tablet-touch:px-2"
            >
              <Lightbulb className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
              <span>{showHint ? "Hide hint" : "Hint"}</span>
            </button>
            {activePart.steps.length > 0 ? (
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
              data-testid="multistep-inputmode-toggle"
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
            data-testid="multistep-check-btn"
            disabled={!typed.trim()}
            className="atelier-press inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius)] border border-transparent bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-[0_1px_2px_rgba(27,21,24,0.12),0_4px_12px_-4px_color-mix(in_srgb,var(--accent)_45%,transparent)] transition-[background-color,border-color,color,box-shadow] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:border-[var(--hairline)] disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-fg)] disabled:shadow-none sm:w-auto"
          >
            <span>Check Part ({activePart.label})</span>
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
    </>
  );
}
