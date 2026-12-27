"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";

/**
 * Calm Atelier in-app error boundary — honest message, zero stack traces,
 * and >= 44px recovery CTAs so the learner is never stranded.
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[65vh] items-center justify-center px-4 py-12">
      <section
        role="alert"
        className="atelier-hero-sheet malex-card-enter w-full max-w-md border-t-2 border-t-[color-mix(in_srgb,var(--ochre)_60%,var(--hairline))] p-6 text-center sm:p-8"
      >
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ochre)]">
          Something slipped
        </p>
        <h1 className="atelier-serif mt-3 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
          This page hit a snag.
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
          Your progress is saved on this device. Try loading the view again, or head back to Today.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={reset}
            className="atelier-press inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden />
            <span>Try again</span>
          </button>
          <Link
            href="/today"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
          >
            <span>Back to Today</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
          </Link>
        </div>
        <div className="mt-4">
          <Link
            href="/map?view=tree"
            className="inline-flex min-h-11 items-center px-2 text-xs font-medium text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--accent)]"
          >
            Open Course Map
          </Link>
        </div>
      </section>
    </div>
  );
}
