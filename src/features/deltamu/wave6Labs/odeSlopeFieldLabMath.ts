export type OdePresetId = "exponential" | "logistic" | "linear-x";

export interface OdeSlopeFieldParams {
  preset: OdePresetId;
  k: number;
  y0: number;
}

export interface SlopeSegment {
  x: number;
  y: number;
  slope: number;
}

export interface SolutionPoint {
  x: number;
  y: number;
}

export interface OdeSlopeFieldAnalysis {
  preset: OdePresetId;
  k: number;
  y0: number;
  slopeAtOrigin: number;
  yAtOne: number;
  isEquilibrium: boolean;
  odeLatex: string;
  solutionLatex: string;
  field: SlopeSegment[];
  curve: SolutionPoint[];
  summaryText: string;
}

export interface LabMission<TParams> {
  id: string;
  title: string;
  prompt: string;
  hint: string;
  insightBridge: string;
  durationSeconds: number;
  difficulty: 1 | 2 | 3;
  xpBonus: number;
  initialParams: TParams;
  solutionParams: TParams;
  checkWin: (params: TParams) => boolean;
}

function clampNumber(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  if (Number.isInteger(value)) return value.toString();
  let text = value.toFixed(4);
  while (text.endsWith("0")) text = text.slice(0, -1);
  if (text.endsWith(".")) text = text.slice(0, -1);
  return text;
}

export function analyzeOdeSlopeField(params: OdeSlopeFieldParams): OdeSlopeFieldAnalysis {
  const input: unknown = params;
  let preset: OdePresetId = "exponential";
  let k = 0;
  let y0 = 0;
  if (input !== null && typeof input === "object") {
    const record = input as Record<string, unknown>;
    if (
      record.preset === "exponential" ||
      record.preset === "logistic" ||
      record.preset === "linear-x"
    ) {
      preset = record.preset;
    }
    if (typeof record.k === "number" && Number.isFinite(record.k)) {
      k = clampNumber(record.k, -2, 2);
    }
    if (typeof record.y0 === "number" && Number.isFinite(record.y0)) {
      y0 = clampNumber(record.y0, -10, 10);
    }
  }

  const slopeAt = (x: number, y: number): number => {
    let slope = 0;
    if (preset === "exponential") {
      slope = k * y;
    } else if (preset === "logistic") {
      slope = k * y * (1 - y / 4);
    } else {
      slope = k * x;
    }
    return Number.isFinite(slope) ? slope : 0;
  };

  const solutionAt = (x: number): number => {
    let value = 0;
    if (preset === "exponential") {
      const exponent = clampNumber(k * x, -50, 50);
      value = y0 * Math.exp(exponent);
    } else if (preset === "logistic") {
      if (Math.abs(y0) < 1e-9) {
        value = 0;
      } else if (Math.abs(y0 - 4) < 1e-9) {
        value = 4;
      } else {
        const ratio = (4 - y0) / y0;
        const exponent = clampNumber(-k * x, -50, 50);
        const denominator = 1 + ratio * Math.exp(exponent);
        if (Math.abs(denominator) < 1e-9) {
          value = denominator < 0 ? -6 : 6;
        } else {
          value = 4 / denominator;
        }
      }
    } else {
      value = y0 + 0.5 * k * x * x;
    }
    return Number.isFinite(value) ? value : 0;
  };

  let isEquilibrium = false;
  if (preset === "exponential") {
    isEquilibrium = Math.abs(y0) < 1e-9 || Math.abs(k) < 1e-9;
  } else if (preset === "logistic") {
    isEquilibrium =
      Math.abs(y0) < 1e-9 || Math.abs(y0 - 4) < 1e-9 || Math.abs(k) < 1e-9;
  } else {
    isEquilibrium = Math.abs(k) < 1e-9;
  }

  const slopeAtOrigin = slopeAt(0, y0);
  const yAtOneRaw = solutionAt(1);
  const yAtOne =
    preset === "logistic" ? clampNumber(yAtOneRaw, -6, 6) : yAtOneRaw;

  const gridValues = [-3, -2, -1, 0, 1, 2, 3];
  const field: SlopeSegment[] = [];
  for (const x of gridValues) {
    for (const y of gridValues) {
      field.push({ x, y, slope: slopeAt(x, y) });
    }
  }

  const curve: SolutionPoint[] = [];
  for (let i = 0; i <= 40; i++) {
    const x = Number((-3 + i * 0.15).toFixed(10));
    const rawY = solutionAt(x);
    const y = Number(clampNumber(rawY, -6, 6).toFixed(10));
    curve.push({ x, y });
  }

  let odeLatex = "";
  let solutionLatex = "";
  if (preset === "exponential") {
    odeLatex = `\\frac{dy}{dx} = ${formatNumber(k)} y`;
    solutionLatex = `y(x) = ${formatNumber(y0)} e^{(${formatNumber(k)}) x}`;
  } else if (preset === "logistic") {
    odeLatex = `\\frac{dy}{dx} = ${formatNumber(k)} y \\left(1 - \\frac{y}{4}\\right)`;
    if (Math.abs(y0) < 1e-9) {
      solutionLatex = "y(x) = 0";
    } else if (Math.abs(y0 - 4) < 1e-9) {
      solutionLatex = "y(x) = 4";
    } else {
      const ratio = (4 - y0) / y0;
      solutionLatex = `y(x) = \\frac{4}{1 + (${formatNumber(ratio)}) e^{-(${formatNumber(k)}) x}}`;
    }
  } else {
    odeLatex = `\\frac{dy}{dx} = ${formatNumber(k)} x`;
    if (k >= 0) {
      solutionLatex = `y(x) = ${formatNumber(y0)} + \\frac{1}{2} (${formatNumber(k)}) x^{2}`;
    } else {
      solutionLatex = `y(x) = ${formatNumber(y0)} - \\frac{1}{2} (${formatNumber(Math.abs(k))}) x^{2}`;
    }
  }

  const equilibriumSuffix = isEquilibrium
    ? " This is an equilibrium solution."
    : "";
  const summaryText: string = `For $k = ${formatNumber(k)}$ and $y(0) = ${formatNumber(y0)}$, the initial slope is $s = ${formatNumber(slopeAtOrigin)}$ and $y(1) = ${formatNumber(yAtOne)}$. The field contains 49 segments and the curve contains 41 points.${equilibriumSuffix}`;

  return {
    preset,
    k,
    y0,
    slopeAtOrigin,
    yAtOne,
    isEquilibrium,
    odeLatex,
    solutionLatex,
    field,
    curve,
    summaryText,
  };
}

function matchesParams(
  params: OdeSlopeFieldParams,
  preset: OdePresetId,
  k: number,
  y0: number,
): boolean {
  if (params === null || typeof params !== "object") return false;
  const record = params as unknown as Record<string, unknown>;
  return (
    record.preset === preset &&
    typeof record.k === "number" &&
    Number.isFinite(record.k) &&
    Math.abs(record.k - k) < 1e-9 &&
    typeof record.y0 === "number" &&
    Number.isFinite(record.y0) &&
    Math.abs(record.y0 - y0) < 1e-9
  );
}

export const ODE_SLOPE_FIELD_MISSIONS: readonly LabMission<OdeSlopeFieldParams>[] = [
  {
    id: "ode-slope-field-equilibrium",
    title: "Find the equilibrium at $y(0) = 0$",
    prompt:
      "Use the exponential model $\\frac{dy}{dx} = k y$ with $k = 0.5$ and set $y(0) = 0$ to find the constant solution.",
    hint: "When $y = 0$, the slope $k y$ is $0$ at every point, so the curve stays flat.",
    insightBridge:
      "Equilibrium solutions satisfy $\\frac{dy}{dx} = 0$, and they appear as horizontal lines in a slope field.",
    durationSeconds: 120,
    difficulty: 1,
    xpBonus: 15,
    initialParams: { preset: "exponential", k: 0.5, y0: 1 },
    solutionParams: { preset: "exponential", k: 0.5, y0: 0 },
    checkWin: (params) => matchesParams(params, "exponential", 0.5, 0),
  },
  {
    id: "ode-slope-field-carrying-capacity",
    title: "Reach the carrying capacity $y = 4$",
    prompt:
      "Use the logistic model $\\frac{dy}{dx} = k y \\left(1 - \\frac{y}{4}\\right)$ with $k = 0.5$ and set $y(0) = 4$ to sit at the carrying capacity.",
    hint: "When $y = 4$, the factor $1 - \\frac{y}{4}$ becomes $0$, so the slope is $0$.",
    insightBridge:
      "The logistic equation bends growth toward a ceiling, and the slope field flattens near both equilibria $y = 0$ and $y = 4$.",
    durationSeconds: 150,
    difficulty: 2,
    xpBonus: 15,
    initialParams: { preset: "logistic", k: 0.5, y0: 1 },
    solutionParams: { preset: "logistic", k: 0.5, y0: 4 },
    checkWin: (params) => matchesParams(params, "logistic", 0.5, 4),
  },
  {
    id: "ode-slope-field-parabola",
    title: "Grow a parabola with $\\frac{dy}{dx} = x$",
    prompt:
      "Use the linear model $\\frac{dy}{dx} = k x$ with $k = 1$ and $y(0) = 1$ to trace the parabola $y(x) = 1 + \\frac{1}{2} x^{2}$.",
    hint: "The slope depends only on $x$, so segments in the same column all tilt the same way.",
    insightBridge:
      "Separating $dy$ from $dx$ gives a quadratic curve, and the slope field tilts more steeply for larger values of $x$.",
    durationSeconds: 120,
    difficulty: 3,
    xpBonus: 15,
    initialParams: { preset: "linear-x", k: 1, y0: 0 },
    solutionParams: { preset: "linear-x", k: 1, y0: 1 },
    checkWin: (params) => matchesParams(params, "linear-x", 1, 1),
  },
];
