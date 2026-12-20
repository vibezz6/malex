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

export type InequalityIntervalMode = "linear-ineq" | "abs-less" | "abs-greater";

export interface InequalityIntervalParams {
  mode: InequalityIntervalMode;
  coeff: number; // integer in [-4, 4] excluding 0 (0 maps to 1)
  center: number; // in [-5, 5] step 0.5
  radius: number; // in [0, 6] step 0.5 (for linear-ineq acts as RHS constant in [-6, 6])
  inclusive: boolean;
}

export interface NumberLineCheck {
  x: number;
  satisfies: boolean;
}

export interface InequalityIntervalAnalysis {
  mode: InequalityIntervalMode;
  coeff: number;
  center: number;
  radius: number;
  inclusive: boolean;
  didSignFlip: boolean;
  leftEndpoint: number | null;
  rightEndpoint: number | null;
  intervalWidth: number | null;
  sampleChecks: NumberLineCheck[];
  inequalityLatex: string;
  intervalLatex: string;
  summaryText: string;
}

function normalizeZero(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.abs(value) < 1e-10 ? 0 : Number(value.toFixed(6));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function sanitizeMode(value: unknown): InequalityIntervalMode {
  if (value === "linear-ineq" || value === "abs-less" || value === "abs-greater") {
    return value;
  }
  return "linear-ineq";
}

function sanitizeCoeff(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 1;
  const rounded = Math.round(clamp(value, -4, 4));
  return rounded === 0 ? 1 : normalizeZero(rounded);
}

function sanitizeHalfStep(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  const clamped = clamp(value, min, max);
  const snapped = Math.round(clamped * 2) / 2;
  return normalizeZero(clamp(snapped, min, max));
}

function fmt(value: number): string {
  const n = normalizeZero(value);
  if (Number.isInteger(n)) return String(n);
  return String(Number(n.toFixed(3)));
}

function formatLinearLeft(coeff: number, center: number): string {
  const xTerm = coeff === 1 ? "x" : coeff === -1 ? "-x" : `${fmt(coeff)}x`;
  if (center === 0) return xTerm;
  return center > 0 ? `${xTerm} + ${fmt(center)}` : `${xTerm} - ${fmt(-center)}`;
}

function formatAbsExpr(center: number): string {
  if (center === 0) return "|x|";
  return center > 0 ? `|x - ${fmt(center)}|` : `|x + ${fmt(-center)}|`;
}

export function analyzeInequalityInterval(
  params: InequalityIntervalParams,
): InequalityIntervalAnalysis {
  const raw: Partial<InequalityIntervalParams> =
    params && typeof params === "object" ? params : {};

  const mode = sanitizeMode(raw.mode);
  const coeff = sanitizeCoeff(raw.coeff);
  const center = sanitizeHalfStep(raw.center, -5, 5, 0);
  const radius =
    mode === "linear-ineq"
      ? sanitizeHalfStep(raw.radius, -6, 6, 4)
      : sanitizeHalfStep(raw.radius, 0, 6, 2);
  const inclusive = Boolean(raw.inclusive);

  let didSignFlip = false;
  let leftEndpoint: number | null = null;
  let rightEndpoint: number | null = null;
  let intervalWidth: number | null = null;

  if (mode === "linear-ineq") {
    const bound = normalizeZero((radius - center) / coeff);
    didSignFlip = coeff < 0;
    if (coeff > 0) {
      rightEndpoint = bound;
    } else {
      leftEndpoint = bound;
    }
    intervalWidth = null;
  } else {
    leftEndpoint = normalizeZero(center - radius);
    rightEndpoint = normalizeZero(center + radius);
    intervalWidth = normalizeZero(2 * radius);
  }

  const sampleChecks: NumberLineCheck[] = [];
  for (let x = -6; x <= 6; x += 1) {
    let satisfies = false;
    if (mode === "linear-ineq") {
      const lhs = coeff * x + center;
      satisfies = inclusive ? lhs <= radius + 1e-9 : lhs < radius - 1e-9;
    } else if (mode === "abs-less") {
      const dist = Math.abs(x - center);
      satisfies = inclusive ? dist <= radius + 1e-9 : dist < radius - 1e-9;
    } else {
      const dist = Math.abs(x - center);
      satisfies = inclusive ? dist >= radius - 1e-9 : dist > radius + 1e-9;
    }
    sampleChecks.push({ x, satisfies });
  }

  let inequalityLatex = "";
  let intervalLatex = "";
  let summaryText = "";

  if (mode === "linear-ineq") {
    const op = inclusive ? "\\le" : "<";
    inequalityLatex = `${formatLinearLeft(coeff, center)} ${op} ${fmt(radius)}`;
    const bound = coeff > 0 ? (rightEndpoint ?? 0) : (leftEndpoint ?? 0);
    if (coeff > 0) {
      intervalLatex = inclusive ? `(-\\infty, ${fmt(bound)}]` : `(-\\infty, ${fmt(bound)})`;
      summaryText = `Dividing by positive $${fmt(coeff)}$ keeps the direction: $x ${op} ${fmt(bound)}$ on $${intervalLatex}$.`;
    } else {
      const flippedOp = inclusive ? "\\ge" : ">";
      intervalLatex = inclusive ? `[${fmt(bound)}, \\infty)` : `(${fmt(bound)}, \\infty)`;
      summaryText = `Dividing by negative $${fmt(coeff)}$ flips the inequality to $x ${flippedOp} ${fmt(bound)}$, shading $${intervalLatex}$.`;
    }
  } else if (mode === "abs-less") {
    const op = inclusive ? "\\le" : "<";
    const absExpr = formatAbsExpr(center);
    const L = fmt(leftEndpoint ?? 0);
    const R = fmt(rightEndpoint ?? 0);
    inequalityLatex = `${absExpr} ${op} ${fmt(radius)}`;
    intervalLatex = inclusive ? `[${L}, ${R}]` : `(${L}, ${R})`;
    summaryText = `Points within distance $${fmt(radius)}$ of center $${fmt(center)}$ form the interval $${intervalLatex}$ of width $${fmt(intervalWidth ?? 0)}$.`;
  } else {
    const op = inclusive ? "\\ge" : ">";
    const absExpr = formatAbsExpr(center);
    const L = fmt(leftEndpoint ?? 0);
    const R = fmt(rightEndpoint ?? 0);
    inequalityLatex = `${absExpr} ${op} ${fmt(radius)}`;
    intervalLatex = inclusive
      ? `(-\\infty, ${L}] \\cup [${R}, \\infty)`
      : `(-\\infty, ${L}) \\cup (${R}, \\infty)`;
    summaryText = `Points at least distance $${fmt(radius)}$ from $${fmt(center)}$ split into two rays: $${intervalLatex}$.`;
  }

  return {
    mode,
    coeff,
    center,
    radius,
    inclusive,
    didSignFlip,
    leftEndpoint,
    rightEndpoint,
    intervalWidth,
    sampleChecks,
    inequalityLatex,
    intervalLatex,
    summaryText,
  };
}

export const INEQUALITY_INTERVAL_MISSIONS: readonly LabMission<InequalityIntervalParams>[] = [
  {
    id: "inequality-interval-sign-flip",
    difficulty: 1,
    xpBonus: 15,
    title: "Trigger the Negative Sign Flip",
    prompt:
      "In Linear mode, set $a = -2$, constant $c = 4$, and RHS $r = 6$ (inclusive $\\le$) so dividing by $-2$ flips the ray to $x \\ge -1$.",
    hint: "Set coefficient $a = -2$ so dividing both sides of $-2x + 4 \\le 6$ reverses the inequality direction.",
    insightBridge:
      "Multiplying or dividing by a negative reflects the entire number line, reversing $\\le$ into $\\ge$.",
    initialParams: { mode: "linear-ineq", coeff: 2, center: 4, radius: 6, inclusive: true },
    solutionParams: { mode: "linear-ineq", coeff: -2, center: 4, radius: 6, inclusive: true },
    checkWin: (params) => {
      const res = analyzeInequalityInterval(params);
      return (
        res.mode === "linear-ineq" &&
        res.didSignFlip &&
        res.inclusive &&
        res.leftEndpoint !== null &&
        Math.abs(res.leftEndpoint - -1) < 1e-6
      );
    },
  },
  {
    id: "inequality-interval-abs-band",
    difficulty: 2,
    xpBonus: 15,
    title: "Capture a Closed Distance Band",
    prompt:
      "Switch to $|x - c| \\le r$ mode and build the closed interval $[-1, 5]$ centered at $c = 2$ with radius $r = 3$.",
    hint: "The center $c$ is the midpoint of $[-1, 5]$ and the radius $r$ is half its total width $6$.",
    insightBridge:
      "Every bounded interval $[L, R]$ is a single distance statement $|x - c| \\le r$ with $c = \\frac{L+R}{2}$ and $r = \\frac{R-L}{2}$.",
    initialParams: { mode: "abs-less", coeff: 1, center: 0, radius: 2, inclusive: true },
    solutionParams: { mode: "abs-less", coeff: 1, center: 2, radius: 3, inclusive: true },
    checkWin: (params) => {
      const res = analyzeInequalityInterval(params);
      return (
        res.mode === "abs-less" &&
        res.inclusive &&
        res.leftEndpoint !== null &&
        res.rightEndpoint !== null &&
        Math.abs(res.leftEndpoint - -1) < 1e-6 &&
        Math.abs(res.rightEndpoint - 5) < 1e-6
      );
    },
  },
  {
    id: "inequality-interval-abs-rays",
    difficulty: 3,
    xpBonus: 15,
    title: "Split into Strict Outer Rays",
    prompt:
      "Switch to $|x - c| > r$ (strict, not inclusive) with center $c = 1$ and radius $r = 2$ so the open rays cover $(-\\infty, -1) \\cup (3, \\infty)$.",
    hint: "Toggle Inclusive off for strict $>$, center at $c = 1$, and widen radius to $r = 2$.",
    insightBridge:
      "Strict $|x - c| > r$ excludes the endpoints $c \\pm r$ with open circles and keeps only points farther than $r$ from $c$.",
    initialParams: { mode: "abs-greater", coeff: 1, center: 0, radius: 1, inclusive: true },
    solutionParams: { mode: "abs-greater", coeff: 1, center: 1, radius: 2, inclusive: false },
    checkWin: (params) => {
      const res = analyzeInequalityInterval(params);
      return (
        res.mode === "abs-greater" &&
        !res.inclusive &&
        res.leftEndpoint !== null &&
        res.rightEndpoint !== null &&
        Math.abs(res.leftEndpoint - -1) < 1e-6 &&
        Math.abs(res.rightEndpoint - 3) < 1e-6
      );
    },
  },
];
