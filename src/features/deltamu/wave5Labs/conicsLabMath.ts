export type ConicKind = "circle" | "ellipse" | "hyperbola" | "parabola";

export interface ConicsParams {
  kind: ConicKind;
  h: number;
  k: number;
  a: number;
  b: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface ConicsAnalysis {
  kind: ConicKind;
  h: number;
  k: number;
  a: number;
  b: number;
  focalDistance: number;
  eccentricity: number;
  foci: Point2D[];
  vertices: Point2D[];
  asymptoteSlope: number | null;
  directrixY: number | null;
  curveSegments: Point2D[][];
  equationLatex: string;
  summaryText: string;
}

export interface LabMission<P> {
  id: string;
  difficulty: 1 | 2 | 3;
  title: string;
  prompt: string;
  hint: string;
  insightBridge: string;
  xpBonus: 15;
  initialParams: P;
  solutionParams: P;
  checkWin: (params: P) => boolean;
}

function clampValue(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number") {
    return fallback;
  }
  if (Number.isNaN(value)) {
    return fallback;
  }
  if (value === Infinity) {
    return max;
  }
  if (value === -Infinity) {
    return min;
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
  const rounded = Math.round(value * 10000) / 10000;
  if (Object.is(rounded, -0)) {
    return "0";
  }
  return String(rounded);
}

function inlineMath(content: string): string {
  return "$" + content + "$";
}

function offsetTerm(variable: string, center: number): string {
  if (center === 0) {
    return variable;
  }
  if (center > 0) {
    return variable + " - " + formatNumber(center);
  }
  return variable + " + " + formatNumber(-center);
}

function circleSegment(h: number, k: number, radius: number): Point2D[] {
  const steps = 64;
  const points: Point2D[] = [];
  for (let i = 0; i < steps; i += 1) {
    const angle = (i / steps) * 2 * Math.PI;
    points.push({ x: h + radius * Math.cos(angle), y: k + radius * Math.sin(angle) });
  }
  points.push({ x: points[0].x, y: points[0].y });
  return points;
}

function ellipseSegment(h: number, k: number, a: number, b: number): Point2D[] {
  const steps = 64;
  const points: Point2D[] = [];
  for (let i = 0; i < steps; i += 1) {
    const angle = (i / steps) * 2 * Math.PI;
    points.push({ x: h + a * Math.cos(angle), y: k + b * Math.sin(angle) });
  }
  points.push({ x: points[0].x, y: points[0].y });
  return points;
}

function hyperbolaSegment(h: number, k: number, a: number, b: number, sign: 1 | -1): Point2D[] {
  const steps = 40;
  const points: Point2D[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = -1.8 + (i / steps) * 3.6;
    points.push({ x: h + sign * a * Math.cosh(t), y: k + b * Math.sinh(t) });
  }
  return points;
}

function parabolaSegment(h: number, k: number, a: number): Point2D[] {
  const steps = 40;
  const points: Point2D[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const offset = -4 + (i / steps) * 8;
    points.push({ x: h + offset, y: k + (offset * offset) / (4 * a) });
  }
  return points;
}

export function analyzeConics(params: ConicsParams): ConicsAnalysis {
  const input: ConicsParams =
    params !== null && typeof params === "object"
      ? params
      : { kind: "circle", h: 0, k: 0, a: 2, b: 2 };

  const kind: ConicKind =
    input.kind === "circle" ||
    input.kind === "ellipse" ||
    input.kind === "hyperbola" ||
    input.kind === "parabola"
      ? input.kind
      : "circle";

  const h = clampValue(input.h, -4, 4, 0);
  const k = clampValue(input.k, -4, 4, 0);
  const a = clampValue(input.a, 1, 5, 2);
  const b = clampValue(input.b, 1, 5, 2);

  if (kind === "circle") {
    const equationLatex =
      offsetTerm("x", h) + "^2 + " + offsetTerm("y", k) + "^2 = " + formatNumber(a * a);
    const summaryText =
      "Circle centered at " +
      inlineMath("(" + formatNumber(h) + ", " + formatNumber(k) + ")") +
      " with radius " +
      inlineMath(formatNumber(a)) +
      " and eccentricity " +
      inlineMath("0") +
      ".";
    return {
      kind,
      h,
      k,
      a,
      b,
      focalDistance: 0,
      eccentricity: 0,
      foci: [{ x: h, y: k }],
      vertices: [
        { x: h - a, y: k },
        { x: h + a, y: k },
      ],
      asymptoteSlope: null,
      directrixY: null,
      curveSegments: [circleSegment(h, k, a)],
      equationLatex,
      summaryText,
    };
  }

  if (kind === "ellipse") {
    const major = Math.max(a, b);
    const minor = Math.min(a, b);
    const focalDistance = Math.sqrt(Math.max(0, major * major - minor * minor));
    const eccentricity = major > 0 ? focalDistance / major : 0;
    let foci: Point2D[];
    let vertices: Point2D[];
    if (a >= b) {
      foci = [
        { x: h - focalDistance, y: k },
        { x: h + focalDistance, y: k },
      ];
      vertices = [
        { x: h - a, y: k },
        { x: h + a, y: k },
      ];
    } else {
      foci = [
        { x: h, y: k - focalDistance },
        { x: h, y: k + focalDistance },
      ];
      vertices = [
        { x: h, y: k - b },
        { x: h, y: k + b },
      ];
    }
    const equationLatex =
      "\\frac{" +
      offsetTerm("x", h) +
      "^2}{" +
      formatNumber(a * a) +
      "} + \\frac{" +
      offsetTerm("y", k) +
      "^2}{" +
      formatNumber(b * b) +
      "} = 1";
    const summaryText =
      "Ellipse centered at " +
      inlineMath("(" + formatNumber(h) + ", " + formatNumber(k) + ")") +
      " with " +
      inlineMath("a=" + formatNumber(a)) +
      " and " +
      inlineMath("b=" + formatNumber(b)) +
      ", focal distance " +
      inlineMath(formatNumber(focalDistance)) +
      " and eccentricity " +
      inlineMath(formatNumber(eccentricity)) +
      ".";
    return {
      kind,
      h,
      k,
      a,
      b,
      focalDistance,
      eccentricity,
      foci,
      vertices,
      asymptoteSlope: null,
      directrixY: null,
      curveSegments: [ellipseSegment(h, k, a, b)],
      equationLatex,
      summaryText,
    };
  }

  if (kind === "hyperbola") {
    const focalDistance = Math.sqrt(a * a + b * b);
    const eccentricity = a > 0 ? focalDistance / a : 0;
    const equationLatex =
      "\\frac{" +
      offsetTerm("x", h) +
      "^2}{" +
      formatNumber(a * a) +
      "} - \\frac{" +
      offsetTerm("y", k) +
      "^2}{" +
      formatNumber(b * b) +
      "} = 1";
    const summaryText =
      "Hyperbola centered at " +
      inlineMath("(" + formatNumber(h) + ", " + formatNumber(k) + ")") +
      " with " +
      inlineMath("a=" + formatNumber(a)) +
      " and " +
      inlineMath("b=" + formatNumber(b)) +
      ", focal distance " +
      inlineMath(formatNumber(focalDistance)) +
      ", eccentricity " +
      inlineMath(formatNumber(eccentricity)) +
      " and asymptote slope " +
      inlineMath(formatNumber(b / a)) +
      ".";
    return {
      kind,
      h,
      k,
      a,
      b,
      focalDistance,
      eccentricity,
      foci: [
        { x: h - focalDistance, y: k },
        { x: h + focalDistance, y: k },
      ],
      vertices: [
        { x: h - a, y: k },
        { x: h + a, y: k },
      ],
      asymptoteSlope: b / a,
      directrixY: null,
      curveSegments: [hyperbolaSegment(h, k, a, b, -1), hyperbolaSegment(h, k, a, b, 1)],
      equationLatex,
      summaryText,
    };
  }

  const directrixY = k - a;
  const equationLatex =
    offsetTerm("x", h) + "^2 = " + formatNumber(4 * a) + "(" + offsetTerm("y", k) + ")";
  const summaryText =
    "Parabola with vertex at " +
    inlineMath("(" + formatNumber(h) + ", " + formatNumber(k) + ")") +
    " and focal length " +
    inlineMath(formatNumber(a)) +
    ", focus at " +
    inlineMath("(" + formatNumber(h) + ", " + formatNumber(k + a) + ")") +
    " and directrix " +
    inlineMath("y=" + formatNumber(directrixY)) +
    ".";
  return {
    kind: "parabola",
    h,
    k,
    a,
    b,
    focalDistance: a,
    eccentricity: 1,
    foci: [{ x: h, y: k + a }],
    vertices: [{ x: h, y: k }],
    asymptoteSlope: null,
    directrixY,
    curveSegments: [parabolaSegment(h, k, a)],
    equationLatex,
    summaryText,
  };
}

function paramsMatch(params: ConicsParams, target: ConicsParams): boolean {
  if (params === null || typeof params !== "object") {
    return false;
  }
  return (
    params.kind === target.kind &&
    Math.abs(params.h - target.h) <= 1e-9 &&
    Math.abs(params.k - target.k) <= 1e-9 &&
    Math.abs(params.a - target.a) <= 1e-9 &&
    Math.abs(params.b - target.b) <= 1e-9
  );
}

export const CONICS_MISSIONS: readonly LabMission<ConicsParams>[] = [
  {
    id: "conics-warmup-circle",
    difficulty: 1,
    title: "Warm-up: Center the Circle",
    prompt:
      "Build a circle centered at " +
      inlineMath("(0,0)") +
      " with radius " +
      inlineMath("2") +
      ". Set the kind to circle, keep " +
      inlineMath("h=0") +
      " and " +
      inlineMath("k=0") +
      ", and use " +
      inlineMath("a=2") +
      ".",
    hint:
      "A circle uses equal semi-axes, so set " +
      inlineMath("b=2") +
      " and check that the eccentricity is " +
      inlineMath("0") +
      ".",
    insightBridge:
      "When " + inlineMath("a=b") + ", an ellipse becomes a circle with eccentricity " + inlineMath("0") + ".",
    xpBonus: 15,
    initialParams: { kind: "ellipse", h: 1, k: 1, a: 4, b: 2 },
    solutionParams: { kind: "circle", h: 0, k: 0, a: 2, b: 2 },
    checkWin: (params: ConicsParams): boolean =>
      paramsMatch(params, { kind: "circle", h: 0, k: 0, a: 2, b: 2 }),
  },
  {
    id: "conics-target-ellipse",
    difficulty: 2,
    title: "Target: Stretch an Ellipse",
    prompt:
      "Create an ellipse centered at " +
      inlineMath("(1,1)") +
      " with " +
      inlineMath("a=4") +
      " and " +
      inlineMath("b=2") +
      ", so the major axis runs horizontally.",
    hint:
      "The focal distance is " + inlineMath("c=\\sqrt{a^2-b^2}") + ", and the foci lie on the major axis.",
    insightBridge:
      "Horizontal foci sit at " + inlineMath("(h-c,k)") + " and " + inlineMath("(h+c,k)") + " along the major axis.",
    xpBonus: 15,
    initialParams: { kind: "circle", h: 0, k: 0, a: 2, b: 2 },
    solutionParams: { kind: "ellipse", h: 1, k: 1, a: 4, b: 2 },
    checkWin: (params: ConicsParams): boolean =>
      paramsMatch(params, { kind: "ellipse", h: 1, k: 1, a: 4, b: 2 }),
  },
  {
    id: "conics-mastery-hyperbola",
    difficulty: 3,
    title: "Mastery: Open a Hyperbola",
    prompt:
      "Build a hyperbola centered at " +
      inlineMath("(0,0)") +
      " with " +
      inlineMath("a=3") +
      " and " +
      inlineMath("b=2") +
      ", giving asymptote slope " +
      inlineMath("b/a") +
      ".",
    hint:
      "Hyperbolas subtract the squared terms and have eccentricity greater than " + inlineMath("1") + ".",
    insightBridge:
      "The foci lie at distance " +
      inlineMath("c=\\sqrt{a^2+b^2}") +
      " from the center, and the asymptotes guide each branch.",
    xpBonus: 15,
    initialParams: { kind: "ellipse", h: 1, k: 1, a: 4, b: 2 },
    solutionParams: { kind: "hyperbola", h: 0, k: 0, a: 3, b: 2 },
    checkWin: (params: ConicsParams): boolean =>
      paramsMatch(params, { kind: "hyperbola", h: 0, k: 0, a: 3, b: 2 }),
  },
];
