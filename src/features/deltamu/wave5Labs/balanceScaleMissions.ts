import { initialBalance, applyBalanceOp } from "../conceptLabMath";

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

export type Params = {
  a: number;
  b: number;
  c: number;
  ops: ReadonlyArray<{
    op: "add" | "subtract" | "multiply" | "divide";
    value: number;
  }>;
};

function checkIsolated(params: Params): boolean {
  if (
    params.a === 0 ||
    !Number.isFinite(params.a) ||
    !Number.isFinite(params.b) ||
    !Number.isFinite(params.c)
  ) {
    return false;
  }
  const expected = (params.c - params.b) / params.a;
  if (!Number.isFinite(expected)) {
    return false;
  }
  if (params.ops.some((op) => !Number.isFinite(op.value))) {
    return false;
  }
  const state = params.ops.reduce(
    (current, op) => applyBalanceOp(current, op),
    initialBalance(params.a, params.b, params.c),
  );
  if (!state.isolated || state.solution === null || !Number.isFinite(state.solution)) {
    return false;
  }
  return Math.abs(state.solution - expected) < 1e-6;
}

export const BALANCE_SCALE_MISSIONS: readonly LabMission<Params>[] = [
  {
    id: "balance-scale-warmup-one-step",
    difficulty: 1,
    title: "Warm-up: Undo the $+5$ on $x+5=12$",
    prompt: "Balance the scale for $x+5=12$ by applying the same subtraction to both sides until the left side is just $x$.",
    hint: "Subtract $5$ from both sides to remove the constant term, leaving $x=7$.",
    insightBridge: "One inverse operation isolates $x$ when the equation has a single added term; the same balance idea extends to two-step and multi-step equations.",
    xpBonus: 15,
    initialParams: { a: 1, b: 5, c: 12, ops: [] },
    solutionParams: { a: 1, b: 5, c: 12, ops: [{ op: "subtract", value: 5 }] },
    checkWin: checkIsolated,
  },
  {
    id: "balance-scale-target-two-step",
    difficulty: 2,
    title: "Target: Isolate $x$ in $3x-8=19$",
    prompt: "The equation $3x-8=19$ has a subtraction and a coefficient. Remove the constant first, then undo the multiplication to leave $x$ alone.",
    hint: "Add $8$ to both sides to clear $-8$, then divide both sides by $3$ to get $x=9$.",
    insightBridge: "Two-step isolation reverses the build order: undo addition or subtraction first, then undo multiplication or division, keeping both sides balanced.",
    xpBonus: 15,
    initialParams: { a: 3, b: -8, c: 19, ops: [] },
    solutionParams: {
      a: 3,
      b: -8,
      c: 19,
      ops: [
        { op: "add", value: 8 },
        { op: "divide", value: 3 },
      ],
    },
    checkWin: checkIsolated,
  },
  {
    id: "balance-scale-mastery-negative-coefficient",
    difficulty: 3,
    title: "Mastery: Negative coefficient in $-2x+7=15$",
    prompt: "Solve $-2x+7=15$ with a negative coefficient. Subtract the constant, then divide by the coefficient to isolate $x$.",
    hint: "Subtract $7$ from both sides, then divide both sides by $-2$ to get $x=-4$.",
    insightBridge: "A negative coefficient still balances when you divide by it; sign changes follow the operation, and checking $x$ in the original equation confirms the balance.",
    xpBonus: 15,
    initialParams: { a: -2, b: 7, c: 15, ops: [] },
    solutionParams: {
      a: -2,
      b: 7,
      c: 15,
      ops: [
        { op: "subtract", value: 7 },
        { op: "divide", value: -2 },
      ],
    },
    checkWin: checkIsolated,
  },
];
