import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intBetween(rng: Rng, min: number, max: number): number {
  const value = min + Math.floor(rng() * (max - min + 1));
  return Math.min(max, Math.max(min, value));
}

export function createMultiStepEquationsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const a = intBetween(rng, 2, 5);
      const b = intBetween(rng, 3, 7);
      const ans = String(a * b);

      const draft: ProblemDraft = {
        prompt:
          "Choose the integer " +
          tex("k") +
          " that makes " +
          tex(`${a}(x+${b})=${a}x+k`) +
          " true for every value of " +
          tex("x") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, [
          String(b),
          String(a + b),
          String(a * b + a),
        ]),
        hint:
          "Distribute " +
          tex(`${a}`) +
          " across both terms inside the parentheses, then compare the constant terms on both sides.",
        steps: [
          "Expanding the left side gives " + tex(`${a}(x+${b})=${a}x+${a * b}`) + ".",
          "For an identity, the right side must have the same constant term as the expanded left side.",
          "Therefore " + tex(`k=${a * b}`) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes: MistakePattern[] = [
        {
          id: "forget-distribute",
          answer: String(b),
          diagnosis:
            "The factor was not distributed over the whole group, so only the inner added term was kept instead of forming the full product.",
        },
        {
          id: "add-instead-multiply",
          answer: String(a + b),
          diagnosis:
            "The factor was added to the inner term instead of multiplying it, which gives a constant that cannot match the expanded side.",
        },
      ];

      return tools.attachMentor("transfer-multi-step-d1", draft, mistakes);
    } else if (level === 2) {
      const a = intBetween(rng, 2, 4);
      const c = intBetween(rng, 2, 3);
      let d = intBetween(rng, 3, 6);
      if (d === c) {
        d += 1;
      }
      let b = intBetween(rng, 2, 8);
      if (b === a * d) {
        b += 1;
      }
      const ans = String(a * c);

      const draft: ProblemDraft = {
        prompt:
          "Choose the integer " +
          tex("k") +
          " that makes " +
          tex(`kx+${b}=${a}(${c}x+${d})`) +
          " have no solution.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, [
          String(c),
          String(a * d),
          String(a * c + 1),
        ]),
        hint:
          "Expand the right side first, then match the coefficients of " +
          tex("x") +
          " while keeping the constants different.",
        steps: [
          "Expanding the right side gives " + tex(`${a}(${c}x+${d})=${a * c}x+${a * d}`) + ".",
          "No solution occurs when the coefficients of " +
            tex("x") +
            " match but the constants differ: " +
            tex(`${b}\\ne${a * d}`) +
            ".",
          "Therefore " + tex(`k=${a * c}`) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes: MistakePattern[] = [
        {
          id: "forget-distribute-slope",
          answer: String(c),
          diagnosis:
            "The outside factor was not distributed to the variable term, so the slope needed for parallel lines was understated.",
        },
        {
          id: "confuse-slope-intercept",
          answer: String(a * d),
          diagnosis:
            "The constant product was mistaken for the variable coefficient, mixing up the intercept with the slope.",
        },
      ];

      return tools.attachMentor("transfer-multi-step-d2", draft, mistakes);
    } else {
      const b = intBetween(rng, 2, 4);
      const diff = intBetween(rng, 1, 2);
      const a = b + diff;
      const c = intBetween(rng, 2, 4);
      const x0 = intBetween(rng, 2, 7);
      const target = diff * x0 + b * c;
      const wrongSign = x0 + (2 * b * c) / diff;
      const ans = String(x0);

      const draft: ProblemDraft = {
        prompt:
          "A student solved " +
          tex(`${a}x-${b}(x-${c})=${target}`) +
          " by writing " +
          tex(`${a}x-${b}x-${b * c}=${target}`) +
          ". Find the true solution " +
          tex("x") +
          " of the original equation.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, [
          String(wrongSign),
          String(x0 + 1),
          String(x0 - 1),
        ]),
        hint:
          "Distribute the negative factor carefully: subtracting a difference adds the final term.",
        steps: [
          "Correct distribution gives " +
            tex(`${a}x-${b}(x-${c})=${a}x-${b}x+${b * c}`) +
            ".",
          "Combine like terms to get " +
            tex(`${diff}x+${b * c}=${target}`) +
            ", so " +
            tex(`${diff}x=${target - b * c}`) +
            ".",
          "Divide and simplify to get " + tex(`x=${x0}`) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes: MistakePattern[] = [
        {
          id: "wrong-sign-distribution",
          answer: String(wrongSign),
          diagnosis:
            "The negative factor was not carried into the subtracted term, so a double negative became a single negative and the constant shifted the wrong way.",
        },
        {
          id: "constant-moved-without-sign-change",
          answer: String(x0 + 1),
          diagnosis:
            "The constant term was moved to the other side without changing its sign, which shifted the isolated value instead of correcting the balance.",
        },
      ];

      return tools.attachMentor("transfer-multi-step-d3", draft, mistakes);
    }
  };
}
