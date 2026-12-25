"use client";

import { MathText } from "@/features/stem/desk/StemMath";

function isFormulaSpace(char: string): boolean {
  return char === " " || char === "\t" || char === "\n" || char === "\r" || char === "\f";
}

function stripOuterDelimiters(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length > 4 && trimmed.startsWith("$$") && trimmed.endsWith("$$")) {
    return trimmed.slice(2, -2).trim();
  }
  if (
    trimmed.length > 2 &&
    trimmed.startsWith("$") &&
    trimmed.endsWith("$") &&
    !trimmed.slice(1, -1).includes("$")
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

const POST_COMMA_MACROS = ["\\qquad", "\\quad", "\\;", "\\:", "\\,", "\\ "];

/**
 * Split multi-identity LaTeX formulas on top-level commas (outside `{...}`, `(...)`,
 * `[...]`, `\langle...\rangle`, and `\begin{...}...\end{...}` environments) so each
 * equation clause wraps atomically without ever fracturing mid-equation.
 */
export function splitFormulaClauses(rawFormula: string): string[] {
  const formula = stripOuterDelimiters(rawFormula);
  if (!formula) return [];

  const clauses: string[] = [];
  let brace = 0;
  let paren = 0;
  let bracket = 0;
  let angle = 0;
  let envDepth = 0;
  let start = 0;

  for (let i = 0; i < formula.length; i += 1) {
    const char = formula[i];
    if (char === "\\") {
      if (formula.startsWith("\\langle", i)) {
        angle += 1;
        i += 6;
        continue;
      }
      if (formula.startsWith("\\rangle", i)) {
        if (angle > 0) angle -= 1;
        i += 6;
        continue;
      }
      if (formula.startsWith("\\begin{", i)) {
        envDepth += 1;
        i += 6;
        continue;
      }
      if (formula.startsWith("\\end{", i)) {
        if (envDepth > 0) envDepth -= 1;
        i += 4;
        continue;
      }
      i += 1;
      continue;
    }

    if (char === "{") {
      brace += 1;
      continue;
    }
    if (char === "}") {
      if (brace > 0) brace -= 1;
      continue;
    }
    if (char === "(") {
      paren += 1;
      continue;
    }
    if (char === ")") {
      if (paren > 0) paren -= 1;
      continue;
    }
    if (char === "[") {
      bracket += 1;
      continue;
    }
    if (char === "]") {
      if (bracket > 0) bracket -= 1;
      continue;
    }

    if (
      char !== "," ||
      brace !== 0 ||
      paren !== 0 ||
      bracket !== 0 ||
      angle !== 0 ||
      envDepth !== 0
    ) {
      continue;
    }

    let end = i + 1;
    let advanced = true;
    while (advanced && end < formula.length) {
      advanced = false;
      while (end < formula.length && isFormulaSpace(formula[end]!)) {
        end += 1;
        advanced = true;
      }
      for (const macro of POST_COMMA_MACROS) {
        if (formula.startsWith(macro, end)) {
          end += macro.length;
          advanced = true;
          break;
        }
      }
    }

    const clause = formula.slice(start, i).trim();
    if (clause.length > 0) clauses.push(clause);
    start = end;
    i = end - 1;
  }

  const tail = formula.slice(start).trim();
  if (tail.length > 0) clauses.push(tail);
  return clauses.length > 0 ? clauses : [formula];
}

export function FormulaClauses({
  formula,
  className = "flex min-w-0 flex-wrap items-baseline justify-center gap-x-5 gap-y-2 text-[var(--ink)]",
  display = false,
}: {
  formula: string;
  className?: string;
  /** Render a single-clause formula in KaTeX display mode for full-size fractions/integrals. */
  display?: boolean;
}) {
  const clauses = splitFormulaClauses(formula);
  if (clauses.length === 0) return null;

  if (display && clauses.length === 1) {
    return (
      <div className={className}>
        <MathText text={`$$${clauses[0]}$$`} clip={false} />
      </div>
    );
  }

  return (
    <div className={className} data-testid="formula-clauses">
      {clauses.map((clause, index) => (
        <span
          key={`${index}-${clause}`}
          className="inline-block whitespace-nowrap py-0.5"
        >
          <MathText text={`$${clause}$`} clip={false} />
        </span>
      ))}
    </div>
  );
}
