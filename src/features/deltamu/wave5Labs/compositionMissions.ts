import { analyzeComposition } from "../conceptLabMath";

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

export type Params = { x: number; preset: "scale" | "shifts" | "twice" | "inverse" };

export const COMPOSITION_MISSIONS: readonly LabMission<Params>[] = [
  {
    id: "composition-warmup-inverse",
    difficulty: 1,
    title: "Warm-up: $f(g(x))=x$",
    prompt:
      "Switch to the inverse preset. Find an $x$ where $f(g(x))=x$ and $g(f(x))=x$, so the two orders give the same result.",
    hint: "Try the inverse preset at $x=2$. An inverse should undo the other function in either order.",
    insightBridge:
      "When $g$ is the inverse of $f$, composition becomes the identity: $f(g(x))=x$ and $g(f(x))=x$.",
    xpBonus: 15,
    initialParams: { x: 2, preset: "scale" },
    solutionParams: { x: 2, preset: "inverse" },
    checkWin: (params) => {
      const analysis = analyzeComposition(params.x, params.preset);
      return params.preset === "inverse" && analysis.identityHolds && !analysis.orderDiffers;
    },
  },
  {
    id: "composition-target-scale",
    difficulty: 2,
    title: "Target: Order Changes the Answer",
    prompt:
      "On the scale preset, make $f(g(x))$ differ from $g(f(x))$ and reach an outer value of $13$.",
    hint: "The scale preset has $f(g(x))=2x+11$ while $g(f(x))=2x+7$. Choose $x=1$ to get $13$.",
    insightBridge:
      "Composition is not always commutative. Here $f(g(x))=2x+11$ but $g(f(x))=2x+7$, so the order changes the result by $4$.",
    xpBonus: 15,
    initialParams: { x: 0, preset: "scale" },
    solutionParams: { x: 1, preset: "scale" },
    checkWin: (params) => {
      const analysis = analyzeComposition(params.x, params.preset);
      return (
        params.preset === "scale" &&
        analysis.orderDiffers &&
        (Math.abs(analysis.outer - 13) < 1e-6 || Math.abs(analysis.y - 13) < 1e-6)
      );
    },
  },
  {
    id: "composition-mastery-twice",
    difficulty: 3,
    title: "Mastery: Compose the Function with Itself",
    prompt: "On the twice preset, apply $f$ twice and reach a composed value of $9$.",
    hint: "Twice means $f(f(x))=4x+9$. Choose $x=0$ so the inner value feeds the outer copy of $f$.",
    insightBridge:
      "Composing a function with itself gives $f(f(x))=4x+9$. Keeping both copies of $f$ matters, including the outer constant.",
    xpBonus: 15,
    initialParams: { x: 2, preset: "twice" },
    solutionParams: { x: 0, preset: "twice" },
    checkWin: (params) => {
      const analysis = analyzeComposition(params.x, params.preset);
      return (
        params.preset === "twice" &&
        (Math.abs(analysis.outer - 9) < 1e-6 || Math.abs(analysis.y - 9) < 1e-6)
      );
    },
  },
];
