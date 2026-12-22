import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createTaylorMaclaurinTransferGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const c: number = tools.pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const);
      const ans = String(6 * c);
      const distractors = [String(c), String(3 * c), String(24 * c)];

      const draft: ProblemDraft = {
        prompt:
          "The Maclaurin series of " +
          tex("f(x)") +
          " contains the term " +
          tex(c + "x^{3}") +
          " and asks for the exact integer value of " +
          tex("f^{(3)}(0)") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Multiply the coefficient by " +
          tex("3!") +
          " and read off the derivative value.",
        steps: [
          "The displayed term has coefficient " +
            tex(String(c)) +
            " and exponent three.",
          "Multiplying by the factorial of the exponent gives the derivative value.",
          "Therefore " + tex("f^{(3)}(0)=" + String(6 * c)) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes: MistakePattern[] = [
        {
          id: "forgot-factorial",
          answer: String(c),
          diagnosis:
            "The coefficient was reported directly without multiplying by the factorial of its exponent.",
        },
        {
          id: "used-exponent-instead-of-factorial",
          answer: String(3 * c),
          diagnosis:
            "Multiplying by the exponent itself does not match multiplying by its factorial.",
        },
      ];

      return tools.attachMentor("transfer-taylor-d1", draft, mistakes);
    } else if (level === 2) {
      const m: number = tools.pick(rng, [1, 2, 3, 4, 5, 6] as const);
      const aVal: number = tools.pick(rng, [2, 3, 4, 5] as const);
      const k = 2 * m;
      const coeff = m * aVal * aVal;
      const ans = String(coeff);
      const distractors = [String(2 * coeff), String(m * aVal), String(3 * coeff)];

      const draft: ProblemDraft = {
        prompt:
          "Find the exact integer coefficient of " +
          tex("x^{2}") +
          " in the Maclaurin series of " +
          tex(k + "e^{" + aVal + "x}") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Expand " +
          tex("e^{" + aVal + "x}") +
          " and keep only the quadratic term, then apply the factorial divisor.",
        steps: [
          "The quadratic term comes from the second term of the exponential expansion.",
          "Its raw coefficient is " +
            tex(String(2 * m) + "\\cdot" + String(aVal * aVal)) +
            ".",
          "Dividing by the factorial divisor gives " + tex(String(coeff)) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes: MistakePattern[] = [
        {
          id: "forgot-factorial-divisor",
          answer: String(2 * m * aVal * aVal),
          diagnosis:
            "Skipping the factorial division leaves the coefficient too large.",
        },
        {
          id: "forgot-to-square-base",
          answer: String(m * aVal),
          diagnosis:
            "The exponent base must be squared before the factorial division is applied.",
        },
      ];

      return tools.attachMentor("transfer-taylor-d2", draft, mistakes);
    } else {
      const aVal: number = tools.pick(rng, [3, 4, 5] as const);
      let radius: number = tools.pick(rng, [2, 3, 4, 5, 6, 7, 8, 9] as const);
      while (radius === aVal) {
        radius = tools.pick(rng, [2, 3, 4, 5, 6, 7, 8, 9] as const);
      }
      const b = radius * aVal;
      const ans = String(radius);
      const distractors = [String(b), String(2 * radius), String(radius + aVal)];

      const draft: ProblemDraft = {
        prompt:
          "Consider the power series " +
          tex(
            "\\sum_{n=0}^{\\infty} \\frac{(" + aVal + "x)^{n}}{" + b + "^{n}}"
          ) +
          ". A student claimed the radius of convergence is " +
          tex(String(b)) +
          " without dividing by the scaling factor. Find the true exact integer radius of convergence.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Rewrite each term with base " +
          tex(String(b) + "/" + String(aVal)) +
          " and take the reciprocal of that base.",
        steps: [
          "Each term can be written using base " +
            tex(String(b) + "/" + String(aVal)) +
            " multiplied by " +
            tex("x") +
            " raised to the index.",
          "The radius is the reciprocal of the absolute value of that base.",
          "Therefore the radius is " + tex(String(radius)) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes: MistakePattern[] = [
        {
          id: "forgot-divide-by-scaling",
          answer: String(b),
          diagnosis:
            "The scaling factor was not divided out, so the reported value keeps an extra factor.",
        },
        {
          id: "reported-diameter",
          answer: String(2 * radius),
          diagnosis:
            "The width of the interval was reported instead of the radius itself.",
        },
      ];

      return tools.attachMentor("transfer-taylor-d3", draft, mistakes);
    }
  };
}
