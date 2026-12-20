import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function factorial(n: number): number {
  let result = 1;
  for (let i = 2; i <= n; i += 1) {
    result *= i;
  }
  return result;
}

export function createTaylorMaclaurinSeriesGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const { randInt, pick, makeChoices, attachMentor, formatFrac } = tools;

  function degreeTwoPolynomial(
    a: number,
    quadNum: number,
    quadDen: number,
    negative: boolean,
  ): string {
    const coeff = formatFrac(quadNum, quadDen);
    const quadTerm = coeff === "1" ? "x^2" : `${coeff}*x^2`;
    return `1 + ${a}*x ${negative ? "-" : "+"} ${quadTerm}`;
  }

  function warmup(rng: Rng): ProblemDraft {
    const a = pick(rng, [2, 3, 4]);
    const answer = degreeTwoPolynomial(a, a * a, 2, false);
    const missingFactorial = degreeTwoPolynomial(a, a * a, 1, false);
    const signError = degreeTwoPolynomial(a, a * a, 2, true);
    const droppedParameterPower = degreeTwoPolynomial(a, 1, 1, false);
    const wrongConstant = `${a} + ${a}*x + ${formatFrac(a * a, 2)}*x^2`;

    return attachMentor(
      "taylor-maclaurin-series-warmup",
      {
        prompt: `Find the degree-two Maclaurin polynomial $P_2(x)$ for $e^{${a}x}$ and write it in expanded form.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          missingFactorial,
          signError,
          droppedParameterPower,
          wrongConstant,
        ]),
        hint: "Evaluate the function and its first two derivatives at zero, then divide each value by the factorial of its power.",
        steps: [
          `Evaluate the function and its first two derivatives at zero for $e^{${a}x}$.`,
          "Divide each derivative value by the factorial of its power, including the factorial for the quadratic term.",
          `Combine the terms to obtain $1 + ${a}x + \\dfrac{${a * a}}{2}x^2$.`,
        ],
        formatConstraint: "expanded-polynomial",
      },
      [
        {
          id: "missing-factorial",
          answer: missingFactorial,
          diagnosis:
            "The quadratic derivative value was used without dividing by the factorial of two.",
        },
        {
          id: "sign-error",
          answer: signError,
          diagnosis:
            "The quadratic term for an exponential should be positive, not negative.",
        },
        {
          id: "dropped-parameter-power",
          answer: droppedParameterPower,
          diagnosis:
            "The parameter was not raised to the second power in the quadratic coefficient.",
        },
      ],
    );
  }

  function core(rng: Rng): ProblemDraft {
    const a = pick(rng, [2, 3, 4]);
    const b = pick(rng, [3, 4, 5]);
    const power = a ** b;
    const answer = formatFrac(power, factorial(b));
    const divideByPower = formatFrac(power, b);
    const missingFactorial = String(power);
    const offByOneFactorial = formatFrac(power, factorial(b + 1));
    const lowerFactorial = formatFrac(power, factorial(b - 1));

    return attachMentor(
      "taylor-maclaurin-series-core",
      {
        prompt: `Find the coefficient of $x^{${b}}$ in the Maclaurin series for $e^{${a}x}$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          divideByPower,
          missingFactorial,
          offByOneFactorial,
          lowerFactorial,
        ]),
        hint: "Differentiate repeatedly, evaluate at zero, then divide by the factorial of the required power.",
        steps: [
          `Differentiate $e^{${a}x}$ repeatedly and evaluate the derivative of order ${b} at zero.`,
          "Scale the result by the parameter raised to the required power.",
          `Divide by the factorial of the power to obtain $\\dfrac{${power}}{${factorial(b)}}$, which simplifies to ${answer}.`,
        ],
        formatConstraint: "simplified-fraction",
      },
      [
        {
          id: "divide-by-power-not-factorial",
          answer: divideByPower,
          diagnosis:
            "The coefficient was divided by the power itself instead of by its factorial.",
        },
        {
          id: "missing-factorial-division",
          answer: missingFactorial,
          diagnosis:
            "The factorial divisor required for a Taylor coefficient was omitted entirely.",
        },
        {
          id: "off-by-one-factorial",
          answer: offByOneFactorial,
          diagnosis:
            "The factorial used the next integer instead of the power itself.",
        },
      ],
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    const a = randInt(rng, 3, 8);
    const answer = formatFrac(a * a, 2);
    const missingHalf = String(a * a);
    const linearSurvives = String(a);
    const signError = `-${formatFrac(a * a, 2)}`;
    const halvedParameter = formatFrac(a, 2);

    return attachMentor(
      "taylor-maclaurin-series-mastery",
      {
        prompt: `Evaluate $\\lim_{x \\to 0} \\frac{e^{${a}x}-1-${a}x}{x^2}$ using a Maclaurin expansion.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          missingHalf,
          linearSurvives,
          signError,
          halvedParameter,
        ]),
        hint: "Expand through the quadratic term, cancel the constant and linear parts, then divide by the squared variable.",
        steps: [
          `Expand $e^{${a}x}$ through the quadratic term.`,
          "Cancel the constant and linear terms against the subtracted parts.",
          `Divide the remaining quadratic term $\\dfrac{${a * a}}{2}x^2$ by $x^2$ and take the limit to obtain ${answer}.`,
        ],
        formatConstraint: "simplified-fraction",
      },
      [
        {
          id: "missing-factorial-half",
          answer: missingHalf,
          diagnosis:
            "The quadratic coefficient was not halved by the factorial of two.",
        },
        {
          id: "linear-term-survives",
          answer: linearSurvives,
          diagnosis:
            "The linear term was treated as surviving even though it cancels exactly.",
        },
        {
          id: "sign-error",
          answer: signError,
          diagnosis:
            "The surviving quadratic coefficient for an exponential should be positive.",
        },
      ],
    );
  }

  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    if (difficulty === 1) return warmup(rng);
    if (difficulty === 2) return core(rng);
    if (difficulty === 3) return mastery(rng);
    const roll = rng();
    if (roll < 0.34) return warmup(rng);
    if (roll < 0.67) return core(rng);
    return mastery(rng);
  };
}
