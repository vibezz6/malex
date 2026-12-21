import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function uniqueDistractors(answer: number, candidates: readonly number[]): string[] {
  const seen = new Set<number>([answer]);
  const result: string[] = [];
  for (const candidate of candidates) {
    if (!Number.isInteger(candidate) || candidate <= 0) {
      continue;
    }
    if (seen.has(candidate)) {
      continue;
    }
    seen.add(candidate);
    result.push(String(candidate));
    if (result.length === 3) {
      return result;
    }
  }
  let offset = 1;
  while (result.length < 3) {
    const candidate = answer + offset;
    offset += 1;
    if (!seen.has(candidate)) {
      seen.add(candidate);
      result.push(String(candidate));
    }
  }
  return result;
}

export function createBinomialTheoremTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const variant: "cubic" | "quartic" = tools.pick(rng, ["cubic", "quartic"] as const);
      const patternId = "transfer-binomial-d1";

      if (variant === "cubic") {
        const a: number = tools.pick(rng, [2, 3, 4, 5] as const);
        const b: number = tools.pick(rng, [1, 2, 3, 4, 5] as const);
        const answerValue = 3 * a * a * b;
        const ans = String(answerValue);
        const distractors = uniqueDistractors(answerValue, [
          a * a * b,
          3 * a * b,
          3 * a * a,
          6 * a * a * b,
          2 * a * a * b,
          3 * a * a * a,
          3 * b * b * a,
          12 * a * a * b,
        ]);
        const draft: ProblemDraft = {
          prompt: `What is the coefficient of ${tex("x^2")} in the expansion of ${tex(`(${a}x+${b})^3`)}?`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, distractors),
          hint: `Choose two factors from ${tex(`${a}x`)} and one factor from ${tex(String(b))}, then apply the binomial coefficient.`,
          steps: [
            `The ${tex("x^2")} term uses two copies of ${tex(`${a}x`)} and one copy of ${tex(String(b))}.`,
            `Its binomial coefficient is ${tex("3")}.`,
            `The coefficient is ${tex(`3\\cdot ${a}^2\\cdot ${b}`)} = ${tex(String(answerValue))}.`,
          ],
          formatConstraint: "evaluated-integer",
        };
        const mistakes: MistakePattern[] = [
          {
            id: "drop-binomial-coefficient",
            answer: String(a * a * b),
            diagnosis: "Dropped the binomial coefficient for this term instead of multiplying by it.",
          },
          {
            id: "forget-square-coefficient",
            answer: String(3 * a * b),
            diagnosis:
              "Forgot to square the coefficient attached to the variable before applying the binomial coefficient.",
          },
        ];
        return tools.attachMentor(patternId, draft, mistakes);
      }

      const b: number = tools.pick(rng, [1, 2, 3, 4, 5] as const);
      const answerValue = 6 * b * b;
      const ans = String(answerValue);
      const distractors = uniqueDistractors(answerValue, [
        b * b,
        4 * b * b,
        12 * b * b,
        6 * b,
        2 * b * b,
        3 * b * b,
        b * b * b,
        8 * b * b,
      ]);
      const draft: ProblemDraft = {
        prompt: `What is the coefficient of ${tex("x^2")} in the expansion of ${tex(`(x+${b})^4`)}?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `Choose two copies of ${tex("x")} and two copies of ${tex(String(b))}, then apply the binomial coefficient.`,
        steps: [
          `The ${tex("x^2")} term uses two copies of ${tex("x")} and two copies of ${tex(String(b))}.`,
          `Its binomial coefficient is ${tex("6")}.`,
          `The coefficient is ${tex(`6\\cdot ${b}^2`)} = ${tex(String(answerValue))}.`,
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "drop-binomial-coefficient",
          answer: String(b * b),
          diagnosis: "Dropped the binomial coefficient for this term instead of multiplying by it.",
        },
        {
          id: "use-exponent-as-coefficient",
          answer: String(4 * b * b),
          diagnosis:
            "Used the exponent of the binomial instead of the binomial coefficient for this position.",
        },
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "transfer-binomial-d2";
      const a: number = tools.pick(rng, [1, 2, 3] as const);
      const b: number = tools.pick(rng, [1, 2, 3] as const);
      const n: number = tools.pick(rng, [3, 4] as const);
      const answerValue = Math.pow(a + b, n);
      const ans = String(answerValue);
      const freshmansDream = Math.pow(a, n) + Math.pow(b, n);
      const linearScaling = n * (a + b);
      const distractors = uniqueDistractors(answerValue, [
        freshmansDream,
        linearScaling,
        Math.pow(a + b, n - 1),
        Math.pow(a * b, n),
        Math.pow(a + b, 2),
        2 * (a + b),
        Math.pow(a, n) + Math.pow(b, n) + 2 * a * b,
        Math.pow(a, n) * n,
      ]);
      const draft: ProblemDraft = {
        prompt: `Without expanding, what is the sum of all coefficients in the expansion of ${tex(`(${a}x+${b})^${n}`)}?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `Set ${tex("x")} to ${tex("1")} and evaluate ${tex(`(${a}x+${b})^${n}`)}.`,
        steps: [
          `Setting ${tex("x")} to ${tex("1")} makes the expansion equal to the sum of its coefficients.`,
          `The value is ${tex(`(${a}+${b})^${n}`)} = ${tex(String(answerValue))}.`,
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "freshmans-dream",
          answer: String(freshmansDream),
          diagnosis:
            "Raised each term separately and added the results, omitting the middle terms.",
        },
        {
          id: "linear-scaling",
          answer: String(linearScaling),
          diagnosis:
            "Multiplied by the exponent instead of raising the evaluated sum to that exponent.",
        },
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const patternId = "transfer-binomial-d3";
      const a: number = tools.pick(rng, [2, 3, 4] as const);
      const b: number = tools.pick(rng, [2, 3, 4, 5] as const);
      const x0: number = tools.pick(rng, [2, 3, 4] as const);
      const answerValue = 2 * a * b * x0;
      const ans = String(answerValue);
      const fullSquare = (a * x0 + b) * (a * x0 + b);
      const distractors = uniqueDistractors(answerValue, [
        a * b * x0,
        fullSquare,
        2 * a * b,
        4 * a * b * x0,
        2 * a * x0,
        2 * b * x0,
        a * a * x0 * x0 + b * b,
        2 * a * a * x0,
        2 * b * b * x0,
      ]);
      const draft: ProblemDraft = {
        prompt: `A student claimed ${tex(`(${a}x+${b})^2=${a}^2x^2+${b}^2`)}. At ${tex(`x=${x0}`)}, how much larger is the true value than the student's value?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "The missing piece is the middle term of a square. Evaluate that middle term at the given value.",
        steps: [
          `Expanding the square gives ${tex(`(${a}x+${b})^2=${a}^2x^2+2\\cdot ${a}\\cdot ${b}x+${b}^2`)}.`,
          `The student omitted the term ${tex(`2\\cdot ${a}\\cdot ${b}x`)}.`,
          `At ${tex(`x=${x0}`)}, that term equals ${tex(String(answerValue))}.`,
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "drop-factor-two",
          answer: String(a * b * x0),
          diagnosis: "Dropped the factor of two that belongs to the middle term of the square.",
        },
        {
          id: "return-full-square",
          answer: String(fullSquare),
          diagnosis:
            "Returned the full expanded square instead of isolating the missing middle term.",
        },
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
