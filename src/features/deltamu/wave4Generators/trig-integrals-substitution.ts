import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function gcd(a: number, b: number): number {
  let x = a;
  let y = b;
  while (y !== 0) {
    const remainder = x % y;
    x = y;
    y = remainder;
  }
  return x;
}

function formatPiMultiple(num: number, den: number): string {
  const g = gcd(num, den);
  const n = num / g;
  const d = den / g;
  if (d === 1) {
    return n === 1 ? "pi" : `${n}*pi`;
  }
  return n === 1 ? `pi/${d}` : `${n}*pi/${d}`;
}

function piLaTeX(num: number, den: number): string {
  const g = gcd(num, den);
  const n = num / g;
  const d = den / g;
  if (d === 1) {
    return n === 1 ? "\\pi" : `${n}\\pi`;
  }
  return n === 1 ? `\\frac{\\pi}{${d}}` : `\\frac{${n}\\pi}{${d}}`;
}

export function createTrigIntegralsSubstitutionGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const { randInt, pick, makeChoices, attachMentor, formatFrac } = tools;

  function warmup(rng: Rng): ProblemDraft {
    const n = randInt(rng, 2, 5);
    const answer = formatFrac(1, n + 1);
    return attachMentor(
      "trig-integrals-substitution-warmup",
      {
        prompt: `Evaluate $\\int_0^{\\pi/2} \\sin^{${n}}(x)\\cos(x)\\,dx$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          formatFrac(1, n),
          formatFrac(1, n + 2),
          formatFrac(n, n + 1),
        ]),
        hint: "Set $u=\\sin(x)$ and integrate the resulting power from zero to one.",
        steps: [
          "Set $u=\\sin(x)$, so $du=\\cos(x)\\,dx$.",
          "Change the endpoints $x=0$ and $x=\\pi/2$ to $u=0$ and $u=1$.",
          `Evaluate $\\int_0^1 u^{${n}}\\,du$ to get $\\dfrac{1}{${n + 1}}$.`,
        ],
        formatConstraint: "simplified-fraction",
      },
      [
        {
          id: "warmup-endpoints",
          answer: formatFrac(1, n),
          diagnosis:
            "Forgot to change the endpoints after substitution and kept the original angle bounds instead of the transformed bounds.",
        },
        {
          id: "warmup-exponent",
          answer: formatFrac(n, n + 1),
          diagnosis: "Raised the exponent by the wrong amount when integrating the substituted power.",
        },
      ],
    );
  }

  function core(rng: Rng): ProblemDraft {
    const a = randInt(rng, 1, 5);
    const answer = formatPiMultiple(a, 2);
    return attachMentor(
      "trig-integrals-substitution-core",
      {
        prompt: `Evaluate $\\int_0^{\\pi} ${a}\\sin^2(x)\\,dx$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          formatPiMultiple(a, 1),
          formatPiMultiple(a, 4),
          formatPiMultiple(3 * a, 2),
        ]),
        hint: "Use the half-angle identity for squared sine and integrate over the full period.",
        steps: [
          `Rewrite $\\sin^2(x)=\\frac{1-\\cos(2x)}{2}$ and multiply by ${a}.`,
          "Integrate the constant term over the interval and integrate the double-angle term separately.",
          `The double-angle term vanishes at the endpoints, leaving $${piLaTeX(a, 2)}$.`,
        ],
        formatConstraint: "exact-radian",
      },
      [
        {
          id: "core-half-factor",
          answer: formatPiMultiple(a, 1),
          diagnosis:
            "Forgot the half-angle identity halves the power and added a constant term, so the average value was taken as a whole instead of half.",
        },
        {
          id: "core-double-angle",
          answer: formatPiMultiple(3 * a, 2),
          diagnosis:
            "Doubled the interval contribution when the double-angle term should cancel over the full period.",
        },
      ],
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    // Enforce a >= 2 so pi*a^2/4 reduces cleanly and never collides with pi*a/4.
    const a = pick(rng, [2, 4, 6]);
    const answer = formatPiMultiple(a * a, 4);
    return attachMentor(
      "trig-integrals-substitution-mastery",
      {
        prompt: `Evaluate $\\int_0^{${a}} \\sqrt{${a}^2-x^2}\\,dx$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          formatPiMultiple(a, 4),
          formatPiMultiple(a * a, 2),
          formatPiMultiple(a * a, 1),
        ]),
        hint: `Set $x=${a}\\sin(\\theta)$ and convert the endpoints to a quarter turn.`,
        steps: [
          `Set $x=${a}\\sin(\\theta)$, so $\\sqrt{${a}^2-x^2}={a}\\cos(\\theta)$ and $dx=${a}\\cos(\\theta)\\,d\\theta$.`,
          `Change the endpoints $x=0$ and $x=${a}$ to $\\theta=0$ and $\\theta=\\pi/2$.`,
          `Evaluate $\\int_0^{\\pi/2} ${a * a}\\cos^2(\\theta)\\,d\\theta$ to get $${piLaTeX(a * a, 4)}$.`,
        ],
        formatConstraint: "exact-radian",
      },
      [
        {
          id: "mastery-full-circle",
          answer: formatPiMultiple(a * a, 1),
          diagnosis:
            "Used the full circle area instead of the quarter circle corresponding to the given limits.",
        },
        {
          id: "mastery-linear-radius",
          answer: formatPiMultiple(a, 4),
          diagnosis:
            "Dropped the square on the radius when converting the sector area, treating the area as linear in the radius.",
        },
        {
          id: "mastery-semicircle",
          answer: formatPiMultiple(a * a, 2),
          diagnosis:
            "Stopped at the semicircle instead of the quarter region determined by the endpoint conversion.",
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
