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

export type IntegrationTechMode = "u-sub" | "ibp-area" | "partial-frac";

export interface IntegrationTechParams {
  mode: IntegrationTechMode;
  a: number;
  b: number;
  k: number;
}

export interface IntegralCurveSample {
  x: number;
  y: number;
}

export interface IntegrationTechAnalysis {
  mode: IntegrationTechMode;
  a: number;
  b: number;
  k: number;
  exactIntegral: number;
  componentA: number;
  componentB: number;
  identityResidual: number;
  samples: IntegralCurveSample[];
  formulaLatex: string;
  summaryText: string;
}

function clampFinite(value: number, min: number, max: number, fallback: number): number {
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

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) {
    return "0";
  }
  const rounded = Math.round(value * 1000000) / 1000000;
  return String(rounded);
}

function inlineMath(content: string): string {
  return "$" + content + "$";
}

export function analyzeIntegrationTech(params: IntegrationTechParams): IntegrationTechAnalysis {
  const modeInput = params?.mode;
  const mode: IntegrationTechMode =
    modeInput === "ibp-area" || modeInput === "partial-frac" ? modeInput : "u-sub";

  const a = clampFinite(params?.a ?? NaN, 0, 3, 0);
  const k = clampFinite(params?.k ?? NaN, 1, 3, 1);
  const bMin = Math.min(4, a + 0.5);
  const b = clampFinite(params?.b ?? NaN, bMin, 4, bMin);

  let componentA: number;
  let componentB: number;
  let exactIntegral: number;
  let identityResidual: number;
  let formulaLatex: string;
  let summaryText: string;

  if (mode === "u-sub") {
    componentA = k * a * a + 1;
    componentB = k * b * b + 1;
    exactIntegral = 0.5 * (componentB * componentB - componentA * componentA);
    identityResidual = 0;
    formulaLatex =
      "\\int_{a}^{b} 2kx\\left(kx^2+1\\right)\\,dx = \\frac{1}{2}\\left[\\left(kb^2+1\\right)^2 - \\left(ka^2+1\\right)^2\\right]";
    summaryText =
      "Using " +
      inlineMath("u = kx^2+1") +
      ", the integral of " +
      inlineMath("2kx(kx^2+1)") +
      " from " +
      inlineMath(formatNumber(a)) +
      " to " +
      inlineMath(formatNumber(b)) +
      " with " +
      inlineMath("k=" + formatNumber(k)) +
      " equals " +
      inlineMath(formatNumber(exactIntegral)) +
      ".";
  } else if (mode === "ibp-area") {
    componentA = k * b * Math.exp(b) - k * a * Math.exp(a);
    componentB = k * (Math.exp(b) - Math.exp(a));
    exactIntegral = componentA - componentB;
    identityResidual = exactIntegral + componentB - componentA;
    formulaLatex =
      "\\int_{a}^{b} kx e^{x}\\,dx = \\left[kxe^{x}\\right]_{a}^{b} - k\\left[e^{x}\\right]_{a}^{b}";
    summaryText =
      "Using integration by parts for " +
      inlineMath("kx e^{x}") +
      ", the integral from " +
      inlineMath(formatNumber(a)) +
      " to " +
      inlineMath(formatNumber(b)) +
      " with " +
      inlineMath("k=" + formatNumber(k)) +
      " equals " +
      inlineMath(formatNumber(exactIntegral)) +
      ".";
  } else {
    componentA = k * (Math.log(b + 1) - Math.log(a + 1));
    componentB = -k * (Math.log(b + 2) - Math.log(a + 2));
    exactIntegral = componentA + componentB;
    identityResidual =
      exactIntegral - k * Math.log(((b + 1) * (a + 2)) / ((a + 1) * (b + 2)));
    formulaLatex =
      "\\int_{a}^{b} \\frac{k}{(x+1)(x+2)}\\,dx = k\\left(\\ln(x+1)-\\ln(x+2)\\right)\\Big|_{a}^{b}";
    summaryText =
      "Using partial fractions for " +
      inlineMath("\\frac{k}{(x+1)(x+2)}") +
      ", the integral from " +
      inlineMath(formatNumber(a)) +
      " to " +
      inlineMath(formatNumber(b)) +
      " with " +
      inlineMath("k=" + formatNumber(k)) +
      " equals " +
      inlineMath(formatNumber(exactIntegral)) +
      ".";
  }

  const sampleCount = 33;
  const samples: IntegralCurveSample[] = [];
  for (let i = 0; i < sampleCount; i += 1) {
    const t = i / (sampleCount - 1);
    let x = a + (b - a) * t;
    if (i === 0) {
      x = a;
    }
    if (i === sampleCount - 1) {
      x = b;
    }
    let y: number;
    if (mode === "u-sub") {
      y = 2 * k * x * (k * x * x + 1);
    } else if (mode === "ibp-area") {
      y = k * x * Math.exp(x);
    } else {
      y = k / ((x + 1) * (x + 2));
    }
    if (!Number.isFinite(y)) {
      y = 0;
    }
    if (!Number.isFinite(x)) {
      x = a;
    }
    samples.push({ x, y });
  }

  return {
    mode,
    a,
    b,
    k,
    exactIntegral,
    componentA,
    componentB,
    identityResidual,
    samples,
    formulaLatex,
    summaryText,
  };
}

export const INTEGRATION_TECH_MISSIONS: readonly LabMission<IntegrationTechParams>[] = [
  {
    id: "integration-tech-u-sub",
    difficulty: 1,
    xpBonus: 15,
    title: "U-Substitution with $u = kx^2+1$",
    prompt:
      "Evaluate the integral of $2kx(kx^2+1)$ from $0$ to $2$ by setting $u = kx^2+1$ and using $k=1$.",
    hint:
      "Set $u = kx^2+1$ so that $du = 2kx dx$, then rewrite the integral in terms of $u$.",
    insightBridge:
      "The same substitution idea handles a function of $x$ by choosing $u$ as the inside expression and matching $du$ to a factor in the integrand.",
    initialParams: { mode: "u-sub", a: 0, b: 1, k: 1 },
    solutionParams: { mode: "u-sub", a: 0, b: 2, k: 1 },
    checkWin: (params: IntegrationTechParams): boolean =>
      params?.mode === "u-sub" &&
      Math.abs(params.a - 0) < 1e-9 &&
      Math.abs(params.b - 2) < 1e-9 &&
      Math.abs(params.k - 1) < 1e-9,
  },
  {
    id: "integration-tech-ibp-area",
    difficulty: 2,
    xpBonus: 15,
    title: "Integration by Parts for $kx e^{x}$",
    prompt:
      "Integrate $kx e^{x}$ from $1$ to $3$ using $u = kx$ and $dv = e^{x} dx$ with $k=2$.",
    hint:
      "Choose $u = kx$ and $dv = e^{x} dx$, then compute $uv$ minus the integral of $v du$.",
    insightBridge:
      "Integration by parts turns a product into a boundary term plus a simpler integral, and the same pattern helps when a polynomial meets an exponential.",
    initialParams: { mode: "ibp-area", a: 0, b: 1, k: 1 },
    solutionParams: { mode: "ibp-area", a: 1, b: 3, k: 2 },
    checkWin: (params: IntegrationTechParams): boolean =>
      params?.mode === "ibp-area" &&
      Math.abs(params.a - 1) < 1e-9 &&
      Math.abs(params.b - 3) < 1e-9 &&
      Math.abs(params.k - 2) < 1e-9,
  },
  {
    id: "integration-tech-partial-frac",
    difficulty: 3,
    xpBonus: 15,
    title: "Partial Fractions for $\\frac{k}{(x+1)(x+2)}$",
    prompt:
      "Split $\\frac{k}{(x+1)(x+2)}$ into $\\frac{k}{x+1} - \\frac{k}{x+2}$ and integrate from $0$ to $3$ with $k=2$.",
    hint:
      "Write the integrand as $\\frac{k}{x+1} - \\frac{k}{x+2}$, then integrate each logarithm term separately.",
    insightBridge:
      "Partial fractions works because distinct linear factors such as $x+1$ and $x+2$ split one rational function into simpler logarithmic pieces, a pattern that also appears when products of shifted terms are integrated.",
    initialParams: { mode: "partial-frac", a: 0, b: 1, k: 1 },
    solutionParams: { mode: "partial-frac", a: 0, b: 3, k: 2 },
    checkWin: (params: IntegrationTechParams): boolean =>
      params?.mode === "partial-frac" &&
      Math.abs(params.a - 0) < 1e-9 &&
      Math.abs(params.b - 3) < 1e-9 &&
      Math.abs(params.k - 2) < 1e-9,
  },
];
