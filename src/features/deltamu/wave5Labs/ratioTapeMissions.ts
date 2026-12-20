import { analyzeRatioTape } from "../conceptLabMath";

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

export type Params = { a: number; b: number; scale: number; mode: "ratio" | "percent" | "change" };

export const RATIO_TAPE_MISSIONS: readonly LabMission<Params>[] = [
  {
    id: "ratio-tape-warmup-scale-2-3-to-25",
    difficulty: 1,
    title: "Warm-up: Scale the 2 to 3 Tape",
    prompt:
      "Scale the $2:3$ ratio tape until the whole reaches $25$. Keep the parts in the same $2:3$ proportion as you slide the scale.",
    hint:
      "Add the ratio parts first: $2+3=5$. The scale must make the whole five times larger, so try a scale that sends $5$ to $25$.",
    insightBridge:
      "Scaling both parts by the same factor preserves the ratio. A $2:3$ tape becomes $10:15$ at scale $5$, and the whole grows from $5$ to $25$.",
    xpBonus: 15,
    initialParams: { a: 2, b: 3, scale: 2, mode: "ratio" },
    solutionParams: { a: 2, b: 3, scale: 5, mode: "ratio" },
    checkWin: (params: Params) => {
      const analysis = analyzeRatioTape(params.a, params.b, params.scale, params.mode);
      return params.mode === "ratio" && analysis.a === 2 && analysis.b === 3 && analysis.whole === 25;
    },
  },
  {
    id: "ratio-tape-target-40-percent",
    difficulty: 2,
    title: "Target: Make a Percent Part Equal 40",
    prompt:
      "Tune the percent and base so the percent part is exactly $40$. Choose a clean percent and a base that makes the part come out even.",
    hint:
      "First build a friendly base: $50\\times2=100$. Then 40 percent of $100$ is $40$, so set the percent to $40$.",
    insightBridge:
      "Percent is a ratio out of $100$. When the base is $100$, the percent number is the part itself, so $40$ percent of $100$ gives $40$.",
    xpBonus: 15,
    initialParams: { a: 30, b: 50, scale: 2, mode: "percent" },
    solutionParams: { a: 40, b: 50, scale: 2, mode: "percent" },
    checkWin: (params: Params) => {
      const analysis = analyzeRatioTape(params.a, params.b, params.scale, params.mode);
      return params.mode === "percent" && Math.abs(analysis.result - 40) < 1e-6;
    },
  },
  {
    id: "ratio-tape-mastery-20-percent-decrease",
    difficulty: 3,
    title: "Mastery: A Decrease That Ends at 64",
    prompt:
      "Apply a percent decrease so the ending value is exactly $64$. Build an original value, then choose a decrease that lands on $64$.",
    hint:
      "Build an original of $80$ from $40\\times2=80$. A $20$ percent decrease removes $16$, leaving $80-16=64$.",
    insightBridge:
      "A decrease multiplies by a factor below $1$. Here $80\\times0.8=64$, so a $20$ percent decrease keeps $80$ percent of the original.",
    xpBonus: 15,
    initialParams: { a: 10, b: 40, scale: 2, mode: "change" },
    solutionParams: { a: -20, b: 40, scale: 2, mode: "change" },
    checkWin: (params: Params) => {
      const analysis = analyzeRatioTape(params.a, params.b, params.scale, params.mode);
      return params.mode === "change" && analysis.a < 0 && Math.abs(analysis.result - 64) < 1e-6;
    },
  },
];
