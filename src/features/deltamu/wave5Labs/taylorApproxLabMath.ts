export type TaylorFuncId = "sin" | "cos" | "exp" | "ln1px";

export interface TaylorApproxParams {
  funcId: TaylorFuncId;
  degree: number;
  probeX: number;
}

export interface TaylorTerm {
  power: number;
  coeff: number;
  latexTerm: string;
}

export interface CurveSample {
  x: number;
  exactY: number;
  approxY: number;
}

export interface TaylorApproxAnalysis {
  funcId: TaylorFuncId;
  degree: number;
  probeX: number;
  exactValue: number;
  approxValue: number;
  absError: number;
  radiusOfConvergenceLabel: string;
  terms: TaylorTerm[];
  samples: CurveSample[];
  polynomialLatex: string;
  functionLatex: string;
  summaryText: string;
}

export interface LabMission<P> {
  id: string;
  difficulty: 1 | 2 | 3;
  title: string;
  prompt: string;
  hint: string;
  insightBridge: string;
  xpBonus: 15;
  initialParams: P;
  solutionParams: P;
  checkWin: (params: P) => boolean;
}

interface InternalTerm {
  power: number;
  coeff: number;
  latexTerm: string;
  absLatex: string;
}

function inlineMath(content: string): string {
  return "$" + content + "$";
}

function sanitizeFuncId(value: unknown): TaylorFuncId {
  if (value === "sin" || value === "cos" || value === "exp" || value === "ln1px") {
    return value;
  }
  return "sin";
}

function sanitizeDegree(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 3;
  }
  const rounded = Math.round(value);
  if (rounded < 1) {
    return 1;
  }
  if (rounded > 9) {
    return 9;
  }
  return rounded;
}

function clampValue(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

function sanitizeProbeX(value: unknown, funcId: TaylorFuncId): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }
  if (funcId === "ln1px") {
    return clampValue(value, -0.85, 0.95);
  }
  return clampValue(value, -3, 3);
}

function factorial(n: number): number {
  let result = 1;
  for (let i = 2; i <= n; i += 1) {
    result *= i;
  }
  return result;
}

function exactValueAt(funcId: TaylorFuncId, x: number): number {
  if (funcId === "sin") {
    return Math.sin(x);
  }
  if (funcId === "cos") {
    return Math.cos(x);
  }
  if (funcId === "exp") {
    return Math.exp(x);
  }
  const argument = 1 + x;
  if (!Number.isFinite(argument) || argument <= 0) {
    return 0;
  }
  return Math.log(argument);
}

function approxValueAt(terms: readonly InternalTerm[], x: number): number {
  let total = 0;
  for (const term of terms) {
    total += term.coeff * Math.pow(x, term.power);
  }
  return Number.isFinite(total) ? total : 0;
}

function buildTerms(funcId: TaylorFuncId, degree: number): InternalTerm[] {
  const terms: InternalTerm[] = [];
  if (funcId === "sin") {
    for (let j = 0; 2 * j + 1 <= degree; j += 1) {
      const power = 2 * j + 1;
      const sign = j % 2 === 0 ? 1 : -1;
      const absLatex = `\\frac{x^{${power}}}{${power}!}`;
      terms.push({
        power,
        coeff: sign / factorial(power),
        latexTerm: sign < 0 ? `-${absLatex}` : absLatex,
        absLatex,
      });
    }
    return terms;
  }
  if (funcId === "cos") {
    for (let j = 0; 2 * j <= degree; j += 1) {
      const power = 2 * j;
      if (power === 0) {
        terms.push({ power: 0, coeff: 1, latexTerm: "1", absLatex: "1" });
      } else {
        const sign = j % 2 === 0 ? 1 : -1;
        const absLatex = `\\frac{x^{${power}}}{${power}!}`;
        terms.push({
          power,
          coeff: sign / factorial(power),
          latexTerm: sign < 0 ? `-${absLatex}` : absLatex,
          absLatex,
        });
      }
    }
    return terms;
  }
  if (funcId === "exp") {
    for (let k = 0; k <= degree; k += 1) {
      if (k === 0) {
        terms.push({ power: 0, coeff: 1, latexTerm: "1", absLatex: "1" });
      } else {
        const absLatex = `\\frac{x^{${k}}}{${k}!}`;
        terms.push({ power: k, coeff: 1 / factorial(k), latexTerm: absLatex, absLatex });
      }
    }
    return terms;
  }
  for (let k = 1; k <= degree; k += 1) {
    const sign = k % 2 === 1 ? 1 : -1;
    const absLatex = `\\frac{x^{${k}}}{${k}}`;
    terms.push({
      power: k,
      coeff: sign / k,
      latexTerm: sign < 0 ? `-${absLatex}` : absLatex,
      absLatex,
    });
  }
  return terms;
}

function functionLatexFor(funcId: TaylorFuncId): string {
  if (funcId === "sin") {
    return "\\sin(x)";
  }
  if (funcId === "cos") {
    return "\\cos(x)";
  }
  if (funcId === "exp") {
    return "e^{x}";
  }
  return "\\ln(1 + x)";
}

function radiusLabelFor(funcId: TaylorFuncId): string {
  if (funcId === "ln1px") {
    return "R = 1";
  }
  return "R = \\infty (infinite)";
}

function buildPolynomialLatex(terms: readonly InternalTerm[]): string {
  if (terms.length === 0) {
    return "0";
  }
  let result = terms[0].latexTerm;
  for (let i = 1; i < terms.length; i += 1) {
    const term = terms[i];
    if (term.coeff < 0) {
      result += ` - ${term.absLatex}`;
    } else {
      result += ` + ${term.absLatex}`;
    }
  }
  return result;
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) {
    return "0.000000";
  }
  return value.toFixed(6);
}

function isCloseTo(value: unknown, target: number, tolerance: number): boolean {
  return typeof value === "number" && Number.isFinite(value) && Math.abs(value - target) <= tolerance;
}

function safeFinite(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

export function analyzeTaylorApprox(params: TaylorApproxParams): TaylorApproxAnalysis {
  const raw: Record<string, unknown> =
    params !== null && typeof params === "object"
      ? (params as unknown as Record<string, unknown>)
      : {};
  const funcId = sanitizeFuncId(raw.funcId);
  const degree = sanitizeDegree(raw.degree);
  const probeX = sanitizeProbeX(raw.probeX, funcId);
  const internalTerms = buildTerms(funcId, degree);
  const terms: TaylorTerm[] = internalTerms.map((term) => ({
    power: term.power,
    coeff: safeFinite(term.coeff, 0),
    latexTerm: term.latexTerm,
  }));
  const exactValue = safeFinite(exactValueAt(funcId, probeX), 0);
  const approxValue = safeFinite(approxValueAt(internalTerms, probeX), 0);
  const absError = safeFinite(Math.abs(exactValue - approxValue), 0);
  const functionLatex = functionLatexFor(funcId);
  const polynomialLatex = buildPolynomialLatex(internalTerms);

  const sampleCount = 25;
  const start = funcId === "ln1px" ? -0.9 : -3;
  const end = funcId === "ln1px" ? 0.95 : 3;
  const samples: CurveSample[] = [];
  for (let i = 0; i < sampleCount; i += 1) {
    const x = start + ((end - start) * i) / (sampleCount - 1);
    samples.push({
      x: safeFinite(x, 0),
      exactY: safeFinite(exactValueAt(funcId, x), 0),
      approxY: safeFinite(approxValueAt(internalTerms, x), 0),
    });
  }

  const summaryText =
    "For " +
    inlineMath(functionLatex) +
    " with degree " +
    inlineMath(String(degree)) +
    ", at " +
    inlineMath("x=" + formatNumber(probeX)) +
    " the exact value is " +
    inlineMath(formatNumber(exactValue)) +
    " and the approximation is " +
    inlineMath(formatNumber(approxValue)) +
    ", giving absolute error " +
    inlineMath(formatNumber(absError)) +
    ".";

  return {
    funcId,
    degree,
    probeX,
    exactValue,
    approxValue,
    absError,
    radiusOfConvergenceLabel: radiusLabelFor(funcId),
    terms,
    samples,
    polynomialLatex,
    functionLatex,
    summaryText,
  };
}

export const TAYLOR_APPROX_MISSIONS: LabMission<TaylorApproxParams>[] = [
  {
    id: "taylor-sin-degree-5",
    difficulty: 1,
    title: "Sharpen the sine approximation",
    prompt:
      "Use " +
      inlineMath("\\sin(x)") +
      " at " +
      inlineMath("x=0.500000") +
      " and raise the degree to at least " +
      inlineMath("5") +
      " so the polynomial tracks the curve more closely.",
    hint:
      "Odd powers only appear for sine, so moving from degree " +
      inlineMath("3") +
      " to degree " +
      inlineMath("5") +
      " adds the next useful term.",
    insightBridge:
      "Each extra pair of terms shrinks the remainder, which is why higher-degree Taylor polynomials hug the function near the center.",
    xpBonus: 15,
    initialParams: { funcId: "sin", degree: 1, probeX: 0.5 },
    solutionParams: { funcId: "sin", degree: 5, probeX: 0.5 },
    checkWin: (params: TaylorApproxParams): boolean =>
      params.funcId === "sin" &&
      typeof params.degree === "number" &&
      Number.isFinite(params.degree) &&
      Math.round(params.degree) >= 5 &&
      isCloseTo(params.probeX, 0.5, 1e-9),
  },
  {
    id: "taylor-exp-degree-7",
    difficulty: 2,
    title: "Grow the exponential series",
    prompt:
      "Approximate " +
      inlineMath("e^{x}") +
      " at " +
      inlineMath("x=1.000000") +
      " with degree at least " +
      inlineMath("7") +
      " and compare the approximation with the exact value.",
    hint: "The exponential series uses every power, so each degree adds one more factorial term.",
    insightBridge:
      "Factorials grow fast, so later exponential terms become tiny near the center and the partial sums converge quickly.",
    xpBonus: 15,
    initialParams: { funcId: "exp", degree: 3, probeX: 1 },
    solutionParams: { funcId: "exp", degree: 7, probeX: 1 },
    checkWin: (params: TaylorApproxParams): boolean =>
      params.funcId === "exp" &&
      typeof params.degree === "number" &&
      Number.isFinite(params.degree) &&
      Math.round(params.degree) >= 7 &&
      isCloseTo(params.probeX, 1, 1e-9),
  },
  {
    id: "taylor-ln-inside-radius",
    difficulty: 3,
    title: "Stay inside the logarithm radius",
    prompt:
      "Approximate " +
      inlineMath("\\ln(1+x)") +
      " at " +
      inlineMath("x=0.500000") +
      " with degree at least " +
      inlineMath("7") +
      " while staying well inside its radius of convergence.",
    hint:
      "The series for " +
      inlineMath("\\ln(1+x)") +
      " converges only for " +
      inlineMath("|x|<1") +
      ", so keep the probe near " +
      inlineMath("0.500000") +
      " and add terms.",
    insightBridge:
      "Unlike entire functions, the logarithm series has a finite radius set by the singularity at " +
      inlineMath("x=-1") +
      ", so location matters as much as degree.",
    xpBonus: 15,
    initialParams: { funcId: "ln1px", degree: 3, probeX: 0.5 },
    solutionParams: { funcId: "ln1px", degree: 7, probeX: 0.5 },
    checkWin: (params: TaylorApproxParams): boolean =>
      params.funcId === "ln1px" &&
      typeof params.degree === "number" &&
      Number.isFinite(params.degree) &&
      Math.round(params.degree) >= 7 &&
      isCloseTo(params.probeX, 0.5, 1e-9),
  },
];
