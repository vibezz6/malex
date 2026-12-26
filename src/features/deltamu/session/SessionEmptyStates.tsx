"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

export function EmptyInterleavedReviewState() {
  return (
    <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
      <div className="mx-auto w-full min-w-0 max-w-xl rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8">
        <p className="prep-meta">Smart Review</p>
        <h1 className="prep-display mt-2">Nothing is ready to mix yet</h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
          Smart review mixes mastered topics in one sitting. Continue on
          Today&rsquo;s Feed, and this queue will be here once a topic is mastered.
        </p>
        <Link
          href="/today"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
        >
          <span>Back to Today</span>
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}

export function EmptySlipsRepairState() {
  return (
    <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
      <div className="mx-auto w-full min-w-0 max-w-xl rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8">
        <p className="prep-meta">Mistake Practice</p>
        <h1 className="prep-display mt-2">No recurring slips to repair</h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
          Recurring slips show up here after a miss. Keep practicing, and this
          sprint will be ready when a pattern comes back.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/today"
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <span>Back to Today</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <Link
            href="/map"
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
          >
            <span>Knowledge Map</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export function TopicNotFoundState() {
  return (
    <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
      <div className="mx-auto w-full min-w-0 max-w-xl rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)]">
        <h1 className="text-lg font-semibold text-[var(--ink)]">Topic not found</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          That concept ID doesn&rsquo;t exist in the curriculum graph.
        </p>
        <Link
          href="/map"
          className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--accent-text)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          <span>Back to Knowledge Map</span>
        </Link>
      </div>
    </div>
  );
}
