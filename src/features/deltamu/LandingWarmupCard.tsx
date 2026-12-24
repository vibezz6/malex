"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, RotateCcw, Sparkles } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { checkMathAnswer } from "./answerCheck";
import { LANDING_WARMUP_FLAG, WARMUP_HOOK_XP } from "./fogOfWar";
import { playCorrectChime, playMissSoft } from "./soundEngine";

const WARMUP_CHOICES = ["3", "5", "7", "21"] as const;

function diagnoseWarmupMiss(raw: string): string {
  const cleaned = raw.trim().replace(/^x\s*=\s*/i, "");
  if (cleaned === "5" || cleaned === "7/3") {
    return "Check the sign on $7$: to undo $-7$, add $7$ to both sides ($14 + 7 = 21$), then divide by $3$.";
  }
  if (cleaned === "21") {
    return "You nailed Step 1 ($3x = 21$)! One move left: divide both sides by $3$.";
  }
  if (cleaned === "3") {
    return "Undo the subtraction first: add $7$ to both sides to get $3x = 21$, then divide by $3$.";
  }
  return "Start by adding $7$ to both sides to isolate $3x$: $3x = 21$. Then divide by $3$.";
}

export function LandingWarmupCard() {
  const [typed, setTyped] = useState("");
  const [solved, setSolved] = useState(false);
  const [pickedWrong, setPickedWrong] = useState<string | null>(null);
  const [nudge, setNudge] = useState<string | null>(null);

  const attempt = (rawValue: string) => {
    const trimmed = rawValue.trim();
    if (!trimmed) return;
    const isCorrect = checkMathAnswer(trimmed, "7", ["7", "x = 7", "x=7"]);
    if (isCorrect) {
      setSolved(true);
      setPickedWrong(null);
      setNudge(null);
      setTyped("7");
      playCorrectChime(2, true);
      try {
        window.sessionStorage.setItem(LANDING_WARMUP_FLAG, "1");
      } catch {
        // ignore storage errors in restricted browsing contexts
      }
      return;
    }

    setPickedWrong(trimmed);
    setNudge(diagnoseWarmupMiss(trimmed));
    playMissSoft(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    attempt(typed);
  };

  const reset = () => {
    setSolved(false);
    setTyped("");
    setPickedWrong(null);
    setNudge(null);
  };

  return (
    <aside
      aria-label="Live studio preview"
      className="min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)] sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
          Move 01 · Linear Equations
        </span>
        {solved ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--ok)_14%,var(--surface))] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ok)]">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>+{WARMUP_HOOK_XP} XP banked</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-text)]">
            <Sparkles className="h-3 w-3 shrink-0" aria-hidden />
            <span>5-sec warm-up · +{WARMUP_HOOK_XP} XP</span>
          </span>
        )}
      </div>

      <div className="mt-4 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-4 py-5 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
          Solve for x
        </p>
        <div className="mt-2 max-w-full overflow-x-auto text-2xl text-[var(--ink)] sm:text-[1.75rem]">
          <MathText text={"$3x - 7 = 14$"} />
        </div>
      </div>

      {!solved ? (
        <div className="mt-4 space-y-3">
          <div
            role="group"
            aria-label="Quick answer choices"
            className="grid grid-cols-4 gap-2"
          >
            {WARMUP_CHOICES.map((choice) => {
              const isWrong = pickedWrong === choice;
              return (
                <button
                  key={choice}
                  type="button"
                  onClick={() => attempt(choice)}
                  aria-label={`Try x equals ${choice}`}
                  className={
                    isWrong
                      ? "inline-flex min-h-11 items-center justify-center rounded-[var(--radius)] border border-[var(--ochre)]/60 bg-[color-mix(in_srgb,var(--ochre)_10%,var(--surface))] font-mono text-sm font-medium text-[var(--ink)] transition-colors"
                      : "inline-flex min-h-11 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] font-mono text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/50"
                  }
                >
                  {choice}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <div className="flex min-w-0 flex-1 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 transition-colors focus-within:border-[var(--accent)] focus-within:bg-[var(--surface)] focus-within:shadow-[var(--focus-ring)]">
              <span className="shrink-0 font-mono text-xs text-[var(--muted)]">x =</span>
              <input
                type="text"
                inputMode="numeric"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder="Type answer"
                aria-label="Warm-up answer for x"
                className="atelier-field min-h-11 sm:min-h-10 w-full rounded-[calc(var(--radius)-2px)] border-0 bg-transparent px-2 py-2 font-mono text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--accent)_32%,transparent)]"
              />
            </div>
            <button
              type="submit"
              disabled={!typed.trim()}
              className="inline-flex min-h-11 sm:min-h-10 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 sm:px-3.5 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Check
            </button>
          </form>

          {nudge ? (
            <div
              role="status"
              className="rounded-[var(--radius)] border border-[var(--ochre)]/35 bg-[color-mix(in_srgb,var(--ochre)_8%,var(--surface))] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink)]"
            >
              <MathText text={nudge} />
            </div>
          ) : (
            <p className="text-center text-xs text-[var(--muted)]">
              Tap a number or type your move — instant mentor feedback, zero sign-up.
            </p>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <ol className="space-y-2 text-sm">
            <li className="flex items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2.5">
              <span className="flex min-w-0 items-baseline gap-2.5">
                <span className="font-mono text-[11px] font-medium text-[var(--accent-text)]">
                  01
                </span>
                <span className="truncate text-[var(--muted)]">Add 7 to both sides</span>
              </span>
              <span className="shrink-0 text-[var(--ink)]">
                <MathText text={"$3x = 21$"} />
              </span>
            </li>

            <li className="flex items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--ok)]/35 bg-[color-mix(in_srgb,var(--ok)_6%,var(--surface))] px-3.5 py-2.5">
              <span className="flex min-w-0 items-baseline gap-2.5">
                <span className="font-mono text-[11px] font-medium text-[var(--ok)]">02</span>
                <span className="truncate text-[var(--ink)]">Divide both sides by 3</span>
              </span>
              <span className="shrink-0 font-medium text-[var(--ok)]">
                <MathText text={"$x = 7$"} />
              </span>
            </li>
          </ol>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Link
              href="/diagnostic?warmup=1"
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)] sm:text-sm"
            >
              <span>Carry +{WARMUP_HOOK_XP} XP into Placement</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
            </Link>
            <button
              type="button"
              onClick={reset}
              aria-label="Reset warm-up"
              title="Try warm-up again"
              className="inline-flex min-h-11 items-center justify-center gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              <span>Retry</span>
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
