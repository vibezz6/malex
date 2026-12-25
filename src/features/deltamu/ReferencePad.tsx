"use client";

import { MathText } from "@/features/stem/desk/StemMath";
import { TeachVisual } from "@/features/stem/TeachVisual";
import { FormulaClauses } from "./FormulaClauses";
import { formatChoiceToMath } from "./MathFormat";
import type { KnowledgeNode } from "./types";

/** In-session concept card: idea, formula, diagram, and both worked examples. */
export function ReferencePad({ node }: { node: KnowledgeNode }) {
  return (
    <div
      role="region"
      aria-label="Reference notes"
      tabIndex={0}
      className="min-w-0 max-w-full space-y-3.5 outline-none focus-visible:shadow-[var(--focus-ring)]"
    >
      <div className="min-w-0 max-w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/55 p-3.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--accent-text)]">
          Core Idea
        </p>
        <p className="mt-1.5 min-w-0 max-w-full text-sm leading-relaxed text-[var(--ink)]">
          <MathText text={node.idea} />
        </p>
        {node.tier >= 7 && node.calculusBridge ? (
          <div
            data-testid="reference-calculus-connection"
            className="mt-3 min-w-0 max-w-full overflow-x-auto border-t border-[var(--hairline)] pt-3"
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
              {node.tier >= 9 ? "Calculus connection" : "Looking ahead"}
            </p>
            <p className="mt-1.5 min-w-0 max-w-full text-xs leading-relaxed text-[var(--muted)]">
              <MathText text={node.calculusBridge} />
            </p>
          </div>
        ) : null}
        {node.formula ? (
          <div className="mt-3 min-w-0 max-w-full overflow-x-auto rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2.5 text-center text-sm text-[var(--ink)]">
            <FormulaClauses formula={node.formula} display className="flex min-w-0 flex-wrap items-baseline justify-center gap-x-4 gap-y-1.5 text-sm text-[var(--ink)]" />
          </div>
        ) : null}
        {node.diagram ? (
          <div className="mt-3 min-w-0 max-w-full overflow-x-auto">
            <TeachVisual visual={node.diagram} />
          </div>
        ) : null}
      </div>

      <div className="min-w-0 max-w-full space-y-2.5">
        <h2 className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[var(--muted)]">
          Worked Examples
        </h2>
        {node.workedExamples.map((example, index) => (
          <div
            key={example.title}
            className="min-w-0 max-w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/55 p-3.5"
          >
            <p className="text-xs font-medium text-[var(--muted)]">
              Example {index + 1} · <MathText text={example.title} />
            </p>
            <p className="mt-1.5 min-w-0 max-w-full text-sm font-medium text-[var(--ink)]">
              <MathText text={example.prompt} />
            </p>
            {example.diagram ? (
              <div className="mt-2 min-w-0 max-w-full overflow-x-auto">
                <TeachVisual visual={example.diagram} />
              </div>
            ) : null}
            <ol className="mt-2.5 min-w-0 max-w-full space-y-1.5 border-l-2 border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] pl-3 text-sm leading-relaxed text-[var(--muted)]">
              {example.steps.map((step, stepIndex) => (
                <li key={stepIndex} className="min-w-0 max-w-full overflow-x-auto">
                  <MathText text={step} />
                </li>
              ))}
            </ol>
            <p className="mt-3 min-w-0 max-w-full overflow-x-auto rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ok)_28%,var(--hairline))] bg-[var(--surface)] px-3 py-1.5 font-mono text-xs font-semibold text-[var(--ok)]">
              Answer: <MathText text={formatChoiceToMath(example.answer)} />
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
