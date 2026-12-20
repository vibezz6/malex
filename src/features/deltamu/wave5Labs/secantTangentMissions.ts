import { analyzeSecantTangent } from "../conceptLabMath";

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

export type Params = { x0: number; h: number };

export const SECANT_TANGENT_MISSIONS: readonly LabMission<Params>[] = [
  {
    id: "secant-tangent-warm-up",
    difficulty: 1,
    title: "Warm-Up: Shrink $h$ Toward Zero",
    prompt:
      "For $f(x)=\\frac{1}{2}x^2$, keep $x_0=1$ and shrink $h$ so the secant slope is within $0.05$ of the tangent slope, without setting $h=0$.",
    hint: "The slope error equals $|h|/2$, so try a small nonzero value such as $h=0.05$.",
    insightBridge:
      "As $h\\to0$, the secant slope approaches the tangent slope $f'(x_0)=x_0$.",
    xpBonus: 15,
    initialParams: { x0: 1, h: 1 },
    solutionParams: { x0: 1, h: 0.05 },
    checkWin: (params: Params): boolean => {
      if (!Number.isFinite(params.x0) || !Number.isFinite(params.h)) {
        return false;
      }
      const analysis = analyzeSecantTangent(params.x0, params.h);
      return (
        Number.isFinite(analysis.slopeError) &&
        !analysis.isTangent &&
        analysis.slopeError < 0.05
      );
    },
  },
  {
    id: "secant-tangent-target",
    difficulty: 2,
    title: "Target: Hit Tangent Slope $-1.5$",
    prompt:
      "Move $x_0$ so the exact tangent slope $f'(x_0)=x_0$ equals $-1.5$ for $f(x)=\\frac{1}{2}x^2$.",
    hint: "The exact slope is $x_0$ itself, so choose the point where $x_0=-1.5$.",
    insightBridge:
      "For $f(x)=\\frac{1}{2}x^2$, the derivative is $f'(x)=x$, so each $x_0$ gives a different tangent slope.",
    xpBonus: 15,
    initialParams: { x0: 0.5, h: 0.5 },
    solutionParams: { x0: -1.5, h: 0.5 },
    checkWin: (params: Params): boolean => {
      if (!Number.isFinite(params.x0) || !Number.isFinite(params.h)) {
        return false;
      }
      const analysis = analyzeSecantTangent(params.x0, params.h);
      return (
        Number.isFinite(analysis.exactSlope) &&
        Math.abs(analysis.exactSlope + 1.5) < 1e-6
      );
    },
  },
  {
    id: "secant-tangent-mastery",
    difficulty: 3,
    title: "Mastery: Collapse $h$ to Zero",
    prompt:
      "At $x_0=1.5$, set $h=0$ so the secant becomes the exact tangent line for $f(x)=\\frac{1}{2}x^2$.",
    hint: "Let $h$ reach $0$ exactly; then the secant slope matches $f'(1.5)=1.5$.",
    insightBridge:
      "When $h=0$, the secant slope equals the exact derivative $f'(x_0)=x_0$, completing the limit definition.",
    xpBonus: 15,
    initialParams: { x0: 1.5, h: 1 },
    solutionParams: { x0: 1.5, h: 0 },
    checkWin: (params: Params): boolean => {
      if (!Number.isFinite(params.x0) || !Number.isFinite(params.h)) {
        return false;
      }
      const analysis = analyzeSecantTangent(params.x0, params.h);
      return (
        Number.isFinite(analysis.secantSlope) &&
        Number.isFinite(analysis.exactSlope) &&
        analysis.isTangent &&
        Math.abs(analysis.secantSlope - analysis.exactSlope) < 1e-6
      );
    },
  },
];
