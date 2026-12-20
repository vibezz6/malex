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

export type PolynomialRootsMode = "cubic-roots" | "rational-asymptote";

export interface PolynomialRootsParams {
  mode: PolynomialRootsMode;
  r1: number;
  r2: number;
  r3: number;
  probeX: number;
}

export interface PolySamplePoint {
  x: number;
  y: number | null;
}

export interface PolynomialRootsAnalysis {
  mode: PolynomialRootsMode;
  r1: number;
  r2: number;
  r3: number;
  probeX: number;
  expandedCoeffs: [number, number, number, number];
  valueAtProbe: number | null;
  isRootAtProbe: boolean;
  verticalAsymptote: number | null;
  removableHoleX: number | null;
  horizontalAsymptote: number | null;
  samples: PolySamplePoint[];
  equationLatex: string;
  summaryText: string;
}

function normalizeZero(value: number): number {
  return value === 0 ? 0 : value;
}

function sanitizeNumber(
  value: number | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  return normalizeZero(Math.min(max, Math.max(min, value)));
}

function formatNumber(value: number): string {
  return String(normalizeZero(value));
}

function formatFactor(root: number): string {
  if (root > 0) {
    return `(x-${formatNumber(root)})`;
  }
  if (root < 0) {
    return `(x+${formatNumber(-root)})`;
  }
  return "(x-0)";
}

function formatExpandedPolynomial(b: number, c: number, d: number): string {
  let result = "x^3";
  if (b !== 0) {
    result += b > 0 ? `+${formatNumber(b)}x^2` : `${formatNumber(b)}x^2`;
  }
  if (c !== 0) {
    result += c > 0 ? `+${formatNumber(c)}x` : `${formatNumber(c)}x`;
  }
  if (d !== 0) {
    result += d > 0 ? `+${formatNumber(d)}` : `${formatNumber(d)}`;
  }
  return result;
}

function formatDisplayValue(value: number): string {
  const rounded = Math.round(value * 10000) / 10000;
  return formatNumber(normalizeZero(rounded));
}

export function analyzePolynomialRoots(
  params: Partial<PolynomialRootsParams> | null | undefined = {},
): PolynomialRootsAnalysis {
  const raw: Partial<PolynomialRootsParams> = params ?? {};
  const mode: PolynomialRootsMode =
    raw.mode === "rational-asymptote" ? "rational-asymptote" : "cubic-roots";
  const r1 = sanitizeNumber(raw.r1, -1, -4, 4);
  const r2 = sanitizeNumber(raw.r2, 2, -4, 4);
  const r3 = sanitizeNumber(raw.r3, 3, -4, 4);
  const probeX = sanitizeNumber(raw.probeX, 0, -5, 5);

  const expandedCoeffs: [number, number, number, number] = [
    1,
    normalizeZero(-(r1 + r2 + r3)),
    normalizeZero(r1 * r2 + r2 * r3 + r1 * r3),
    normalizeZero(-(r1 * r2 * r3)),
  ];

  let valueAtProbe: number | null = null;
  let isRootAtProbe = false;
  let verticalAsymptote: number | null = null;
  let removableHoleX: number | null = null;
  let horizontalAsymptote: number | null = null;

  if (mode === "cubic-roots") {
    const rawValue = (probeX - r1) * (probeX - r2) * (probeX - r3);
    valueAtProbe = Number.isFinite(rawValue) ? normalizeZero(rawValue) : null;
    isRootAtProbe = valueAtProbe !== null && Math.abs(valueAtProbe) < 1e-6;
  } else {
    horizontalAsymptote = 1;
    if (Math.abs(r1 - r3) > 1e-6) {
      removableHoleX = r1;
      verticalAsymptote = r3;
    } else if (Math.abs(r1 - r2) <= 1e-6) {
      removableHoleX = r1;
      verticalAsymptote = null;
    } else {
      removableHoleX = null;
      verticalAsymptote = r3;
    }
    if (Math.abs(probeX - r1) < 1e-6 || Math.abs(probeX - r3) < 1e-6) {
      valueAtProbe = null;
    } else {
      const rawValue = (probeX - r2) / (probeX - r3);
      valueAtProbe = Number.isFinite(rawValue) ? normalizeZero(rawValue) : null;
    }
    isRootAtProbe = valueAtProbe !== null && Math.abs(valueAtProbe) < 1e-6;
  }

  const samples: PolySamplePoint[] = [];
  for (let i = 0; i < 41; i += 1) {
    const x = normalizeZero(-5 + i * 0.25);
    let y: number | null;
    if (mode === "cubic-roots") {
      const rawY = (x - r1) * (x - r2) * (x - r3);
      y = Number.isFinite(rawY) ? normalizeZero(rawY) : null;
    } else if (Math.abs(x - r1) < 0.08 || Math.abs(x - r3) < 0.12) {
      y = null;
    } else {
      const rawY = (x - r2) / (x - r3);
      y = Number.isFinite(rawY) && Math.abs(rawY) <= 20 ? normalizeZero(rawY) : null;
    }
    samples.push({ x, y });
  }

  let equationLatex: string;
  if (mode === "cubic-roots") {
    equationLatex = `P(x)=${formatFactor(r1)}${formatFactor(r2)}${formatFactor(r3)}`;
  } else {
    equationLatex = `R(x)=\\frac{${formatFactor(r1)}${formatFactor(r2)}}{${formatFactor(r1)}${formatFactor(r3)}}`;
  }

  const dollar = "$";
  let summaryText: string;
  if (mode === "cubic-roots") {
    const expanded = formatExpandedPolynomial(
      expandedCoeffs[1],
      expandedCoeffs[2],
      expandedCoeffs[3],
    );
    const factored = `${formatFactor(r1)}${formatFactor(r2)}${formatFactor(r3)}`;
    if (valueAtProbe !== null) {
      summaryText = `The cubic ${dollar}P(x)=${factored}${dollar} expands to ${dollar}${expanded}${dollar} and has roots ${dollar}r_1=${formatNumber(r1)}${dollar}, ${dollar}r_2=${formatNumber(r2)}${dollar}, and ${dollar}r_3=${formatNumber(r3)}${dollar}. At the probe, ${dollar}P(${formatNumber(probeX)})=${formatDisplayValue(valueAtProbe)}${dollar}${isRootAtProbe ? ", so the probe is a root." : ", so the probe is not a root."}`;
    } else {
      summaryText = `The cubic ${dollar}P(x)=${factored}${dollar} expands to ${dollar}${expanded}${dollar} and has roots ${dollar}r_1=${formatNumber(r1)}${dollar}, ${dollar}r_2=${formatNumber(r2)}${dollar}, and ${dollar}r_3=${formatNumber(r3)}${dollar}. At the probe, ${dollar}P(${formatNumber(probeX)})${dollar} is undefined.`;
    }
  } else {
    const factoredRational = `\\frac{${formatFactor(r1)}${formatFactor(r2)}}{${formatFactor(r1)}${formatFactor(r3)}}`;
    let asymptoteText: string;
    if (removableHoleX !== null && verticalAsymptote !== null) {
      asymptoteText = `The removable hole is at ${dollar}x=${formatNumber(removableHoleX)}${dollar} and the vertical asymptote is at ${dollar}x=${formatNumber(verticalAsymptote)}${dollar}.`;
    } else if (removableHoleX !== null) {
      asymptoteText = `The removable hole is at ${dollar}x=${formatNumber(removableHoleX)}${dollar} and there is no vertical asymptote.`;
    } else {
      asymptoteText = `There is no removable hole and the vertical asymptote is at ${dollar}x=${formatNumber(verticalAsymptote ?? r3)}${dollar}.`;
    }
    let probeText: string;
    if (valueAtProbe === null) {
      probeText = `At the probe, ${dollar}R(${formatNumber(probeX)})${dollar} is undefined.`;
    } else if (isRootAtProbe) {
      probeText = `At the probe, ${dollar}R(${formatNumber(probeX)})=${formatDisplayValue(valueAtProbe)}${dollar}, so the probe is a root.`;
    } else {
      probeText = `At the probe, ${dollar}R(${formatNumber(probeX)})=${formatDisplayValue(valueAtProbe)}${dollar}, so the probe is not a root.`;
    }
    summaryText = `For ${dollar}R(x)=${factoredRational}${dollar}, the horizontal asymptote is ${dollar}y=1${dollar}. ${asymptoteText} ${probeText}`;
  }

  return {
    mode,
    r1,
    r2,
    r3,
    probeX,
    expandedCoeffs,
    valueAtProbe,
    isRootAtProbe,
    verticalAsymptote,
    removableHoleX,
    horizontalAsymptote,
    samples,
    equationLatex,
    summaryText,
  };
}

export const POLYNOMIAL_ROOTS_MISSIONS: readonly LabMission<PolynomialRootsParams>[] = [
  {
    id: "polynomial-roots-cubic-root-probe",
    difficulty: 1,
    xpBonus: 15,
    title: "Find a root of $P(x)=(x+1)(x-2)(x-3)$",
    prompt:
      "Move the probe to a value where $P(x)=0$ for $P(x)=(x+1)(x-2)(x-3)$. A root makes the whole product zero.",
    hint: "Test each factor: a factor is zero when $x$ equals its root, such as $x=2$.",
    insightBridge:
      "The Factor Theorem says $P(r)=0$ exactly when $(x-r)$ is a factor of $P(x)$.",
    initialParams: { mode: "cubic-roots", r1: -1, r2: 2, r3: 3, probeX: 0 },
    solutionParams: { mode: "cubic-roots", r1: -1, r2: 2, r3: 3, probeX: 2 },
    checkWin: (params: PolynomialRootsParams): boolean => {
      if (!params) {
        return false;
      }
      const analysis = analyzePolynomialRoots(params);
      return (
        analysis.mode === "cubic-roots" &&
        analysis.probeX === 2 &&
        analysis.isRootAtProbe
      );
    },
  },
  {
    id: "polynomial-roots-removable-hole",
    difficulty: 2,
    xpBonus: 15,
    title: "Spot the removable hole in $R(x)$",
    prompt:
      "Place the probe at the removable hole of $R(x)=\\frac{(x-1)(x+2)}{(x-1)(x-3)}$ so the value is undefined there.",
    hint: "The common factor $(x-1)$ cancels, leaving a hole at $x=1$ but keeping a pole at $x=3$.",
    insightBridge:
      "Canceling a common factor removes a hole, but $x=3$ still makes the simplified denominator zero.",
    initialParams: {
      mode: "rational-asymptote",
      r1: 1,
      r2: -2,
      r3: 3,
      probeX: 0,
    },
    solutionParams: {
      mode: "rational-asymptote",
      r1: 1,
      r2: -2,
      r3: 3,
      probeX: 1,
    },
    checkWin: (params: PolynomialRootsParams): boolean => {
      if (!params) {
        return false;
      }
      const analysis = analyzePolynomialRoots(params);
      return (
        analysis.mode === "rational-asymptote" &&
        analysis.removableHoleX !== null &&
        analysis.verticalAsymptote !== null &&
        analysis.probeX === analysis.removableHoleX &&
        analysis.valueAtProbe === null
      );
    },
  },
  {
    id: "polynomial-roots-cancel-all-factors",
    difficulty: 3,
    xpBonus: 15,
    title: "Cancel every factor so $R(x)$ has no vertical asymptote",
    prompt:
      "Set all three values equal to $2$ so $R(x)=\\frac{(x-2)(x-2)}{(x-2)(x-2)}$ simplifies and has no vertical asymptote.",
    hint:
      "When $r_1=r_2=r_3$, every factor cancels and only the horizontal asymptote $y=1$ remains.",
    insightBridge:
      "Full cancellation leaves only a hole at $x=2$, showing why a common factor can hide or reveal an asymptote.",
    initialParams: {
      mode: "rational-asymptote",
      r1: 2,
      r2: -1,
      r3: 3,
      probeX: 0,
    },
    solutionParams: {
      mode: "rational-asymptote",
      r1: 2,
      r2: 2,
      r3: 2,
      probeX: 0,
    },
    checkWin: (params: PolynomialRootsParams): boolean => {
      if (!params) {
        return false;
      }
      const analysis = analyzePolynomialRoots(params);
      return (
        analysis.mode === "rational-asymptote" &&
        analysis.r1 === 2 &&
        analysis.r2 === 2 &&
        analysis.r3 === 2 &&
        analysis.removableHoleX === 2 &&
        analysis.verticalAsymptote === null &&
        analysis.horizontalAsymptote === 1
      );
    },
  },
];
