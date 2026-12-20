import { analyzeUnitCircle } from "../conceptLabMath";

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

export type Params = { degrees: number };

export const UNIT_CIRCLE_MISSIONS: readonly LabMission<Params>[] = [
  {
    id: "unit-circle-warmup-sin-half",
    difficulty: 1,
    title: "Warm-up: Find the angle with $\\sin\\theta = \\frac{1}{2}$",
    prompt:
      "Set $\\theta = 30^\\circ = \\frac{\\pi}{6}$ on the unit circle so that $\\sin\\theta = \\frac{1}{2}$ and $\\cos\\theta = \\frac{\\sqrt{3}}{2}$.",
    hint:
      "In Quadrant I, both sine and cosine are positive. Try the special angle $30^\\circ$ where sine is one half.",
    insightBridge:
      "Special angles give exact ratios on the unit circle, and they always satisfy $\\sin^2\\theta + \\cos^2\\theta = 1$.",
    xpBonus: 15,
    initialParams: { degrees: 45 },
    solutionParams: { degrees: 30 },
    checkWin: (params: Params): boolean => {
      const analysis = analyzeUnitCircle(params.degrees);
      return (
        analysis.degrees === 30 &&
        Math.abs(analysis.sin - 0.5) < 1e-6 &&
        Math.abs(analysis.cos - Math.sqrt(3) / 2) < 1e-6
      );
    },
  },
  {
    id: "unit-circle-target-quadrant-ii",
    difficulty: 2,
    title: "Target: Quadrant II with $\\sin\\theta > 0$ and $\\cos\\theta < 0$",
    prompt:
      "Move to $\\theta = 135^\\circ = \\frac{3\\pi}{4}$ so that $\\sin\\theta = \\frac{\\sqrt{2}}{2}$ while $\\cos\\theta = -\\frac{\\sqrt{2}}{2}$.",
    hint:
      "Quadrant II keeps sine positive but flips cosine negative. Look for the angle $45^\\circ$ past $90^\\circ$.",
    insightBridge:
      "Sign changes by quadrant explain why $\\sin(135^\\circ) = \\sin(45^\\circ)$ but $\\cos(135^\\circ) = -\\cos(45^\\circ)$.",
    xpBonus: 15,
    initialParams: { degrees: 60 },
    solutionParams: { degrees: 135 },
    checkWin: (params: Params): boolean => {
      const analysis = analyzeUnitCircle(params.degrees);
      return (
        analysis.degrees === 135 &&
        analysis.quadrantLabel === "Quadrant II" &&
        Math.abs(analysis.sin - Math.sqrt(2) / 2) < 1e-6 &&
        Math.abs(analysis.cos + Math.sqrt(2) / 2) < 1e-6
      );
    },
  },
  {
    id: "unit-circle-mastery-axis-180",
    difficulty: 3,
    title: "Mastery: Hit the axis angle $\\theta = 180^\\circ$",
    prompt:
      "Set $\\theta = 180^\\circ = \\pi$ so that $\\cos\\theta = -1$, $\\sin\\theta = 0$, and the point is $(-1,0)$.",
    hint:
      "Go halfway around the circle to the negative x-axis. Cosine reaches $-1$ and sine returns to $0$.",
    insightBridge:
      "Axis angles give exact endpoints, and the identity still holds: $(-1)^2 + 0^2 = 1$.",
    xpBonus: 15,
    initialParams: { degrees: 135 },
    solutionParams: { degrees: 180 },
    checkWin: (params: Params): boolean => {
      const analysis = analyzeUnitCircle(params.degrees);
      return (
        analysis.degrees === 180 &&
        Math.abs(analysis.cos + 1) < 1e-6 &&
        Math.abs(analysis.sin) < 1e-6 &&
        typeof analysis.tan === "number" &&
        Math.abs(analysis.tan) < 1e-6
      );
    },
  },
];
