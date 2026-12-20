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
 * for a lesson whose prerequisites are not yet mastered.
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
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius)] px-2 text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            <span>Knowledge Map</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ochre)]">
            <Lock className="h-3.5 w-3.5" aria-hidden />
            <span>Locked Sector · Tier {node.tier}</span>
          </span>
        </div>

        <section
          role="region"
          aria-label="Locked sector gate"
          className="rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
            Prerequisites Required
          </p>
          <h1 className="atelier-serif mt-1.5 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
            {node.title}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
            This topic builds directly on{" "}
            {path.totalRemainingPrereqs === 1
              ? "1 unmastered foundation"
              : `${path.totalRemainingPrereqs} unmastered foundations`}
            . Master the prerequisites along your frontier path below, or place past them cleanly
            with the adaptive diagnostic.
          </p>

          {path.directMissing.length > 0 ? (
            <div className="mt-5 space-y-2.5 border-t border-[var(--hairline)] pt-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
                Direct Missing Prerequisites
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
                          Tier {prereq.tier} ·{" "}
                          {status === "learning"
                            ? "In Progress"
                            : unlocked
                              ? "Ready on Frontier"
                              : "Locked Upstream"}
                        </p>
                      </div>
                      {unlocked ? (
                        <Link
                          href={`/session/${prereq.id}`}
                          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-[var(--radius)] border border-[var(--accent)]/40 bg-[var(--accent-soft)]/70 px-3 text-xs font-semibold text-[var(--accent-text)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                        >
                          <span>Start</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                        </Link>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--muted)]">
                          <Lock className="h-3 w-3" aria-hidden />
                          <span>Upstream</span>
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
                Shortest Unlock Path ({path.shortestChain.length}{" "}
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
              <span>Test Out via Diagnostic</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
