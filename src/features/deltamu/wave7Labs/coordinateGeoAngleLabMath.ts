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

export interface CoordinateGeoAngleParams {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  transversalDeg: number;
}

export interface CoordinateGeoAngleAnalysis {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  dx: number;
  dy: number;
  legA: number;
  legB: number;
  hypotenuseSq: number;
  distance: number;
  midpoint: { x: number; y: number };
  isPythagoreanTriple: boolean;
  transversalDeg: number;
  alternateInteriorDeg: number;
  coInteriorDeg: number;
  acuteAngleDeg: number;
  obtuseAngleDeg: number;
  formulaLatex: string;
  summaryText: string;
}

function finiteOrFallback(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function clampInteger(value: unknown): number {
  const rounded = Math.round(finiteOrFallback(value, 0));
  if (rounded < -5) {
    return -5;
  }
  if (rounded > 5) {
    return 5;
  }
  return rounded;
}

function clampTransversal(value: unknown): number {
  const stepped = Math.round(finiteOrFallback(value, 90) / 5) * 5;
  if (stepped < 25) {
    return 25;
  }
  if (stepped > 155) {
    return 155;
  }
  return stepped;
}

function formatCoordinateValue(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function formatPointText(dollar: string, x: number, y: number): string {
  return (
    dollar +
    "(" +
    formatCoordinateValue(x) +
    ", " +
    formatCoordinateValue(y) +
    ")" +
    dollar
  );
}

export function analyzeCoordinateGeoAngle(
  params: CoordinateGeoAngleParams
): CoordinateGeoAngleAnalysis {
  const input: Partial<CoordinateGeoAngleParams> =
    (params as CoordinateGeoAngleParams | null | undefined) ?? {};
  const x1 = clampInteger(input.x1);
  const y1 = clampInteger(input.y1);
  const x2 = clampInteger(input.x2);
  const y2 = clampInteger(input.y2);
  const transversalDeg = clampTransversal(input.transversalDeg);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const legA = Math.abs(dx);
  const legB = Math.abs(dy);
  const hypotenuseSq = dx * dx + dy * dy;
  const distance = Math.hypot(dx, dy);
  const midpoint = { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
  const isPythagoreanTriple =
    legA > 0 && legB > 0 && Math.abs(distance - Math.round(distance)) < 1e-9;
  const alternateInteriorDeg = transversalDeg;
  const coInteriorDeg = 180 - transversalDeg;
  const acuteAngleDeg = Math.min(transversalDeg, 180 - transversalDeg);
  const obtuseAngleDeg = Math.max(transversalDeg, 180 - transversalDeg);
  const formulaLatex =
    "d = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2} = \\sqrt{(" +
    dx.toString() +
    ")^2 + (" +
    dy.toString() +
    ")^2} = \\sqrt{" +
    hypotenuseSq.toString() +
    "} \\approx " +
    distance.toFixed(2);
  const dollar = "$";
  const alternateInteriorAngleText =
    dollar + alternateInteriorDeg.toString() + "^\\circ" + dollar;
  const coInteriorAngleText = dollar + coInteriorDeg.toString() + "^\\circ" + dollar;
  const acuteAngleText = dollar + acuteAngleDeg.toString() + "^\\circ" + dollar;
  const obtuseAngleText = dollar + obtuseAngleDeg.toString() + "^\\circ" + dollar;
  const summaryText =
    "Segment from " +
    formatPointText(dollar, x1, y1) +
    " to " +
    formatPointText(dollar, x2, y2) +
    " has " +
    dollar +
    "dx = " +
    dx.toString() +
    dollar +
    " and " +
    dollar +
    "dy = " +
    dy.toString() +
    dollar +
    ", giving " +
    dollar +
    "d = \\sqrt{" +
    hypotenuseSq.toString() +
    "} \\approx " +
    distance.toFixed(2) +
    dollar +
    ". The midpoint is " +
    formatPointText(dollar, midpoint.x, midpoint.y) +
    ", alternate interior angle is " +
    alternateInteriorAngleText +
    ", co-interior angle is " +
    coInteriorAngleText +
    ", and the acute and obtuse angles are " +
    acuteAngleText +
    " and " +
    obtuseAngleText +
    ".";
  return {
    x1,
    y1,
    x2,
    y2,
    dx,
    dy,
    legA,
    legB,
    hypotenuseSq,
    distance,
    midpoint,
    isPythagoreanTriple,
    transversalDeg,
    alternateInteriorDeg,
    coInteriorDeg,
    acuteAngleDeg,
    obtuseAngleDeg,
    formulaLatex,
    summaryText,
  };
}

export const COORDINATE_GEO_ANGLE_MISSIONS: readonly LabMission<CoordinateGeoAngleParams>[] = [
  {
    id: "coordinate-geo-angle-345",
    difficulty: 1,
    xpBonus: 15,
    title: "Spot the $3$-$4$-$5$ Triple",
    prompt:
      "Move the second point so the segment from $(0, 0)$ has legs $3$ and $4$, forming a classic Pythagorean triple with distance $5$. Keep the transversal at $90^\\circ$.",
    hint:
      "Use $dx = x_2 - x_1$ and $dy = y_2 - y_1$, then check $3^2 + 4^2 = 25$.",
    insightBridge:
      "Integer legs with an integer hypotenuse reveal a Pythagorean triple, and a $90^\\circ$ transversal makes every angle $90^\\circ$.",
    initialParams: { x1: 0, y1: 0, x2: 1, y2: 1, transversalDeg: 90 },
    solutionParams: { x1: 0, y1: 0, x2: 3, y2: 4, transversalDeg: 90 },
    checkWin: (params: CoordinateGeoAngleParams): boolean => {
      const analysis = analyzeCoordinateGeoAngle(params);
      return (
        analysis.x1 === 0 &&
        analysis.y1 === 0 &&
        analysis.x2 === 3 &&
        analysis.y2 === 4 &&
        analysis.transversalDeg === 90
      );
    },
  },
  {
    id: "coordinate-geo-angle-midpoint-transversal",
    difficulty: 2,
    xpBonus: 15,
    title: "Midpoint and a $35^\\circ$ Transversal",
    prompt:
      "Place the segment from $(-2, -1)$ to $(2, 3)$ so its midpoint is $(0, 1)$, and set the transversal to $35^\\circ$ to make the acute angle $35^\\circ$.",
    hint:
      "Average the coordinates with $\\frac{x_1 + x_2}{2}$ and $\\frac{y_1 + y_2}{2}$, then take the smaller of $35^\\circ$ and $145^\\circ$ for the acute angle.",
    insightBridge:
      "The midpoint averages endpoints, while supplementary transversal angles add to $180^\\circ$, so acute and obtuse angles trade places when the transversal changes.",
    initialParams: { x1: -2, y1: -1, x2: 1, y2: 1, transversalDeg: 90 },
    solutionParams: { x1: -2, y1: -1, x2: 2, y2: 3, transversalDeg: 35 },
    checkWin: (params: CoordinateGeoAngleParams): boolean => {
      const analysis = analyzeCoordinateGeoAngle(params);
      return (
        analysis.x1 === -2 &&
        analysis.y1 === -1 &&
        analysis.x2 === 2 &&
        analysis.y2 === 3 &&
        analysis.transversalDeg === 35
      );
    },
  },
  {
    id: "coordinate-geo-angle-scaled-triple",
    difficulty: 3,
    xpBonus: 15,
    title: "Scale the Triple to $6$-$8$-$10$",
    prompt:
      "Build a segment from $(-5, -4)$ to $(1, 4)$ with legs $6$ and $8$ and distance $10$, then set the transversal to $125^\\circ$.",
    hint:
      "Check $6^2 + 8^2 = 100$, so $\\sqrt{100} = 10$, and use $180^\\circ - 125^\\circ = 55^\\circ$ for the acute angle.",
    insightBridge:
      "Scaling a known triple preserves the right angle, and a transversal past $90^\\circ$ swaps which angle is acute and which is obtuse.",
    initialParams: { x1: -5, y1: -4, x2: -3, y2: -2, transversalDeg: 90 },
    solutionParams: { x1: -5, y1: -4, x2: 1, y2: 4, transversalDeg: 125 },
    checkWin: (params: CoordinateGeoAngleParams): boolean => {
      const analysis = analyzeCoordinateGeoAngle(params);
      return (
        analysis.x1 === -5 &&
        analysis.y1 === -4 &&
        analysis.x2 === 1 &&
        analysis.y2 === 4 &&
        analysis.transversalDeg === 125
      );
    },
  },
];
