import type { LabMission } from "../labMission";

export type SeriesKind = "geometric" | "p-series" | "alternating-p";

export interface InfiniteSeriesParams {
  kind: SeriesKind;
  param: number;
  terms: number;
}

export interface PartialSumStep {
  n: number;
  term: number;
  partialSum: number;
}

export interface InfiniteSeriesAnalysis {
  kind: SeriesKind;
  param: number;
  terms: number;
  converges: boolean;
  exactLimit: number | null;
  nthTerm: number;
  partialSum: number;
  steps: PartialSumStep[];
  seriesLatex: string;
  convergenceReason: string;
  summaryText: string;
}

interface SanitizedSeriesParams {
  kind: SeriesKind;
  param: number;
  terms: number;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) {
    return "0";
  }
  const fixed = value.toFixed(6);
  if (fixed.indexOf(".") === -1) {
    return fixed;
  }
  const trimmed = fixed.replace(/0+$/, "").replace(/\.$/, "");
  return trimmed === "-0" || trimmed === "" ? "0" : trimmed;
}

function math(content: string): string {
  return "$" + content + "$";
}

function sanitizeKind(rawKind: unknown): SeriesKind {
  return rawKind === "geometric" || rawKind === "p-series" || rawKind === "alternating-p"
    ? rawKind
    : "geometric";
}

function sanitizeParam(kind: SeriesKind, rawParam: unknown): number {
  if (typeof rawParam !== "number" || Number.isNaN(rawParam) || !Number.isFinite(rawParam)) {
    return kind === "geometric" ? 0.5 : 1;
  }
  return kind === "geometric" ? clamp(rawParam, -0.9, 1.2) : clamp(rawParam, 0.5, 3);
}

function sanitizeTerms(rawTerms: unknown): number {
  if (typeof rawTerms !== "number" || Number.isNaN(rawTerms) || !Number.isFinite(rawTerms)) {
    return 1;
  }
  return clamp(Math.floor(rawTerms), 1, 20);
}

function sanitizeInfiniteSeriesParams(params: InfiniteSeriesParams): SanitizedSeriesParams {
  if (typeof params !== "object" || params === null) {
    return { kind: "geometric", param: 0.5, terms: 1 };
  }
  const input = params as unknown as { kind: unknown; param: unknown; terms: unknown };
  const kind = sanitizeKind(input.kind);
  return {
    kind,
    param: sanitizeParam(kind, input.param),
    terms: sanitizeTerms(input.terms)
  };
}

function buildSeriesLatex(kind: SeriesKind, param: number): string {
  if (kind === "geometric") {
    return "\\sum_{n=0}^{\\infty} " + formatNumber(param) + "^n";
  }
  if (kind === "p-series") {
    return "\\sum_{n=1}^{\\infty} \\frac{1}{n^{" + formatNumber(param) + "}}";
  }
  return "\\sum_{n=1}^{\\infty} \\frac{(-1)^{n+1}}{n^{" + formatNumber(param) + "}}";
}

function buildConvergenceReason(kind: SeriesKind, converges: boolean): string {
  if (kind === "geometric") {
    return converges
      ? "A geometric series converges when the absolute value of the common ratio is less than 1."
      : "A geometric series diverges when the absolute value of the common ratio is at least 1.";
  }
  if (kind === "p-series") {
    return converges
      ? "A p-series converges when p is greater than 1."
      : "A p-series diverges when p is less than or equal to 1.";
  }
  return "An alternating p-series converges by the alternating series test because p is greater than 0 and the terms decrease in absolute value to 0.";
}

function buildSummaryText(
  kind: SeriesKind,
  param: number,
  terms: number,
  converges: boolean,
  exactLimit: number | null,
  partialSum: number
): string {
  if (kind === "geometric") {
    if (converges && exactLimit !== null) {
      return (
        "The geometric series with " +
        math("r = " + formatNumber(param)) +
        " converges to " +
        math(formatNumber(exactLimit)) +
        " after " +
        math("N = " + String(terms)) +
        " terms with partial sum " +
        math(formatNumber(partialSum)) +
        "."
      );
    }
    if (converges) {
      return (
        "The geometric series with " +
        math("r = " + formatNumber(param)) +
        " converges, but its exact limit is not one of the known special values after " +
        math("N = " + String(terms)) +
        " terms with partial sum " +
        math(formatNumber(partialSum)) +
        "."
      );
    }
    return (
      "The geometric series with " +
      math("r = " + formatNumber(param)) +
      " diverges because " +
      math("|r| = " + formatNumber(Math.abs(param))) +
      " is at least " +
      math("1") +
      "."
    );
  }
  if (kind === "p-series") {
    if (converges && exactLimit !== null) {
      return (
        "The " +
        math("p") +
        "-series with " +
        math("p = 2") +
        " converges to " +
        math("\\frac{\\pi^2}{6}") +
        " after " +
        math("N = " + String(terms)) +
        " terms with partial sum " +
        math(formatNumber(partialSum)) +
        "."
      );
    }
    if (converges) {
      return (
        "The " +
        math("p") +
        "-series with " +
        math("p = " + formatNumber(param)) +
        " converges because " +
        math("p > 1") +
        ", but its exact limit is not one of the known special values after " +
        math("N = " + String(terms)) +
        " terms with partial sum " +
        math(formatNumber(partialSum)) +
        "."
      );
    }
    return (
      "The " +
      math("p") +
      "-series with " +
      math("p = " + formatNumber(param)) +
      " diverges because " +
      math("p \\le 1") +
      "."
    );
  }
  if (exactLimit !== null) {
    return (
      "The alternating series with " +
      math("p = 1") +
      " converges to " +
      math("\\ln(2)") +
      " after " +
      math("N = " + String(terms)) +
      " terms with partial sum " +
      math(formatNumber(partialSum)) +
      "."
    );
  }
  return (
    "The alternating series with " +
    math("p = " + formatNumber(param)) +
    " converges by the alternating series test because " +
    math("p > 0") +
    ", but its exact limit is not one of the known special values after " +
    math("N = " + String(terms)) +
    " terms with partial sum " +
    math(formatNumber(partialSum)) +
    "."
  );
}

export function analyzeInfiniteSeries(params: InfiniteSeriesParams): InfiniteSeriesAnalysis {
  const sanitized = sanitizeInfiniteSeriesParams(params);
  const kind = sanitized.kind;
  const param = sanitized.param;
  const terms = sanitized.terms;
  const converges =
    kind === "geometric" ? Math.abs(param) < 1 : kind === "p-series" ? param > 1 : param > 0;

  const rawExactLimit: number | null =
    kind === "geometric"
      ? converges
        ? 1 / (1 - param)
        : null
      : kind === "p-series"
        ? Math.abs(param - 2) < 1e-6
          ? (Math.PI * Math.PI) / 6
          : null
        : Math.abs(param - 1) < 1e-6
          ? Math.LN2
          : null;
  const exactLimit: number | null =
    rawExactLimit !== null && Number.isFinite(rawExactLimit) ? rawExactLimit : null;

  const steps: PartialSumStep[] = [];
  let partialSum = 0;
  for (let index = 0; index < terms; index += 1) {
    const n = kind === "geometric" ? index : index + 1;
    const rawTerm =
      kind === "geometric"
        ? Math.pow(param, n)
        : kind === "p-series"
          ? 1 / Math.pow(n, param)
          : n % 2 === 1
            ? 1 / Math.pow(n, param)
            : -1 / Math.pow(n, param);
    const term = Number.isFinite(rawTerm) ? rawTerm : 0;
    partialSum = Number.isFinite(partialSum + term) ? partialSum + term : partialSum;
    steps.push({ n, term, partialSum });
  }

  const nthTerm = steps.length > 0 ? steps[steps.length - 1].term : 0;

  return {
    kind,
    param,
    terms,
    converges,
    exactLimit,
    nthTerm,
    partialSum,
    steps,
    seriesLatex: buildSeriesLatex(kind, param),
    convergenceReason: buildConvergenceReason(kind, converges),
    summaryText: buildSummaryText(kind, param, terms, converges, exactLimit, partialSum)
  };
}

export const INFINITE_SERIES_MISSIONS: readonly LabMission<InfiniteSeriesParams>[] = [
  {
    id: "infinite-series-geometric-half",
    difficulty: 1,
    title: "Convergent Geometric Sum at $r = 0.5$",
    prompt: "Select the geometric series, set $r = 0.5$, and push $N \\ge 10$ to watch $S_N$ climb toward $2$.",
    hint: "Use the Geometric preset with $r = 0.5$ so $|r| < 1$ and $\\frac{1}{1-r} = 2$.",
    insightBridge: "Whenever $|r| < 1$, each new term shrinks by a constant ratio, trapping every partial sum below $\\frac{1}{1-r}$.",
    xpBonus: 15,
    initialParams: { kind: "geometric", param: 1.1, terms: 5 },
    solutionParams: { kind: "geometric", param: 0.5, terms: 10 },
    checkWin: (params) =>
      params?.kind === "geometric" &&
      Math.abs(params.param - 0.5) < 1e-6 &&
      params.terms >= 10,
  },
  {
    id: "infinite-series-basel-p2",
    difficulty: 2,
    title: "The Basel $p$-Series at $p = 2$",
    prompt: "Switch to the $p$-series and raise the exponent to $p = 2$ with at least $10$ terms to approach $\\frac{\\pi^2}{6}$.",
    hint: "The harmonic boundary $p = 1$ diverges; raising $p$ to $2$ makes the tail shrink fast enough to converge.",
    insightBridge: "A $p$-series crosses from divergence to convergence right above $p = 1$, and $p = 2$ sums to $\\frac{\\pi^2}{6} \\approx 1.6449$.",
    xpBonus: 15,
    initialParams: { kind: "p-series", param: 1, terms: 6 },
    solutionParams: { kind: "p-series", param: 2, terms: 10 },
    checkWin: (params) =>
      params?.kind === "p-series" &&
      Math.abs(params.param - 2) < 1e-6 &&
      params.terms >= 10,
  },
  {
    id: "infinite-series-alternating-harmonic",
    difficulty: 3,
    title: "Alternating Harmonic Cancellation at $p = 1$",
    prompt: "Switch to the alternating $p$-series at $p = 1$ with at least $12$ terms to bracket $\\ln(2)$.",
    hint: "Even though $\\sum 1/n$ diverges, alternating signs at $p = 1$ converge by the Alternating Series Test.",
    insightBridge: "Consecutive alternating partial sums oscillate above and below $\\ln(2) \\approx 0.6931$, squeezing the error below the next term.",
    xpBonus: 15,
    initialParams: { kind: "p-series", param: 1, terms: 6 },
    solutionParams: { kind: "alternating-p", param: 1, terms: 12 },
    checkWin: (params) =>
      params?.kind === "alternating-p" &&
      Math.abs(params.param - 1) < 1e-6 &&
      params.terms >= 12,
  },
];
