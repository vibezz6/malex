export type RegionPresetId = "parabola-line" | "sqrt-line" | "sine-flat";

export interface AreaVolumeParams {
  preset: RegionPresetId;
  upperBound: number;
  axisShift: number;
}

export interface RegionSliceSample {
  x: number;
  topY: number;
  bottomY: number;
}

export interface AreaVolumeAnalysis {
  preset: RegionPresetId;
  lowerBound: number;
  upperBound: number;
  axisShift: number;
  area: number;
  diskVolume: number;
  samples: RegionSliceSample[];
  integralLatex: string;
  summaryText: string;
}

export interface LabMission<P> {
  id: string;
  title: string;
  prompt: string;
  hint: string;
  insightBridge: string;
  summaryText: string;
  initialParams: P;
  solutionParams: P;
  checkWin: (params: P) => boolean;
  difficulty: 1 | 2 | 3;
  xpBonus: number;
  durationSeconds: number;
}

function sanitizeClamped(value: unknown, fallback: number, min: number, max: number): number {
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

function formatNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded);
}

function curveTopBottom(preset: RegionPresetId, x: number): { topY: number; bottomY: number } {
  let f: number;
  let g: number;
  if (preset === "sqrt-line") {
    f = Math.sqrt(Math.max(0, x));
    g = 0.5 * x;
  } else if (preset === "sine-flat") {
    f = Math.sin(x) + 0.5;
    g = 0.5;
  } else {
    f = x;
    g = 0.25 * x * x;
  }
  return { topY: Math.max(f, g), bottomY: Math.min(f, g) };
}

function buildIntegralLatex(preset: RegionPresetId, upperBound: number): string {
  const bStr = formatNumber(upperBound);
  if (preset === "sqrt-line") {
    return "\\int_{0}^{" + bStr + "} \\left|\\sqrt{x} - \\frac{1}{2}x\\right|\\, dx";
  }
  if (preset === "sine-flat") {
    return "\\int_{0}^{" + bStr + "} \\left|\\sin(x) + \\frac{1}{2} - \\frac{1}{2}\\right|\\, dx";
  }
  return "\\int_{0}^{" + bStr + "} \\left|x - \\frac{1}{4}x^{2}\\right|\\, dx";
}

export function analyzeAreaVolume(params: AreaVolumeParams): AreaVolumeAnalysis {
  let preset: RegionPresetId = "parabola-line";
  if (params !== null && typeof params === "object") {
    if (params.preset === "sqrt-line") {
      preset = "sqrt-line";
    } else if (params.preset === "sine-flat") {
      preset = "sine-flat";
    } else if (params.preset === "parabola-line") {
      preset = "parabola-line";
    }
  }

  const upperBound = sanitizeClamped(params ? params.upperBound : undefined, 1, 0.5, 3);
  const axisShift = sanitizeClamped(params ? params.axisShift : undefined, 0, -2, 0);
  const lowerBound = 0;

  const N = 2000;
  const h = (upperBound - lowerBound) / N;
  let areaSum = 0;
  let volumeSum = 0;

  for (let i = 0; i <= N; i += 1) {
    const x = lowerBound + i * h;
    const slice = curveTopBottom(preset, x);
    const areaValue = slice.topY - slice.bottomY;
    const outerRadius = slice.topY - axisShift;
    const innerRadius = slice.bottomY - axisShift;
    const volumeValue = outerRadius * outerRadius - innerRadius * innerRadius;
    let weight = 2;
    if (i === 0 || i === N) {
      weight = 1;
    } else if (i % 2 === 1) {
      weight = 4;
    }
    areaSum += weight * areaValue;
    volumeSum += weight * volumeValue;
  }

  let area = (h / 3) * areaSum;
  let diskVolume = Math.PI * (h / 3) * volumeSum;
  if (!Number.isFinite(area)) {
    area = 0;
  }
  if (!Number.isFinite(diskVolume)) {
    diskVolume = 0;
  }

  const samples: RegionSliceSample[] = [];
  for (let i = 0; i <= 40; i += 1) {
    const x = lowerBound + (upperBound - lowerBound) * (i / 40);
    const slice = curveTopBottom(preset, x);
    samples.push({
      x: Number.isFinite(x) ? x : 0,
      topY: Number.isFinite(slice.topY) ? slice.topY : 0,
      bottomY: Number.isFinite(slice.bottomY) ? slice.bottomY : 0,
    });
  }

  const integralLatex = buildIntegralLatex(preset, upperBound);
  const summaryText = `The area on $[0, ${formatNumber(upperBound)}]$ is $${area.toFixed(4)}$ and the washer volume about $y=${formatNumber(axisShift)}$ is $${diskVolume.toFixed(4)}$.`;

  return {
    preset: preset,
    lowerBound: lowerBound,
    upperBound: upperBound,
    axisShift: axisShift,
    area: area,
    diskVolume: diskVolume,
    samples: samples,
    integralLatex: integralLatex,
    summaryText: summaryText,
  };
}

export const AREA_VOLUME_MISSIONS: readonly LabMission<AreaVolumeParams>[] = [
  {
    id: "area-volume-parabola-line",
    title: "Area Between $x$ and $\\frac{1}{4}x^{2}$",
    prompt: "Choose the parabola and line region, set the upper bound to $2$, and keep the axis at $y=0$.",
    hint: "The top curve is $\\max(x, \\frac{1}{4}x^{2})$ on $0 \\le x \\le 2$, so compare the two curves first.",
    insightBridge: "Integrating the vertical gap gives the area, and squaring the washer radii gives the volume about $y=0$.",
    summaryText: "With $b=2$ and $y=0$, the enclosed region has a clear top and bottom for area and washer volume.",
    initialParams: { preset: "parabola-line", upperBound: 0.5, axisShift: 0 },
    solutionParams: { preset: "parabola-line", upperBound: 2, axisShift: 0 },
    checkWin: (params: AreaVolumeParams): boolean =>
      params?.preset === "parabola-line" && params?.upperBound === 2 && params?.axisShift === 0,
    difficulty: 1,
    xpBonus: 15,
    durationSeconds: 30,
  },
  {
    id: "area-volume-sqrt-line",
    title: "Area Under $\\sqrt{x}$ Above $\\frac{1}{2}x$",
    prompt: "Choose the square root region, set the upper bound to $3$, and shift the axis to $y=-1$ to grow the washers.",
    hint: "On $0 \\le x \\le 3$, $\\sqrt{x}$ stays above $\\frac{1}{2}x$, so the gap is $\\sqrt{x} - \\frac{1}{2}x$.",
    insightBridge: "Moving the axis to $y=-1$ increases both radii, so the washer volume grows faster than the area.",
    summaryText: "At $b=3$ and $y=-1$, the square root region gives a larger washer volume than at $y=0$.",
    initialParams: { preset: "sqrt-line", upperBound: 1, axisShift: 0 },
    solutionParams: { preset: "sqrt-line", upperBound: 3, axisShift: -1 },
    checkWin: (params: AreaVolumeParams): boolean =>
      params?.preset === "sqrt-line" && params?.upperBound === 3 && params?.axisShift === -1,
    difficulty: 2,
    xpBonus: 15,
    durationSeconds: 30,
  },
  {
    id: "area-volume-sine-flat",
    title: "Area Between $\\sin(x) + \\frac{1}{2}$ and $\\frac{1}{2}$",
    prompt: "Choose the sine region, set the upper bound to $3$, and shift the axis to $y=-2$ for the deepest revolution.",
    hint: "The vertical gap simplifies to $\\sin(x)$ on $0 \\le x \\le 3$, so integrate that gap and then use washers about $y=-2$.",
    insightBridge: "A lower axis separates the two curves from the axis, turning a flat strip into thick washers with volume from $\\pi$ times squared radii.",
    summaryText: "At $b=3$ and $y=-2$, the sine region shows how axis placement changes volume while area stays fixed.",
    initialParams: { preset: "sine-flat", upperBound: 0.5, axisShift: 0 },
    solutionParams: { preset: "sine-flat", upperBound: 3, axisShift: -2 },
    checkWin: (params: AreaVolumeParams): boolean =>
      params?.preset === "sine-flat" && params?.upperBound === 3 && params?.axisShift === -2,
    difficulty: 3,
    xpBonus: 15,
    durationSeconds: 30,
  },
];
