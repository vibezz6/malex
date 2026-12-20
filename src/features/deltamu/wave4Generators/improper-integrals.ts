import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

export function createImproperIntegralsGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const { randInt, makeChoices, attachMentor, formatFrac } = tools;

  function gcd(a: number, b: number): number {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y !== 0) {
      const r = x % y;
      x = y;
      y = r;
    }
    return x === 0 ? 1 : x;
  }

  function formatPi(num: number, den: number): string {
    const g = gcd(num, den);
    const n = num / g;
    const d = den / g;
    if (d === 1) {
      return n === 1 ? "pi" : `${n}*pi`;
    }
    return n === 1 ? `pi/${d}` : `${n}*pi/${d}`;
  }

  function warmup(rng: Rng): ProblemDraft {
    const a = randInt(rng, 4, 9);
    const p = randInt(rng, 3, 5);
    const answer = formatFrac(a, p - 1);
    return attachMentor(
      "improper-integrals-warmup",
      {
        prompt: `Evaluate $\\int_1^\\infty \\frac{${a}}{x^{${p}}}\\ dx$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          formatFrac(a, p),
          formatFrac(a, p + 1),
          formatFrac(p - 1, a),
          formatFrac(a + 1, p - 1),
          formatFrac(a, p - 2),
        ]),
        hint: `The antiderivative is $-\\frac{${a}}{${p - 1}}x^{-${p - 1}}$ and vanishes at infinity.`,
        steps: [
          `Form the antiderivative $-\\frac{${a}}{${p - 1}}x^{-${p - 1}}$.`,
          `Evaluate from $1$ to a finite bound $M$.`,
          `Take the limit as $M \\to \\infty$ to obtain $\\frac{${a}}{${p - 1}}$.`,
        ],
        formatConstraint: "simplified-fraction",
      },
      [
        {
          id: "wrong-reduced-exponent",
          answer: formatFrac(a, p),
          diagnosis:
            "Reduced the exponent by the wrong amount when writing the antiderivative, so the denominator should reflect the reduced exponent rather than the original exponent.",
        },
        {
          id: "sign-flip-at-lower-limit",
          answer: `-${formatFrac(a, p - 1)}`,
          diagnosis:
            "Dropped the sign change when evaluating the antiderivative at the lower limit, reversing the sign of the final result.",
        },
      ],
    );
  }

  function core(rng: Rng): ProblemDraft {
    const c = randInt(rng, 4, 8);
    const k = randInt(rng, 2, 4);
    const answer = formatFrac(c, k);
    return attachMentor(
      "improper-integrals-core",
      {
        prompt: `Evaluate $\\int_0^\\infty ${c} e^{-${k}x}\\,dx$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          formatFrac(k, c),
          String(c * k),
          formatFrac(c, k + 1),
          formatFrac(c + 1, k),
          formatFrac(c, k - 1),
        ]),
        hint: `The antiderivative is $-\\frac{${c}}{${k}} e^{-${k}x}$ and vanishes at infinity.`,
        steps: [
          `Form the antiderivative $-\\frac{${c}}{${k}} e^{-${k}x}$.`,
          `Evaluate from $0$ to a finite bound $M$.`,
          `Take the limit as $M \\to \\infty$ to obtain $\\frac{${c}}{${k}}$.`,
        ],
        formatConstraint: "simplified-fraction",
      },
      [
        {
          id: "multiply-by-rate",
          answer: String(c * k),
          diagnosis:
            "Multiplied by the rate constant instead of dividing by it when undoing the exponential derivative.",
        },
        {
          id: "negative-final-sign",
          answer: `-${formatFrac(c, k)}`,
          diagnosis:
            "Kept a negative sign after evaluating the limit and lower endpoint, flipping the sign of a positive area value.",
        },
      ],
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    const a = randInt(rng, 2, 6);
    const b = randInt(rng, 2, 4);
    const answer = formatPi(a, 2 * b);
    return attachMentor(
      "improper-integrals-mastery",
      {
        prompt: `Evaluate $\\int_0^\\infty \\frac{${a}}{x^2 + ${b * b}}\\,dx$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          formatPi(a, b),
          formatFrac(a, 2 * b),
          formatPi(a, 2 * b * b),
          formatPi(a + 1, 2 * b),
          formatPi(a, 2 * b + 2),
        ]),
        hint: `Substitute $u = x / ${b}$ and use the limiting value of arctangent at infinity.`,
        steps: [
          `Scale the variable by ${b} using $u = x / ${b}$.`,
          `Apply the arctangent antiderivative $\\frac{${a}}{${b}}\\arctan\\left(\\frac{x}{${b}}\\right)$.`,
          `Evaluate from $0$ to a finite bound and take the limit at infinity to obtain $\\frac{${a}\\pi}{${2 * b}}$.`,
        ],
        formatConstraint: "exact-radian",
      },
      [
        {
          id: "full-angle-limit",
          answer: formatPi(a, b),
          diagnosis:
            "Used the full limiting angle of the arctangent instead of its limiting value at infinity, doubling the result.",
        },
        {
          id: "missing-scale-factor",
          answer: formatPi(a, 2),
          diagnosis:
            "Forgot to scale the argument of the arctangent by the constant under the root, omitting the scaling factor in the final coefficient.",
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
