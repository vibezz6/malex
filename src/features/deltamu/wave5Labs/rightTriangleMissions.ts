import { analyzeRightTriangle } from "../conceptLabMath";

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

export type Params = { degrees: number; preset?: "3-4-5" | "30" | "45" | "60" | null };

function isValidDegrees(degrees: number): boolean {
  return Number.isFinite(degrees) && degrees > 0 && degrees < 90;
}

export const RIGHT_TRIANGLE_MISSIONS: readonly LabMission<Params>[] = [
  {
    id: "right-triangle-warmup-equal-legs",
    difficulty: 1,
    title: "Warm-up: Equal Legs at $45^\\circ$",
    prompt: "Drag the angle until the opposite side matches the adjacent side, so $\\tan\\theta=1$.",
    hint: "Try $\\theta=45^\\circ$, where opposite and adjacent have the same length.",
    insightBridge: "When $\\tan\\theta=1$, the triangle is isosceles with legs of equal length and a $45^\\circ$ base angle.",
    xpBonus: 15,
    initialParams: { degrees: 30, preset: null },
    solutionParams: { degrees: 45, preset: "45" },
    checkWin: (params: Params): boolean => {
      if (!isValidDegrees(params.degrees)) {
        return false;
      }
      const analysis = analyzeRightTriangle(params.degrees, params.preset);
      if (
        !Number.isFinite(analysis.opposite) ||
        !Number.isFinite(analysis.adjacent)
      ) {
        return false;
      }
      return Math.abs(analysis.opposite - analysis.adjacent) < 1e-6;
    },
  },
  {
    id: "right-triangle-target-sin-half",
    difficulty: 2,
    title: "Target: $\\sin\\theta=\\frac{1}{2}$",
    prompt: "Set the angle so that $\\sin\\theta=\\frac{1}{2}$. Watch the opposite side become half the hypotenuse.",
    hint: "The special $30^\\circ$ angle gives $\\sin\\theta=\\frac{1}{2}$.",
    insightBridge: "For $\\theta=30^\\circ$, sine is $\\frac{1}{2}$ because the opposite side is one half of the hypotenuse.",
    xpBonus: 15,
    initialParams: { degrees: 50, preset: null },
    solutionParams: { degrees: 30, preset: "30" },
    checkWin: (params: Params): boolean => {
      if (!isValidDegrees(params.degrees)) {
        return false;
      }
      const analysis = analyzeRightTriangle(params.degrees, params.preset);
      if (
        !Number.isFinite(analysis.opposite) ||
        !Number.isFinite(analysis.hypotenuse) ||
        analysis.hypotenuse === 0
      ) {
        return false;
      }
      const ratio = analysis.opposite / analysis.hypotenuse;
      return Number.isFinite(ratio) && Math.abs(ratio - 0.5) < 1e-6;
    },
  },
  {
    id: "right-triangle-mastery-steep-tan",
    difficulty: 3,
    title: "Mastery: Make $\\tan\\theta>1.7$",
    prompt: "Dial in a steep angle so that $\\tan\\theta>1.7$, meaning the opposite side clearly outgrows the adjacent side.",
    hint: "Go past $60^\\circ$, where $\\tan\\theta=\\sqrt{3}$ and the triangle leans sharply upward.",
    insightBridge: "Once $\\tan\\theta>1.7$, the opposite side exceeds the adjacent side by a wide margin, showing how tangent grows steeply for large acute angles.",
    xpBonus: 15,
    initialParams: { degrees: 25, preset: null },
    solutionParams: { degrees: 60, preset: "60" },
    checkWin: (params: Params): boolean => {
      if (!isValidDegrees(params.degrees)) {
        return false;
      }
      const analysis = analyzeRightTriangle(params.degrees, params.preset);
      if (
        !Number.isFinite(analysis.opposite) ||
        !Number.isFinite(analysis.adjacent) ||
        analysis.adjacent === 0
      ) {
        return false;
      }
      const ratio = analysis.opposite / analysis.adjacent;
      return Number.isFinite(ratio) && ratio > 1.7;
    },
  },
];
