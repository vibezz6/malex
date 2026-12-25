import { checkMathAnswer } from "./answerCheck";
import { generateProblem } from "./generators";
import { getNode } from "./graph";
import type { FormatConstraint, GeneratedProblem, MathDomain, MistakePattern } from "./types";

export interface MistakeDiagnosis {
  patternId: string;
  diagnosis: string;
}

/**
 * Match a wrong answer to a known slip on this problem.
 * Returns null when the answer is correct, or when it is not a known pattern.
 */
export function diagnoseMistake(
  problem: Pick<
    GeneratedProblem,
    "answer" | "acceptableAnswers" | "formatConstraint" | "mistakePatterns"
  >,
  userAnswer: string,
): MistakeDiagnosis | null {
  const trimmed = userAnswer.trim();
  if (!trimmed) return null;
  if (
    checkMathAnswer(
      trimmed,
      problem.answer,
      problem.acceptableAnswers,
      problem.formatConstraint,
    )
  ) {
    return null;
  }

  const patterns: MistakePattern[] = problem.mistakePatterns ?? [];
  for (const pattern of patterns) {
    if (
      checkMathAnswer(
        pattern.answer,
        problem.answer,
        problem.acceptableAnswers,
        problem.formatConstraint,
      )
    ) {
      continue;
    }
    if (checkMathAnswer(trimmed, pattern.answer)) {
      return { patternId: pattern.id, diagnosis: pattern.diagnosis };
    }
  }
  return null;
}

const FORMAT_MISMATCH_DIAGNOSIS: Record<FormatConstraint, string> = {
  "simplified-fraction":
    "Your value is equivalent, but the fraction isn't reduced to lowest terms yet. Divide numerator and denominator by their greatest common factor.",
  decimal:
    "Your value is equivalent, but write the answer as a decimal rather than a fraction.",
  "place-sum":
    "Your total is right, but write it out as an expanded sum of each digit's place value.",
  "canceled-quotient":
    "Your expression is equivalent, but cancel common factors completely so no fraction bar remains.",
  "factored-product":
    "Your expression is equivalent, but write it as a factored product.",
  "expanded-polynomial":
    "Your expression is equivalent, but multiply everything out into expanded form.",
  "standard-complex":
    "Your value is equivalent, but combine real and imaginary parts into standard $a + bi$ form.",
  "simplified-radical":
    "Your value is equivalent, but pull any perfect-square factor out from under the radical.",
  "exact-trig":
    "Your value is equivalent, but give the exact reduced fraction or radical rather than a decimal.",
  "exact-radian":
    "Your value is equivalent, but give the exact angle in radians using $\\pi$.",
  "evaluated-exponent":
    "Your expression is equivalent, but simplify it down to a single evaluated number or power.",
  "evaluated-integer":
    "Your expression has the right value — simplify it all the way down to a single final number.",
  "evaluated-decimal":
    "Your expression has the right value — evaluate it down to a single decimal or whole number.",
};

const NODE_FALLBACK_DIAGNOSIS: Record<string, string> = {
  "place-value":
    "Check each digit's column from right to left (ones, tens, hundreds, thousands) and compare with Step 1 below.",
  "multi-digit-ops":
    "Check each column from right to left for carries, borrows, or partial-product alignment, then compare with Step 1 below.",
  "integers-negatives":
    "Check the direction on the number line and the sign rules for combining or multiplying negatives, then compare with Step 1 below.",
  "order-of-ops":
    "Check the order of operations (grouping, exponents, multiplication/division left to right, then addition/subtraction) in Step 1 below.",
  "factors-multiples":
    "Check whether the question asks for a factor (divides evenly into) or a multiple, then compare with Step 1 below.",
};

const DOMAIN_FALLBACK_DIAGNOSIS: Record<MathDomain, string> = {
  foundations:
    "Walk through the arithmetic step by step below and check place values, carries, and signs.",
  "fractions-decimals":
    "Check common denominators, decimal place alignment, or fraction simplification in Step 1 below.",
  "ratios-percents":
    "Check the part-to-whole setup, unit rate, or percent-to-decimal conversion in Step 1 below.",
  "pre-algebra":
    "Walk through the steps below and check each balance move, sign, or inverse operation.",
  "linear-algebra":
    "Walk through the steps below and check each balance move, sign, or inverse operation.",
  "geometry-data":
    "Check which formula matches the figure (perimeter vs. area, radius vs. diameter, or angle sum) and compare with Step 1 below.",
  "algebra-2":
    "Check how terms were factored, expanded, or simplified using exponent, radical, or log rules in Step 1 below.",
  "trig-precalc":
    "Check the quadrant sign, angle measure (radians vs. degrees), or identity setup in Step 1 below.",
  calculus:
    "Check the limit, derivative, or integral rule—including any chain-rule factor or bounds—in Step 1 below.",
  "matrices-linear-algebra":
    "Check the row-by-column pairing, signs, and matrix dimensions step by step below.",
};

function parseSimpleNumber(raw: string): number | null {
  const cleaned = raw.trim().replace(/[−–]/g, "-").replace(/,/g, "").replace(/\s+/g, "");
  if (/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(cleaned)) {
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  const frac = cleaned.match(/^([+-]?\d+(?:\.\d+)?)\/([+-]?\d+(?:\.\d+)?)$/);
  if (frac) {
    const num = Number(frac[1]);
    const den = Number(frac[2]);
    if (Number.isFinite(num) && Number.isFinite(den) && den !== 0) return num / den;
  }
  return null;
}

function isPowerOfTenShift(userNum: number, ansNum: number): boolean {
  if (userNum === 0 || ansNum === 0) return false;
  if (Math.sign(userNum) !== Math.sign(ansNum)) return false;
  const ratio = Math.abs(userNum / ansNum);
  for (const factor of [10, 100, 1000, 0.1, 0.01, 0.001]) {
    if (Math.abs(ratio - factor) / factor < 1e-6) return true;
  }
  return false;
}

/**
 * Returns calm format guidance when the learner's value is mathematically equivalent
 * to the right answer, does not match a specific misconception pattern, and only missed
 * the requested format constraint (e.g. unsimplified fraction `4/8` instead of `1/2`).
 */
export function detectFormatOnlyMismatch(
  problem: Pick<
    GeneratedProblem,
    "answer" | "acceptableAnswers" | "formatConstraint" | "mistakePatterns"
  >,
  userAnswer: string,
): string | null {
  const trimmed = userAnswer.trim();
  if (!trimmed || !problem.formatConstraint) return null;
  if (diagnoseMistake(problem, trimmed)) return null;
  if (
    checkMathAnswer(trimmed, problem.answer, problem.acceptableAnswers, problem.formatConstraint)
  ) {
    return null;
  }
  if (checkMathAnswer(trimmed, problem.answer, problem.acceptableAnswers)) {
    return FORMAT_MISMATCH_DIAGNOSIS[problem.formatConstraint];
  }
  return null;
}

/**
 * Rich, topic-accurate wrong-answer diagnosis:
 * 1. Specific mistake pattern match (when present)
 * 2. Mathematically equivalent answer that only missed a required format constraint
 * 3. Opposite-sign slip or factor-of-10 place-value shift
 * 4. Node- and domain-accurate calm guidance (never generic algebra copy on non-algebra misses)
 */
export function diagnoseMistakeOrFallback(
  problem: Pick<
    GeneratedProblem,
    "nodeId" | "answer" | "acceptableAnswers" | "formatConstraint" | "mistakePatterns"
  >,
  userAnswer: string,
): string {
  const specific = diagnoseMistake(problem, userAnswer);
  if (specific) return specific.diagnosis;

  const formatOnly = detectFormatOnlyMismatch(problem, userAnswer);
  if (formatOnly) return formatOnly;

  const trimmed = userAnswer.trim();
  if (trimmed) {

    const userNum = parseSimpleNumber(trimmed);
    const ansNum = parseSimpleNumber(problem.answer);
    if (userNum !== null && ansNum !== null) {
      if (userNum !== 0 && ansNum !== 0 && Math.abs(userNum + ansNum) < 1e-6) {
        return "Your magnitude matches, but the sign is flipped. Check whether the result should be positive or negative.";
      }
      if (isPowerOfTenShift(userNum, ansNum)) {
        return "Your digits match, but the place value is off by a factor of 10. Check which column or decimal place each digit sits in.";
      }
    }
  }

  const nodeFallback = NODE_FALLBACK_DIAGNOSIS[problem.nodeId];
  if (nodeFallback) return nodeFallback;

  const node = getNode(problem.nodeId);
  if (node) return DOMAIN_FALLBACK_DIAGNOSIS[node.domain];

  return "Compare your work line by line with Step 1 below to spot where the calculation diverged.";
}

/**
 * A new problem of the same node and, when tagged, the same pattern.
 * Numbers and prompt change so the learner can lock the fix in.
 */
export function generateFreshTwin(
  problem: GeneratedProblem,
  seed: number,
): GeneratedProblem {
  const base = seed >>> 0;
  let differentPrompt: GeneratedProblem | null = null;

  for (let i = 1; i <= 80; i++) {
    const next = generateProblem(
      problem.nodeId,
      (base + i * 7919) >>> 0,
      problem.difficulty,
      problem.patternId,
    );
    if (next.prompt === problem.prompt) continue;
    if (!problem.patternId || next.patternId === problem.patternId) return next;
    if (!differentPrompt) differentPrompt = next;
  }

  return (
    differentPrompt ??
    generateProblem(
      problem.nodeId,
      (base + 104729) >>> 0,
      problem.difficulty,
      problem.patternId,
    )
  );
}
