import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const r = x % y;
    x = y;
    y = r;
  }
  return x || 1;
}

function distinctValues(answer: number, candidates: readonly number[]): string[] {
  const seen = new Set<number>([answer]);
  const out: string[] = [];
  for (const value of candidates) {
    if (Number.isInteger(value) && !seen.has(value)) {
      seen.add(value);
      out.push(String(value));
      if (out.length === 3) return out;
    }
  }
  let delta = 1;
  while (out.length < 3) {
    for (const v of [answer + delta, answer - delta]) {
      if (!seen.has(v)) {
        seen.add(v);
        out.push(String(v));
        if (out.length === 3) return out;
      }
    }
    delta += 1;
  }
  return out;
}

export function createOneStepEquationsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      let a = tools.randInt(rng, 2, 7);
      let b = tools.randInt(rng, 2, 7);
      while (gcd(a, b) !== 1) {
        a = tools.randInt(rng, 2, 7);
        b = tools.randInt(rng, 2, 7);
      }
      const k = tools.pick(rng, [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7] as const);
      const c = k * a;
      const ansNum = k * b;
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = [
        {
          id: "one-step-kept-rhs",
          answer: String(c),
          diagnosis:
            "Multiply both sides by the reciprocal of the fraction coefficient rather than keeping the original right-hand value.",
        },
        {
          id: "one-step-sign-flip",
          answer: String(-ansNum),
          diagnosis:
            "Check the sign when multiplying a positive reciprocal by the constant term.",
        },
      ];
      return tools.attachMentor(
        "transfer-one-step-eq-d1",
        {
          prompt: `Solve for ${tex("x")}: ${tex(`\\frac{${a}}{${b}}x = ${c}`)}.`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, distinctValues(ansNum, [c, -ansNum, k, ansNum + b])),
          hint: `Multiply both sides by the reciprocal ${tex(`\\frac{${b}}{${a}}`)} to isolate ${tex("x")}.`,
          steps: [
            `Multiply both sides by ${tex(`\\frac{${b}}{${a}}`)} so the coefficient of ${tex("x")} becomes one.`,
            `Evaluate ${tex(`x = \\frac{${b}}{${a}} \\cdot (${c}) = ${ansNum}`)}.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const a = tools.randInt(rng, 3, 12);
      const ansNum = tools.pick(rng, [-9, -7, -6, -4, -3, 3, 4, 6, 8, 10, 12] as const);
      const addForm = tools.pick(rng, [true, false] as const);
      const b = addForm ? ansNum + a : ansNum - a;
      const eq = addForm ? `x + ${a} = ${b}` : `x - ${a} = ${b}`;
      const sameOpTrap = addForm ? b + a : b - a;
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = [
        {
          id: "one-step-applied-same-operation",
          answer: String(sameOpTrap),
          diagnosis:
            "Undo the constant with its inverse operation instead of repeating the same operation on the other side.",
        },
        {
          id: "one-step-sign-reversal",
          answer: String(-ansNum),
          diagnosis:
            "Keep careful track of integer signs when combining constants across the equals sign.",
        },
      ];
      return tools.attachMentor(
        "transfer-one-step-eq-d2",
        {
          prompt: `Find the value of ${tex("x")} that makes ${tex(eq)} true.`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            distinctValues(ansNum, [sameOpTrap, -ansNum, b, ansNum + 2]),
          ),
          hint: addForm
            ? `Undo adding ${tex(String(a))} by subtracting ${tex(String(a))} from both sides.`
            : `Undo subtracting ${tex(String(a))} by adding ${tex(String(a))} to both sides.`,
          steps: [
            addForm
              ? `Subtract ${tex(String(a))} from both sides: ${tex(`x = ${b} - ${a}`)}.`
              : `Add ${tex(String(a))} to both sides: ${tex(`x = ${b} + ${a}`)}.`,
            `Simplify to get ${tex(`x = ${ansNum}`)}.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    // Level 3: Spot-the-flaw reversed subtraction / division inverse
    const d = tools.randInt(rng, 2, 8);
    const q = tools.pick(rng, [-8, -6, -5, -4, -3, 3, 4, 5, 6, 8] as const);
    const ansNum = d * q;
    const ans = String(ansNum);
    const addTrap = q + d;
    const subTrap = q - d;
    const mistakes: MistakePattern[] = [
      {
        id: "one-step-added-divisor",
        answer: String(addTrap),
        diagnosis:
          "Division is undone by multiplication, not by adding the divisor to the other side.",
      },
      {
        id: "one-step-subtracted-divisor",
        answer: String(subTrap),
        diagnosis:
          "Multiply both sides by the divisor to clear the fraction instead of subtracting it.",
      },
    ];
    return tools.attachMentor(
      "transfer-one-step-eq-d3",
      {
        prompt: `A student solved ${tex(`\\frac{x}{${d}} = ${q}`)} by adding ${tex(String(d))} to both sides and got ${tex(String(addTrap))}. What is the true solution for ${tex("x")}?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          distinctValues(ansNum, [addTrap, subTrap, -ansNum, q]),
        ),
        hint: `Since ${tex("x")} is divided by ${tex(String(d))}, multiply both sides by ${tex(String(d))}.`,
        steps: [
          `Undo division by multiplying both sides by ${tex(String(d))}.`,
          `Compute ${tex(`x = ${d} \\cdot (${q}) = ${ansNum}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
