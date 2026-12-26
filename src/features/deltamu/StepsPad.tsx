"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnswerPreview } from "./AnswerPreview";
import { checkStep, extractAnswerFromStep, extractStartingMathFromPrompt } from "./stepCheck";

interface StepRow {
  id: number;
  text: string;
}

const controlClass =
  "inline-flex min-h-11 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] focus-visible:shadow-[var(--focus-ring)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-fg)] disabled:hover:border-[var(--hairline)] disabled:hover:text-[var(--disabled-fg)] sm:min-h-9";

const accentControlClass =
  "inline-flex min-h-11 shrink-0 items-center justify-center rounded-[var(--radius)] bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-fg)] outline-none transition-colors hover:bg-[var(--accent-hover)] focus-visible:shadow-[var(--focus-ring)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-fg)] sm:min-h-9";

export function StepsPad({
  active,
  onUseAnswer,
  onRowsChange,
  startingExpression,
  problemPrompt,
  onAskTutor,
}: {
  active: boolean;
  onUseAnswer?: (value: string) => void;
  onRowsChange?: (nonEmptyRows: string[]) => void;
  startingExpression?: string | null;
  problemPrompt?: string;
  onAskTutor?: () => void;
}) {
  const seq = useRef(1);
  const activeRef = useRef(active);
  const pendingFocus = useRef<number | null>(null);
  const inputRefs = useRef(new Map<number, HTMLInputElement>());
  const [rows, setRows] = useState<StepRow[]>([{ id: 1, text: "" }]);
  const [focusId, setFocusId] = useState(1);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    if (!onRowsChange) return;
    const filled = rows.map((r) => r.text.trim()).filter(Boolean).slice(0, 8);
    onRowsChange(filled);
  }, [rows, onRowsChange]);

  useEffect(() => {
    const id = pendingFocus.current;
    if (id == null || !activeRef.current) return;
    pendingFocus.current = null;
    inputRefs.current.get(id)?.focus();
  });

  function nextId(): number {
    seq.current += 1;
    return seq.current;
  }

  function focusRow(id: number) {
    pendingFocus.current = id;
    setFocusId(id);
  }

  function appendRow(text = "") {
    const row = { id: nextId(), text };
    setRows((current) => [...current, row]);
    focusRow(row.id);
  }

  function updateRow(id: number, text: string) {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, text } : row)));
  }

  function deleteRow(id: number) {
    setRows((current) => {
      if (current.length <= 1) return current.map((row) => ({ ...row, text: "" }));
      const next = current.filter((row) => row.id !== id);
      return next.length > 0 ? next : current;
    });
    if (focusId === id) {
      const remaining = rows.filter((row) => row.id !== id);
      const fallback = remaining[remaining.length - 1];
      if (fallback) setFocusId(fallback.id);
    }
  }

  function duplicatePrev() {
    const source = [...rows].reverse().find((row) => row.text.trim());
    if (!source) return;
    const current = rows.find((row) => row.id === focusId);
    if (current && !current.text.trim()) {
      updateRow(focusId, source.text);
      focusRow(focusId);
      return;
    }
    appendRow(source.text);
  }

  function clearSteps() {
    const row = { id: nextId(), text: "" };
    setRows([row]);
    focusRow(row.id);
  }

  function useAnswer() {
    const focused = rows.find((row) => row.id === focusId);
    const source = focused?.text.trim()
      ? focused.text
      : [...rows].reverse().find((row) => row.text.trim())?.text;
    if (!source?.trim()) return;
    onUseAnswer?.(extractAnswerFromStep(source));
  }

  const hasContent = rows.some((row) => row.text.trim());
  const resolvedStart = useMemo(
    () =>
      startingExpression !== undefined
        ? startingExpression
        : extractStartingMathFromPrompt(problemPrompt),
    [startingExpression, problemPrompt],
  );
  const normalizedStart = resolvedStart?.trim() || "";
  const alreadyHasStart =
    normalizedStart.length > 0 &&
    rows.some((row) => row.text.trim() === normalizedStart);

  function seedFromProblem() {
    if (!normalizedStart) return;
    if (!hasContent) {
      const nextStep = { id: nextId(), text: "" };
      setRows([{ id: rows[0]?.id ?? nextId(), text: normalizedStart }, nextStep]);
      focusRow(nextStep.id);
      return;
    }
    const seeded = { id: nextId(), text: normalizedStart };
    const nextStep = { id: nextId(), text: "" };
    setRows((current) => [seeded, ...current.filter((r) => r.text.trim()), nextStep]);
    focusRow(nextStep.id);
  }

  return (
    <div className="min-w-0 max-w-full space-y-3 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface-2)]/55 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 flex-1 text-xs leading-relaxed text-[var(--muted)]">
          Write one algebra line per step — Malex checks each step live.
        </p>
        {normalizedStart && !alreadyHasStart ? (
          <button
            type="button"
            data-testid="steps-seed-problem-btn"
            onClick={seedFromProblem}
            className="inline-flex min-h-11 max-w-full shrink-0 items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] bg-[var(--accent-soft)] px-3 text-xs font-medium text-[var(--accent-text)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] sm:min-h-8"
          >
            <span className="truncate">Start from {normalizedStart}</span>
          </button>
        ) : null}
      </div>
      <ol className="min-w-0 max-w-full space-y-3">
        {rows.map((row, index) => {
          const prior = previousNonEmpty(rows, index);
          const verdict =
            row.text.trim() && prior ? checkStep(prior, row.text) : { status: "note" as const };
          const inputId = `deltamu-step-${row.id}`;
          return (
            <li key={row.id} className="min-w-0 max-w-full">
              <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
                <label
                  htmlFor={inputId}
                  className="tabular font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--muted)]"
                >
                  Step {index + 1}
                </label>
                <span role="status" aria-live="polite" aria-atomic="true" className="inline-flex items-center">
                  {verdict.status === "equivalent" ? (
                    <span className="rounded-full border border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_8%,var(--surface))] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--ok)]">
                      Equivalent
                    </span>
                  ) : null}
                  {verdict.status === "mismatch" ? (
                    <span className="rounded-full border border-[color-mix(in_srgb,var(--ochre)_40%,var(--hairline))] bg-[color-mix(in_srgb,var(--ochre)_10%,var(--surface))] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--ochre)]">
                      Check this step
                    </span>
                  ) : null}
                </span>
                {verdict.status === "mismatch" && onAskTutor ? (
                  <button
                    type="button"
                    data-testid="steps-ask-tutor-btn"
                    onClick={onAskTutor}
                    className="inline-flex min-h-11 items-center rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-[11px] font-medium text-[var(--accent-text)] transition-colors hover:border-[var(--accent)] sm:min-h-7"
                  >
                    Ask Tutor →
                  </button>
                ) : null}

                <button
                  type="button"
                  aria-label={`Delete step ${index + 1}`}
                  onClick={() => deleteRow(row.id)}
                  className="ml-auto inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius)] px-2 text-xs text-[var(--muted)] outline-none transition-colors hover:bg-[var(--surface)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-8"
                >
                  Delete
                </button>
              </div>
              <input
                id={inputId}
                ref={(node) => {
                  if (node) inputRefs.current.set(row.id, node);
                  else inputRefs.current.delete(row.id);
                }}
                aria-label={`Step ${index + 1}`}
                value={row.text}
                placeholder={index === 0 ? "e.g. 2x + 6 = 14" : "Next equivalent step..."}
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                onFocus={() => setFocusId(row.id)}
                onChange={(event) => updateRow(row.id, event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                  event.preventDefault();
                  event.stopPropagation();
                  appendRow();
                }}
                className="atelier-field tabular mt-1 min-h-11 w-full min-w-0 max-w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 py-2 font-mono text-sm text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--muted)]/75 focus:border-[var(--accent)]"
              />
              <AnswerPreview value={row.text} />
            </li>
          );
        })}
      </ol>
      <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5 pt-0.5">
        <button type="button" onClick={() => appendRow()} className={controlClass}>
          + Step
        </button>
        <button
          type="button"
          onClick={duplicatePrev}
          disabled={!hasContent}
          className={controlClass}
        >
          Duplicate prev
        </button>
        <button type="button" onClick={clearSteps} className={controlClass}>
          Clear steps
        </button>
        <button
          type="button"
          onClick={useAnswer}
          disabled={!hasContent || !onUseAnswer}
          className={accentControlClass}
        >
          Use as answer
        </button>
      </div>
    </div>
  );
}

function previousNonEmpty(rows: StepRow[], index: number): string | null {
  for (let i = index - 1; i >= 0; i--) {
    const text = rows[i]?.text ?? "";
    if (text.trim()) return text;
  }
  return null;
}
