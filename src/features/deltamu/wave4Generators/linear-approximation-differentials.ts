import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

export function createLinearApproximationDifferentialsGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const { randInt, makeChoices, attachMentor, formatFrac } = tools;

  function frac(num: number, den: number): string {
    if (num < 0) {
      return `-${formatFrac(-num, den)}`;
    }
    return formatFrac(num, den);
  }

  function warmup(rng: Rng): ProblemDraft {
    const a = randInt(rng, 2, 6);
    const k = randInt(rng, 4, 20);
    const answer = frac(a * a * k + 2 * a, k);

    const mistakePatterns: MistakePattern[] = [
      {
        id: "warmup-missing-anchor",
        answer: frac(2 * a, k),
        diagnosis:
          "The slope was used without multiplying by the anchor value, so the linear term lost its dependence on the starting point.",
      },
      {
        id: "warmup-reversed-offset",
        answer: String(a * a + 2 * a * k),
        diagnosis:
          "The small offset was multiplied instead of divided, reversing how the displacement enters the tangent line.",
      },
    ];

    return attachMentor(
      "linear-approximation-differentials-warmup",
      {
        prompt: `Use the tangent line to estimate $f\\left(${a} + \\frac{1}{${k}}\\right)$ for $f(x) = x^2$ at $a = ${a}$ with offset $\\frac{1}{${k}}$ where $k = ${k}$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          String(a * a),
          frac(a * a * k + a, k),
          frac(a * a * k * k + 2 * a * k + 1, k * k),
        ]),
        hint: `Find $f(${a})$ and $f'(${a})$, then move along the tangent by the stated offset.`,
        steps: [
          `Find $f(${a}) = ${a * a}$ and $f'(${a}) = ${2 * a}$.`,
          `Write $L(x) = ${a}^2 + ${2 * a}(x - ${a})$.`,
          `Evaluate at $x = ${a} + \\frac{1}{${k}}$ and simplify to get $${answer}$.`,
        ],
        formatConstraint: "simplified-fraction",
      },
      mistakePatterns,
    );
  }

  function core(rng: Rng): ProblemDraft {
    const r = randInt(rng, 2, 5);
    const k = randInt(rng, 4, 20);
    const answer = frac(3 * r * r, k);

    const mistakePatterns: MistakePattern[] = [
      {
        id: "core-missing-coefficient",
        answer: frac(r * r, k),
        diagnosis:
          "The power was lowered without bringing the original exponent down as a coefficient.",
      },
      {
        id: "core-wrong-sign",
        answer: frac(-3 * r * r, k),
        diagnosis:
          "The change was taken with the wrong sign even though the input increase is positive.",
      },
    ];

    return attachMentor(
      "linear-approximation-differentials-core",
      {
        prompt: `A cube has side length $s = ${r}$. Estimate the change in volume when the side length increases by $\\frac{1}{${k}}$ where $k = ${k}$, using differentials for $V(s) = s^3$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          frac(3 * r, k),
          String(3 * r * r),
          String(3 * r * r * k),
        ]),
        hint: `Differentiate $s^3$ first, evaluate at $s = ${r}$, then multiply by the small change.`,
        steps: [
          `Differentiate $V(s) = s^3$ to get $V'(s) = 3s^2$.`,
          `Evaluate at $s = ${r}$ to get $V'(${r}) = ${3 * r * r}$, then multiply by $\\frac{1}{${k}}$.`,
          `Simplify to $\\frac{${3 * r * r}}{${k}}$ and reduce to $${answer}$.`,
        ],
        formatConstraint: "simplified-fraction",
      },
      mistakePatterns,
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    const a = randInt(rng, 2, 4);
    let b = randInt(rng, 2, 6);
    if (a * a === b) {
      b += 1;
    }
    const answer = frac(a * a + b, 2 * a);

    const mistakePatterns: MistakePattern[] = [
      {
        id: "mastery-wrong-numerator",
        answer: frac(2 * a * a - a + b, 2 * a),
        diagnosis:
          "The function value was formed from a linear expression instead of the original quadratic expression.",
      },
      {
        id: "mastery-wrong-sign",
        answer: frac(a * a - b, 2 * a),
        diagnosis:
          "The constant term was added inside the ratio even though it should be subtracted in the function value.",
      },
    ];

    return attachMentor(
      "linear-approximation-differentials-mastery",
      {
        prompt: `Perform one step of Newton's method for $f(x) = x^2 - ${b}$ starting from $x_0 = ${a}$. Give $x_1$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          frac(b, a),
          frac(2 * a * a * a - a * a + b, 2 * a * a),
          frac(3 * a * a - b, 2 * a),
        ]),
        hint: `Evaluate $f(${a})$ and $f'(${a})$, then subtract the ratio of those values.`,
        steps: [
          `Compute $f(${a}) = ${a * a} - ${b} = ${a * a - b}$ and $f'(${a}) = ${2 * a}$.`,
          `Form $x_1 = ${a} - \\frac{${a * a} - ${b}}{${2 * a}}$.`,
          `Simplify to $\\frac{${a * a} + ${b}}{${2 * a}}$ and reduce to $${answer}$.`,
        ],
        formatConstraint: "simplified-fraction",
      },
      mistakePatterns,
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
