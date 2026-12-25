"use client";

import { useMemo, useState } from "react";
import { Check, CornerDownLeft } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import {
  checkStep,
  extractAnswerFromStep,
  extractStartingMathFromPrompt,
} from "../stepCheck";

function toInlineTex(expr: string): string {
  const trimmed = expr.trim();
  if (!trimmed) return "";
  if (trimmed.includes("$")) return trimmed;
  const tex = trimmed.replace(/\*/g, " \\cdot ");
  return `$${tex}$`;
}

/**
 * Optional live-checked intermediate step scratch input inside "Walk me through".
 * Reuses `stepCheck.ts` so learners can actively test an algebra/arithmetic move
 * instead of only reading static revealed steps.
 */
export function GuidedStepCheck({
  prompt,
  onUseAnswer,
}: {
  prompt: string;
  onUseAnswer?: (answer: string) => void;
}) {
  const startingMath = useMemo(() => extractStartingMathFromPrompt(prompt), [prompt]);
  const [trail, setTrail] = useState<string[]>(() => (startingMath ? [startingMath] : []));
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<{
    kind: "ok" | "check" | "note";
    text: string;
  } | null>(null);

  if (!startingMath) return null;

  const latest = trail[trail.length - 1] ?? startingMath;
  const extractedFinal = trail.length > 1 ? extractAnswerFromStep(latest) : null;
  const canApplyFinal = Boolean(
    onUseAnswer && extractedFinal && extractedFinal !== latest && extractedFinal.length <= 24,
  );

  const verifyDraft = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    const verdict = checkStep(latest, trimmed);
    if (verdict.status === "equivalent") {
      setTrail((prev) => [...prev, trimmed]);
      setDraft("");
      setStatus({ kind: "ok", text: "Equivalent — keep going." });
      return;
    }
    if (verdict.status === "mismatch") {
      setStatus({
        kind: "check",
        text: "Check this step — make sure both sides stay equivalent.",
      });
      return;
    }
    setStatus({
      kind: "note",
      text: "Type a math step (like an equivalent equation or simplified expression) to check it.",
    });
  };

  return (
    <div
      data-testid="guided-step-check"
      className="mt-3.5 border-t border-[var(--hairline)] pt-3"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
          Try your next step
        </p>
        <span className="text-xs text-[var(--muted)]">
          From{" "}
          <span className="text-[var(--ink)]">
            <MathText text={toInlineTex(latest)} />
          </span>
        </span>
      </div>

      {trail.length > 1 ? (
        <ul aria-label="Checked steps" className="mt-2 space-y-1.5">
          {trail.slice(1).map((step, idx) => (
            <li
              key={`${idx}-${step}`}
              className="malex-step-spotlight flex items-center justify-between gap-2 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ok)_28%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_6%,var(--surface))] px-3 py-1.5 text-xs text-[var(--ink)]"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Check className="h-3.5 w-3.5 shrink-0 text-[var(--ok)]" aria-hidden />
                <span className="min-w-0 overflow-x-auto">
                  <MathText text={toInlineTex(step)} />
                </span>
              </span>
              {idx === trail.length - 2 && canApplyFinal && extractedFinal ? (
                <button
                  type="button"
                  onClick={() => onUseAnswer?.(extractedFinal)}
                  className="atelier-press shrink-0 rounded-md border border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ok)] transition-colors hover:border-[var(--ok)]"
                >
                  Use {extractedFinal}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-2.5 flex items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            if (status) setStatus(null);
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            event.stopPropagation();
            verifyDraft();
          }}
          aria-label="Try an intermediate step"
          placeholder="Write your next line..."
          className="atelier-field min-h-11 min-w-0 flex-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 py-1.5 font-mono text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--focus-color)] focus:outline-none sm:min-h-9"
        />
        <button
          type="button"
          onClick={verifyDraft}
          disabled={!draft.trim()}
          className="atelier-press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9"
        >
          <span>Check step</span>
          <CornerDownLeft className="h-3 w-3 opacity-70" aria-hidden />
        </button>
      </div>

      {status ? (
        <p
          role="status"
          aria-live="polite"
          className={
            status.kind === "ok"
              ? "mt-2 text-xs font-medium text-[var(--ok)]"
              : status.kind === "check"
                ? "mt-2 text-xs font-medium text-[var(--ochre)]"
                : "mt-2 text-xs text-[var(--muted)]"
          }
        >
          {status.text}
        </p>
      ) : null}
    </div>
  );
}
