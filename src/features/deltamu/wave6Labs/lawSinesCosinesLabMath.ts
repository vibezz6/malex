export interface ObliqueTriangleParams {
  a: number;
  b: number;
  angleCDeg: number;
}

export interface ObliqueTriangleAnalysis {
  a: number;
  b: number;
  c: number;
  angleADeg: number;
  angleBDeg: number;
  angleCDeg: number;
  area: number;
  circumradius: number;
  triangleKind: "acute" | "right" | "obtuse";
  vertices: readonly [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }];
  lawOfCosinesLatex: string;
  summaryText: string;
}

export interface LabMission<P> {
  id: string;
  labId: string;
  title: string;
  prompt: string;
  hint: string;
  insightBridge: string;
  summaryText: string;
  difficulty: 1 | 2 | 3;
  xpBonus: number;
  durationSeconds: number;
  timeLimitSeconds: number;
  initialParams: P;
  solutionParams: P;
  checkWin: (params: P) => boolean;
}

function clampInput(value: unknown, min: number, max: number, fallback: number): number {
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

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  if (value < -1) {
    return -1;
  }
  if (value > 1) {
    return 1;
  }
  return value;
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) {
    return "0";
  }
  const rounded = Math.round(value * 100) / 100;
  if (rounded === 0) {
    return "0";
  }
  return String(rounded);
}

function mathSegment(content: string): string {
  return "$" + content + "$";
}

function matchesSolution(candidate: unknown, target: ObliqueTriangleParams): boolean {
  if (typeof candidate !== "object" || candidate === null) {
    return false;
  }
  const record = candidate as Record<string, unknown>;
  const a = record.a;
  const b = record.b;
  const angleCDeg = record.angleCDeg;
  if (typeof a !== "number" || typeof b !== "number" || typeof angleCDeg !== "number") {
    return false;
  }
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(angleCDeg)) {
    return false;
  }
  return (
    Math.abs(a - target.a) <= 1e-9 &&
    Math.abs(b - target.b) <= 1e-9 &&
    Math.abs(angleCDeg - target.angleCDeg) <= 1e-9
  );
}

export function analyzeObliqueTriangle(params: ObliqueTriangleParams): ObliqueTriangleAnalysis {
  const rawParams = params as unknown as
    | { a?: unknown; b?: unknown; angleCDeg?: unknown }
    | null
    | undefined;

  const a = clampInput(rawParams?.a, 2, 10, 6);
  const b = clampInput(rawParams?.b, 2, 10, 6);
  const angleCDeg = clampInput(rawParams?.angleCDeg, 20, 150, 60);

  const angleCRad = (angleCDeg * Math.PI) / 180;
  const cosC = Math.cos(angleCRad);
  const sinC = Math.sin(angleCRad);

  const cSquared = Math.max(0, a * a + b * b - 2 * a * b * cosC);
  const c = Number.isFinite(Math.sqrt(cSquared)) ? Math.sqrt(cSquared) : 0;

  const cosA = clampUnit((b * b + c * c - a * a) / (2 * b * c));
  const angleADeg = (Math.acos(cosA) * 180) / Math.PI;
  let angleBDeg = 180 - angleADeg - angleCDeg;
  if (!Number.isFinite(angleBDeg)) {
    angleBDeg = 0;
  } else if (angleBDeg < 0) {
    angleBDeg = 0;
  } else if (angleBDeg > 180) {
    angleBDeg = 180;
  }

  const rawArea = 0.5 * a * b * sinC;
  const area = Number.isFinite(rawArea) ? rawArea : 0;

  const rawCircumradius = sinC !== 0 ? c / (2 * sinC) : 0;
  const circumradius = Number.isFinite(rawCircumradius) ? rawCircumradius : 0;

  const maxAngle = Math.max(angleADeg, angleBDeg, angleCDeg);
  const triangleKind: ObliqueTriangleAnalysis["triangleKind"] =
    Math.abs(maxAngle - 90) <= 0.25 ? "right" : maxAngle > 90.25 ? "obtuse" : "acute";

  const vertices: readonly [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }] = [
    { x: 0, y: 0 },
    { x: a, y: 0 },
    { x: b * cosC, y: b * sinC },
  ];

  const lawOfCosinesLatex = `c^2 = ${formatNumber(a)}^2 + ${formatNumber(b)}^2 - 2(${formatNumber(a)})(${formatNumber(b)})\\cos ${formatNumber(angleCDeg)}^\\circ`;

  const summaryText =
    "With " +
    mathSegment("a=" + formatNumber(a)) +
    " and " +
    mathSegment("b=" + formatNumber(b)) +
    " and included angle " +
    mathSegment("C=" + formatNumber(angleCDeg) + "^\\circ") +
    ", the Law of Cosines gives " +
    mathSegment("c=" + formatNumber(c)) +
    " with " +
    mathSegment("A=" + formatNumber(angleADeg) + "^\\circ") +
    " and " +
    mathSegment("B=" + formatNumber(angleBDeg) + "^\\circ") +
    ", area " +
    mathSegment(formatNumber(area)) +
    " and circumradius " +
    mathSegment(formatNumber(circumradius)) +
    ".";

  return {
    a,
    b,
    c,
    angleADeg,
    angleBDeg,
    angleCDeg,
    area,
    circumradius,
    triangleKind,
    vertices,
    lawOfCosinesLatex,
    summaryText,
  };
}

const mission1Initial: ObliqueTriangleParams = { a: 4, b: 5, angleCDeg: 50 };
const mission1Solution: ObliqueTriangleParams = { a: 6, b: 8, angleCDeg: 60 };

const mission2Initial: ObliqueTriangleParams = { a: 5, b: 5, angleCDeg: 60 };
const mission2Solution: ObliqueTriangleParams = { a: 8, b: 5, angleCDeg: 120 };

const mission3Initial: ObliqueTriangleParams = { a: 4, b: 6, angleCDeg: 80 };
const mission3Solution: ObliqueTriangleParams = { a: 6, b: 8, angleCDeg: 90 };

export const LAW_SINES_COSINES_MISSIONS: readonly LabMission<ObliqueTriangleParams>[] = [
  {
    id: "law-sines-cosines-1",
    labId: "law-sines-cosines",
    title: "Find the Third Side of a $60^\\circ$ Triangle",
    prompt:
      "Set $a=6$ and $b=8$ with included angle $C=60^\\circ$, then use $c^2=a^2+b^2-2ab\\cos C$ to find the missing side.",
    hint: "Use $C=60^\\circ$ in $c^2=a^2+b^2-2ab\\cos C$ and take the positive square root for $c$.",
    insightBridge:
      "Since $\\cos 60^\\circ=0.5$, the Law of Cosines simplifies to $c^2=a^2+b^2-ab$ for this included angle.",
    summaryText:
      "Setting $a=6$, $b=8$, and $C=60^\\circ$ gives a valid triangle whose third side follows from $c^2=a^2+b^2-2ab\\cos C$.",
    difficulty: 1,
    xpBonus: 15,
    durationSeconds: 30,
    timeLimitSeconds: 30,
    initialParams: mission1Initial,
    solutionParams: mission1Solution,
    checkWin: (params: ObliqueTriangleParams) => matchesSolution(params, mission1Solution),
  },
  {
    id: "law-sines-cosines-2",
    labId: "law-sines-cosines",
    title: "Spot an Obtuse Angle with $C=120^\\circ$",
    prompt:
      "Set $a=8$ and $b=5$ with included angle $C=120^\\circ$, then check whether the largest angle exceeds $90^\\circ$.",
    hint: "First find $c$ from $c^2=a^2+b^2-2ab\\cos C$, then compare each angle with $90^\\circ$.",
    insightBridge:
      "Since $\\cos 120^\\circ=-0.5$, the term $-2ab\\cos C$ becomes positive and pushes $c$ larger than either given side.",
    summaryText:
      "With $a=8$, $b=5$, and $C=120^\\circ$, the included angle itself is obtuse, so the triangle kind is obtuse.",
    difficulty: 2,
    xpBonus: 15,
    durationSeconds: 30,
    timeLimitSeconds: 30,
    initialParams: mission2Initial,
    solutionParams: mission2Solution,
    checkWin: (params: ObliqueTriangleParams) => matchesSolution(params, mission2Solution),
  },
  {
    id: "law-sines-cosines-3",
    labId: "law-sines-cosines",
    title: "Make a Right Triangle from $6$, $8$, and $90^\\circ$",
    prompt:
      "Set $a=6$ and $b=8$ with included angle $C=90^\\circ$, then verify that $c^2=a^2+b^2$ holds exactly.",
    hint: "Use $\\cos 90^\\circ=0$ in $c^2=a^2+b^2-2ab\\cos C$ to see the Pythagorean pattern appear.",
    insightBridge:
      "At $C=90^\\circ$, the Law of Cosines reduces to $c^2=a^2+b^2$, linking oblique triangles to right triangles.",
    summaryText:
      "Setting $a=6$, $b=8$, and $C=90^\\circ$ gives $c=10$ and a right triangle by the pattern $c^2=a^2+b^2$.",
    difficulty: 3,
    xpBonus: 15,
    durationSeconds: 30,
    timeLimitSeconds: 30,
    initialParams: mission3Initial,
    solutionParams: mission3Solution,
    checkWin: (params: ObliqueTriangleParams) => matchesSolution(params, mission3Solution),
  },
];
