import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

export function createExpectedValueVarianceGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel, patternId?: string) => ProblemDraft {
  const { randInt, pick, makeChoices, attachMentor, formatFrac } = tools;

  function warmup(rng: Rng): ProblemDraft {
    const a = randInt(rng, 2, 5);
    const b = randInt(rng, a + 1, 9);
    const numerator = 2 * a + b;
    const answer = formatFrac(numerator, 6);
    const unweightedSum = String(a + b);
    const equalWeights = formatFrac(a + b, 3);
    const candidates = [
      unweightedSum,
      equalWeights,
      formatFrac(numerator - 1, 6),
      formatFrac(numerator + 1, 6),
      formatFrac(a + 2 * b, 6),
      formatFrac(numerator + 6, 6),
    ];
    const mistakes: MistakePattern[] = [
      {
        id: "ev-unweighted-sum",
        answer: unweightedSum,
        diagnosis: "Added the outcome values directly without weighting each outcome by its probability.",
      },
      {
        id: "ev-equal-weights",
        answer: equalWeights,
        diagnosis: "Averaged the outcomes equally instead of weighting each outcome by its stated probability.",
      },
    ];
    return attachMentor(
      "expected-value-variance-warmup",
      {
        prompt: `A random variable takes the value $0$ with probability $\\frac{1}{2}$, the value $${a}$ with probability $\\frac{1}{3}$, and the value $${b}$ with probability $\\frac{1}{6}$. Find $E[X]$ as a simplified fraction.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, candidates),
        steps: [
          `Multiply each outcome by its probability: $0 \\cdot \\frac{1}{2}$, $${a} \\cdot \\frac{1}{3}$, and $${b} \\cdot \\frac{1}{6}$.`,
          `Add the weighted outcomes: $\\frac{${a}}{3} + \\frac{${b}}{6} = \\frac{${numerator}}{6}$.`,
          `Reduce $\\frac{${numerator}}{6}$ to lowest terms: $${answer}$.`,
        ],
        hint: "Weight each outcome by its probability, then sum the weighted products.",
        formatConstraint: "simplified-fraction",
      },
      mistakes,
    );
  }

  function core(rng: Rng): ProblemDraft {
    const denominatorBase = randInt(rng, 4, 6);
    const a = randInt(rng, 1, denominatorBase - 1);
    const n = randInt(rng, 3, 6);
    const numerator = n * a * (denominatorBase - a);
    const denominator = denominatorBase * denominatorBase;
    const answer = formatFrac(numerator, denominator);
    const meanOnly = formatFrac(n * a, denominatorBase);
    const missingDenomScale = formatFrac(n * a * (denominatorBase - a), denominatorBase);
    const candidates = [
      meanOnly,
      missingDenomScale,
      formatFrac(numerator + 1, denominator),
      formatFrac(numerator + 2, denominator),
      formatFrac(n * a, denominator),
    ];
    const mistakes: MistakePattern[] = [
      {
        id: "ev-mean-instead-of-variance",
        answer: meanOnly,
        diagnosis: "Computed the binomial mean instead of multiplying by the failure probability to obtain the variance.",
      },
      {
        id: "ev-single-denominator",
        answer: missingDenomScale,
        diagnosis: "Did not multiply both fraction denominators when combining the success and failure probabilities.",
      },
    ];
    return attachMentor(
      "expected-value-variance-core",
      {
        prompt: `A binomial experiment has $n = ${n}$ trials and success probability $p = \\frac{${a}}{${denominatorBase}}$. Find the variance as a simplified fraction.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, candidates),
        steps: [
          "Use the binomial variance formula $\\mathrm{Var}(X) = np(1 - p)$.",
          `Substitute $n = ${n}$, $p = \\frac{${a}}{${denominatorBase}}$, and $1 - p = \\frac{${denominatorBase - a}}{${denominatorBase}}$.`,
          `Multiply and reduce $\\frac{${numerator}}{${denominator}}$ to lowest terms: $${answer}$.`,
        ],
        hint: "Use $\\mathrm{Var}(X) = np(1 - p)$ and simplify the fraction.",
        formatConstraint: "simplified-fraction",
      },
      mistakes,
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    const a = randInt(rng, 3, 6);
    const b = randInt(rng, 2, 4);
    const c = pick(rng, [-3, -2, -1, 1, 2, 3]);
    const numerator = a * a * b * b;
    const answer = formatFrac(numerator, 4);
    const linearScale = formatFrac(a * a * b, 4);
    const addedConstant = formatFrac(numerator + 4 * Math.abs(c), 4);
    const unscaled = formatFrac(a * a, 4);
    const candidates = [
      linearScale,
      addedConstant,
      unscaled,
      formatFrac(numerator + 1, 4),
      formatFrac(numerator + 2, 4),
    ];
    const mistakes: MistakePattern[] = [
      {
        id: "ev-linear-variance-scale",
        answer: linearScale,
        diagnosis: "Scaled the variance by the linear factor instead of the square of the scale factor.",
      },
      {
        id: "ev-constant-shift-in-variance",
        answer: addedConstant,
        diagnosis: "Included the additive constant in the variance, even though shifting every outcome leaves spread unchanged.",
      },
    ];
    const shiftExpr = c > 0 ? `+ ${c}` : `- ${Math.abs(c)}`;
    return attachMentor(
      "expected-value-variance-mastery",
      {
        prompt: `A random variable $X$ takes the value $0$ and the value $${a}$ each with probability $\\frac{1}{2}$. Find $\\mathrm{Var}(${b}X ${shiftExpr})$ as a simplified fraction.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, candidates),
        steps: [
          `Compute $E[X] = \\frac{${a}}{2}$ and $E[X^2] = \\frac{${a * a}}{2}$, so $\\mathrm{Var}(X) = \\frac{${a * a}}{4}$.`,
          `Apply $\\mathrm{Var}(${b}X ${shiftExpr}) = ${b}^2 \\mathrm{Var}(X)$, ignoring the constant shift.`,
          `Substitute and reduce $\\frac{${numerator}}{4}$ to lowest terms: $${answer}$.`,
        ],
        hint: "Find $\\mathrm{Var}(X)$ first, then multiply by the square of the scale factor and ignore the constant shift.",
        formatConstraint: "simplified-fraction",
      },
      mistakes,
    );
  }

  return (rng: Rng, difficulty?: DifficultyLevel, patternId?: string): ProblemDraft => {
    if (patternId === "expected-value-variance-warmup") return warmup(rng);
    if (patternId === "expected-value-variance-core") return core(rng);
    if (patternId === "expected-value-variance-mastery") return mastery(rng);
    if (difficulty === 1) return warmup(rng);
    if (difficulty === 2) return core(rng);
    if (difficulty === 3) return mastery(rng);
    const roll = rng();
    if (roll < 0.34) return warmup(rng);
    if (roll < 0.67) return core(rng);
    return mastery(rng);
  };
}
