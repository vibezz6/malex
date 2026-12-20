export type ProbLabMode = "bayes" | "binomial";

export interface ProbabilityTreeParams {
  mode: ProbLabMode;
  prior: number;
  sensitivity: number;
  falsePositive: number;
  n: number;
  p: number;
  k: number;
}

export interface BayesTreeBranches {
  truePositive: number;
  falseNegative: number;
  falsePositive: number;
  trueNegative: number;
  totalPositive: number;
  posteriorGivenPos: number;
  posteriorGivenNeg: number;
}

export interface BinomialBar {
  k: number;
  pmf: number;
  cdf: number;
}

export interface ProbabilityTreeAnalysis {
  mode: ProbLabMode;
  prior: number;
  sensitivity: number;
  falsePositive: number;
  n: number;
  p: number;
  k: number;
  bayes: BayesTreeBranches;
  binomialBars: BinomialBar[];
  pmfAtK: number;
  cdfAtK: number;
  expectedValue: number;
  variance: number;
  stdDev: number;
  formulaLatex: string;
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

function finiteOr(value: number | undefined, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

function clampInt(
  value: number | undefined,
  min: number,
  max: number,
  fallback: number,
): number {
  const clamped = clamp(finiteOr(value, fallback), min, max);
  const rounded = Math.round(clamped);
  return Math.min(max, Math.max(min, rounded));
}

function isClose(value: number | undefined, target: number): boolean {
  return typeof value === "number" && Number.isFinite(value) && Math.abs(value - target) <= 1e-9;
}

function binomialCoefficient(n: number, k: number): number {
  if (k < 0 || k > n) {
    return 0;
  }
  const smaller = Math.min(k, n - k);
  let result = 1;
  for (let i = 1; i <= smaller; i += 1) {
    result = (result * (n - smaller + i)) / i;
  }
  return Number.isFinite(result) ? result : 0;
}

export function analyzeProbabilityTree(
  params: ProbabilityTreeParams,
): ProbabilityTreeAnalysis {
  const source: Partial<ProbabilityTreeParams> =
    params && typeof params === "object" ? params : {};

  const mode: ProbLabMode = source.mode === "binomial" ? "binomial" : "bayes";

  const prior = clamp(finiteOr(source.prior, 0.1), 0.01, 0.99);
  const sensitivity = clamp(finiteOr(source.sensitivity, 0.9), 0.01, 0.99);
  const falsePositive = clamp(finiteOr(source.falsePositive, 0.1), 0.01, 0.99);

  const n = clampInt(source.n, 1, 12, 5);
  const p = clamp(finiteOr(source.p, 0.5), 0.05, 0.95);
  const k = clampInt(source.k, 0, n, 2);

  const truePositive = prior * sensitivity;
  const falseNegative = prior * (1 - sensitivity);
  const falsePositiveBranch = (1 - prior) * falsePositive;
  const trueNegative = (1 - prior) * (1 - falsePositive);
  const totalPositive = truePositive + falsePositiveBranch;
  const totalNegative = falseNegative + trueNegative;
  const posteriorGivenPos = totalPositive > 0 ? truePositive / totalPositive : 0;
  const posteriorGivenNeg = totalNegative > 0 ? falseNegative / totalNegative : 0;

  const bayes: BayesTreeBranches = {
    truePositive,
    falseNegative,
    falsePositive: falsePositiveBranch,
    trueNegative,
    totalPositive,
    posteriorGivenPos,
    posteriorGivenNeg,
  };

  const binomialBars: BinomialBar[] = [];
  let cumulative = 0;
  for (let j = 0; j <= n; j += 1) {
    const coefficient = binomialCoefficient(n, j);
    const rawPmf = coefficient * Math.pow(p, j) * Math.pow(1 - p, n - j);
    const pmf = Number.isFinite(rawPmf) ? clamp(rawPmf, 0, 1) : 0;
    cumulative += pmf;
    const cdf = j === n ? 1 : clamp(cumulative, 0, 1);
    binomialBars.push({ k: j, pmf, cdf });
  }

  const barAtK = binomialBars[k] ?? binomialBars[0] ?? { k: 0, pmf: 0, cdf: 0 };
  const pmfAtK = barAtK.pmf;
  const cdfAtK = barAtK.cdf;

  const expectedValue = n * p;
  const variance = n * p * (1 - p);
  const stdDev = Math.sqrt(Math.max(0, variance));

  let formulaLatex: string;
  let summaryText: string;

  if (mode === "bayes") {
    formulaLatex =
      "P(A\\mid+) = \\frac{\\text{prior} \\cdot \\text{sensitivity}}{\\text{prior} \\cdot \\text{sensitivity} + (1 - \\text{prior}) \\cdot \\text{falsePositive}}";
    summaryText =
      "Bayes mode: prior " +
      prior.toFixed(4) +
      ", sensitivity " +
      sensitivity.toFixed(4) +
      ", false positive rate " +
      falsePositive.toFixed(4) +
      ". The true positive branch is " +
      truePositive.toFixed(4) +
      " and the false positive branch is " +
      falsePositiveBranch.toFixed(4) +
      ", so the posterior given a positive result is " +
      posteriorGivenPos.toFixed(4) +
      " and the posterior given a negative result is " +
      posteriorGivenNeg.toFixed(4) +
      ".";
  } else {
    formulaLatex = "P(X=k) = \\binom{n}{k} p^{k} (1-p)^{n-k}";
    summaryText =
      "Binomial mode: n equals " +
      n +
      ", p equals " +
      p.toFixed(4) +
      ", and k equals " +
      k +
      ". The probability of exactly " +
      k +
      " successes is " +
      pmfAtK.toFixed(4) +
      " and the cumulative probability up to " +
      k +
      " is " +
      cdfAtK.toFixed(4) +
      ". The expected value is " +
      expectedValue.toFixed(4) +
      ", the variance is " +
      variance.toFixed(4) +
      ", and the standard deviation is " +
      stdDev.toFixed(4) +
      ".";
  }

  return {
    mode,
    prior,
    sensitivity,
    falsePositive,
    n,
    p,
    k,
    bayes,
    binomialBars,
    pmfAtK,
    cdfAtK,
    expectedValue,
    variance,
    stdDev,
    formulaLatex,
    summaryText,
  };
}

export const PROBABILITY_TREE_MISSIONS: readonly LabMission<ProbabilityTreeParams>[] = [
  {
    id: "probability-tree-bayes-warmup",
    difficulty: 1,
    title: "Warm-up: Base Rates in a Bayes Tree",
    prompt:
      "In bayes mode, set the prior to $0.1$ while keeping sensitivity at $0.9$ and the false positive rate at $0.1$. Watch how a positive result still leaves $P(A\\mid+)$ well below one half.",
    hint:
      "The true positive branch is $0.1\\times0.9$, while the false positive branch is $0.9\\times0.1$. Compare the two branches before the posterior.",
    insightBridge:
      "Base rates matter: even a strong test can yield a modest posterior when the condition is rare. This is the same tree logic behind counting favorable and total branches in binomial models.",
    xpBonus: 15,
    initialParams: {
      mode: "bayes",
      prior: 0.5,
      sensitivity: 0.9,
      falsePositive: 0.1,
      n: 5,
      p: 0.5,
      k: 2,
    },
    solutionParams: {
      mode: "bayes",
      prior: 0.1,
      sensitivity: 0.9,
      falsePositive: 0.1,
      n: 5,
      p: 0.5,
      k: 2,
    },
    checkWin: (params: ProbabilityTreeParams): boolean => {
      if (!params || typeof params !== "object") {
        return false;
      }
      return (
        params.mode === "bayes" &&
        isClose(params.prior, 0.1) &&
        isClose(params.sensitivity, 0.9) &&
        isClose(params.falsePositive, 0.1)
      );
    },
  },
  {
    id: "probability-tree-binomial-target",
    difficulty: 2,
    title: "Target: Binomial Distribution Shape",
    prompt:
      "In binomial mode, set $n=6$, $p=0.4$, and $k=3$. Read the bar for $k=3$ and its cumulative probability from the distribution.",
    hint:
      "Use $\\binom{6}{3}\\cdot0.4^3\\cdot0.6^3$ for the probability of exactly three successes.",
    insightBridge:
      "The binomial bars sum to one and the mean is $np$. This connects counting combinations to expected value and variance.",
    xpBonus: 15,
    initialParams: {
      mode: "binomial",
      prior: 0.1,
      sensitivity: 0.9,
      falsePositive: 0.1,
      n: 4,
      p: 0.5,
      k: 2,
    },
    solutionParams: {
      mode: "binomial",
      prior: 0.1,
      sensitivity: 0.9,
      falsePositive: 0.1,
      n: 6,
      p: 0.4,
      k: 3,
    },
    checkWin: (params: ProbabilityTreeParams): boolean => {
      if (!params || typeof params !== "object") {
        return false;
      }
      return (
        params.mode === "binomial" &&
        isClose(params.n, 6) &&
        isClose(params.p, 0.4) &&
        isClose(params.k, 3)
      );
    },
  },
  {
    id: "probability-tree-bayes-mastery",
    difficulty: 3,
    title: "Mastery: Rare Condition, Strong Test",
    prompt:
      "In bayes mode, set the prior to $0.02$, sensitivity to $0.95$, and the false positive rate to $0.05$. Compute $P(A\\mid+)$ and $P(A\\mid-)$ for a rare condition with a strong test.",
    hint:
      "Calculate the true positive branch and the false positive branch first, then divide by the total positive branch.",
    insightBridge:
      "A low prior can dominate even excellent sensitivity. Mastery means checking both positive and negative posterior branches, not only the headline sensitivity.",
    xpBonus: 15,
    initialParams: {
      mode: "bayes",
      prior: 0.5,
      sensitivity: 0.8,
      falsePositive: 0.2,
      n: 5,
      p: 0.5,
      k: 2,
    },
    solutionParams: {
      mode: "bayes",
      prior: 0.02,
      sensitivity: 0.95,
      falsePositive: 0.05,
      n: 5,
      p: 0.5,
      k: 2,
    },
    checkWin: (params: ProbabilityTreeParams): boolean => {
      if (!params || typeof params !== "object") {
        return false;
      }
      return (
        params.mode === "bayes" &&
        isClose(params.prior, 0.02) &&
        isClose(params.sensitivity, 0.95) &&
        isClose(params.falsePositive, 0.05)
      );
    },
  },
];
