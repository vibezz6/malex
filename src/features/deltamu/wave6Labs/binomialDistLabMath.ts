export interface BinomialDistParams {
  n: number;
  p: number;
  k: number;
}

export interface BinomialBar {
  k: number;
  prob: number;
  cumulative: number;
}

export interface BinomialDistAnalysis {
  n: number;
  p: number;
  k: number;
  exactProb: number;
  cumulativeAtMost: number;
  cumulativeAtLeast: number;
  mean: number;
  variance: number;
  stdDev: number;
  mode: number;
  bars: BinomialBar[];
  formulaLatex: string;
  summaryText: string;
}

function clampInteger(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  const integer = Math.trunc(value);
  if (integer < min) {
    return min;
  }
  if (integer > max) {
    return max;
  }
  return integer;
}

function clampValue(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  if (value < min) {
    return min;
  }
  if (value > max) {
    return max;
  }
  return value;
}

function binomialCoefficient(n: number, r: number): number {
  if (r < 0 || r > n) {
    return 0;
  }
  const k = Math.min(r, n - r);
  let result = 1;
  for (let i = 1; i <= k; i += 1) {
    result = (result * (n - k + i)) / i;
  }
  return result;
}

function binomialProbability(n: number, p: number, j: number): number {
  const coefficient = binomialCoefficient(n, j);
  const prob = coefficient * Math.pow(p, j) * Math.pow(1 - p, n - j);
  if (!Number.isFinite(prob)) {
    return 0;
  }
  if (prob < 0) {
    return 0;
  }
  if (prob > 1) {
    return 1;
  }
  return prob;
}

export function analyzeBinomialDist(params: BinomialDistParams): BinomialDistAnalysis {
  const fallbackParams: BinomialDistParams = { n: 4, p: 0.5, k: 0 };
  const candidate: unknown = params;
  const input: BinomialDistParams =
    typeof candidate === "object" && candidate !== null
      ? (candidate as BinomialDistParams)
      : fallbackParams;

  const n = clampInteger(input.n, 1, 12, 4);
  const p = clampValue(input.p, 0.1, 0.9, 0.5);
  const k = clampInteger(input.k, 0, n, 0);

  const bars: BinomialBar[] = [];
  let cumulative = 0;
  for (let j = 0; j <= n; j += 1) {
    const prob = binomialProbability(n, p, j);
    cumulative += prob;
    const cumulativeClamped =
      j === n ? 1 : Math.min(1, Math.max(0, cumulative));
    bars.push({ k: j, prob, cumulative: cumulativeClamped });
  }

  const exactProb = bars[k].prob;
  const cumulativeAtMost = bars[k].cumulative;

  let cumulativeAtLeast = 0;
  for (let j = k; j <= n; j += 1) {
    cumulativeAtLeast += bars[j].prob;
  }
  const cumulativeAtLeastClamped = Math.min(1, Math.max(0, cumulativeAtLeast));

  const mean = n * p;
  const variance = n * p * (1 - p);
  const stdDev = Math.sqrt(variance);

  let mode = 0;
  let bestProb = -1;
  for (const bar of bars) {
    if (bar.prob > bestProb) {
      bestProb = bar.prob;
      mode = bar.k;
    }
  }

  const pText = p.toFixed(2);
  const meanText = mean.toFixed(2);
  const varianceText = variance.toFixed(4);
  const stdText = stdDev.toFixed(4);

  const formulaLatex =
    `P(X=${k})=\\binom{${n}}{${k}}(${pText})^{${k}}(1-${pText})^{${n - k}}\\quad \\text{with}\\quad \\mu=${meanText},\\quad \\sigma^2=${varianceText}`;

  const summaryText =
    `For $n=${n}$ trials with $p=${pText}$, $P(X=${k})=${exactProb.toFixed(4)}$, $P(X\\le${k})=${cumulativeAtMost.toFixed(4)}$, and $\\mu=${meanText}$ with $\\sigma^2=${varianceText}$ and $\\sigma=${stdText}$.`;

  return {
    n,
    p,
    k,
    exactProb,
    cumulativeAtMost,
    cumulativeAtLeast: cumulativeAtLeastClamped,
    mean,
    variance,
    stdDev,
    mode,
    bars,
    formulaLatex,
    summaryText,
  };
}

export interface LabMission<P> {
  id: string;
  labId: string;
  tier: number;
  title: string;
  prompt: string;
  hint: string;
  insightBridge: string;
  summaryText: string;
  difficulty: 1 | 2 | 3;
  xpBonus: number;
  durationSec: number;
  timeLimitSec: number;
  timeLimit: number;
  duration: number;
  nodes: readonly string[];
  nodeIds: readonly string[];
  initialParams: P;
  solutionParams: P;
  targetParams: P;
  checkWin: (params: P) => boolean;
}

function createCheckWin(solution: BinomialDistParams): (params: BinomialDistParams) => boolean {
  return (params: BinomialDistParams): boolean => {
    const candidate: unknown = params;
    if (typeof candidate !== "object" || candidate === null) {
      return false;
    }
    const record = candidate as BinomialDistParams;
    if (!Number.isFinite(record.n) || !Number.isFinite(record.p) || !Number.isFinite(record.k)) {
      return false;
    }
    return (
      Math.trunc(record.n) === solution.n &&
      Math.trunc(record.k) === solution.k &&
      Math.abs(record.p - solution.p) < 1e-9
    );
  };
}

export const BINOMIAL_DIST_MISSIONS: readonly LabMission<BinomialDistParams>[] = [
  {
    id: "binomial-dist-1",
    labId: "binomial-dist",
    tier: 7,
    title: `Highlight the mode for $n=4$ and $p=0.5$`,
    prompt: `Set $k=2$ so the highlighted bar matches the most likely count when $n=4$ and $p=0.5$.`,
    hint: `Compare $P(X=0)$, $P(X=1)$, and $P(X=2)$ using $\\binom{n}{k}p^k(1-p)^{n-k}$.`,
    insightBridge: `The mode of a symmetric binomial distribution sits at the center, where $p=0.5$ gives the largest bar.`,
    summaryText: `With $n=4$ and $p=0.5$, the mode is $k=2$ and $P(X=2)=0.3750$.`,
    difficulty: 1,
    xpBonus: 15,
    durationSec: 30,
    timeLimitSec: 30,
    timeLimit: 30,
    duration: 30,
    nodes: ["binomial-probability-theorem", "expected-value-variance"],
    nodeIds: ["binomial-probability-theorem", "expected-value-variance"],
    initialParams: { n: 4, p: 0.5, k: 0 },
    solutionParams: { n: 4, p: 0.5, k: 2 },
    targetParams: { n: 4, p: 0.5, k: 2 },
    checkWin: createCheckWin({ n: 4, p: 0.5, k: 2 }),
  },
  {
    id: "binomial-dist-2",
    labId: "binomial-dist",
    tier: 7,
    title: `Find the center of the distribution for $n=6$`,
    prompt: `Move the highlight to $k=3$ for $n=6$ trials with $p=0.5$.`,
    hint: `The mean is $\\mu=np=3.00$, so check the bar nearest $\\mu$.`,
    insightBridge: `When $p=0.5$, the mean, median, and mode coincide at the center of the distribution.`,
    summaryText: `For $n=6$ and $p=0.5$, the highlighted count $k=3$ has the largest probability.`,
    difficulty: 2,
    xpBonus: 15,
    durationSec: 30,
    timeLimitSec: 30,
    timeLimit: 30,
    duration: 30,
    nodes: ["binomial-probability-theorem", "expected-value-variance"],
    nodeIds: ["binomial-probability-theorem", "expected-value-variance"],
    initialParams: { n: 6, p: 0.5, k: 1 },
    solutionParams: { n: 6, p: 0.5, k: 3 },
    targetParams: { n: 6, p: 0.5, k: 3 },
    checkWin: createCheckWin({ n: 6, p: 0.5, k: 3 }),
  },
  {
    id: "binomial-dist-3",
    labId: "binomial-dist",
    tier: 7,
    title: `Locate the mode when success is less likely for $n=10$ and $p=0.3$`,
    prompt: `Set $n=10$, $p=0.3$, and $k=3$ to highlight the most likely count.`,
    hint: `The mean is $\\mu=np=3.00$, and the mode is the bar with the greatest $P(X=k)$ value.`,
    insightBridge: `When $p<0.5$, the distribution shifts left, so the mode lies below $n/2$ and near $\\mu$.`,
    summaryText: `With $n=10$ and $p=0.3$, the mode is $k=3$ and the mean is $\\mu=3.00$.`,
    difficulty: 3,
    xpBonus: 15,
    durationSec: 30,
    timeLimitSec: 30,
    timeLimit: 30,
    duration: 30,
    nodes: ["binomial-probability-theorem", "expected-value-variance"],
    nodeIds: ["binomial-probability-theorem", "expected-value-variance"],
    initialParams: { n: 10, p: 0.3, k: 0 },
    solutionParams: { n: 10, p: 0.3, k: 3 },
    targetParams: { n: 10, p: 0.3, k: 3 },
    checkWin: createCheckWin({ n: 10, p: 0.3, k: 3 }),
  },
];
