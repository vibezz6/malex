import { analyzeRemovableLimit } from "../conceptLabMath";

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

export type Params = { a: number; x: number };

export const LIMITS_MISSIONS: readonly LabMission<Params>[] = [
  {
    id: "limits-warmup-hole",
    difficulty: 1,
    title: "Slide onto the Hole at $x=1$",
    prompt:
      "For $a=1$, slide $x$ from the left right onto $x=1$. The function $f(x)=\\frac{x^2-1}{x-1}$ becomes undefined at the hole, but the limit still exists.",
    hint: "Move $x$ exactly to $a$. Check that $f(x)$ becomes undefined while the limit value remains defined.",
    insightBridge:
      "A removable hole means $f(a)$ is undefined, yet $\\lim_{x \\to a} f(x)$ can still have a value. Continuity needs the value, the limit, and the approach to agree.",
    xpBonus: 15,
    initialParams: { a: 1, x: 0 },
    solutionParams: { a: 1, x: 1 },
    checkWin: (params: Params) => {
      const analysis = analyzeRemovableLimit(params.a, params.x);
      return (
        analysis.a === 1 &&
        analysis.isAtHole &&
        analysis.fx === null &&
        Number.isFinite(analysis.limit)
      );
    },
  },
  {
    id: "limits-target-left-approach",
    difficulty: 2,
    title: "Approach $x=2$ from the Left",
    prompt:
      "Keep $a=2$ and move $x$ to the left of the hole at $x=2$ with $|x-a|\\le 0.1$. Do not land on $x=2$.",
    hint: "Stop one small step left of $a$, such as $x=1.95$. A distance of $0.05$ is within $0.1$.",
    insightBridge:
      "Left-hand approach means $x\\to a^-$ while staying with $x<a$. The limit can exist even when the single point $x=a$ is missing.",
    xpBonus: 15,
    initialParams: { a: 2, x: 1 },
    solutionParams: { a: 2, x: 1.95 },
    checkWin: (params: Params) => {
      const analysis = analyzeRemovableLimit(params.a, params.x);
      return (
        analysis.a === 2 &&
        !analysis.isAtHole &&
        analysis.side === "left" &&
        analysis.distance > 0 &&
        analysis.distance <= 0.1 + 1e-9
      );
    },
  },
  {
    id: "limits-mastery-limit-target",
    difficulty: 3,
    title: "Hit the Limit Target $L=-4$",
    prompt:
      "Choose $a$ so the limit $L=2a$ equals $-4$, then get $|f(x)-L|<0.1$ without landing on the hole at $x=a$.",
    hint: "Solve $2a=-4$ for $a$, then place $x$ just $0.05$ from $a$ so $f(x)$ stays close to $L$.",
    insightBridge:
      "When $a=-2$, the limit is $L=-4$ and $f(x)$ approaches that value as $x$ approaches $a$. Fixing the hole would make the function continuous at $a$.",
    xpBonus: 15,
    initialParams: { a: 1, x: 2 },
    solutionParams: { a: -2, x: -2.05 },
    checkWin: (params: Params) => {
      const analysis = analyzeRemovableLimit(params.a, params.x);
      return (
        analysis.a === -2 &&
        Math.abs(analysis.limit + 4) < 1e-6 &&
        !analysis.isAtHole &&
        analysis.fx !== null &&
        Math.abs(analysis.fx - analysis.limit) < 0.1
      );
    },
  },
];
