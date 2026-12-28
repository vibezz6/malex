"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Lock } from "lucide-react";
import { prefetchStudyTopic } from "../adaptivePrefetch";
import type { ClinicCatalogItem } from "../clinicTypes";
import type { KnowledgeNode } from "../types";

export function ClinicNotFoundView() {
  return (
    <div className="atelier-canvas min-h-dvh px-4 py-8 sm:py-12">
      <div className="atelier-hero-sheet mx-auto w-full min-w-0 max-w-xl p-5 sm:p-8">
        <h1 className="atelier-serif text-xl font-normal text-[var(--ink)]">
          Exercise not found
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          That link does not match an available Spot the Mistake exercise.
        </p>
        <Link
          href="/session/clinic"
          className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--accent-text)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          <span>Browse Spot the Mistake</span>
        </Link>
      </div>
    </div>
  );
}

export function ClinicLockedGate({
  meta,
  node,
}: {
  meta: ClinicCatalogItem;
  node: KnowledgeNode | undefined;
}) {
  return (
    <div className="atelier-canvas min-h-dvh px-4 py-8 sm:py-12">
      <section
        data-testid="clinic-locked-gate"
        className="atelier-hero-sheet malex-card-enter mx-auto w-full min-w-0 max-w-xl border-t-2 border-t-[color-mix(in_srgb,var(--ochre)_55%,var(--hairline))] p-5 sm:p-8"
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
          <Lock className="h-3.5 w-3.5" aria-hidden />
          <span>Unit {meta.tier} · Spot the Mistake · Locked</span>
        </div>
        <h1 className="atelier-serif mt-3 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
          {meta.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          Start <span className="font-medium text-[var(--ink)]">{node?.title ?? meta.nodeId}</span> first so you have the right foundation for this exercise.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href={`/session/${encodeURIComponent(meta.nodeId)}`}
            onPointerEnter={() => prefetchStudyTopic(meta.nodeId, { includeLab: true })}
            onFocus={() => prefetchStudyTopic(meta.nodeId, { includeLab: true })}
            className="atelier-press inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <span>View {node?.shortTitle ?? meta.nodeId}</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <Link
            href="/session/clinic"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            <span>All Exercises</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
