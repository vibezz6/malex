"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Lock } from "lucide-react";
import { prefetchStudyTopic } from "../adaptivePrefetch";
import { getNode } from "../graph";
import type { MultistepCatalogItem } from "../multistepTypes";

export function MultistepEmptyView() {
  return (
    <div className="atelier-canvas min-h-dvh px-4 py-8 sm:py-12">
      <div className="atelier-hero-sheet malex-card-enter mx-auto w-full min-w-0 max-w-xl border-t-2 border-t-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))] p-5 sm:p-8">
        <p className="os-kicker text-[var(--muted)]">Multi-Step Practice</p>
        <h1 className="atelier-serif mt-2 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
          Unlocks as you master topics
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
          Multi-step problems connect three mastered skills into one Part (a) → Part (b) → Part (c) problem. Finish your current lessons to unlock your first one.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/today"
            className="atelier-press inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <span>Back to Today</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <Link
            href="/map?view=tree"
            className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
          >
            Course Map
          </Link>
        </div>
      </div>
    </div>
  );
}

export function MultistepLoadingView() {
  return (
    <div className="atelier-canvas min-h-dvh px-4 py-8 sm:py-12">
      <div
        role="status"
        aria-live="polite"
        data-testid="multistep-loading"
        className="atelier-hero-sheet mx-auto flex min-h-[300px] w-full min-w-0 max-w-[660px] flex-col justify-between border-t-2 border-t-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))] p-5 sm:p-8"
      >
        <div className="space-y-3">
          <div className="h-3.5 w-32 rounded bg-[var(--surface-2)]" />
          <div className="h-7 w-2/3 rounded bg-[var(--surface-2)]" />
          <div className="h-4 w-5/6 rounded bg-[var(--surface-2)]" />
        </div>
        <p className="font-mono text-[11px] text-[var(--muted)]">Preparing multi-step problem…</p>
      </div>
    </div>
  );
}

export function MultistepNotFoundView() {
  return (
    <div className="atelier-canvas min-h-dvh px-4 py-8 sm:py-12">
      <div className="atelier-hero-sheet mx-auto w-full min-w-0 max-w-xl p-5 sm:p-8">
        <h1 className="atelier-serif text-xl font-normal text-[var(--ink)]">
          Multi-step problem not found
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          That link does not match an available Multi-Step problem.
        </p>
        <Link
          href="/today"
          className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--accent-text)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          <span>Back to Today</span>
        </Link>
      </div>
    </div>
  );
}

export function MultistepLockedGate({
  catalogItem,
  missingPrereqs,
}: {
  catalogItem: MultistepCatalogItem;
  missingPrereqs: string[];
}) {
  return (
    <div className="atelier-canvas min-h-dvh px-4 py-8 sm:py-12">
      <section
        data-testid="multistep-locked-gate"
        className="atelier-hero-sheet malex-card-enter mx-auto w-full min-w-0 max-w-xl border-t-2 border-t-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))] p-5 sm:p-8"
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
          <Lock className="h-3.5 w-3.5" aria-hidden />
          <span>Unit {catalogItem.tier} · Multi-Step · Locked</span>
        </div>
        <h1 className="atelier-serif mt-3 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
          {catalogItem.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          Master these prerequisite topics first so every step in the Part (a) → Part (b) → Part (c) chain rests on solid ground:
        </p>
        <ul className="mt-4 space-y-2">
          {missingPrereqs.map((nodeId) => {
            const prereqNode = getNode(nodeId);
            return (
              <li
                key={nodeId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-2.5"
              >
                <span className="min-w-0 text-sm font-medium text-[var(--ink)]">
                  {prereqNode?.title ?? nodeId}
                </span>
                <Link
                  href={`/session/${encodeURIComponent(nodeId)}`}
                  onPointerEnter={() => prefetchStudyTopic(nodeId, { includeLab: true })}
                  onFocus={() => prefetchStudyTopic(nodeId, { includeLab: true })}
                  className="atelier-press inline-flex min-h-11 items-center gap-1 rounded-[var(--radius)] bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] sm:min-h-9"
                >
                  <span>Study topic</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-6">
          <Link
            href="/today"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            <span>Back to Today</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
