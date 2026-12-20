import { analyzeSystemsLines } from "../conceptLabMath";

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

export type Params = { m1: number; b1: number; m2: number; b2: number };

export const SYSTEMS_LINES_MISSIONS: readonly LabMission<Params>[] = [
  {
    id: "systems-lines-intersect-2-3",
    difficulty: 1,
    title: "Cross at $(2,3)$",
    prompt:
      "Set the two lines to intersect exactly at $(2,3)$ so the system has one shared point.",
    hint: "Use different slopes, then choose intercepts so both lines pass through $(2,3)$ in the form $y=mx+b$.",
    insightBridge:
      "When two lines cross once, their slopes differ and that point satisfies both equations at the same time.",
    xpBonus: 15,
    initialParams: { m1: 1, b1: 1, m2: 2, b2: 0 },
    solutionParams: { m1: 1, b1: 1, m2: 2, b2: -1 },
    checkWin: (params: Params): boolean => {
      if (
        !Number.isFinite(params.m1) ||
        !Number.isFinite(params.b1) ||
        !Number.isFinite(params.m2) ||
        !Number.isFinite(params.b2)
      ) {
        return false;
      }
      const analysis = analyzeSystemsLines(params.m1, params.b1, params.m2, params.b2);
      return (
        analysis.status === "intersect" &&
        analysis.intersection !== null &&
        Number.isFinite(analysis.intersection.x) &&
        Number.isFinite(analysis.intersection.y) &&
        Math.abs(analysis.intersection.x - 2) < 1e-6 &&
        Math.abs(analysis.intersection.y - 3) < 1e-6
      );
    },
  },
  {
    id: "systems-lines-parallel-no-solution",
    difficulty: 2,
    title: "Parallel With $m_1=m_2$",
    prompt:
      "Make the two lines parallel with equal slopes $m_1=m_2$ and different intercepts so they never meet.",
    hint: "Match the slopes first, then choose different values for $b_1$ and $b_2$.",
    insightBridge:
      "Parallel lines share the same slope $m_1=m_2$ but have different intercepts, so no point can satisfy both equations.",
    xpBonus: 15,
    initialParams: { m1: 2, b1: 1, m2: 1, b2: 4 },
    solutionParams: { m1: 2, b1: 1, m2: 2, b2: 4 },
    checkWin: (params: Params): boolean => {
      if (
        !Number.isFinite(params.m1) ||
        !Number.isFinite(params.b1) ||
        !Number.isFinite(params.m2) ||
        !Number.isFinite(params.b2)
      ) {
        return false;
      }
      const analysis = analyzeSystemsLines(params.m1, params.b1, params.m2, params.b2);
      return (
        analysis.status === "parallel" &&
        Math.abs(analysis.m1 - analysis.m2) < 1e-6 &&
        Math.abs(analysis.b1 - analysis.b2) > 1e-6
      );
    },
  },
  {
    id: "systems-lines-coincident-infinite",
    difficulty: 3,
    title: "Same Line, Slope $-2$",
    prompt:
      "Make both lines the same line $y=-2x+3$ so every point on it is a solution.",
    hint: "Coincidence needs more than a shared slope: match $m_1$ with $m_2$ and match $b_1$ with $b_2$.",
    insightBridge:
      "When $m_1=m_2$ and $b_1=b_2$, the equations describe one line, giving infinitely many solutions.",
    xpBonus: 15,
    initialParams: { m1: -2, b1: 3, m2: -2, b2: 1 },
    solutionParams: { m1: -2, b1: 3, m2: -2, b2: 3 },
    checkWin: (params: Params): boolean => {
      if (
        !Number.isFinite(params.m1) ||
        !Number.isFinite(params.b1) ||
        !Number.isFinite(params.m2) ||
        !Number.isFinite(params.b2)
      ) {
        return false;
      }
      const analysis = analyzeSystemsLines(params.m1, params.b1, params.m2, params.b2);
      return (
        analysis.status === "coincident" &&
        Math.abs(analysis.m1 + 2) < 1e-6 &&
        Math.abs(analysis.m2 + 2) < 1e-6
      );
    },
  },
];
