import { analyzeRiemannSum } from "../conceptLabMath";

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

export type Params = { curveId: "2x" | "x2"; a: number; b: number; n: number; rule: "left" | "midpoint" | "right" };

export const RIEMANN_MISSIONS: readonly LabMission<Params>[] = [
  {
    id: "riemann-midpoint-linear-zero-error",
    difficulty: 1,
    title: "Warm-up: Midpoint for $f(x)=2x$",
    prompt: "On $f(x)=2x$ over $[1,3]$, switch to the Midpoint rule with $n=4$ so the Riemann sum matches the exact area.",
    hint: "A linear function changes at a steady rate, so the midpoint height balances each rectangle. Change only the rule to Midpoint.",
    insightBridge: "The midpoint rule makes the Riemann sum equal the exact area $8$ for this linear function, previewing the definite integral.",
    xpBonus: 15,
    initialParams: { curveId: "2x", a: 1, b: 3, n: 4, rule: "left" },
    solutionParams: { curveId: "2x", a: 1, b: 3, n: 4, rule: "midpoint" },
    checkWin: (params) => {
      const analysis = analyzeRiemannSum(params.curveId, params.a, params.b, params.n, params.rule);
      return analysis.curveId === "2x" && analysis.rule === "midpoint" && analysis.absError < 1e-6;
    },
  },
  {
    id: "riemann-more-rectangles-x-squared",
    difficulty: 2,
    title: "Target: More Rectangles on $x^2$",
    prompt: "Keep the Right rule on $f(x)=x^2$ over $[1.5,3]$ and raise $n$ from $4$ to $30$ until the absolute error is below $0.25$.",
    hint: "Each new rectangle shrinks the width $\\Delta x$ and reduces the overestimate from right endpoints. Try a much larger $n$.",
    insightBridge: "As $n$ grows, the Right sum squeezes toward $7.875$, the exact value of $\\int_{1.5}^{3}x^2\\,dx$, showing convergence to the definite integral.",
    xpBonus: 15,
    initialParams: { curveId: "x2", a: 1.5, b: 3, n: 4, rule: "right" },
    solutionParams: { curveId: "x2", a: 1.5, b: 3, n: 30, rule: "right" },
    checkWin: (params) => {
      const analysis = analyzeRiemannSum(params.curveId, params.a, params.b, params.n, params.rule);
      return (
        analysis.curveId === "x2" &&
        analysis.rule === "right" &&
        Math.abs(analysis.a - 1.5) < 1e-6 &&
        Math.abs(analysis.b - 3) < 1e-6 &&
        analysis.absError < 0.25
      );
    },
  },
  {
    id: "riemann-mastery-exact-area-14-25",
    difficulty: 3,
    title: "Mastery: Exact Area $14.25$",
    prompt: "Build a tight approximation on $f(x)=x^2$ over $[0.5,3.5]$ with exact area $14.25$. Use Midpoint with $n=30$ to get absolute error below $0.01$.",
    hint: "Midpoint converges much faster than Left or Right for a curve. Pair Midpoint with a large $n$ on $[0.5,3.5]$.",
    insightBridge: "With Midpoint and $n=30$, the Riemann sum nearly equals $14.25$, the exact definite integral, linking partitions to area under the curve.",
    xpBonus: 15,
    initialParams: { curveId: "x2", a: 0.5, b: 3.5, n: 4, rule: "left" },
    solutionParams: { curveId: "x2", a: 0.5, b: 3.5, n: 30, rule: "midpoint" },
    checkWin: (params) => {
      const analysis = analyzeRiemannSum(params.curveId, params.a, params.b, params.n, params.rule);
      return (
        analysis.curveId === "x2" &&
        analysis.rule === "midpoint" &&
        Math.abs(analysis.a - 0.5) < 1e-6 &&
        Math.abs(analysis.b - 3.5) < 1e-6 &&
        Math.abs(analysis.exactIntegral - 14.25) < 1e-6 &&
        analysis.absError < 0.01
      );
    },
  },
];
