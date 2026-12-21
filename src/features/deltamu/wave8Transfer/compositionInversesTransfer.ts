import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function linVar(coeff: number, constant: number, variable: string): string {
  let base: string;
  if (coeff === 1) {
    base = variable;
  } else if (coeff === -1) {
    base = "-" + variable;
  } else {
    base = coeff + variable;
  }
  if (constant === 0) {
    return base;
  }
  if (constant > 0) {
    return base + " + " + constant;
  }
  return base + " - " + Math.abs(constant);
}

function dotLin(coeff: number, constant: number): string {
  let base: string;
  if (coeff === 1) {
    base = "y";
  } else if (coeff === -1) {
    base = "-y";
  } else {
    base = coeff + " \\cdot y";
  }
  if (constant === 0) {
    return base;
  }
  if (constant > 0) {
    return base + " + " + constant;
  }
  return base + " - " + Math.abs(constant);
}

function linEq(coeff: number, constant: number, variable: string, rhs: number): string {
  return linVar(coeff, constant, variable) + " = " + rhs;
}

function quadStr(c: number): string {
  if (c === 0) {
    return "x^2";
  }
  if (c > 0) {
    return "x^2 + " + c;
  }
  return "x^2 - " + Math.abs(c);
}

function sqrtArgument(target: number, c: number): string {
  if (c > 0) {
    return target + " - " + c;
  }
  if (c < 0) {
    return target + " + " + Math.abs(c);
  }
  return String(target);
}

function intDistractors(ans: number, candidates: number[]): string[] {
  const used = new Set<number>([ans]);
  const out: string[] = [];
  const pool: number[] = [
    ...candidates,
    ans + 1,
    ans - 1,
    ans + 2,
    ans - 2,
    ans + 3,
    ans - 3,
    ans + 4,
    ans - 4,
    ans + 5,
    ans - 5,
  ];
  for (const w of pool) {
    if (used.has(w)) {
      continue;
    }
    used.add(w);
    out.push(String(w));
    if (out.length >= 6) {
      break;
    }
  }
  return out;
}

export function createCompositionInversesTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const a = tools.pick(rng, [2, 3] as const);
      const c = tools.randInt(rng, 2, 3);
      const b = tools.randInt(rng, -4, 4);
      const d = tools.randInt(rng, -4, 4);
      const k = tools.randInt(rng, -3, 4);
      const innerVal = c * k + d;
      const target = a * innerVal + b;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "reversing-composition-order",
          answer: String(k + 1),
          diagnosis:
            "Reversing the order and applying the outer function first changes which value reaches each function.",
        },
        {
          id: "undoing-only-one-step",
          answer: String(k - 1),
          diagnosis:
            "Stopping after undoing only one step leaves the other transformation still applied to the input.",
        },
      ];
      return tools.attachMentor(
        "transfer-composition-inverses-d1",
        {
          prompt:
            "Let " +
            tex("f(x) = " + linVar(a, b, "x")) +
            " and " +
            tex("g(x) = " + linVar(c, d, "x")) +
            ". If " +
            tex("f(g(k)) = " + target) +
            ", find " +
            tex("k") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(k, [k + 1, k - 1, k + 2, -k, innerVal]),
          ),
          hint:
            "Undo the outer function first, then undo the inner function. Start by solving " +
            tex(dotLin(a, b) + " = " + target) +
            " for the value " +
            tex("y") +
            " that " +
            tex("g") +
            " produces.",
          steps: [
            "First undo " + tex("f") + ": " + tex("g(k) = " + innerVal) + ".",
            "Then undo " + tex("g") + ": " + tex(linEq(c, d, "k", innerVal)) + ", so " + tex("k = " + k) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const a = tools.pick(rng, [-3, -2, 2, 3] as const);
      const c = tools.pick(rng, [-3, -2, 2, 3] as const);
      const b = tools.randInt(rng, -4, 4);
      const k = tools.randInt(rng, -3, 4);
      const m = tools.randInt(rng, -3, 4);
      const gVal = a * m + b;
      const d = gVal - c * k;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "applying-inverse-in-wrong-order",
          answer: String(k + 1),
          diagnosis:
            "Applying the inverses in the wrong order undoes the wrong function first and changes the intermediate value.",
        },
        {
          id: "undoing-only-one-step",
          answer: String(k - 1),
          diagnosis:
            "Stopping after undoing only one step leaves the other function still applied to the input.",
        },
      ];
      return tools.attachMentor(
        "transfer-composition-inverses-d2",
        {
          prompt:
            "Let " +
            tex("f(x) = " + linVar(a, b, "x")) +
            " and " +
            tex("g(x) = " + linVar(c, d, "x")) +
            ". If " +
            tex("f^{-1}(g(k)) = " + m) +
            ", find " +
            tex("k") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(k, [k + 1, k - 1, k + 2, -k, gVal]),
          ),
          hint:
            "Undo " +
            tex("f^{-1}") +
            " first by applying " +
            tex("f") +
            " to both sides. This gives " +
            tex("g(k) = " + gVal) +
            ", and then undo " +
            tex("g") +
            ".",
          steps: [
            "Applying " + tex("f") + " to both sides gives " + tex("g(k) = " + gVal) + ".",
            "Substituting " + tex("g(x) = " + linVar(c, d, "x")) + " gives " + tex(linEq(c, d, "k", gVal)) + ", so " + tex("k = " + k) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const a = tools.pick(rng, [1, 2] as const);
    const b = tools.pick(rng, [1, 2] as const);
    const c = tools.randInt(rng, -2, 2);
    const k = tools.randInt(rng, 1, 4);
    const innerVal = a * k + b;
    const target = innerVal * innerVal + c;
    const negRootK = Math.round((-innerVal - b) / a);
    const ans = String(k);
    const mistakes: MistakePattern[] = [
      {
        id: "forgetting-square-root",
        answer: String(innerVal),
        diagnosis:
          "Forgetting to take the square root leaves the value produced by the inner function instead of the original input.",
      },
      {
        id: "taking-negative-root-only",
        answer: String(negRootK),
        diagnosis:
          "The problem asks for the positive input, so the negative root is not the requested solution.",
      },
    ];
    return tools.attachMentor(
      "transfer-composition-inverses-d3",
      {
        prompt:
          "Let " +
          tex("f(x) = " + quadStr(c)) +
          " and " +
          tex("g(x) = " + linVar(a, b, "x")) +
          ". If " +
          tex("f(g(k)) = " + target) +
          ", find the positive value of " +
          tex("k") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          intDistractors(k, [innerVal, negRootK, k + 1, k - 1, target]),
        ),
        hint:
          "Undo the outer quadratic first. Since the inner value is positive here, take the positive square root of " +
          tex(sqrtArgument(target, c)) +
          ", then undo " +
          tex("g") +
          ".",
        steps: [
          "Undoing " + tex("f") + " gives " + tex("g(k) = " + innerVal) + ".",
          "Substituting " + tex("g(x) = " + linVar(a, b, "x")) + " gives " + tex(linEq(a, b, "k", innerVal)) + ", so the positive solution is " + tex("k = " + k) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
