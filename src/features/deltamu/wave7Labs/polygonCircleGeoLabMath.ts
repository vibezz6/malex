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

export type GeoShapeMode = "polygon" | "circle" | "cylinder";

export interface PolygonCircleGeoParams {
  shape: GeoShapeMode;
  a: number;
  b: number;
  height: number;
}

export interface PolygonCircleGeoAnalysis {
  shape: GeoShapeMode;
  a: number;
  b: number;
  height: number;
  area: number;
  perimeter: number;
  circumference: number | null;
  surfaceArea: number | null;
  volume: number | null;
  formulaLatex: string;
  summaryText: string;
}

function clampParam(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  if (value < 1) {
    return 1;
  }
  if (value > 10) {
    return 10;
  }
  return value;
}

function normalizeShape(value: unknown): GeoShapeMode {
  if (value === "polygon" || value === "circle" || value === "cylinder") {
    return value;
  }
  return "polygon";
}

function formatNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded);
}

export function analyzePolygonCircleGeo(
  params: Partial<PolygonCircleGeoParams> = {},
): PolygonCircleGeoAnalysis {
  const input: Partial<PolygonCircleGeoParams> =
    typeof params === "object" && params !== null ? params : {};
  const shape = normalizeShape(input.shape);
  const a = clampParam(input.a, 4);
  const b = clampParam(input.b, 4);
  const height = clampParam(input.height, 3);

  if (shape === "circle") {
    const circumference = 2 * Math.PI * a;
    const area = Math.PI * a * a;
    return {
      shape,
      a,
      b,
      height,
      area,
      perimeter: circumference,
      circumference,
      surfaceArea: null,
      volume: null,
      formulaLatex: "A=\\pi r^2,\\quad C=2\\pi r",
      summaryText: `A circle with radius $r=${formatNumber(a)}$ has circumference $C=${formatNumber(circumference)}$ and area $A=${formatNumber(area)}$.`,
    };
  }

  if (shape === "cylinder") {
    const circumference = 2 * Math.PI * a;
    const area = Math.PI * a * a;
    const surfaceArea = 2 * Math.PI * a * (a + height);
    const volume = Math.PI * a * a * height;
    return {
      shape,
      a,
      b,
      height,
      area,
      perimeter: circumference,
      circumference,
      surfaceArea,
      volume,
      formulaLatex: "S=2\\pi r(r+h),\\quad V=\\pi r^2h",
      summaryText: `A cylinder with radius $r=${formatNumber(a)}$ and height $h=${formatNumber(height)}$ has base area $A=${formatNumber(area)}$, surface area $S=${formatNumber(surfaceArea)}$, and volume $V=${formatNumber(volume)}$.`,
    };
  }

  const area = 0.5 * (a + b) * height;
  const leg = Math.hypot((a - b) / 2, height);
  const perimeter = a + b + 2 * leg;
  return {
    shape,
    a,
    b,
    height,
    area,
    perimeter,
    circumference: null,
    surfaceArea: null,
    volume: null,
    formulaLatex: "A=\\frac{1}{2}(a+b)h,\\quad P=a+b+2\\ell",
    summaryText: `An isosceles trapezoid with bases $a=${formatNumber(a)}$ and $b=${formatNumber(b)}$ and height $h=${formatNumber(height)}$ has area $A=${formatNumber(area)}$ and perimeter $P=${formatNumber(perimeter)}$.`,
  };
}

export const POLYGON_CIRCLE_GEO_MISSIONS: readonly LabMission<PolygonCircleGeoParams>[] = [
  {
    id: "polygon-circle-geo-trapezoid-area",
    difficulty: 1,
    xpBonus: 15,
    title: "Trapezoid Area with $a=4$, $b=4$, and $h=3$",
    prompt: "Set the shape to polygon and use $a=4$, $b=4$, and $h=3$ to find the area and perimeter.",
    hint: "The area uses $A=\\frac{1}{2}(a+b)h$, so average the two bases before multiplying by $h$.",
    insightBridge: "When $a=b$, the trapezoid becomes a rectangle and its area simplifies to $A=ah$.",
    initialParams: { shape: "polygon", a: 2, b: 2, height: 2 },
    solutionParams: { shape: "polygon", a: 4, b: 4, height: 3 },
    checkWin: (params) => {
      const result = analyzePolygonCircleGeo(params);
      return (
        result.shape === "polygon" &&
        result.a === 4 &&
        result.b === 4 &&
        result.height === 3
      );
    },
  },
  {
    id: "polygon-circle-geo-circle-area",
    difficulty: 2,
    xpBonus: 15,
    title: "Circle Area for $r=5$",
    prompt: "Switch to circle mode and set the radius to $r=5$ to find the circumference and area.",
    hint: "Use $C=2\\pi r$ for the circumference and $A=\\pi r^2$ for the area.",
    insightBridge: "Doubling the radius doubles $C=2\\pi r$ but quadruples $A=\\pi r^2$.",
    initialParams: { shape: "circle", a: 2, b: 4, height: 3 },
    solutionParams: { shape: "circle", a: 5, b: 4, height: 3 },
    checkWin: (params) => {
      const result = analyzePolygonCircleGeo(params);
      return result.shape === "circle" && result.a === 5;
    },
  },
  {
    id: "polygon-circle-geo-cylinder-volume",
    difficulty: 3,
    xpBonus: 15,
    title: "Cylinder Volume for $r=3$ and $h=5$",
    prompt: "Switch to cylinder mode and set $r=3$ and $h=5$ to find the surface area and volume.",
    hint: "The volume uses $V=\\pi r^2h$ and the surface area uses $S=2\\pi r(r+h)$.",
    insightBridge: "A cylinder stacks congruent circles, so its volume is the base area $A=\\pi r^2$ times $h$.",
    initialParams: { shape: "cylinder", a: 2, b: 4, height: 2 },
    solutionParams: { shape: "cylinder", a: 3, b: 4, height: 5 },
    checkWin: (params) => {
      const result = analyzePolygonCircleGeo(params);
      return (
        result.shape === "cylinder" && result.a === 3 && result.height === 5
      );
    },
  },
];
