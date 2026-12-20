import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function signedTerms(terms: Array<{ coeff: number; body: string }>): string {
  let result = "";
  let first = true;
  for (const term of terms) {
    if (term.coeff === 0) {
      continue;
    }
    const magnitude = Math.abs(term.coeff);
    const core =
      term.body === "" ? `${magnitude}` : magnitude === 1 ? term.body : `${magnitude}${term.body}`;
    if (first) {
      result += term.coeff < 0 ? `-${core}` : core;
      first = false;
    } else {
      result += term.coeff < 0 ? ` - ${core}` : ` + ${core}`;
    }
  }
  return result === "" ? "0" : result;
}

function distinctStringCandidates(answer: string, candidates: string[]): string[] {
  const used = new Set<string>([answer]);
  const out: string[] = [];
  for (const candidate of candidates) {
    if (used.has(candidate)) {
      continue;
    }
    used.add(candidate);
    out.push(candidate);
    if (out.length >= 5) {
      break;
    }
  }
  return out;
}

export function createMeanValueTheoremCurveSketchingGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const { randInt, pick, makeChoices, attachMentor, formatFrac } = tools;

  function warmup(rng: Rng): ProblemDraft {
    let p = 2;
    let q = 1;
    let r = 0;
    let a = 1;
    let b = 3;
    for (let attempt = 0; attempt < 100; attempt++) {
      const candidateP = randInt(rng, 1, 3);
      const candidateQ = randInt(rng, -2, 2);
      const candidateR = randInt(rng, -2, 2);
      const candidateA = randInt(rng, -3, 3);
      if (candidateA === 0) {
        continue;
      }
      const candidateB = candidateA + randInt(rng, 1, 5);
      const candidateSecant = candidateP * (candidateA + candidateB) + candidateQ;
      if (2 * candidateSecant === candidateA + candidateB) {
        continue;
      }
      p = candidateP;
      q = candidateQ;
      r = candidateR;
      a = candidateA;
      b = candidateB;
      break;
    }

    const secant = p * (a + b) + q;
    const fa = p * a * a + q * a + r;
    const fb = p * b * b + q * b + r;
    const answer = formatFrac(a + b, 2);
    const poly = signedTerms([
      { coeff: p, body: "x^2" },
      { coeff: q, body: "x" },
      { coeff: r, body: "" },
    ]);
    const derivative = signedTerms([
      { coeff: 2 * p, body: "x" },
      { coeff: q, body: "" },
    ]);

    return attachMentor(
      "mean-value-theorem-curve-sketching-warmup",
      {
        prompt: `Find $c$ in $(${a}, ${b})$ guaranteed by the Mean Value Theorem for $f(x) = ${poly}$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctStringCandidates(answer, [
            formatFrac(a, 1),
            formatFrac(b, 1),
            formatFrac(b - a, 2),
            formatFrac(a + b + 2, 2),
            formatFrac(a + b - 2, 2),
            formatFrac(a + b + 4, 2),
            formatFrac(a + b - 4, 2),
            formatFrac(secant, 1),
          ]),
        ),
        hint: `Compute the secant slope from $f(${a})$ and $f(${b})$, differentiate to get $f'(x) = ${derivative}$, and solve $f'(c)$ equal to the secant slope.`,
        steps: [
          `Compute $f(${a}) = ${fa}$ and $f(${b}) = ${fb}$, so the secant slope is $${secant}$.`,
          `Differentiate to get $f'(x) = ${derivative}$.`,
          `Set $f'(c) = ${secant}$ and solve to get $c = ${answer}$.`,
        ],
        formatConstraint: "simplified-fraction",
      },
      [
        {
          id: "endpoint-as-c",
          answer: formatFrac(a, 1),
          diagnosis:
            "Choosing an endpoint instead of solving for an interior point where the derivative matches the secant slope.",
        },
        {
          id: "half-length-error",
          answer: formatFrac(b - a, 2),
          diagnosis:
            "Using half the interval length as if it were measured from zero rather than locating the midpoint relative to the starting endpoint.",
        },
        {
          id: "secant-slope-as-c",
          answer: formatFrac(secant, 1),
          diagnosis:
            "Confusing the secant slope value with the interior point where the derivative equals that slope.",
        },
      ],
    );
  }

  function core(rng: Rng): ProblemDraft {
    const coeffA = randInt(rng, 1, 3);
    const coeffB = pick(rng, [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]);
    const coeffC = randInt(rng, -5, 5);
    const coeffD = randInt(rng, -5, 5);

    const answer = formatFrac(-coeffB, 3 * coeffA);
    const cubic = signedTerms([
      { coeff: coeffA, body: "x^3" },
      { coeff: coeffB, body: "x^2" },
      { coeff: coeffC, body: "x" },
      { coeff: coeffD, body: "" },
    ]);
    const secondDerivative = signedTerms([
      { coeff: 6 * coeffA, body: "x" },
      { coeff: 2 * coeffB, body: "" },
    ]);

    return attachMentor(
      "mean-value-theorem-curve-sketching-core",
      {
        prompt: `Find the $x$-coordinate of the inflection point of $f(x) = ${cubic}$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctStringCandidates(answer, [
            formatFrac(coeffB, 3 * coeffA),
            formatFrac(-coeffB, 2 * coeffA),
            formatFrac(coeffB, 2 * coeffA),
            formatFrac(-coeffB, 6 * coeffA),
            formatFrac(-coeffB + 3 * coeffA, 3 * coeffA),
            formatFrac(-coeffB - 3 * coeffA, 3 * coeffA),
            formatFrac(-coeffB + 6 * coeffA, 3 * coeffA),
            formatFrac(-coeffB - 6 * coeffA, 3 * coeffA),
          ]),
        ),
        hint: `Differentiate twice to get $f''(x) = ${secondDerivative}$, then set $f''(x)$ equal to zero and solve for $x$.`,
        steps: [
          `Differentiate twice to obtain $f''(x) = ${secondDerivative}$.`,
          `Set $f''(x) = 0$.`,
          `Solve the linear equation to get $x = ${answer}$.`,
        ],
        formatConstraint: "simplified-fraction",
      },
      [
        {
          id: "sign-error-in-inflection",
          answer: formatFrac(coeffB, 3 * coeffA),
          diagnosis:
            "Dropping a negative sign when moving a term across the equation while solving for the inflection point.",
        },
        {
          id: "wrong-second-derivative-coefficient",
          answer: formatFrac(-coeffB, 2 * coeffA),
          diagnosis:
            "Using an incorrect coefficient for one term of the second derivative instead of differentiating twice carefully.",
        },
        {
          id: "halved-denominator-error",
          answer: formatFrac(-coeffB, 6 * coeffA),
          diagnosis:
            "Dividing by the wrong factor when solving the linear second derivative equation.",
        },
      ],
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    const m = randInt(rng, 1, 3);
    const n = randInt(rng, m + 1, 4);
    const p = randInt(rng, 1, 3);
    const answerValue = m * n;
    const answer = String(answerValue);

    return attachMentor(
      "mean-value-theorem-curve-sketching-mastery",
      {
        prompt: `Find the value of $c$ guaranteed by the Mean Value Theorem for $f(x) = \\frac{${p}}{x}$ on the interval $[${m}^2, ${n}^2]$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctStringCandidates(answer, [
            String(m + n),
            formatFrac(m * m + n * n, 2),
            String(m * n * m * n),
            String(answerValue - 1),
            String(answerValue + 1),
            String(answerValue + 2),
            String(-answerValue),
            formatFrac(-p, m * m * n * n),
          ]),
        ),
        hint: `Compute the secant slope between the squared endpoints, differentiate to get $f'(x) = -\\frac{${p}}{x^2}$, and keep the positive root inside the interval.`,
        steps: [
          `Compute the secant slope using $f(${m}^2)$ and $f(${n}^2)$.`,
          `Differentiate to get $f'(x) = -\\frac{${p}}{x^2}$ and set $f'(c)$ equal to the secant slope.`,
          `Solve $c^2 = ${m}^2 \\cdot ${n}^2$ and choose the positive root to get $c = ${answer}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        {
          id: "negative-root-kept",
          answer: String(-answerValue),
          diagnosis:
            "Keeping the negative square root instead of choosing the root that lies inside the interval.",
        },
        {
          id: "midpoint-assumption",
          answer: formatFrac(m * m + n * n, 2),
          diagnosis:
            "Assuming the point must be the midpoint of the interval for every function rather than solving the derivative equation.",
        },
        {
          id: "secant-slope-as-c",
          answer: formatFrac(-p, m * m * n * n),
          diagnosis:
            "Confusing the secant slope value with the interior point where the derivative equals that slope.",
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
