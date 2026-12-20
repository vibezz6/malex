import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function latexFrac(ans: string): string {
  const parts = ans.split("/");
  if (parts.length !== 2) {
    return ans;
  }
  const num = parts[0];
  const den = parts[1];
  if (num === undefined || den === undefined) {
    return ans;
  }
  return `\\frac{${num}}{${den}}`;
}

export function createInfiniteSeriesConvergenceGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const { randInt, makeChoices, attachMentor, formatFrac } = tools;

  function warmup(rng: Rng): ProblemDraft {
    const a = randInt(rng, 2, 6);
    const d = randInt(rng, 2, 6);
    const answer = formatFrac(a * d, d - 1);
    const mistakes: MistakePattern[] = [
      {
        id: "first-term-only",
        answer: String(a),
        diagnosis: "Stopped at the first term instead of summing the whole infinite series.",
      },
      {
        id: "wrong-sign-in-denominator",
        answer: formatFrac(a * d, d + 1),
        diagnosis: "Used the wrong sign when simplifying one minus the common ratio.",
      },
    ];
    return attachMentor(
      "infinite-series-convergence-warmup",
      {
        prompt: `Find $\\sum_{n=0}^{\\infty} ${a}\\left(\\frac{1}{${d}}\\right)^n$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          formatFrac(a * (d - 1), d),
          formatFrac(a, d - 1),
          formatFrac(a * (d + 1), 1),
          formatFrac(2 * a * d, d - 1),
        ]),
        hint: "Use $\\frac{a}{1-r}$ with $r = \\frac{1}{d}$, then simplify.",
        steps: [
          `The first term is $a = ${a}$ and the common ratio is $r = \\frac{1}{${d}}$.`,
          `Apply the geometric sum formula $\\frac{a}{1-r} = \\frac{${a}}{1 - \\frac{1}{${d}}}$.`,
          `Simplify $1 - \\frac{1}{${d}} = \\frac{${d - 1}}{${d}}$, so the sum is $\\frac{${a * d}}{${d - 1}} = ${latexFrac(answer)}$.`,
        ],
        formatConstraint: "simplified-fraction",
      },
      mistakes,
    );
  }

  function core(rng: Rng): ProblemDraft {
    const c = randInt(rng, 2, 6);
    const answer = formatFrac(11 * c, 6);
    const mistakes: MistakePattern[] = [
      {
        id: "first-term-only",
        answer: String(c),
        diagnosis: "Kept only the very first term and ignored the other surviving terms.",
      },
      {
        id: "dropped-surviving-term",
        answer: formatFrac(7 * c, 6),
        diagnosis: "Dropped one of the surviving terms while collapsing the partial sum.",
      },
    ];
    return attachMentor(
      "infinite-series-convergence-core",
      {
        prompt: `Find $\\sum_{n=1}^{\\infty} \\left(\\frac{${c}}{n} - \\frac{${c}}{n+3}\\right)$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          formatFrac(c, 1),
          formatFrac(5 * c, 6),
          formatFrac(11 * c, 3),
          formatFrac(7 * c, 6),
        ]),
        hint: "Cancel overlapping terms and keep the first three positive terms.",
        steps: [
          `Write a partial sum and expand the first few terms for $c = ${c}$.`,
          `Cancel overlapping terms, leaving $\\frac{${c}}{1} + \\frac{${c}}{2} + \\frac{${c}}{3}$.`,
          `Add the surviving terms to get $\\frac{${c}}{1} + \\frac{${c}}{2} + \\frac{${c}}{3} = ${latexFrac(answer)}$.`,
        ],
        formatConstraint: "simplified-fraction",
      },
      mistakes,
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    const c = randInt(rng, 2, 6);
    const k = randInt(rng, 2, 5);
    const answer = formatFrac(1, c);
    const mistakes: MistakePattern[] = [
      {
        id: "reciprocal-of-radius",
        answer: String(c),
        diagnosis: "Reversed the ratio and reported the reciprocal of the radius.",
      },
      {
        id: "denominator-power-affects-limit",
        answer: formatFrac(1, c * k),
        diagnosis: "Let the power in the denominator affect the ratio limit, which it does not.",
      },
    ];
    return attachMentor(
      "infinite-series-convergence-mastery",
      {
        prompt: `Find the radius of convergence $R$ for $\\sum_{n=1}^{\\infty} \\frac{(${c}x)^n}{n^{${k}}}$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          formatFrac(c * k, 1),
          formatFrac(1, c + 1),
          formatFrac(k, 1),
          formatFrac(1, c - 1),
        ]),
        hint: `The ratio limit is $L = ${c}|x|$, and convergence requires $L < 1$.`,
        steps: [
          "Form the ratio of successive terms and simplify.",
          `The ratio limit as $n$ grows is $L = ${c}|x|$.`,
          `Require $L < 1$, so $|x| < ${latexFrac(answer)}$ and $R = ${latexFrac(answer)}$.`,
        ],
        formatConstraint: "simplified-fraction",
      },
      mistakes,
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
