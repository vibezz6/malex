import { analyzeExpLog } from "../conceptLabMath";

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

export type Params = { x: number; base: 2 | "e" | 10 };

export const EXP_LOG_MISSIONS: readonly LabMission<Params>[] = [
  {
    id: "exp-log-1-warmup",
    difficulty: 1,
    title: "Warm-up: The Doubling Point $2^2=4$",
    prompt:
      "Set base $2$ and tune $x$ until $2^x=4$. Find the mirror point $(4,2)$ on the log curve.",
    hint: "With base $2$, each $+1$ in $x$ doubles the height. Try $x=2$.",
    insightBridge:
      "At $2^x=4$, the inverse is $\\log_2(4)=2$. The log curve reflects the exponential across $y=x$.",
    xpBonus: 15,
    initialParams: { x: 1, base: 2 },
    solutionParams: { x: 2, base: 2 },
    checkWin: (params) => {
      const analysis = analyzeExpLog(params.x, params.base);
      return (
        params.base === 2 &&
        Math.abs(analysis.x - 2) < 1e-6 &&
        Math.abs(analysis.y - 4) < 1e-6 &&
        Math.abs(analysis.logValue - 2) < 1e-6
      );
    },
  },
  {
    id: "exp-log-2-target",
    difficulty: 2,
    title: "Target: The Universal Anchor $(0,1)$",
    prompt:
      "Hit the anchor point $(0,1)$ where $b^0=1$ and $\\log_b(1)=0$ for any base. Use base $e$ and set $x=0$.",
    hint: "Zero exponent always gives $1$. Try $x=0$ with base $e$.",
    insightBridge:
      "Every base passes through $(0,1)$, so $e^0=1$ and $\\ln(1)=0$ are the same anchor in two languages.",
    xpBonus: 15,
    initialParams: { x: 1, base: "e" },
    solutionParams: { x: 0, base: "e" },
    checkWin: (params) => {
      const analysis = analyzeExpLog(params.x, params.base);
      return (
        Math.abs(analysis.x) < 1e-6 &&
        Math.abs(analysis.y - 1) < 1e-6 &&
        Math.abs(analysis.logValue) < 1e-6
      );
    },
  },
  {
    id: "exp-log-3-mastery",
    difficulty: 3,
    title: "Mastery: Negative Power $2^{-2}$",
    prompt:
      "Use base $2$ with a negative exponent $x=-2$ so that $2^x=0.25$. See the mirror point $(0.25,-2)$ on the log curve.",
    hint: "A negative exponent means a reciprocal. Try $x=-2$ with base $2$.",
    insightBridge:
      "When $2^{-2}=\\frac{1}{4}$, the inverse reads $\\log_2(0.25)=-2$, reflecting $(0.25,-2)$ across $y=x$.",
    xpBonus: 15,
    initialParams: { x: 2, base: 2 },
    solutionParams: { x: -2, base: 2 },
    checkWin: (params) => {
      const analysis = analyzeExpLog(params.x, params.base);
      return (
        params.base === 2 &&
        Math.abs(analysis.x + 2) < 1e-6 &&
        Math.abs(analysis.y - 0.25) < 1e-6 &&
        Math.abs(analysis.logValue + 2) < 1e-6
      );
    },
  },
];
