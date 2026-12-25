import {
  classifyMathExpressions,
  classifyMathResiduals,
  mathExpressionVariableNames,
  trySplitMathEquation,
} from "./answerCheck";

export type StepCheckResult =
  | { status: "note" }
  | { status: "equivalent"; message: "Equivalent" }
  | { status: "mismatch"; message: "Check this step" };

const EQUIVALENT: StepCheckResult = { status: "equivalent", message: "Equivalent" };
const MISMATCH: StepCheckResult = { status: "mismatch", message: "Check this step" };
const NOTE: StepCheckResult = { status: "note" };

const KNOWN_WORDS = new Set(["sqrt", "abs", "pi"]);

/** English notes such as "subtract 2x". Known function names stay math. */
function looksLikeProse(raw: string): boolean {
  const words = raw.toLowerCase().match(/[a-z]{3,}/g) ?? [];
  return words.some((word) => !KNOWN_WORDS.has(word));
}

function looksLikeInequalityOrPair(raw: string): boolean {
  return /[<>≤≥,]/.test(raw);
}

function relationResult(relation: "equivalent" | "mismatch" | "unparsed"): StepCheckResult {
  if (relation === "equivalent") return EQUIVALENT;
  if (relation === "mismatch") return MISMATCH;
  return NOTE;
}

/**
 * Compare `curr` with the previous non-empty step.
 * Blank, first, prose, partial, inequality, and ordered-pair lines stay quiet.
 */
export function checkStep(prev: string, curr: string): StepCheckResult {
  if (!prev.trim() || !curr.trim()) return NOTE;
  if (looksLikeProse(prev) || looksLikeProse(curr)) return NOTE;
  if (looksLikeInequalityOrPair(prev) || looksLikeInequalityOrPair(curr)) return NOTE;

  const prevEq = trySplitMathEquation(prev);
  const currEq = trySplitMathEquation(curr);

  if (prevEq && currEq) {
    return relationResult(classifyMathResiduals(prevEq, currEq));
  }

  if (prevEq || currEq) {
    const equation = prevEq ?? currEq;
    const other = prevEq ? curr : prev;
    if (!equation || classifyMathResiduals(equation, equation) === "unparsed") return NOTE;
    if (classifyMathExpressions(other, other) === "unparsed") return NOTE;
    return MISMATCH;
  }

  return relationResult(classifyMathExpressions(prev, curr));
}

function isSingleVariableLetter(raw: string): boolean {
  return /^[A-Za-z]$/.test(raw.trim());
}

/**
 * Pull the constant side off `x = 12` / `5 = x`.
 * Variable equations and bare expressions stay as written.
 */
export function extractAnswerFromStep(step: string): string {
  const trimmed = step.trim();
  const equation = trySplitMathEquation(trimmed);
  if (!equation) return trimmed;
  const [lhs, rhs] = equation;
  const leftVars = mathExpressionVariableNames(lhs);
  const rightVars = mathExpressionVariableNames(rhs);
  if (!leftVars || !rightVars) return trimmed;
  if (isSingleVariableLetter(lhs) && rightVars.length === 0) return rhs.trim();
  if (isSingleVariableLetter(rhs) && leftVars.length === 0) return lhs.trim();
  return trimmed;
}

function texSpanToStepInput(raw: string): string {
  let out = raw
    .trim()
    .replace(/\\left|\\right/g, "")
    .replace(/\\(?:d|t)?frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1)/($2)")
    .replace(/\\(?:d|t)?frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1)/($2)")
    .replace(/\\sqrt\{([^{}]+)\}/g, "sqrt($1)")
    .replace(/\\cdot|\\times/g, "*")
    .replace(/\\div/g, "/")
    .replace(/\\pi(?![a-zA-Z])/g, "pi")
    .replace(/\\,|\\;|\\:|\\!/g, " ")
    .replace(/\^\{([^{}]+)\}/g, (_, exp: string) =>
      /^[a-zA-Z0-9]+$/.test(exp.trim()) ? `^${exp.trim()}` : `^(${exp.trim()})`,
    )
    .replace(/[−–]/g, "-")
    .replace(/\\\$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  // Clean simple numeric/single-var fractions like (3)/(4) -> 3/4
  out = out.replace(/\(([a-zA-Z0-9]+)\)\/\(([a-zA-Z0-9]+)\)/g, "$1/$2");
  return out;
}

/**
 * Pull a clean parseable equation or multi-term expression out of a problem prompt
 * so StepsPad can offer a 1-click "Start from problem" anchor.
 */
export function extractStartingMathFromPrompt(prompt: string | null | undefined): string | null {
  if (!prompt || !prompt.trim()) return null;
  const spans: string[] = [];
  const re = /\$\$([\s\S]*?)\$\$|\$([^$]+)\$/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(prompt)) !== null) {
    const raw = (match[1] ?? match[2] ?? "").trim();
    if (raw) spans.push(raw);
  }
  if (spans.length === 0) return null;

  let exprCandidate: string | null = null;
  for (const span of spans) {
    if (
      /\\(?:int|sum|lim|sin|cos|tan|log|ln|begin|matrix|vec|theta|alpha|beta|infty|pm|leq|geq|neq)/.test(
        span,
      )
    ) {
      continue;
    }
    const candidate = texSpanToStepInput(span);
    if (!candidate || candidate.length > 72) continue;
    if (looksLikeProse(candidate) || looksLikeInequalityOrPair(candidate)) continue;
    if (/[\\{}]/.test(candidate)) continue;

    const eq = trySplitMathEquation(candidate);
    if (eq) {
      if (classifyMathResiduals(eq, eq) === "equivalent") {
        const [lhs, rhs] = eq;
        const simpleAssign =
          (isSingleVariableLetter(lhs) && /^-?\d+(?:\.\d+)?$/.test(rhs.trim())) ||
          (isSingleVariableLetter(rhs) && /^-?\d+(?:\.\d+)?$/.test(lhs.trim()));
        if (!simpleAssign) return candidate;
      }
      continue;
    }

    if (!exprCandidate && /[+\-*/^(]/.test(candidate)) {
      if (classifyMathExpressions(candidate, candidate) === "equivalent") {
        exprCandidate = candidate;
      }
    }
  }

  return exprCandidate;
}
