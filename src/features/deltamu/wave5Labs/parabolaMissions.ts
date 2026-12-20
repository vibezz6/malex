import { analyzeParabola, PARABOLA_A_VALUES } from "../conceptLabMath";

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

export type Params = { a: number; b: number; c: number };

function hasAllowedA(params: Params): boolean {
  return (PARABOLA_A_VALUES as readonly number[]).includes(params.a);
}

export const PARABOLA_MISSIONS: readonly LabMission<Params>[] = [
  {
    id: "parabola-warmup-one-double-root",
    difficulty: 1,
    title: "Touch the Axis Once at $x=2$",
    prompt:
      "Tune $a$, $b$, and $c$ so the parabola touches the $x$-axis at exactly one point, with the double root $x=2$. Aim for discriminant $b^2-4ac=0$.",
    hint:
      "Try a perfect square. With root $2$, start from $(x-2)^2$ and expand it to find $a$, $b$, and $c$.",
    insightBridge:
      "When the discriminant equals $0$, the quadratic formula gives one repeated root, so the graph is tangent to the $x$-axis instead of crossing it.",
    xpBonus: 15,
    initialParams: { a: 1, b: 1, c: 1 },
    solutionParams: { a: 1, b: -4, c: 4 },
    checkWin: (params) => {
      if (!hasAllowedA(params)) {
        return false;
      }
      const analysis = analyzeParabola(params.a, params.b, params.c);
      const firstRoot = analysis.roots[0];
      return (
        analysis.rootStatus === "one-double" &&
        Math.abs(analysis.discriminant) < 1e-6 &&
        analysis.roots.length === 1 &&
        typeof firstRoot === "number" &&
        Math.abs(firstRoot - 2) < 1e-6
      );
    },
  },
  {
    id: "parabola-target-downward-vertex",
    difficulty: 2,
    title: "Downward Peak at $(1,4)$",
    prompt:
      "Build a downward-opening parabola whose vertex is exactly $(1,4)$. Use $a<0$ and the vertex formula $x_v=\\frac{-b}{2a}$ to guide your choices.",
    hint:
      "Pick $a=-1$ first. Then choose $b$ so that $\\frac{-b}{2a}=1$, and choose $c$ so the vertex height becomes $4$.",
    insightBridge:
      "The vertex formula $x=\\frac{-b}{2a}$ locates the peak, and $a<0$ makes that peak a maximum rather than a minimum.",
    xpBonus: 15,
    initialParams: { a: 1, b: 2, c: 3 },
    solutionParams: { a: -1, b: 2, c: 3 },
    checkWin: (params) => {
      if (!hasAllowedA(params)) {
        return false;
      }
      const analysis = analyzeParabola(params.a, params.b, params.c);
      return (
        analysis.opens === "down" &&
        Math.abs(analysis.vertex.x - 1) < 1e-6 &&
        Math.abs(analysis.vertex.y - 4) < 1e-6
      );
    },
  },
  {
    id: "parabola-mastery-two-integer-roots",
    difficulty: 3,
    title: "Two Integer Roots: $1$ and $3$",
    prompt:
      "Create a parabola with two distinct integer roots, $x=1$ and $x=3$. Their sum should be $4$ and their product should be $3$.",
    hint:
      "Factor first. Start from $(x-1)(x-3)$ and expand it to read off $a$, $b$, and $c$ directly.",
    insightBridge:
      "Factoring reveals the roots, and the quadratic formula agrees because the discriminant is a perfect square, here $4$.",
    xpBonus: 15,
    initialParams: { a: 1, b: -2, c: 1 },
    solutionParams: { a: 1, b: -4, c: 3 },
    checkWin: (params) => {
      if (!hasAllowedA(params)) {
        return false;
      }
      const analysis = analyzeParabola(params.a, params.b, params.c);
      const hasRootOne = analysis.roots.some(
        (root) => Math.abs(root - 1) < 1e-6,
      );
      const hasRootThree = analysis.roots.some(
        (root) => Math.abs(root - 3) < 1e-6,
      );
      return (
        analysis.rootStatus === "two-real" &&
        analysis.roots.length === 2 &&
        hasRootOne &&
        hasRootThree
      );
    },
  },
];
