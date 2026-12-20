export interface LabMission<P> {
  id: string;
  difficulty: 1 | 2 | 3;
  xpBonus: number;
  title: string;
  prompt: string;
  hint: string;
  insightBridge: string;
  initialParams: P;
  solutionParams: P;
  checkWin: (params: P) => boolean;
}

export type LinearizationMode = "linearization" | "newton" | "lhopital";

export interface LinearizationLhopitalParams {
  mode: LinearizationMode;
  baseA: number;
  probeX: number;
  k: number;
}

export interface NewtonIterStep {
  step: number;
  x: number;
  fx: number;
  error: number;
}

export interface CurveSamplePoint {
  x: number;
  y: number;
}

export interface LinearizationLhopitalAnalysis {
  mode: LinearizationMode;
  baseA: number;
  probeX: number;
  k: number;
  exactValue: number;
  linearApprox: number;
  approxError: number;
  slopeAtAnchor: number;
  lhopitalLimit: number | null;
  newtonSteps: NewtonIterStep[];
  curveSamples: CurveSamplePoint[];
  formulaLatex: string;
  summaryText: string;
}

function sanitizeNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  const clamped = Math.min(max, Math.max(min, value));
  return Number.isFinite(clamped) ? clamped : fallback;
}

function sanitizeMode(value: unknown): LinearizationMode {
  if (value === "linearization" || value === "newton" || value === "lhopital") {
    return value;
  }
  return "linearization";
}

function formatNumber(value: number): string {
  return Number.isFinite(value) ? value.toFixed(4) : "0.0000";
}

export function analyzeLinearizationLhopital(
  params: Partial<LinearizationLhopitalParams> = {},
): LinearizationLhopitalAnalysis {
  const source: Partial<LinearizationLhopitalParams> =
    params && typeof params === "object" ? params : {};
  const mode = sanitizeMode(source.mode);
  const baseA = sanitizeNumber(source.baseA, 1, 4, 4);
  const probeX = sanitizeNumber(source.probeX, 0.5, 5, 4.25);
  const k = sanitizeNumber(source.k, 1, 4, 1);

  let exactValue = 0;
  let linearApprox = 0;
  let approxError = 0;
  let slopeAtAnchor = 0;
  let lhopitalLimit: number | null = null;
  let newtonSteps: NewtonIterStep[] = [];

  if (mode === "linearization") {
    const fA = Math.sqrt(k * baseA);
    slopeAtAnchor = k / (2 * fA);
    exactValue = Math.sqrt(k * probeX);
    linearApprox = fA + slopeAtAnchor * (probeX - baseA);
    approxError = Math.abs(exactValue - linearApprox);
    lhopitalLimit = null;
    newtonSteps = [];
  } else if (mode === "newton") {
    const exactRoot = Math.sqrt(k * baseA);
    const steps: NewtonIterStep[] = [];
    let currentX = probeX;
    for (let step = 0; step < 5; step += 1) {
      const fx = currentX * currentX - k * baseA;
      const error = Math.abs(currentX - exactRoot);
      steps.push({ step, x: currentX, fx, error });
      if (step < 4) {
        let nextX = exactRoot;
        if (currentX !== 0 && Number.isFinite(currentX)) {
          const candidate = 0.5 * (currentX + (k * baseA) / currentX);
          if (Number.isFinite(candidate)) {
            nextX = candidate;
          }
        }
        currentX = nextX;
      }
    }
    newtonSteps = steps;
    exactValue = exactRoot;
    linearApprox = steps.length > 1 ? steps[1].x : exactRoot;
    approxError = steps.length > 4 ? steps[4].error : 0;
    slopeAtAnchor = 2 * probeX;
    lhopitalLimit = null;
  } else {
    lhopitalLimit = k;
    slopeAtAnchor = k;
    linearApprox = k;
    if (Math.abs(probeX - baseA) < 1e-6) {
      exactValue = k;
    } else {
      exactValue = (Math.exp(k * (probeX - baseA)) - 1) / (probeX - baseA);
    }
    if (!Number.isFinite(exactValue)) {
      exactValue = k;
    }
    approxError = Math.abs(exactValue - k);
    newtonSteps = [];
  }

  if (!Number.isFinite(exactValue)) {
    exactValue = 0;
  }
  if (!Number.isFinite(linearApprox)) {
    linearApprox = exactValue;
  }
  if (!Number.isFinite(approxError)) {
    approxError = 0;
  }
  if (!Number.isFinite(slopeAtAnchor)) {
    slopeAtAnchor = 0;
  }
  if (lhopitalLimit !== null && !Number.isFinite(lhopitalLimit)) {
    lhopitalLimit = null;
  }

  const curveSamples: CurveSamplePoint[] = [];
  const sampleCount = 41;
  for (let i = 0; i < sampleCount; i += 1) {
    const x = 0.5 + (i * 4.5) / (sampleCount - 1);
    let y = 0;
    if (mode === "linearization") {
      y = Math.sqrt(k * x);
    } else if (mode === "newton") {
      y = x * x - k * baseA;
    } else if (Math.abs(x - baseA) < 1e-9) {
      y = k;
    } else {
      y = (Math.exp(k * (x - baseA)) - 1) / (x - baseA);
    }
    if (!Number.isFinite(y)) {
      y = mode === "lhopital" ? k : 0;
    }
    if (!Number.isFinite(x)) {
      continue;
    }
    curveSamples.push({ x, y });
  }

  const formulaLatex =
    mode === "linearization"
      ? "L(x)=\\sqrt{ka}+\\frac{k}{2\\sqrt{ka}}(x-a)"
      : mode === "newton"
        ? "x_{n+1}=\\frac{1}{2}\\left(x_n+\\frac{ka}{x_n}\\right)"
        : "\\lim_{x\\to a}\\frac{e^{k(x-a)}-1}{x-a}=k";

  let summaryText = "";
  if (mode === "linearization") {
    summaryText = `At $a=${formatNumber(baseA)}$, the tangent line for $f(x)=\\sqrt{kx}$ has slope $m=${formatNumber(slopeAtAnchor)}$. At $x=${formatNumber(probeX)}$, the exact value is $f(x)=${formatNumber(exactValue)}$ and the linear approximation is $L(x)=${formatNumber(linearApprox)}$, with error $e=${formatNumber(approxError)}$.`;
  } else if (mode === "newton") {
    summaryText = `Newton iteration for $g(x)=x^2-ka$ starts at $x_0=${formatNumber(probeX)}$ and targets the root $x^*=${formatNumber(exactValue)}$. The first iterate is $x_1=${formatNumber(linearApprox)}$, and the final error is $e=${formatNumber(approxError)}$. The slope at the start is $g'(x_0)=${formatNumber(slopeAtAnchor)}$.`;
  } else {
    summaryText = `The quotient $\\frac{e^{k(x-a)}-1}{x-a}$ is a $0/0$ form at $x=a$. As $x\\to a$, the limit equals $k=${formatNumber(k)}$. At $x=${formatNumber(probeX)}$, the value is $v=${formatNumber(exactValue)}$, with error from $k$ of $e=${formatNumber(approxError)}$.`;
  }

  return {
    mode,
    baseA,
    probeX,
    k,
    exactValue,
    linearApprox,
    approxError,
    slopeAtAnchor,
    lhopitalLimit,
    newtonSteps,
    curveSamples,
    formulaLatex,
    summaryText,
  };
}

export const LINEARIZATION_LHOPITAL_MISSIONS: readonly LabMission<LinearizationLhopitalParams>[] = [
  {
    id: "linearization-lhopital-linear-anchor",
    difficulty: 1,
    xpBonus: 15,
    title: "Tangent Line Near $a=4$",
    prompt:
      "Use the tangent line at $a=4$ for $f(x)=\\sqrt{x}$ to approximate $f(4.25)$ closely. Move $x$ close to the anchor so the linear error stays small.",
    hint:
      "Choose $x=4.25$ with $a=4$ and $k=1$. A small distance $x-a$ makes the tangent approximation very accurate.",
    insightBridge:
      "A tangent line matches the curve and its slope at $a$, so $L(x)=f(a)+f'(a)(x-a)$ is most accurate near $a$.",
    initialParams: { mode: "linearization", baseA: 4, probeX: 5, k: 1 },
    solutionParams: { mode: "linearization", baseA: 4, probeX: 4.25, k: 1 },
    checkWin: (params: LinearizationLhopitalParams): boolean =>
      params.mode === "linearization" &&
      params.baseA === 4 &&
      params.k === 1 &&
      Math.abs(params.probeX - params.baseA) <= 0.25 + 1e-9,
  },
  {
    id: "linearization-lhopital-newton-root",
    difficulty: 2,
    xpBonus: 15,
    title: "Newton Steps to $x=2$",
    prompt:
      "Find the root of $g(x)=x^2-4$ by Newton iteration. Start near $x_0=2.5$ so the iterates converge quickly to $x^*=2$.",
    hint:
      "Use $a=2$ and $k=2$, so $ka=4$. Start at $x_0=2.5$ and watch the error shrink after each step.",
    insightBridge:
      "Newton's method replaces a curve by its tangent line at each step, so $x_{n+1}=x_n-\\frac{g(x_n)}{g'(x_n)}$ converges rapidly near a simple root.",
    initialParams: { mode: "newton", baseA: 2, probeX: 5, k: 2 },
    solutionParams: { mode: "newton", baseA: 2, probeX: 2.5, k: 2 },
    checkWin: (params: LinearizationLhopitalParams): boolean =>
      params.mode === "newton" &&
      params.baseA === 2 &&
      params.k === 2 &&
      Math.abs(params.probeX - 2) <= 0.5 + 1e-9,
  },
  {
    id: "linearization-lhopital-lhopital-slope",
    difficulty: 3,
    xpBonus: 15,
    title: "The $0/0$ Slope Ratio",
    prompt:
      "Evaluate $\\lim_{x\\to 2}\\frac{e^{3(x-2)}-1}{x-2}$ as a $0/0$ form. Move $x$ close to $a=2$ to see the ratio approach $k=3$.",
    hint:
      "Use $a=2$ and $k=3$. Set $x=2.25$, close to $a$, and compare the ratio with $k=3$.",
    insightBridge:
      "L'Hospital's rule replaces a $0/0$ limit by the ratio of derivatives, giving $\\lim_{x\\to a}\\frac{e^{k(x-a)}-1}{x-a}=k$.",
    initialParams: { mode: "lhopital", baseA: 2, probeX: 5, k: 3 },
    solutionParams: { mode: "lhopital", baseA: 2, probeX: 2.25, k: 3 },
    checkWin: (params: LinearizationLhopitalParams): boolean =>
      params.mode === "lhopital" &&
      params.baseA === 2 &&
      params.k === 3 &&
      Math.abs(params.probeX - params.baseA) <= 0.25 + 1e-9,
  },
];
