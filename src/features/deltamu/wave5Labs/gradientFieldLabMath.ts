export type SurfacePresetId = "paraboloid" | "saddle" | "hill" | "tilted-bowl";

export interface GradientFieldParams {
  surface: SurfacePresetId;
  x: number;
  y: number;
  angleDeg: number;
}

export interface FieldArrow {
  x: number;
  y: number;
  gx: number;
  gy: number;
  magnitude: number;
}

export interface GradientFieldAnalysis {
  surface: SurfacePresetId;
  x: number;
  y: number;
  angleDeg: number;
  fValue: number;
  dfDx: number;
  dfDy: number;
  gradMagnitude: number;
  steepestAscentDeg: number;
  unitDirX: number;
  unitDirY: number;
  directionalDerivative: number;
  isCriticalPoint: boolean;
  fieldArrows: FieldArrow[];
  surfaceLatex: string;
  gradientLatex: string;
  tangentPlaneLatex: string;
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

interface SurfaceDefinition {
  f: (x: number, y: number) => number;
  dfDx: (x: number, y: number) => number;
  dfDy: (x: number, y: number) => number;
  surfaceLatex: string;
  gradientLatex: string;
}

const GRID_POINTS: readonly number[] = [-2, -1, 0, 1, 2];

const SURFACES: Record<SurfacePresetId, SurfaceDefinition> = {
  paraboloid: {
    f: (x: number, y: number): number => 0.5 * x * x + 0.5 * y * y,
    dfDx: (x: number): number => x,
    dfDy: (_x: number, y: number): number => y,
    surfaceLatex: "f(x, y) = \\frac{1}{2}x^2 + \\frac{1}{2}y^2",
    gradientLatex: "\\nabla f(x, y) = \\langle x, y \\rangle",
  },
  saddle: {
    f: (x: number, y: number): number => 0.5 * x * x - 0.5 * y * y,
    dfDx: (x: number): number => x,
    dfDy: (_x: number, y: number): number => -y,
    surfaceLatex: "f(x, y) = \\frac{1}{2}x^2 - \\frac{1}{2}y^2",
    gradientLatex: "\\nabla f(x, y) = \\langle x, -y \\rangle",
  },
  hill: {
    f: (x: number, y: number): number => 4 - 0.5 * x * x - 0.5 * y * y,
    dfDx: (x: number): number => -x,
    dfDy: (_x: number, y: number): number => -y,
    surfaceLatex: "f(x, y) = 4 - \\frac{1}{2}x^2 - \\frac{1}{2}y^2",
    gradientLatex: "\\nabla f(x, y) = \\langle -x, -y \\rangle",
  },
  "tilted-bowl": {
    f: (x: number, y: number): number =>
      0.5 * (x - 1) * (x - 1) + (y + 1) * (y + 1),
    dfDx: (x: number): number => x - 1,
    dfDy: (_x: number, y: number): number => 2 * (y + 1),
    surfaceLatex: "f(x, y) = \\frac{1}{2}(x - 1)^2 + (y + 1)^2",
    gradientLatex: "\\nabla f(x, y) = \\langle x - 1, 2(y + 1) \\rangle",
  },
};

function sanitizeFinite(value: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback === 0 ? 0 : fallback;
  }
  return value === 0 ? 0 : value;
}

function clampNumber(value: number, min: number, max: number): number {
  const safe = sanitizeFinite(value, min);
  if (safe < min) {
    return min;
  }
  if (safe > max) {
    return max;
  }
  return safe === 0 ? 0 : safe;
}

function normalizeAngleDeg(value: number): number {
  const clean = sanitizeFinite(value, 0);
  const normalized = ((clean % 360) + 360) % 360;
  const rounded = Math.round(normalized * 1e10) / 1e10;
  if (!Number.isFinite(rounded) || rounded === 0 || rounded === 360) {
    return 0;
  }
  return rounded;
}

function normalizeSurface(value: SurfacePresetId): SurfacePresetId {
  switch (value) {
    case "paraboloid":
      return "paraboloid";
    case "saddle":
      return "saddle";
    case "hill":
      return "hill";
    case "tilted-bowl":
      return "tilted-bowl";
    default:
      return "paraboloid";
  }
}

function formatNumber(value: number): string {
  const safe = sanitizeFinite(value, 0);
  const rounded = Math.round(safe * 1000) / 1000;
  if (rounded === 0) {
    return "0";
  }
  return String(rounded);
}

function snapTrig(value: number): number {
  const safe = sanitizeFinite(value, 0);
  if (Math.abs(safe) < 1e-12) {
    return 0;
  }
  if (Math.abs(Math.abs(safe) - 1) < 1e-12) {
    return safe > 0 ? 1 : -1;
  }
  return safe;
}

export function analyzeGradientField(params: GradientFieldParams): GradientFieldAnalysis {
  const candidate: unknown = params;
  const safeInput: GradientFieldParams =
    candidate !== null && typeof candidate === "object"
      ? (candidate as GradientFieldParams)
      : { surface: "paraboloid", x: 0, y: 0, angleDeg: 0 };

  const surface = normalizeSurface(safeInput.surface);
  const x = clampNumber(sanitizeFinite(safeInput.x, 0), -3, 3);
  const y = clampNumber(sanitizeFinite(safeInput.y, 0), -3, 3);
  const angleDeg = normalizeAngleDeg(safeInput.angleDeg);

  const definition = SURFACES[surface];

  const fValue = sanitizeFinite(definition.f(x, y), 0);
  const dfDx = sanitizeFinite(definition.dfDx(x, y), 0);
  const dfDy = sanitizeFinite(definition.dfDy(x, y), 0);
  const gradMagnitude = sanitizeFinite(Math.hypot(dfDx, dfDy), 0);

  const isCriticalPoint = gradMagnitude < 1e-6;

  let steepestAscentDeg = 0;
  if (!isCriticalPoint) {
    const rawDeg = (Math.atan2(dfDy, dfDx) * 180) / Math.PI;
    const normalized = ((rawDeg + 360) % 360);
    const rounded = Math.round(normalized * 1e10) / 1e10;
    steepestAscentDeg =
      Number.isFinite(rounded) && rounded !== 0 && rounded !== 360 ? rounded : 0;
  }

  const rad = (angleDeg * Math.PI) / 180;
  const unitDirX = snapTrig(Math.cos(rad));
  const unitDirY = snapTrig(Math.sin(rad));
  const directionalDerivative = sanitizeFinite(dfDx * unitDirX + dfDy * unitDirY, 0);

  const fieldArrows: FieldArrow[] = [];
  for (const gridY of GRID_POINTS) {
    for (const gridX of GRID_POINTS) {
      const gx = sanitizeFinite(definition.dfDx(gridX, gridY), 0);
      const gy = sanitizeFinite(definition.dfDy(gridX, gridY), 0);
      const magnitude = sanitizeFinite(Math.hypot(gx, gy), 0);
      fieldArrows.push({
        x: gridX,
        y: gridY,
        gx: gx,
        gy: gy,
        magnitude: magnitude,
      });
    }
  }

  const surfaceLatex = definition.surfaceLatex;
  const gradientLatex = definition.gradientLatex;
  const tangentPlaneLatex =
    "z = " +
    formatNumber(fValue) +
    " + (" +
    formatNumber(dfDx) +
    ")(x - (" +
    formatNumber(x) +
    ")) + (" +
    formatNumber(dfDy) +
    ")(y - (" +
    formatNumber(y) +
    "))";

  const summaryText =
    "At (" +
    formatNumber(x) +
    ", " +
    formatNumber(y) +
    ") on the " +
    surface +
    ", the value is " +
    formatNumber(fValue) +
    ", the gradient is (" +
    formatNumber(dfDx) +
    ", " +
    formatNumber(dfDy) +
    "), its magnitude is " +
    formatNumber(gradMagnitude) +
    ", the steepest ascent direction is " +
    formatNumber(steepestAscentDeg) +
    " degrees, and the directional derivative is " +
    formatNumber(directionalDerivative) +
    ".";

  return {
    surface: surface,
    x: x,
    y: y,
    angleDeg: angleDeg,
    fValue: fValue,
    dfDx: dfDx,
    dfDy: dfDy,
    gradMagnitude: gradMagnitude,
    steepestAscentDeg: steepestAscentDeg,
    unitDirX: unitDirX,
    unitDirY: unitDirY,
    directionalDerivative: directionalDerivative,
    isCriticalPoint: isCriticalPoint,
    fieldArrows: fieldArrows,
    surfaceLatex: surfaceLatex,
    gradientLatex: gradientLatex,
    tangentPlaneLatex: tangentPlaneLatex,
    summaryText: summaryText,
  };
}

export const GRADIENT_FIELD_MISSIONS: readonly LabMission<GradientFieldParams>[] = [
  {
    id: "gradient-field-warmup-paraboloid",
    difficulty: 1,
    title: "Warm-up: First Gradient",
    prompt:
      "On the paraboloid, move to $(1,0)$ and set the direction angle to $0$ degrees. The directional derivative should match $f_x$ there.",
    hint:
      "At $(1,0)$ the gradient is $(1,0)$, so aim along the positive $x$-axis with angle $0$.",
    insightBridge:
      "Along an axis, a directional derivative reduces to a partial derivative, and along the gradient it becomes the steepest ascent rate.",
    xpBonus: 15,
    initialParams: { surface: "paraboloid", x: 0, y: 0, angleDeg: 0 },
    solutionParams: { surface: "paraboloid", x: 1, y: 0, angleDeg: 0 },
    checkWin: (params: GradientFieldParams): boolean =>
      params.surface === "paraboloid" && params.x === 1 && params.y === 0 && params.angleDeg === 0,
  },
  {
    id: "gradient-field-target-saddle",
    difficulty: 2,
    title: "Target: Saddle Steepest Ascent",
    prompt:
      "On the saddle, move to $(1,1)$ and set the direction angle to $315$ degrees. The gradient there is $(1,-1)$.",
    hint:
      "Find $f_x$ and $f_y$ at $(1,1)$. The steepest ascent direction is the unit vector in the direction of the gradient.",
    insightBridge:
      "On a saddle the gradient can point diagonally, so steepest ascent need not align with an axis.",
    xpBonus: 15,
    initialParams: { surface: "saddle", x: 0, y: 0, angleDeg: 0 },
    solutionParams: { surface: "saddle", x: 1, y: 1, angleDeg: 315 },
    checkWin: (params: GradientFieldParams): boolean =>
      params.surface === "saddle" && params.x === 1 && params.y === 1 && params.angleDeg === 315,
  },
  {
    id: "gradient-field-mastery-tilted-bowl",
    difficulty: 3,
    title: "Mastery: Tilted-Bowl Critical Point",
    prompt:
      "On the tilted bowl, move to $(1,-1)$ and set the direction angle to $90$ degrees. The gradient should vanish there.",
    hint:
      "Solve $f_x=0$ and $f_y=0$ for the tilted bowl. At a critical point every directional derivative is $0$.",
    insightBridge:
      "A critical point is where the tangent plane is horizontal, and the gradient test locates it without tracing level curves.",
    xpBonus: 15,
    initialParams: { surface: "tilted-bowl", x: 0, y: 0, angleDeg: 0 },
    solutionParams: { surface: "tilted-bowl", x: 1, y: -1, angleDeg: 90 },
    checkWin: (params: GradientFieldParams): boolean =>
      params.surface === "tilted-bowl" && params.x === 1 && params.y === -1 && params.angleDeg === 90,
  },
];
