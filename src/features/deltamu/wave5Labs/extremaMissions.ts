import { analyzeExtremaParabola } from "../conceptLabMath";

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

export type Params = { x: number };

export const EXTREMA_MISSIONS: readonly LabMission<Params>[] = [
  {
    id: "extrema-warmup-stationary-minimum",
    difficulty: 1,
    title: "Warm-up: Find the Stationary Minimum",
    prompt:
      "Slide to the point where $f'(x)=0$ for $f(x)=x^2-6x+5$. This horizontal tangent marks the minimum of the parabola.",
    hint: "Set $2x-6=0$ and solve for $x$. The derivative changes sign there.",
    insightBridge:
      "A zero slope with a sign change from negative to positive signals a local minimum, not just a flat instant.",
    xpBonus: 15,
    initialParams: { x: 1.5 },
    solutionParams: { x: 3 },
    checkWin: (params) => {
      const analysis = analyzeExtremaParabola(params.x);
      return (
        analysis.state === "minimum" &&
        Math.abs(analysis.x - 3) < 1e-6 &&
        Math.abs(analysis.slope) < 1e-6 &&
        Math.abs(analysis.y + 4) < 1e-6
      );
    },
  },
  {
    id: "extrema-target-falling-slope",
    difficulty: 2,
    title: "Target: Find a Falling Slope of $-2$",
    prompt:
      "Move to a point where $f$ is strictly decreasing and $f'(x)=-2$ for $f(x)=x^2-6x+5$.",
    hint: "Solve $2x-6=-2$ for $x$ and check that the slope is negative, so the curve is falling.",
    insightBridge:
      "A negative derivative means the function decreases as $x$ increases, with the derivative giving the exact rate.",
    xpBonus: 15,
    initialParams: { x: 4.5 },
    solutionParams: { x: 2 },
    checkWin: (params) => {
      const analysis = analyzeExtremaParabola(params.x);
      return (
        analysis.state === "falling" &&
        Math.abs(analysis.x - 2) < 1e-6 &&
        Math.abs(analysis.slope + 2) < 1e-6
      );
    },
  },
  {
    id: "extrema-mastery-right-intercept",
    difficulty: 3,
    title: "Mastery: Find the Right X-Intercept",
    prompt:
      "Slide to the right root where $f(x)=0$ and $f'(x)>0$ for $f(x)=x^2-6x+5$.",
    hint: "Factor $f(x)=(x-1)(x-5)$ and pick the larger root. Then confirm the slope there is positive.",
    insightBridge:
      "At a rising intercept, the graph crosses the axis upward, so $f$ changes from negative to positive.",
    xpBonus: 15,
    initialParams: { x: 2.5 },
    solutionParams: { x: 5 },
    checkWin: (params) => {
      const analysis = analyzeExtremaParabola(params.x);
      return (
        analysis.state === "rising" &&
        Math.abs(analysis.x - 5) < 1e-6 &&
        Math.abs(analysis.y) < 1e-6 &&
        Math.abs(analysis.slope - 4) < 1e-6
      );
    },
  },
];
