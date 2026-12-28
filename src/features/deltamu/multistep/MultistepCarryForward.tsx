"use client";

import { useEffect, useState } from "react";
import { Check, CheckCircle2, ChevronDown } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { getNode } from "../graph";
import { formatChoiceToMath } from "../MathFormat";
import type { GeneratedMultistepTask, MultistepPartDraft } from "../multistepTypes";

export function MultistepHeader({
  task,
  partIndex,
  activeCorrect,
}: {
  task: GeneratedMultistepTask;
  partIndex: 0 | 1 | 2;
  activeCorrect: boolean;
}) {
  const [setupExpanded, setSetupExpanded] = useState(false);

  useEffect(() => {
    setSetupExpanded(false);
  }, [partIndex, task.id]);

  const collapsibleOnLandscape = partIndex > 0;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div className="min-w-0 flex-1">
          <p className="os-kicker text-[var(--muted)]">
            Multi-Step Practice · Unit {task.tier}
          </p>
          <h1 className="atelier-serif mt-0.5 text-lg font-normal tracking-tight text-[var(--ink)] sm:mt-1 sm:text-2xl">
            {task.title}
          </h1>
        </div>

        <nav
          aria-label="Multi-step part progress"
          className="flex shrink-0 items-center gap-1.5"
        >
          {task.parts.map((part, idx) => {
            const done = idx < partIndex || (idx === partIndex && activeCorrect);
            const active = idx === partIndex && !done;
            return (
              <span
                key={part.label}
                data-testid={`multistep-step-${part.label}`}
                data-state={done ? "done" : active ? "active" : "upcoming"}
                className={[
                  "inline-flex h-8 items-center gap-1 rounded-full border px-2.5 font-mono text-xs font-medium transition-colors",
                  done
                    ? "border-[color-mix(in_srgb,var(--ok)_40%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_10%,var(--surface))] text-[var(--ok)]"
                    : active
                      ? "border-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                      : "border-[var(--hairline)] bg-[var(--surface-2)] text-[var(--muted)]",
                ].join(" ")}
              >
                {done ? <Check className="h-3.5 w-3.5" aria-hidden /> : null}
                <span>({part.label})</span>
              </span>
            );
          })}
        </nav>
      </div>

      {/* Connected topic tags (shown on sm+ to preserve mobile 375x812 fold space) */}
      <div className="mt-2.5 hidden flex-wrap gap-1.5 sm:mt-3 sm:flex landscape-compact:mt-1.5">
        {task.synthesizedNodeIds.map((nodeId) => (
          <span
            key={nodeId}
            className="rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--muted)]"
          >
            {getNode(nodeId)?.shortTitle ?? nodeId}
          </span>
        ))}
      </div>

      {/* Shared Scenario Setup (collapses to compact ribbon on Parts b/c under landscape-compact) */}
      <div
        data-testid="multistep-setup"
        data-compact-collapsed={collapsibleOnLandscape && !setupExpanded ? "true" : "false"}
        className="malex-problem-stem mt-3 min-w-0 max-w-full overflow-x-auto rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--shelf)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--ink)] sm:mt-5 sm:px-5 sm:py-4 sm:text-base landscape-compact:mt-2 landscape-compact:px-3.5 landscape-compact:py-2"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="mb-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] sm:mb-1 landscape-compact:mb-0">
            Shared Setup
          </p>
          {collapsibleOnLandscape ? (
            <button
              type="button"
              data-testid="multistep-setup-toggle"
              aria-expanded={setupExpanded}
              onClick={() => setSetupExpanded((open) => !open)}
              className="hidden shrink-0 items-center gap-1 rounded-[var(--radius)] px-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--accent-text)] transition-colors hover:bg-[var(--surface)] landscape-compact:inline-flex landscape-compact:min-h-8 tablet-touch:min-h-11"
            >
              <span>{setupExpanded ? "Hide setup" : "Show setup"}</span>
              <ChevronDown
                className={setupExpanded ? "h-3.5 w-3.5 rotate-180" : "h-3.5 w-3.5"}
                aria-hidden
              />
            </button>
          ) : null}
        </div>
        <div
          className={
            collapsibleOnLandscape && !setupExpanded
              ? "landscape-compact:hidden"
              : "landscape-compact:mt-1"
          }
        >
          <MathText text={task.setup} />
        </div>
      </div>
    </>
  );
}

export function MultistepCarryForward({
  previousParts,
}: {
  previousParts: MultistepPartDraft[];
}) {
  if (previousParts.length === 0) return null;

  return (
    <div
      data-testid="multistep-carry-forward"
      aria-label="Known so far from previous parts"
      className="malex-step-spotlight mt-3.5 overflow-hidden rounded-[var(--radius-lg)] border border-[color-mix(in_srgb,var(--ok)_28%,var(--hairline))] border-l-[3px] border-l-[var(--ok)] bg-[color-mix(in_srgb,var(--ok)_4.5%,var(--surface))] sm:mt-4 landscape-compact:mt-2"
    >
      <div className="flex items-center justify-between border-b border-[color-mix(in_srgb,var(--ok)_18%,var(--hairline))] px-3.5 py-1.5 sm:px-4 sm:py-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ok)]">
          Known so far
        </span>
        <span className="tabular font-mono text-[10px] text-[var(--muted)]">
          {previousParts.length} of 3 solved
        </span>
      </div>
      <ul className="divide-y divide-[color-mix(in_srgb,var(--ok)_14%,var(--hairline))]">
        {previousParts.map((prev) => (
          <li
            key={prev.label}
            className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 text-xs text-[var(--ink)] sm:px-4 sm:py-2.5 landscape-compact:py-1.5"
          >
            <div className="flex min-w-0 flex-1 items-baseline gap-2">
              <span className="inline-flex shrink-0 items-center gap-1 font-mono font-semibold text-[var(--ok)]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                <span>Part ({prev.label})</span>
              </span>
              <span className="min-w-0 flex-1 overflow-x-auto text-[var(--ink)]">
                <MathText text={prev.carryForwardNote} />
              </span>
            </div>
            <span className="shrink-0 rounded-md border border-[color-mix(in_srgb,var(--ok)_30%,var(--hairline))] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ok)]">
              <MathText text={formatChoiceToMath(prev.answer)} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
