import { analyzeFractionBars } from "../conceptLabMath";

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

export type Params = { n: number; d: number; k: number };

export const FRACTION_BARS_MISSIONS: readonly LabMission<Params>[] = [
  {
    id: "fraction-bars-1-warmup",
    difficulty: 1,
    title: "Warm-up: Scale $\\frac{1}{2}$ Up",
    prompt: "Start from $\\frac{1}{2}$ and use a multiplier $k$ greater than $1$ to build an equivalent fraction with a larger denominator. Match the value $\\frac{1}{2}$ exactly.",
    hint: "Keep $n=1$ and $d=2$, then raise $k$ above $1$ so the scaled bar keeps the same half shaded.",
    insightBridge: "Scaling $n$ and $d$ by the same $k$ preserves the value, so $\\frac{1}{2}=\\frac{3}{6}$ is the same amount in smaller parts.",
    xpBonus: 15,
    initialParams: { n: 1, d: 3, k: 2 },
    solutionParams: { n: 1, d: 2, k: 3 },
    checkWin: (params: Params) => {
      const analysis = analyzeFractionBars(params.n, params.d, params.k);
      return (
        Math.abs(analysis.value - 0.5) < 1e-6 &&
        analysis.reducedN === 1 &&
        analysis.reducedD === 2 &&
        analysis.k > 1 &&
        analysis.scaledD > analysis.d
      );
    },
  },
  {
    id: "fraction-bars-2-target",
    difficulty: 2,
    title: "Target: Hit $0.75$ with Scaled Parts",
    prompt: "Make the bar equal $0.75$ using a scaled equivalent. Aim for a reduced fraction of $\\frac{3}{4}$ with a multiplier $k$ greater than $1$.",
    hint: "Try $n=3$ and $d=4$, then use $k=2$ so the scaled fraction becomes $\\frac{6}{8}$.",
    insightBridge: "The decimal $0.75$ is the same as $\\frac{3}{4}$, and scaling to $\\frac{6}{8}$ shows the same three-quarter amount split into eighths.",
    xpBonus: 15,
    initialParams: { n: 1, d: 2, k: 2 },
    solutionParams: { n: 3, d: 4, k: 2 },
    checkWin: (params: Params) => {
      const analysis = analyzeFractionBars(params.n, params.d, params.k);
      return (
        Math.abs(analysis.value - 0.75) < 1e-6 &&
        analysis.reducedN === 3 &&
        analysis.reducedD === 4 &&
        analysis.k > 1 &&
        analysis.scaledN === 6 &&
        analysis.scaledD === 8
      );
    },
  },
  {
    id: "fraction-bars-3-mastery",
    difficulty: 3,
    title: "Mastery: Scale $\\frac{2}{3}$ to Denominator $12$",
    prompt: "Build a scaled equivalent of $\\frac{2}{3}$ whose scaled denominator is $12$ or $18$. Keep the reduced fraction at $\\frac{2}{3}$.",
    hint: "Start with $n=2$ and $d=3$. Choose $k=4$ so the scaled denominator reaches $12$.",
    insightBridge: "Multiplying $\\frac{2}{3}$ by $\\frac{4}{4}$ gives $\\frac{8}{12}$, and the value stays $\\frac{2}{3}$ because numerator and denominator grew together.",
    xpBonus: 15,
    initialParams: { n: 2, d: 3, k: 2 },
    solutionParams: { n: 2, d: 3, k: 4 },
    checkWin: (params: Params) => {
      const analysis = analyzeFractionBars(params.n, params.d, params.k);
      return (
        Math.abs(analysis.value - 2 / 3) < 1e-6 &&
        analysis.reducedN === 2 &&
        analysis.reducedD === 3 &&
        (analysis.scaledD === 12 || analysis.scaledD === 18)
      );
    },
  },
];
