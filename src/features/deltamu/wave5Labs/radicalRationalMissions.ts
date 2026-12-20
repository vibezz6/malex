import { analyzeRadical, analyzeRationalCancel } from "../conceptLabMath";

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

export type Params =
  | { mode: "radical"; k: number; leftover: number }
  | { mode: "rational"; p: number; preset: "difference" | "square"; probeX: number };

export const RADICAL_RATIONAL_MISSIONS: readonly LabMission<Params>[] = [
  {
    id: "radical-rational-warm-up",
    difficulty: 1,
    title: "Pull Out the Square: $\\sqrt{72}$",
    prompt:
      "Set the square factor to $6$ and leave $2$ under the radical so $\\sqrt{72}$ simplifies to $6\\sqrt{2}$.",
    hint: "The radicand is $k^2$ times the leftover. Pick $k=6$ and leftover $2$.",
    insightBridge:
      "Pulling out $k$ from $\\sqrt{k^2 \\cdot 2}$ gives $k\\sqrt{2}$, so the inside becomes $72$ instead of a messy radical.",
    xpBonus: 15,
    initialParams: { mode: "radical", k: 2, leftover: 3 },
    solutionParams: { mode: "radical", k: 6, leftover: 2 },
    checkWin: (params) => {
      if (params.mode !== "radical") {
        return false;
      }
      const analysis = analyzeRadical(params.k, params.leftover);
      return (
        analysis.k === 6 &&
        analysis.leftover === 2 &&
        Math.abs(analysis.inside - 72) < 1e-6
      );
    },
  },
  {
    id: "radical-rational-target-hole",
    difficulty: 2,
    title: "Probe the Hole at $x=4$",
    prompt:
      "Use the difference form with $p=4$ and probe $x=4$ so the raw expression $(x^2-16)/(x-4)$ is undefined at the hole.",
    hint: "The hole sits where the denominator vanishes. For $p=4$, try probe $x=4$.",
    insightBridge:
      "Canceling gives $y=x+4$, but the original form still has a hole at $x=4$, so the value there is undefined even though the line suggests $8$.",
    xpBonus: 15,
    initialParams: { mode: "rational", p: 4, preset: "difference", probeX: 3 },
    solutionParams: { mode: "rational", p: 4, preset: "difference", probeX: 4 },
    checkWin: (params) => {
      if (params.mode !== "rational") {
        return false;
      }
      const analysis = analyzeRationalCancel(params.p, params.preset, params.probeX);
      return (
        analysis.preset === "difference" &&
        analysis.p === 4 &&
        analysis.probeX === 4 &&
        Math.abs(analysis.holeX - 4) < 1e-6 &&
        analysis.isUndefined &&
        analysis.y === null
      );
    },
  },
  {
    id: "radical-rational-mastery-square",
    difficulty: 3,
    title: "Hit the Negative Hole: $x=-5$",
    prompt:
      "Use the square form with $p=5$ and probe $x=-5$ so $(x+5)^2/(x+5)$ is undefined at its negative hole.",
    hint: "For the square preset, the hole is at $x=-p$. With $p=5$, probe $x=-5$.",
    insightBridge:
      "Canceling one factor gives $y=x+5$, yet the hole remains at $x=-5$, where the original expression is undefined.",
    xpBonus: 15,
    initialParams: { mode: "rational", p: 5, preset: "square", probeX: 0 },
    solutionParams: { mode: "rational", p: 5, preset: "square", probeX: -5 },
    checkWin: (params) => {
      if (params.mode !== "rational") {
        return false;
      }
      const analysis = analyzeRationalCancel(params.p, params.preset, params.probeX);
      return (
        analysis.preset === "square" &&
        analysis.p === 5 &&
        analysis.probeX === -5 &&
        Math.abs(analysis.holeX + 5) < 1e-6 &&
        Math.abs(analysis.hole.y - 0) < 1e-6 &&
        analysis.isUndefined &&
        analysis.y === null
      );
    },
  },
];
