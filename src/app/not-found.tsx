import Link from "next/link";
import { ArrowRight } from "lucide-react";

/** Branded Atelier 404 — calm tone and immediate recovery into Today, Map, or Home. */
export default function NotFound() {
  return (
    <main className="atelier-canvas flex min-h-dvh flex-1 items-center justify-center px-4 py-16">
      <section className="atelier-hero-sheet malex-card-enter w-full max-w-md border-t-2 border-t-[color-mix(in_srgb,var(--accent)_55%,var(--hairline))] p-6 text-center sm:p-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
          404 · Not Found
        </p>
        <h1 className="atelier-serif mt-3 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
          That page isn&rsquo;t here.
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
          The link may be outdated, or the lesson may have moved. Pick up cleanly from Today or the Course Map.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/today"
            className="atelier-press inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <span>Open Today</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
          </Link>
          <Link
            href="/map?view=tree"
            className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
          >
            Course Map
          </Link>
        </div>
        <div className="mt-4">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center px-2 text-xs font-medium text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--accent)]"
          >
            Back to Home
          </Link>
        </div>
      </section>
    </main>
  );
}
