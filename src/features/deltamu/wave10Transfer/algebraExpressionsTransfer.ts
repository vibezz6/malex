import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createAlgebraExpressionsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    const int = (min: number, max: number): number =>
      min + Math.floor(rng() * (max - min + 1));

    if (level === 1) {
      const patternId = "transfer-algebra-expressions-d1";
      const a = int(2, 5);
      const xHidden = int(2, 4);
      const b = int(2, 6);
      const value = a * xHidden + b;
      const k = int(2, 4);
      let c = int(1, 5);
      if ((k - 1) * b === c) {
        c += 1;
      }
      const ansNum = k * value + c;
      const ans = String(ansNum);
      const forgetAddC = String(k * value);
      const forgetMultiplyB = String(k * value + c - (k - 1) * b);
      const addOnly = String(value + c);

      const mistakes: MistakePattern[] = [
        {
          id: "forget-to-add-constant",
          answer: forgetAddC,
          diagnosis: "The block was multiplied but the final constant was never added.",
        },
        {
          id: "forget-to-multiply-block-constant",
          answer: forgetMultiplyB,
          diagnosis: "The constant inside the block was not multiplied by the outer factor before adding.",
        },
      ];

      const draft: ProblemDraft = {
        patternId,
        prompt: `Given that ${tex(`${a}x+${b}=${value}`)}, evaluate ${tex(`${k * a}x+${k * b + c}`)} without solving for ${tex("x")}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, [forgetAddC, forgetMultiplyB, addOnly]),
        hint: `Group the expanded expression as ${tex(`k(${a}x+${b})+${c}`)} and use the given block value.`,
        steps: [
          `The expanded form groups as ${tex(`k(${a}x+${b})+${c}`)}.`,
          `Replace the block ${tex(`${a}x+${b}`)} with its given value ${tex(`${value}`)}, giving ${tex(`${k}*${value}+${c}`)}.`,
          `Simplify to get ${tex(`${ans}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
        mistakePatterns: mistakes,
      };
      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "transfer-algebra-expressions-d2";
      const a = int(2, 6);
      const m = int(2, 5);
      let b = int(2, 6);
      if (a * m === b) {
        b = b === 6 ? 5 : b + 1;
      }
      const c = int(1, 9);
      const ansNum = a * m * m + b * m + c;
      const ans = String(ansNum);
      const negativeSquare = String(-a * m * m + b * m + c);
      const droppedDoubleNegative = String(a * m * m - b * m + c);
      const bothSignErrors = String(-a * m * m - b * m + c);

      const mistakes: MistakePattern[] = [
        {
          id: "negative-squared-stays-negative",
          answer: negativeSquare,
          diagnosis: "Squaring a negative input was treated as staying negative.",
        },
        {
          id: "minus-times-negative-dropped",
          answer: droppedDoubleNegative,
          diagnosis: "The double negative from subtracting a negative input was dropped.",
        },
      ];

      const draft: ProblemDraft = {
        patternId,
        prompt: `Evaluate ${tex(`${a}x^2-${b}x+${c}`)} when ${tex(`x=${-m}`)}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, [negativeSquare, droppedDoubleNegative, bothSignErrors]),
        hint: `Substitute ${tex(`x=${-m}`)} and watch the signs: a square is positive and a minus times a minus is a plus.`,
        steps: [
          `Substitute ${tex(`x=${-m}`)}: ${tex(`${a}(${ -m})^2-${b}(${ -m})+${c}`)}.`,
          `Square the negative input and simplify the double negative: ${tex(`${a}*${m * m}+${b}*${m}+${c}`)}.`,
          `Add to get ${tex(`${ans}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
        mistakePatterns: mistakes,
      };
      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const patternId = "transfer-algebra-expressions-d3";
      const x0 = int(2, 4);
      const k = int(2, 7);
      const b = int(1, 6);
      const c = int(1, 6);
      const target = k * x0 * x0 + b * x0 + c;
      const ans = String(k);
      const divideByInput = String(k * x0);
      const forgetToDivide = String(k * x0 * x0);
      const offByOne = String(k + 1);

      const mistakes: MistakePattern[] = [
        {
          id: "divide-by-input-not-square",
          answer: divideByInput,
          diagnosis: "Divided by the input instead of by the squared input.",
        },
        {
          id: "forget-to-divide-by-square",
          answer: forgetToDivide,
          diagnosis: "Stopped at the whole squared term and forgot to divide by the squared input.",
        },
      ];

      const draft: ProblemDraft = {
        patternId,
        prompt: `Find the integer ${tex("k")} such that ${tex(`kx^2+${b}x+${c}=${target}`)} when ${tex(`x=${x0}`)}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, [divideByInput, forgetToDivide, offByOne]),
        hint: `Substitute the given input, move the known terms to the other side, then divide by the squared input.`,
        steps: [
          `Substitute ${tex(`x=${x0}`)} in ${tex(`kx^2+${b}x+${c}=${target}`)}.`,
          `Move the known terms: ${tex(`k*${x0 * x0}=${target - b * x0 - c}`)}.`,
          `Divide by ${tex(`${x0}^2`)} to get ${tex(`k=${ans}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
        mistakePatterns: mistakes,
      };
      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
