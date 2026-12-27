"use client";

import { useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { LessonDiagram } from "./LessonDiagram";
import { formatChoiceToMath } from "./MathFormat";
import type { WorkedExample } from "./types";

const primaryControlClass =
  "atelier-press inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_38%,var(--hairline))] bg-[var(--accent-soft)] px-3.5 text-xs font-semibold text-[var(--accent-text)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-10 tablet-touch:min-h-11";

const secondaryControlClass =
  "atelier-press inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-10 tablet-touch:min-h-11";

/** Worked example that can be read in full or revealed one tactile step at a time. */
export function WorkedExampleCard({
  example,
  kicker,
  initialView = "all",
}: {
  example: WorkedExample;
  kicker: string;
  initialView?: "all" | "step";
}) {
  const [view, setView] = useState<"all" | "step">(initialView);
  const [shown, setShown] = useState(1);
  const modeToggleRef = useRef<HTMLButtonElement | null>(null);
  const steps = view === "all" ? example.steps : example.steps.slice(0, shown);
  const answerVisible = view === "all" || shown > example.steps.length;
  const totalSteps = example.steps.length;
  const activeStepIndex = view === "step" && !answerVisible ? steps.length - 1 : -1;

  return (
    <div className="min-w-0 max-w-full rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--shelf)] p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-xs font-medium text-[var(--muted)]">
          <MathText text={kicker} />
        </p>
        {totalSteps > 1 ? (
          <span className="tabular font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
            {view === "all" || answerVisible
              ? `${totalSteps} steps`
              : `Step ${Math.min(shown, totalSteps)} of ${totalSteps}`}
          </span>
        ) : null}
      </div>

      <p className="mt-2 min-w-0 max-w-full overflow-x-auto text-base font-medium leading-snug text-[var(--ink)] sm:text-[1.0625rem]">
        <MathText text={example.prompt} />
      </p>

      {example.diagram ? <LessonDiagram diagram={example.diagram} /> : null}

      <ol
        aria-live={view === "step" ? "polite" : undefined}
        className="mt-4 min-w-0 max-w-full space-y-2 text-sm leading-relaxed"
      >
        {steps.map((step, index) => {
          const isSpotlight = index === activeStepIndex;
          return (
            <li
              key={index}
              data-step-active={isSpotlight ? "true" : undefined}
              className={
                isSpotlight
                  ? "malex-step-spotlight flex min-w-0 max-w-full overflow-x-auto items-start gap-2.5 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_32%,var(--hairline))] bg-[var(--surface)] px-3 py-2.5 text-[var(--ink)] shadow-[var(--sheet-shadow)]"
                  : "flex min-w-0 max-w-full overflow-x-auto items-start gap-2.5 rounded-[var(--radius)] px-3 py-1.5 text-[var(--muted)]"
              }
            >
              <span
                className={
                  isSpotlight
                    ? "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] font-mono text-[10px] font-semibold text-[var(--accent-text)]"
                    : "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--surface)] font-mono text-[10px] font-medium text-[var(--muted)]"
                }
              >
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 overflow-x-auto">
                <MathText text={step} />
              </span>
            </li>
          );
        })}
      </ol>

      {answerVisible ? (
        <p
          role={view === "step" ? "status" : undefined}
          aria-live={view === "step" ? "polite" : undefined}
          className="malex-step-spotlight mt-3.5 flex min-w-0 max-w-full items-center gap-2 overflow-x-auto rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ok)_32%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_6%,var(--surface))] px-3.5 py-2.5 font-mono text-xs font-semibold text-[var(--ok)]"
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
          Answer: <MathText text={formatChoiceToMath(example.answer)} />
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {view === "step" && shown < example.steps.length ? (
          <button
            type="button"
            onClick={() => setShown((current) => current + 1)}
            className={primaryControlClass}
          >
            Reveal next step
          </button>
        ) : null}
        {view === "step" && shown === example.steps.length ? (
          <button
            type="button"
            onClick={() => {
              setShown(example.steps.length + 1);
              requestAnimationFrame(() => modeToggleRef.current?.focus({ preventScroll: true }));
            }}
            className={primaryControlClass}
          >
            Reveal answer
          </button>
        ) : null}
        {view === "all" ? (
          <button
            ref={modeToggleRef}
            type="button"
            aria-pressed={false}
            onClick={() => {
              setShown(1);
              setView("step");
            }}
            className={secondaryControlClass}
          >
            Step through
          </button>
        ) : (
          <button
            ref={modeToggleRef}
            type="button"
            aria-pressed={true}
            onClick={() => setView("all")}
            className={secondaryControlClass}
          >
            Show all steps
          </button>
        )}
      </div>
    </div>
  );
}
