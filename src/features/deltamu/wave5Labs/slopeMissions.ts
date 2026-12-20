import { analyzeLinear } from "../conceptLabMath";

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

export type Params = { m: number; b: number };

export const SLOPE_MISSIONS: readonly LabMission<Params>[] = [
  {
    id: "slope-warmup-intercept-2",
    difficulty: 1,
    title: "Warm-up: Hit the Intercept",
    prompt:
      "Set a rising line with $m = 1$ and $b = -2$ so it crosses the x-axis at $x = 2$. The equation should become $y = x - 2$.",
    hint:
      "The y-intercept is $b$, and the x-intercept is $-b / m$. With $m = 1$ and $b = -2$, the x-intercept becomes $2$.",
    insightBridge:
      "Slope-intercept form $y = mx + b$ shows the starting height $b$ and the steepness $m$. Changing both moves the line and shifts where it crosses the axes.",
    xpBonus: 15,
    initialParams: { m: 2, b: -1 },
    solutionParams: { m: 1, b: -2 },
    checkWin: (params) => {
      const analysis = analyzeLinear(params.m, params.b);
      return (
        analysis.direction === "rising" &&
        Math.abs(analysis.m - 1) < 1e-6 &&
        Math.abs(analysis.b + 2) < 1e-6 &&
        analysis.xIntercept !== null &&
        Math.abs(analysis.xIntercept - 2) < 1e-6
      );
    },
  },
  {
    id: "slope-target-falling-point",
    difficulty: 2,
    title: "Target: Fall Through a Point",
    prompt:
      "Build a falling line with rise $-2$ over run $1$ that passes through $(1, 1)$. Use $m = -2$ and $b = 3$ to get $y = -2x + 3$.",
    hint:
      "Start at the y-intercept $b = 3$. Move one step right and two steps down, which lands at $(1, 1)$.",
    insightBridge:
      "A negative slope means the line falls as $x$ grows. The step triangle makes that drop of $2$ for every $1$ step across visible.",
    xpBonus: 15,
    initialParams: { m: -1, b: 1 },
    solutionParams: { m: -2, b: 3 },
    checkWin: (params) => {
      const analysis = analyzeLinear(params.m, params.b);
      return (
        analysis.direction === "falling" &&
        Math.abs(analysis.m + 2) < 1e-6 &&
        Math.abs(analysis.b - 3) < 1e-6 &&
        Math.abs(analysis.m * 1 + analysis.b - 1) < 1e-6
      );
    },
  },
  {
    id: "slope-mastery-horizontal",
    difficulty: 3,
    title: "Mastery: Flat and Steady",
    prompt:
      "Make a horizontal line at height $2$. Set $m = 0$ and $b = 2$ so the equation becomes $y = 2$.",
    hint:
      "Zero slope means no rise at all. Keep the line level at the y-intercept $b = 2$ across every $x$.",
    insightBridge:
      "When $m = 0$, the line stays level and has no x-intercept. That flat case is the boundary between rising and falling lines.",
    xpBonus: 15,
    initialParams: { m: 1.5, b: -2 },
    solutionParams: { m: 0, b: 2 },
    checkWin: (params) => {
      const analysis = analyzeLinear(params.m, params.b);
      return (
        analysis.direction === "horizontal" &&
        Math.abs(analysis.m - 0) < 1e-6 &&
        Math.abs(analysis.b - 2) < 1e-6 &&
        analysis.xIntercept === null
      );
    },
  },
];
