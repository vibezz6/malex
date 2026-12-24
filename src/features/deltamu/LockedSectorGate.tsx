"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Compass, Lock } from "lucide-react";
import { getNodeStatus } from "./graph";
import { computeUnlockPath } from "./prereqRescue";
import type { DeltaMuState, KnowledgeNode } from "./types";

interface LockedSectorGateProps {
  node: KnowledgeNode;
  mastery: DeltaMuState["mastery"];
}

/**
 * Route-level guard shown when navigating directly to `/session/[nodeId]`
 * for a lesson whose earlier topics are not yet mastered.
 */
export function LockedSectorGate({ node, mastery }: LockedSectorGateProps) {
  const path = computeUnlockPath(node.id, mastery);
  const nextStep = path.nextActionableNode;

  return (
    <div className="min-h-dvh bg-[var(--bg)] px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto w-full min-w-0 max-w-2xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <Link
            href="/map?view=tree"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] px-2 text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)] sm:min-h-10"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            <span>Course Map</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ochre)]">
            <Lock className="h-3.5 w-3.5" aria-hidden />
            <span>Unit {node.tier} · Locked</span>
          </span>
        </div>

        <section
          role="region"
          aria-label="Locked topic gate"
          className="rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
            Earlier Topics Needed
          </p>
          <h1 className="atelier-serif mt-1.5 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
            {node.title}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
            This topic builds on{" "}
            {path.totalRemainingPrereqs === 1
              ? "1 earlier lesson"
              : `${path.totalRemainingPrereqs} earlier lessons`}
            . Finish the next step below, or take the 3-minute placement check to skip topics you
            already know.
          </p>

          {path.directMissing.length > 0 ? (
            <div className="mt-5 space-y-2.5 border-t border-[var(--hairline)] pt-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
                Finish First
              </p>
              <ul className="space-y-2">
                {path.directMissing.map((prereq) => {
                  const status = getNodeStatus(prereq.id, mastery);
                  const unlocked = status === "available" || status === "learning";
                  return (
                    <li
                      key={prereq.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--ink)]">{prereq.title}</p>
                        <p className="font-mono text-[11px] text-[var(--muted)]">
                          Unit {prereq.tier} ·{" "}
                          {status === "learning"
                            ? "In Progress"
                            : unlocked
                              ? "Ready"
                              : "Locked"}
                        </p>
                      </div>
                      {unlocked ? (
                        <Link
                          href={`/session/${prereq.id}`}
                          className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-[var(--radius)] border border-[var(--accent)]/40 bg-[var(--accent-soft)]/70 px-3.5 text-xs font-semibold text-[var(--accent-text)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] sm:min-h-9"
                        >
                          <span>Start</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                        </Link>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--muted)]">
                          <Lock className="h-3 w-3" aria-hidden />
                          <span>Locked</span>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {path.shortestChain.length > 0 ? (
            <div className="mt-5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/70 p-3.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                Path to Unlock ({path.shortestChain.length}{" "}
                {path.shortestChain.length === 1 ? "step" : "steps"})
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink)]">
                {path.shortestChain.map((step) => step.shortTitle).join(" → ")} →{" "}
                <span className="font-semibold text-[var(--accent-text)]">{node.shortTitle}</span>
              </p>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[var(--hairline)] pt-5">
            {nextStep ? (
              <Link
                href={`/session/${nextStep.id}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                <span>Start {nextStep.shortTitle}</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            ) : null}
            <Link
              href="/diagnostic"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-4 py-2.5 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
            >
              <Compass className="h-4 w-4 text-[var(--accent)]" aria-hidden />
              <span>Take 3-Min Placement</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
