import { analyzeNumberLine } from "../conceptLabMath";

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

export type Params = { start: number; jump: number };

export const NUMBER_LINE_MISSIONS: readonly LabMission<Params>[] = [
  {
    id: "number-line-warm-up",
    difficulty: 1,
    title: "Warm-up: Cross Zero",
    prompt:
      "Start at $5$ and make a negative jump that crosses zero and lands at $-3$. What jump reaches $-3$?",
    hint: "A negative jump moves left. From $5$, count left past $0$ to $-3$.",
    insightBridge:
      "Moving left across zero means $5+(-8)=-3$: adding a negative subtracts, and the landing can be negative.",
    xpBonus: 15,
    initialParams: { start: 5, jump: -2 },
    solutionParams: { start: 5, jump: -8 },
    checkWin: (params: Params): boolean => {
      const analysis = analyzeNumberLine(params.start, params.jump);
      return (
        analysis.crossesZero &&
        analysis.direction === "left" &&
        analysis.start > 0 &&
        analysis.jump < 0 &&
        Math.abs(analysis.landing - -3) < 1e-6
      );
    },
  },
  {
    id: "number-line-target",
    difficulty: 2,
    title: "Target: Opposites Cancel",
    prompt:
      "Start at $7$ and choose a jump that is the opposite of the start, so the pair cancels and lands at $0$.",
    hint: "Opposites have the same distance from $0$ but opposite signs. The opposite of $7$ is $-7$.",
    insightBridge:
      "Opposite integers cancel exactly: $7+(-7)=0$. Adding a negative of equal size returns you to zero.",
    xpBonus: 15,
    initialParams: { start: 7, jump: -4 },
    solutionParams: { start: 7, jump: -7 },
    checkWin: (params: Params): boolean => {
      const analysis = analyzeNumberLine(params.start, params.jump);
      return (
        Math.abs(analysis.start) > 1e-6 &&
        Math.abs(analysis.jump) > 1e-6 &&
        Math.abs(analysis.jump + analysis.start) < 1e-6 &&
        Math.abs(analysis.landing - 0) < 1e-6
      );
    },
  },
  {
    id: "number-line-mastery",
    difficulty: 3,
    title: "Mastery: Leap Past Zero",
    prompt:
      "Start at $-6$ and leap right past zero with one jump to land exactly at $4$.",
    hint: "Count from $-6$ up to $0$, then on to $4$. The total distance is $6+4$.",
    insightBridge:
      "From $-6$, a jump of $10$ crosses zero: $-6+10=4$. A large positive jump can move you from below zero to above zero.",
    xpBonus: 15,
    initialParams: { start: -6, jump: 5 },
    solutionParams: { start: -6, jump: 10 },
    checkWin: (params: Params): boolean => {
      const analysis = analyzeNumberLine(params.start, params.jump);
      return (
        analysis.crossesZero &&
        analysis.direction === "right" &&
        analysis.start < 0 &&
        analysis.jump > 0 &&
        Math.abs(analysis.landing - 4) < 1e-6
      );
    },
  },
];
