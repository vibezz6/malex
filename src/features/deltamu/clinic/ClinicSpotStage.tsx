"use client";

import { AlertTriangle, Check, ChevronDown } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import type { GeneratedClinicProblem } from "../clinicTypes";

export function ClinicHeader({
  problem,
  stage,
  repairedCorrect,
}: {
  problem: GeneratedClinicProblem;
  stage: "spot" | "repair";
  repairedCorrect: boolean;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div className="min-w-0 flex-1">
          <p className="os-kicker text-[var(--muted)]">
            Spot the Mistake · Unit {problem.tier} · {problem.flawTag}
          </p>
          <h1 className="atelier-serif mt-0.5 text-lg font-normal tracking-tight text-[var(--ink)] sm:mt-1 sm:text-2xl">
            {problem.title}
          </h1>
        </div>
        <nav aria-label="Exercise steps" className="flex shrink-0 items-center gap-1.5">
          <span
            data-testid="clinic-stage-spot"
            data-state={stage === "repair" ? "done" : "active"}
            className={[
              "inline-flex h-8 items-center gap-1 rounded-full border px-2.5 font-mono text-xs font-medium",
              stage === "repair"
                ? "border-[color-mix(in_srgb,var(--ok)_40%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_10%,var(--surface))] text-[var(--ok)]"
                : "border-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))] bg-[var(--accent-soft)] text-[var(--accent-text)]",
            ].join(" ")}
          >
            {stage === "repair" ? <Check className="h-3.5 w-3.5" aria-hidden /> : null}
            <span>1. Spot</span>
          </span>
          <span
            data-testid="clinic-stage-repair"
            data-state={repairedCorrect ? "done" : stage === "repair" ? "active" : "upcoming"}
            className={[
              "inline-flex h-8 items-center gap-1 rounded-full border px-2.5 font-mono text-xs font-medium",
              repairedCorrect
                ? "border-[color-mix(in_srgb,var(--ok)_40%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_10%,var(--surface))] text-[var(--ok)]"
                : stage === "repair"
                  ? "border-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                  : "border-[var(--hairline)] bg-[var(--surface-2)] text-[var(--muted)]",
            ].join(" ")}
          >
            {repairedCorrect ? <Check className="h-3.5 w-3.5" aria-hidden /> : null}
            <span>2. Repair</span>
          </span>
        </nav>
      </div>

      {/* Problem Statement */}
      <div
        data-testid="clinic-problem-statement"
        className="malex-problem-stem mt-3 min-w-0 max-w-full overflow-x-auto rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--shelf)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--ink)] sm:mt-5 sm:px-5 sm:py-4 sm:text-base"
      >
        <p className="mb-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] sm:mb-1">
          Problem
        </p>
        <MathText text={problem.problemStatement} />
      </div>
    </>
  );
}

export function ClinicSpotStage({
  problem,
  stage,
  wrongLines,
  spotNote,
  onSelectLine,
}: {
  problem: GeneratedClinicProblem;
  stage: "spot" | "repair";
  wrongLines: number[];
  spotNote: string | null;
  onSelectLine: (lineNumber: 1 | 2 | 3) => void;
}) {
  return (
    <div className="mt-3.5 sm:mt-5">
      {stage === "spot" ? (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--accent-text)]">
              Step 1 of 2 · Tap the line with the mistake
            </p>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
              Student&rsquo;s work
            </span>
          </div>
          <div
            data-testid="clinic-notebook-sheet"
            className="mt-2.5 divide-y divide-[var(--hairline)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--shelf)] sm:mt-3"
          >
            {problem.studentLines.map((line) => {
              const wasWrongGuess = wrongLines.includes(line.lineNumber);
              return (
                <button
                  key={line.lineNumber}
                  type="button"
                  data-testid={`clinic-line-${line.lineNumber}`}
                  disabled={wasWrongGuess}
                  onClick={() => onSelectLine(line.lineNumber)}
                  className={[
                    "atelier-press group flex min-h-14 w-full items-stretch text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--focus-color)] sm:min-h-16",
                    wasWrongGuess
                      ? "cursor-default bg-[var(--surface-2)]/45 text-[var(--muted)] opacity-75"
                      : "bg-[var(--surface)]/85 text-[var(--ink)] hover:bg-[color-mix(in_srgb,var(--ochre)_8%,var(--surface))]",
                  ].join(" ")}
                >
                  <span
                    className={[
                      "flex w-11 shrink-0 items-center justify-center border-r font-mono text-xs font-medium transition-colors sm:w-14",
                      wasWrongGuess
                        ? "border-[var(--hairline)] text-[var(--ok)]"
                        : "border-[color-mix(in_srgb,var(--ochre)_28%,var(--hairline))] text-[var(--muted)] group-hover:border-[var(--ochre)] group-hover:text-[var(--ochre)]",
                    ].join(" ")}
                  >
                    0{line.lineNumber}
                  </span>
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-5 sm:py-3">
                    <div className="min-w-0 flex-1">
                      <span className="sr-only">{line.label}: </span>
                      <div className="malex-problem-stem overflow-x-auto text-sm leading-relaxed sm:text-[15px]">
                        <MathText text={line.math} />
                      </div>
                    </div>
                    <span
                      className={[
                        "shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors",
                        wasWrongGuess
                          ? "border-[color-mix(in_srgb,var(--ok)_30%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_8%,var(--surface))] text-[var(--ok)]"
                          : "border-[var(--hairline)] bg-[var(--surface)] text-[var(--muted)] group-hover:border-[color-mix(in_srgb,var(--ochre)_45%,var(--hairline))] group-hover:text-[var(--ochre)]",
                      ].join(" ")}
                    >
                      {wasWrongGuess ? "Valid ✓" : "Mark flaw"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div className="space-y-2">
          {problem.studentLines
            .filter((line) => line.lineNumber === problem.flawedLine)
            .map((line) => (
              <div
                key={line.lineNumber}
                data-testid={`clinic-line-${line.lineNumber}`}
                data-flawed="true"
                className="flex items-start justify-between gap-3 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ochre)_42%,var(--hairline))] border-l-[3px] border-l-[var(--ochre)] bg-[color-mix(in_srgb,var(--ochre)_7%,var(--surface))] px-3.5 py-2.5 sm:px-4 sm:py-3"
              >
                <div className="min-w-0 flex-1">
                  <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ochre)]">
                    {line.label} · Mistake Spotted
                  </span>
                  <div className="malex-problem-stem mt-0.5 overflow-x-auto text-sm leading-relaxed text-[var(--ink)] sm:text-base">
                    <MathText text={line.math} />
                  </div>
                </div>
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ochre)]" aria-hidden />
              </div>
            ))}
          <details
            data-testid="clinic-other-lines-disclosure"
            className="group rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/40"
          >
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)] hover:text-[var(--ink)] sm:min-h-10 [&::-webkit-details-marker]:hidden">
              <span>Show other student lines</span>
              <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="space-y-1.5 border-t border-[var(--hairline)] p-2.5">
              {problem.studentLines
                .filter((line) => line.lineNumber !== problem.flawedLine)
                .map((line) => (
                  <div
                    key={line.lineNumber}
                    data-testid={`clinic-line-${line.lineNumber}`}
                    data-flawed="false"
                    className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--muted)]"
                  >
                    <span className="block font-mono text-[10px] uppercase tracking-[0.1em]">
                      {line.label} · Valid
                    </span>
                    <div className="malex-problem-stem mt-0.5 overflow-x-auto text-sm">
                      <MathText text={line.math} />
                    </div>
                  </div>
                ))}
            </div>
          </details>
        </div>
      )}

      {spotNote && stage === "spot" ? (
        <p
          data-testid="clinic-spot-note"
          role="status"
          aria-live="polite"
          className="mt-3 rounded-[var(--radius)] border border-[var(--hairline)] border-l-[3px] border-l-[var(--ochre)] bg-[var(--shelf)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink)]"
        >
          {spotNote}
        </p>
      ) : null}
    </div>
  );
}
