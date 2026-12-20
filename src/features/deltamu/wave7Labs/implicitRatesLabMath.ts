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

export type ImplicitRatesMode = "product-rect" | "implicit-circle" | "ladder-rate";

export interface ImplicitRatesParams {
  mode: ImplicitRatesMode;
  a: number;
  b: number;
  rateA: number;
}

export interface ImplicitRatesAnalysis {
  mode: ImplicitRatesMode;
  a: number;
  b: number;
  rateA: number;
  area: number;
  radius: number;
  primaryRate: number;
  secondaryMetric: number;
  constraintResidual: number;
  formulaLatex: string;
  summaryText: string;
}

function clampFinite(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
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

function isValidMode(value: unknown): value is ImplicitRatesMode {
  return (
    value === "product-rect" ||
    value === "implicit-circle" ||
    value === "ladder-rate"
  );
}

function formatValue(value: number): string {
  if (!Number.isFinite(value)) {
    return "0";
  }
  const rounded = Math.round(value * 1000) / 1000;
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

function matchesSolution(
  params: ImplicitRatesParams | null | undefined,
  expected: ImplicitRatesParams,
): boolean {
  if (params === null || params === undefined) {
    return false;
  }
  return (
    params.mode === expected.mode &&
    Math.abs(params.a - expected.a) <= 1e-9 &&
    Math.abs(params.b - expected.b) <= 1e-9 &&
    Math.abs(params.rateA - expected.rateA) <= 1e-9
  );
}

export function analyzeImplicitRates(
  params: Partial<ImplicitRatesParams> | null | undefined = {},
): ImplicitRatesAnalysis {
  const input: Partial<ImplicitRatesParams> = params ?? {};
  const mode: ImplicitRatesMode = isValidMode(input.mode)
    ? input.mode
    : "product-rect";
  const a = clampFinite(input.a, 4, 1, 6);
  const b = clampFinite(input.b, 3, 1, 6);
  const rateA = clampFinite(input.rateA, 2, -3, 3);

  const area = a * b;
  const radius = Math.hypot(a, b);

  let primaryRate: number;
  let secondaryMetric: number;
  let constraintResidual: number;
  let formulaLatex: string;
  let summaryText: string;

  if (mode === "product-rect") {
    primaryRate = a * 1 + b * rateA;
    secondaryMetric = rateA * 1;
    constraintResidual = 0;
    formulaLatex = "\\frac{dA}{dt}=v\\frac{du}{dt}+u\\frac{dv}{dt}";
    summaryText = `For $u=${formatValue(a)}$, $v=${formatValue(b)}$, $\\frac{du}{dt}=${formatValue(rateA)}$ and $\\frac{dv}{dt}=1$, the area rate is $\\frac{dA}{dt}=${formatValue(primaryRate)}$.`;
  } else if (mode === "implicit-circle") {
    primaryRate = -a / b;
    secondaryMetric = b / a;
    constraintResidual = primaryRate * secondaryMetric + 1;
    formulaLatex =
      "2x\\frac{dy}{dx}+2y=0\\Rightarrow\\frac{dy}{dx}=-\\frac{x}{y}";
    summaryText = `At $(${formatValue(a)},${formatValue(b)})$ on $x^2+y^2=${formatValue(radius * radius)}$, the tangent slope is $\\frac{dy}{dx}=${formatValue(primaryRate)}$ and the normal slope is $\\frac{y}{x}=${formatValue(secondaryMetric)}$.`;
  } else {
    primaryRate = -(a / b) * rateA;
    secondaryMetric = Math.abs(primaryRate);
    constraintResidual = a * rateA + b * primaryRate;
    formulaLatex =
      "x^2+y^2=L^2\\Rightarrow\\frac{dy}{dt}=-\\frac{x}{y}\\frac{dx}{dt}";
    summaryText = `For $x=${formatValue(a)}$, $y=${formatValue(b)}$ and $\\frac{dx}{dt}=${formatValue(rateA)}$, the height rate is $\\frac{dy}{dt}=${formatValue(primaryRate)}$ with speed $s=${formatValue(secondaryMetric)}$.`;
  }

  return {
    mode,
    a,
    b,
    rateA,
    area,
    radius,
    primaryRate,
    secondaryMetric,
    constraintResidual,
    formulaLatex,
    summaryText,
  };
}

export const IMPLICIT_RATES_MISSIONS: readonly LabMission<ImplicitRatesParams>[] = [
  {
    id: "implicit-rates-product-rect",
    difficulty: 1,
    xpBonus: 15,
    title: "Product Rule: Expanding Rectangle Area $\\frac{dA}{dt}$",
    prompt:
      "A rectangle has sides $u=4$ and $v=3$, with $\\frac{du}{dt}=2$ and $\\frac{dv}{dt}=1$. Set the parameters to this expanding rectangle and find its area rate $\\frac{dA}{dt}$.",
    hint:
      "Differentiate $A=uv$ with the product rule, then substitute $\\frac{du}{dt}=2$ and $\\frac{dv}{dt}=1$.",
    insightBridge:
      "The product rule adds both changing sides, unlike multiplying the two rates together in $\\frac{du}{dt}\\cdot\\frac{dv}{dt}$.",
    initialParams: { mode: "product-rect", a: 4, b: 3, rateA: 1 },
    solutionParams: { mode: "product-rect", a: 4, b: 3, rateA: 2 },
    checkWin: (params: ImplicitRatesParams) =>
      matchesSolution(params, { mode: "product-rect", a: 4, b: 3, rateA: 2 }),
  },
  {
    id: "implicit-rates-implicit-circle",
    difficulty: 2,
    xpBonus: 15,
    title: "Implicit Circle: Tangent Slope $\\frac{dy}{dx}$",
    prompt:
      "On the circle $x^2+y^2=25$ at the point $(4,3)$, use implicit differentiation to find the tangent slope $\\frac{dy}{dx}$.",
    hint:
      "Differentiate $x^2+y^2=25$ with respect to $x$, then substitute $x=4$ and $y=3$.",
    insightBridge:
      "The tangent slope $\\frac{dy}{dx}$ is the negative reciprocal of the radial slope $\\frac{y}{x}$, so it points perpendicular to the radius.",
    initialParams: { mode: "implicit-circle", a: 3, b: 4, rateA: 0 },
    solutionParams: { mode: "implicit-circle", a: 4, b: 3, rateA: 0 },
    checkWin: (params: ImplicitRatesParams) =>
      matchesSolution(params, { mode: "implicit-circle", a: 4, b: 3, rateA: 0 }),
  },
  {
    id: "implicit-rates-ladder-rate",
    difficulty: 3,
    xpBonus: 15,
    title: "Sliding Ladder: Related Rate $\\frac{dy}{dt}$",
    prompt:
      "A ladder of length $5$ has its base at $x=4$ and top at $y=3$, with $\\frac{dx}{dt}=2$. Set the parameters to this ladder and find $\\frac{dy}{dt}$.",
    hint:
      "Start from $x^2+y^2=25$, differentiate with respect to $t$, then substitute $x=4$, $y=3$ and $\\frac{dx}{dt}=2$.",
    insightBridge:
      "The ladder shows how one related rate forces another through a fixed-length constraint $x^2+y^2=L^2$.",
    initialParams: { mode: "ladder-rate", a: 3, b: 4, rateA: 1 },
    solutionParams: { mode: "ladder-rate", a: 4, b: 3, rateA: 2 },
    checkWin: (params: ImplicitRatesParams) =>
      matchesSolution(params, { mode: "ladder-rate", a: 4, b: 3, rateA: 2 }),
  },
];
