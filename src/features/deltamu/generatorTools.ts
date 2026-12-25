import type { CoordinateSpec } from "@/features/stem/sampleLessons";
import { checkMathAnswer } from "./answerCheck";
import type { CalcExpansionTools } from "./calcExpansionGenerators";
import type { DifficultyLevel } from "./difficulty";
import type { GeneratedProblem, MistakePattern } from "./types";

export type GeneratorFn = (rng: () => number, difficulty?: DifficultyLevel) => ProblemDraft;

/** Seedable Mulberry32 PRNG for deterministic unit tests + fresh live problems. */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)]!;
}

export function shuffle<T>(rng: () => number, items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

export function formatFrac(num: number, den: number): string {
  if (den === 0) return "0";
  const sign = num * den < 0 ? -1 : 1;
  const g = gcd(num, den);
  const n = Math.abs(num) / g;
  const d = Math.abs(den) / g;
  if (d === 1) return String(sign * n);
  return `${sign < 0 ? "-" : ""}${n}/${d}`;
}

function linearTerm(coeff: number): string {
  if (coeff === 0) return "";
  if (coeff === 1) return "x";
  if (coeff === -1) return "-x";
  return `${coeff}x`;
}

export function formatLinear(coeff: number, constant: number): string {
  if (coeff === 0) return String(constant);
  const term = linearTerm(coeff);
  if (constant === 0) return term;
  return `${term} ${constant > 0 ? "+" : "-"} ${Math.abs(constant)}`;
}

/** Integer quotient when it divides evenly, otherwise a simplified fraction. */
export function formatQuotient(num: number, den: number): string {
  if (den === 0) throw new RangeError("Division by zero in formatQuotient");
  if (num === 0) return "0";
  if (num % den === 0) return String(num / den);
  return formatFrac(num, den);
}

export type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

/** Tag a problem with its pattern and drop slips that are actually correct. */
export function attachMentor(
  patternId: string,
  draft: ProblemDraft,
  mistakes: MistakePattern[],
): ProblemDraft {
  const kept: MistakePattern[] = [];
  for (const mistake of mistakes) {
    if (!mistake.answer.trim()) continue;
    if (checkMathAnswer(mistake.answer, draft.answer, draft.acceptableAnswers, draft.formatConstraint)) continue;
    if (kept.some((existing) => checkMathAnswer(mistake.answer, existing.answer))) continue;
    kept.push(mistake);
  }
  return {
    ...draft,
    patternId,
    ...(kept.length > 0 ? { mistakePatterns: kept } : {}),
  };
}

export function makeChoices(rng: () => number, answer: string, distractors: string[]): string[] {
  const seen = new Set<string>([answer]);
  const pool: string[] = [answer];
  for (const d of distractors) {
    if (!seen.has(d) && d.trim().length > 0) {
      seen.add(d);
      pool.push(d);
    }
    if (pool.length === 4) break;
  }
  // Type-aware fallback padding if distractors ever collide
  const ineqMatch = answer.match(/^([a-z])\s*(>=|<=|>|<)\s*(-?\d+)$/);
  const fracMatch = answer.match(/^(-?\d+)\/(\d+)$/);
  const linMatch = answer.match(/^(?:(-?\d+)|(-))?x(?:\s*([+-])\s*(\d+))?$/);
  let pad = 1;
  while (pool.length < 4) {
    const num = Number(answer);
    let cand: string;
    if (Number.isFinite(num)) {
      cand = String(num + pad * (pad % 2 === 0 ? 1 : -1));
    } else if (ineqMatch) {
      const bound = Number(ineqMatch[3]);
      const ops = [">=", "<=", ">", "<"];
      const op = ops[pad % ops.length];
      cand = `${ineqMatch[1]} ${op} ${bound + (pad > 2 ? pad : 0)}`;
    } else if (fracMatch) {
      const n = Number(fracMatch[1]);
      const d = Number(fracMatch[2]);
      const alt = formatFrac(n, d + pad);
      cand = alt.includes("/") ? alt : `${n}/${d + pad + 1}`;
    } else if (linMatch) {
      const a = linMatch[1] ? Number(linMatch[1]) : linMatch[2] === "-" ? -1 : 1;
      const b = linMatch[4] ? (linMatch[3] === "-" ? -Number(linMatch[4]) : Number(linMatch[4])) : 0;
      const rawNextA = a + (pad % 2 === 0 ? 1 : 0);
      const nextA = rawNextA === 0 ? (a < 0 ? -2 : 2) : rawNextA;
      cand = formatLinear(nextA, b + pad);
    } else {
      cand = `${answer} · alt ${pad}`;
    }
    if (!seen.has(cand)) {
      seen.add(cand);
      pool.push(cand);
    }
    pad++;
  }
  return shuffle(rng, pool);
}

export function unevaluatedIntegerSlip(expression: string): MistakePattern {
  return {
    id: "expression-left-unevaluated",
    answer: expression,
    diagnosis:
      "That matches the value, but it is still an unevaluated expression. Finish the arithmetic and write one integer.",
  };
}

export function unevaluatedDecimalSlip(expression: string): MistakePattern {
  return {
    id: "expression-left-unevaluated",
    answer: expression,
    diagnosis:
      "That matches the value, but it is still an unevaluated expression. Finish the arithmetic and write one decimal.",
  };
}

export function unreducedFractionSlip(canonical: string): MistakePattern {
  const slash = canonical.indexOf("/");
  const answer =
    slash === -1
      ? `${Number(canonical) * 2}/2`
      : `${Number(canonical.slice(0, slash)) * 2}/${Number(canonical.slice(slash + 1)) * 2}`;
  return {
    id: "fraction-left-unreduced",
    answer,
    diagnosis:
      "That value is right, but the fraction is not in lowest terms. Divide the numerator and the denominator by their greatest common factor.",
  };
}


export const SENTINEL_GENERATOR_TOOLS: CalcExpansionTools = {
  randInt,
  pick,
  makeChoices,
  attachMentor,
  formatFrac,
  formatLinear,
};

export function coordinateFigure(
  points: { x: number; y: number; label?: string }[],
  segments: { x1: number; y1: number; x2: number; y2: number; tone?: "accent" | "ink" }[],
  label?: string,
): CoordinateSpec {
  const xs = [0, ...points.map((p) => p.x), ...segments.flatMap((s) => [s.x1, s.x2])];
  const ys = [0, ...points.map((p) => p.y), ...segments.flatMap((s) => [s.y1, s.y2])];
  return {
    kind: "coordinate",
    points,
    segments,
    window: {
      minX: Math.min(...xs) - 1,
      maxX: Math.max(...xs) + 1,
      minY: Math.min(...ys) - 1,
      maxY: Math.max(...ys) + 1,
    },
    ...(label ? { label } : {}),
  };
}

export const TARGET_SECONDS_BY_NODE: Readonly<Record<string, number>> = {
  "place-value": 18,
  "multi-digit-ops": 25,
  "order-of-ops": 22,
  "factors-multiples": 25,
  "integers-negatives": 18,
  "fraction-meaning": 20,
  "fraction-add-sub": 28,
  "fraction-mul-div": 26,
  "decimal-place-ops": 24,
  "fractions-decimals-conv": 22,
  "signed-arithmetic": 22,
  "ratios-rates": 24,
  "proportions": 26,
  "percent-basics": 22,
  "percent-change": 28,
  "word-problem-modeling": 32,
  "exponents-roots": 20,
  "scientific-notation": 24,
  "algebra-expressions": 22,
  "like-terms-distributive": 26,
  "integer-exponents": 25,
  "one-step-equations": 20,
  "two-step-equations": 25,
  "multi-step-equations": 32,
  "linear-inequalities": 28,
  "slope-intercept": 28,
  "linear-systems": 36,
  "perimeter-area": 24,
  "circles": 26,
  "angles-triangles": 24,
  "pythagorean-theorem": 28,
  "stats-probability": 26,
  "factoring-quadratics": 32,
  "graphing-lines": 30,
  "graphing-systems": 36,
  "distance-midpoint": 30,
  "parallel-transversals": 28,
  "similar-triangles": 30,
  "surface-area-volume": 32,
  "right-triangle-trig": 32,
  "polynomial-operations": 34,
  "quadratic-formula": 36,
  "rational-radical-expressions": 34,
  "exponentials-logarithms": 30,
  "complex-numbers": 32,
  "sequences-series": 30,
  "unit-circle-radians": 32,
  "trig-identities-equations": 34,
  "function-composition-inverses": 32,
  "vectors-polar-intro": 30,
  "limits-continuity": 34,
  "derivatives-power-chain": 34,
  "derivative-applications": 36,
  "definite-integrals": 36,
  "matrix-operations": 34,
  "determinants-inverses": 34,
  "eigenvalues-transformations": 38,
  "domain-range-asymptotes": 32,
  "product-quotient-rules": 36,
  "implicit-logarithmic-diff": 38,
  "lhopital-indeterminate-limits": 36,
  "u-substitution-integrals": 38,
  "related-rates-optimization": 40,
  "absolute-value-equations": 45,
  "counting-permutations-combinations": 50,
  "completing-the-square": 55,
  "polynomial-division-roots": 60,
  "binomial-probability-theorem": 60,
  "conditional-probability-bayes": 60,
  "conic-sections": 65,
  "law-of-sines-cosines": 65,
  "parametric-polar-curves": 60,
  "expected-value-variance": 65,
  "logic-sets-proofs": 60,
  "modular-arithmetic-number-theory": 60,
  "mean-value-theorem-curve-sketching": 65,
  "linear-approximation-differentials": 65,
  "integration-by-parts": 75,
  "partial-fractions-integration": 75,
  "trig-integrals-substitution": 80,
  "improper-integrals": 70,
  "area-between-curves-volumes": 75,
  "infinite-series-convergence": 70,
  "taylor-maclaurin-series": 75,
  "separable-first-order-odes": 80,
  "gaussian-elimination-rref": 70,
  "vector-spaces-span-basis": 70,
  "orthogonality-projections": 75,
  "diagonalization-matrix-powers": 80,
  "partial-derivatives-gradients": 70
};

export const FORCED_PATTERN_NODE: Readonly<Record<string, string>> = {
  "place-value-expanded": "place-value",
  "equivalent-numerator": "fraction-meaning",
  "difference-quotient": "derivatives-power-chain",
  "canceled-limit": "limits-continuity",
  "ftc-both-bounds": "definite-integrals",
  "interval-extremum": "derivative-applications",
};

export function finishProblem(
  nodeId: string,
  seed: number,
  difficulty: DifficultyLevel | undefined,
  draft: ProblemDraft,
): GeneratedProblem {
  return {
    ...draft,
    id:
      difficulty === undefined
        ? `${nodeId}-${seed.toString(36)}`
        : `${nodeId}-d${difficulty}-${seed.toString(36)}`,
    nodeId,
    targetSeconds: TARGET_SECONDS_BY_NODE[nodeId] ?? 24,
    ...(difficulty === undefined ? {} : { difficulty }),
  };
}
