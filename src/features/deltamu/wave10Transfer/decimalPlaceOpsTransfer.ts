import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createDecimalPlaceOpsTransferGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    const pickInt = (min: number, max: number): number => {
      const values: number[] = [];
      for (let value = min; value <= max; value += 1) {
        values.push(value);
      }
      return tools.pick(rng, values);
    };

    if (level === 1) {
      const d = pickInt(2, 9);
      const a = pickInt(3, 14);
      const dividend = a * d;
      const ansNum = 10 * a;
      const ans = String(ansNum);
      const distractors = [String(a), String(100 * a), String(dividend)];

      const draft: ProblemDraft = {
        patternId: "transfer-decimal-ops-d1",
        prompt: `Evaluate ${tex(`${dividend}\\div0.${d}`)} exactly. Shifting the divisor to a whole number gives an exact integer quotient.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Multiply both the dividend and the divisor by ten so the divisor becomes a whole number, then divide.",
        steps: [
          `Rewrite the divisor as a tenth: ${tex(`0.${d}=${d}\\div10`)}.`,
          `Multiply numerator and denominator by ten: ${tex(`${dividend}\\div0.${d}=${dividend * 10}\\div${d}`)}.`,
          `Cancel the common factor and evaluate: ${tex(`${dividend * 10}\\div${d}=${ansNum}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
        mistakePatterns: [],
      };

      const mistakes: MistakePattern[] = [
        {
          id: "transfer-decimal-ops-d1-no-shift",
          answer: String(a),
          diagnosis:
            "Shifting the decimal point in the divisor was forgotten, so the quotient stayed too small by one power of ten.",
        },
        {
          id: "transfer-decimal-ops-d1-double-shift",
          answer: String(100 * a),
          diagnosis:
            "The decimal point was moved two places instead of one, inflating the quotient by an extra factor of ten.",
        },
      ];

      return tools.attachMentor("transfer-decimal-ops-d1", draft, mistakes);
    } else if (level === 2) {
      const d = pickInt(2, 9);
      const m = pickInt(2, 8);
      const rhs = m * d;
      const ansNum = 100 * m;
      const ans = String(ansNum);
      const distractors = [String(10 * m), String(rhs), String(100 * m * d)];

      const draft: ProblemDraft = {
        patternId: "transfer-decimal-ops-d2",
        prompt: `Find the integer ${tex("k")} such that ${tex(`0.0${d}\\cdot k=${rhs}`)}. Undo the hundredth scale to recover the exact integer factor.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Write the decimal as a fraction, clear the denominator from both sides, then divide by the remaining common digit.",
        steps: [
          `Write the decimal as a fraction with denominator one hundred: ${tex(`0.0${d}=${d}\\div100`)}.`,
          `Multiply both sides by one hundred and simplify: ${tex(`${d}\\cdot k=${rhs * 100}`)}.`,
          `Divide both sides by the common digit: ${tex(`${rhs * 100}\\div${d}=${ansNum}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
        mistakePatterns: [],
      };

      const mistakes: MistakePattern[] = [
        {
          id: "transfer-decimal-ops-d2-one-place",
          answer: String(10 * m),
          diagnosis:
            "The decimal point was moved only one place instead of two, so the required factor came out too small by one power of ten.",
        },
        {
          id: "transfer-decimal-ops-d2-no-cancel",
          answer: String(100 * m * d),
          diagnosis:
            "The common digit was not cancelled before scaling, so the factor was enlarged by an extra multiplier.",
        },
      ];

      return tools.attachMentor("transfer-decimal-ops-d2", draft, mistakes);
    } else {
      const p = pickInt(2, 9);
      const q = pickInt(2, 9);
      const firstDecimal = (2 * p).toFixed(1);
      const secondDecimal = (q / 2).toFixed(1);
      const firstStripped = Number(firstDecimal.replace(".", ""));
      const secondStripped = Number(secondDecimal.replace(".", ""));
      const strippedProduct = firstStripped * secondStripped;
      const ansNum = p * q;
      const ans = String(ansNum);
      const distractors = [
        String(10 * ansNum),
        String((p + 1) * q),
        String((p + 1) * (q + 1)),
      ];

      const draft: ProblemDraft = {
        patternId: "transfer-decimal-ops-d3",
        prompt: `A student computed ${tex(`${firstDecimal}\\cdot${secondDecimal}`)} and shifted the decimal point only once, obtaining ${tex(`${10 * ansNum}`)}. Find the true exact integer product. Both factors have one decimal place, so the correction needs a shift for each factor.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Shift the point twice in total, once for each decimal factor, rather than only once.",
        steps: [
          `Remove the decimal points and multiply the remaining numbers: ${tex(`${firstStripped}\\cdot${secondStripped}=${strippedProduct}`)}.`,
          `Count two decimal places in total and move the point two places left: ${tex(`${strippedProduct}\\rightarrow${ansNum}`)}.`,
          `The true exact integer product is ${tex(`${ansNum}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
        mistakePatterns: [],
      };

      const mistakes: MistakePattern[] = [
        {
          id: "transfer-decimal-ops-d3-single-shift",
          answer: String(10 * ansNum),
          diagnosis:
            "The decimal point was moved only once for two decimal factors, leaving the product one power of ten too large.",
        },
        {
          id: "transfer-decimal-ops-d3-double-count",
          answer: String(100 * ansNum),
          diagnosis:
            "The decimal point was moved too many places, inflating the result by extra powers of ten.",
        },
      ];

      return tools.attachMentor("transfer-decimal-ops-d3", draft, mistakes);
    }
  };
}
