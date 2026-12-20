export type PolarCurveKind = "rose" | "limacon" | "circle";

export interface ParametricPolarParams {
  kind: PolarCurveKind;
  a: number;
  k: number;
  thetaDeg: number;
}

export interface PolarSamplePoint {
  thetaRad: number;
  r: number;
  x: number;
  y: number;
}

export interface ParametricPolarAnalysis {
  kind: PolarCurveKind;
  a: number;
  k: number;
  thetaDeg: number;
  thetaRad: number;
  rAtProbe: number;
  xAtProbe: number;
  yAtProbe: number;
  petalCount: number | null;
  hasInnerLoop: boolean;
  equationLatex: string;
  samples: PolarSamplePoint[];
  summaryText: string;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function sanitizeNumber(value: unknown, fallback: number): number {
  return isFiniteNumber(value) ? value : fallback;
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function snapNumber(value: number, step: number): number {
  return Math.round(value / step) * step;
}

function formatNumber(value: number): string {
  const rounded = Math.round(value * 10000) / 10000;
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

function formatDisplay(value: number): string {
  const rounded = Math.round(value * 1000) / 1000;
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

function computeRadius(
  kind: PolarCurveKind,
  a: number,
  k: number,
  thetaRad: number
): number {
  if (kind === "rose") {
    return a * Math.cos(k * thetaRad);
  }
  if (kind === "limacon") {
    return a + k * Math.cos(thetaRad);
  }
  return 2 * a * Math.cos(thetaRad);
}

export function analyzeParametricPolar(
  params: ParametricPolarParams
): ParametricPolarAnalysis {
  const raw: Partial<ParametricPolarParams> =
    params && typeof params === "object" ? params : {};

  const kind: PolarCurveKind =
    raw.kind === "rose" || raw.kind === "limacon" || raw.kind === "circle"
      ? raw.kind
      : "rose";

  const a = clampNumber(
    snapNumber(clampNumber(sanitizeNumber(raw.a, 2), 1, 4), 0.5),
    1,
    4
  );

  let k: number;
  if (kind === "rose") {
    k = clampNumber(Math.round(sanitizeNumber(raw.k, 3)), 1, 5);
  } else {
    k = clampNumber(sanitizeNumber(raw.k, 1), 0, 4);
  }

  const thetaDeg = clampNumber(
    snapNumber(clampNumber(sanitizeNumber(raw.thetaDeg, 0), 0, 360), 5),
    0,
    360
  );

  const thetaRad = (thetaDeg * Math.PI) / 180;
  const rAtProbe = computeRadius(kind, a, k, thetaRad);
  const xAtProbe = rAtProbe * Math.cos(thetaRad);
  const yAtProbe = rAtProbe * Math.sin(thetaRad);

  const petalCount: number | null =
    kind === "rose" ? (k % 2 === 1 ? k : 2 * k) : null;
  const hasInnerLoop = kind === "limacon" && k > a;

  let equationLatex: string;
  if (kind === "rose") {
    equationLatex =
      k === 1
        ? `r = ${formatNumber(a)} \\cos(\\theta)`
        : `r = ${formatNumber(a)} \\cos(${formatNumber(k)} \\theta)`;
  } else if (kind === "limacon") {
    equationLatex =
      k === 0
        ? `r = ${formatNumber(a)}`
        : `r = ${formatNumber(a)} + ${formatNumber(k)} \\cos(\\theta)`;
  } else {
    equationLatex = `r = ${formatNumber(2 * a)} \\cos(\\theta)`;
  }

  const samples: PolarSamplePoint[] = [];
  for (let i = 0; i < 97; i += 1) {
    const sampleThetaRad = (i / 96) * Math.PI * 2;
    const sampleR = computeRadius(kind, a, k, sampleThetaRad);
    samples.push({
      thetaRad: sampleThetaRad,
      r: sampleR,
      x: sampleR * Math.cos(sampleThetaRad),
      y: sampleR * Math.sin(sampleThetaRad),
    });
  }

  const probeParts: string[] = [
    "For ",
    "$",
    "",
    "$",
    " at ",
    "$",
    "\\theta=",
    formatNumber(thetaDeg),
    "^\\circ$",
    ", the probe gives ",
    "$r=",
    formatDisplay(rAtProbe),
    "$, ",
    "$x=",
    formatDisplay(xAtProbe),
    "$, and ",
    "$y=",
    formatDisplay(yAtProbe),
    "$.",
  ];

  let summaryText: string;
  if (kind === "rose") {
    const equationPart =
      k === 1
        ? `r=${formatNumber(a)}\\cos(\\theta)`
        : `r=${formatNumber(a)}\\cos(${formatNumber(k)}\\theta)`;
    probeParts[2] = equationPart;
    summaryText =
      probeParts.join("") +
      " This rose has $" +
      String(petalCount) +
      "$ petals.";
  } else if (kind === "limacon") {
    const equationPart = `r=${formatNumber(a)}+${formatNumber(k)}\\cos(\\theta)`;
    probeParts[2] = equationPart;
    summaryText =
      probeParts.join("") +
      (hasInnerLoop ? " It has an inner loop." : " It has no inner loop.");
  } else {
    const equationPart = `r=${formatNumber(2 * a)}\\cos(\\theta)`;
    probeParts[2] = equationPart;
    summaryText =
      probeParts.join("") +
      " This is a circle of radius $" +
      formatNumber(a) +
      "$.";
  }

  return {
    kind,
    a,
    k,
    thetaDeg,
    thetaRad,
    rAtProbe,
    xAtProbe,
    yAtProbe,
    petalCount,
    hasInnerLoop,
    equationLatex,
    samples,
    summaryText,
  };
}

export interface LabMission<P> {
  id: string;
  title: string;
  prompt: string;
  hint: string;
  insightBridge: string;
  summaryText: string;
  durationSeconds: number;
  difficulty: 1 | 2 | 3;
  xpBonus: number;
  initialParams: P;
  solutionParams: P;
  checkWin: (params: P) => boolean;
}

function createCheckWin(
  solution: ParametricPolarParams
): (params: ParametricPolarParams) => boolean {
  return (params: ParametricPolarParams): boolean => {
    if (!params || typeof params !== "object") {
      return false;
    }
    return (
      params.kind === solution.kind &&
      Math.abs(params.a - solution.a) < 1e-9 &&
      Math.abs(params.k - solution.k) < 1e-9 &&
      Math.abs(params.thetaDeg - solution.thetaDeg) < 1e-9
    );
  };
}

const missionOneSolution: ParametricPolarParams = {
  kind: "rose",
  a: 2,
  k: 3,
  thetaDeg: 0,
};

const missionTwoSolution: ParametricPolarParams = {
  kind: "limacon",
  a: 2,
  k: 3,
  thetaDeg: 180,
};

const missionThreeSolution: ParametricPolarParams = {
  kind: "circle",
  a: 2,
  k: 1,
  thetaDeg: 90,
};

export const PARAMETRIC_POLAR_MISSIONS: readonly LabMission<ParametricPolarParams>[] = [
  {
    id: "parametric-polar-rose-three-petals",
    title: "Three Petals at $k=3$",
    prompt:
      "Set a rose with $a=2$ and $k=3$, then probe at $\\theta=0^\\circ$ so the radius reaches its peak.",
    hint: "Odd $k$ values give $k$ petals. Try $k=3$ and keep $a=2$.",
    insightBridge:
      "A rose $r=a\\cos(k\\theta)$ changes petal count with $k$, not with the probe angle.",
    summaryText:
      "With $a=2$ and $k=3$, the rose has $3$ petals and at $\\theta=0^\\circ$ the radius is $r=2$.",
    durationSeconds: 30,
    difficulty: 1,
    xpBonus: 15,
    initialParams: { kind: "rose", a: 2, k: 1, thetaDeg: 0 },
    solutionParams: { ...missionOneSolution },
    checkWin: createCheckWin(missionOneSolution),
  },
  {
    id: "parametric-polar-limacon-inner-loop",
    title: "Create an Inner Loop with $b>a$",
    prompt:
      "Build a limacon $r=a+b\\cos(\\theta)$ with $a=2$ and $b=3$, then probe at $\\theta=180^\\circ$.",
    hint: "An inner loop appears when $b>a$. Set $a=2$ and $b=3$.",
    insightBridge:
      "When $b>a$, the radius turns negative and folds back to form an inner loop.",
    summaryText:
      "The limacon $r=2+3\\cos(\\theta)$ has an inner loop because $3>2$, and at $\\theta=180^\\circ$ the radius is $r=-1$.",
    durationSeconds: 30,
    difficulty: 2,
    xpBonus: 15,
    initialParams: { kind: "limacon", a: 3, k: 1, thetaDeg: 0 },
    solutionParams: { ...missionTwoSolution },
    checkWin: createCheckWin(missionTwoSolution),
  },
  {
    id: "parametric-polar-circle-probe",
    title: "Trace a Circle with $r=4\\cos(\\theta)$",
    prompt:
      "Switch to a circle with $a=2$ and probe at $\\theta=90^\\circ$ to see the radius shrink to zero.",
    hint:
      "A circle uses $r=2a\\cos(\\theta)$. With $a=2$ and $\\theta=90^\\circ$, the cosine is zero.",
    insightBridge:
      "The polar form $r=2a\\cos(\\theta)$ traces a circle of radius $a$ centered away from the pole.",
    summaryText:
      "With $a=2$, the circle is $r=4\\cos(\\theta)$ and at $\\theta=90^\\circ$ the probe gives $r=0$.",
    durationSeconds: 30,
    difficulty: 3,
    xpBonus: 15,
    initialParams: { kind: "rose", a: 2, k: 2, thetaDeg: 0 },
    solutionParams: { ...missionThreeSolution },
    checkWin: createCheckWin(missionThreeSolution),
  },
];
