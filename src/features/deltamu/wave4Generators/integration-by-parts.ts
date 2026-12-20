import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function distinctNumericDistractors(answer: number, candidates: number[]): string[] {
  const used = new Set<number>([answer]);
  const out: string[] = [];
  for (const v of [...candidates, answer + 1, answer - 1, answer + 2, answer - 2, answer + 3]) {
    if (!Number.isFinite(v) || used.has(v)) continue;
    used.add(v);
    out.push(String(v));
    if (out.length >= 4) break;
  }
  return out;
}

function ePow(exp: number): string {
  return exp === 1 ? "e" : `e^${exp}`;
}

function termWithCoeff(coeff: number, term: string): string {
  if (coeff === 1) return term;
  if (coeff === -1) return `-${term}`;
  return `${coeff}*${term}`;
}

export function createIntegrationByPartsGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const { randInt, makeChoices, attachMentor } = tools;

  function warmup(rng: Rng): ProblemDraft {
    const a = randInt(rng, 2, 5);
    const answer = String(a);
    const mistakes: MistakePattern[] = [
      {
        id: "dropped-lower-boundary-zero",
        answer: "0",
        diagnosis:
          "Dropped the nonzero lower-boundary evaluation of the exponential antiderivative, leaving the upper-boundary terms to cancel.",
      },
      {
        id: "lower-limit-sign-flip",
        answer: String(-a),
        diagnosis:
          "Forgot to distribute the minus sign to the lower-boundary constant when subtracting the second integral.",
      },
    ];
    return attachMentor(
      "integration-by-parts-warmup",
      {
        prompt: `Evaluate $\\int_0^1 ${a}x e^x \\, dx$ using integration by parts.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, distinctNumericDistractors(a, [0, -a, 2 * a, a + 1])),
        hint: `Set $u = ${a}x$ and $dv = e^x \\, dx$, then subtract the integral of a constant multiple of $e^x$.`,
        steps: [
          `Set $u = ${a}x$ and $dv = e^x \\, dx$, so $du = ${a} \\, dx$ and $v = e^x$.`,
          `Apply the formula to get $\\left[${a}x e^x\\right]_0^1 - ${a}\\int_0^1 e^x \\, dx$.`,
          `Evaluate from $0$ to $1$ and simplify to $${a}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }

  function core(rng: Rng): ProblemDraft {
    const k = randInt(rng, 2, 4);
    const kk = k * k;
    const answer = `(${termWithCoeff(k - 1, ePow(k))}+1)/${kk}`;
    const distractors = [
      `(${termWithCoeff(k + 1, ePow(k))}+1)/${kk}`,
      `(${ePow(k)}-1)/${k}`,
      `${ePow(k)}/${k}-1/${kk}`,
      `(${termWithCoeff(k - 1, ePow(k))}-1)/${kk}`,
      `${termWithCoeff(k - 1, ePow(k))}+1`,
    ];
    const mistakes: MistakePattern[] = [
      {
        id: "wrong-sign-on-lower-boundary",
        answer: `(${termWithCoeff(k - 1, ePow(k))}-1)/${kk}`,
        diagnosis:
          "Subtracted the lower boundary term with the wrong sign, flipping the constant contribution from the antiderivative.",
      },
      {
        id: "missing-rate-divisor",
        answer: `${termWithCoeff(k - 1, ePow(k))}+1`,
        diagnosis: "Forgot to divide by the square of the exponential rate when writing the antiderivative.",
      },
    ];
    return attachMentor(
      "integration-by-parts-core",
      {
        prompt: `Evaluate $\\int_0^1 x e^{${k}x} \\, dx$ using integration by parts.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, distractors),
        hint: `Set $u = x$ and $dv = e^{${k}x} \\, dx$; remember the constant that appears when integrating an exponential with a rate.`,
        steps: [
          `Set $u = x$ and $dv = e^{${k}x} \\, dx$, so $du = dx$ and $v = e^{${k}x} / ${k}$.`,
          `Apply the formula to get $x e^{${k}x} / ${k} - \\int_0^1 e^{${k}x} / ${k} \\, dx$, then integrate the remaining exponential.`,
          `Evaluate the antiderivative $e^{${k}x} (${k}x - 1) / ${kk}$ from $0$ to $1$ and simplify.`,
        ],
      },
      mistakes,
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    const k = randInt(rng, 1, 3);
    const upper = k + 1;
    const den = upper * upper;
    const answer = `(${termWithCoeff(k, ePow(upper))}+1)/${den}`;
    const distractors = [
      `(${termWithCoeff(k, ePow(upper))}-1)/${den}`,
      `(${termWithCoeff(upper, ePow(upper))}+1)/${den}`,
      `(${termWithCoeff(k, ePow(k))}+1)/${den}`,
      `${ePow(upper)}/${upper}`,
      `(${termWithCoeff(k, ePow(upper))}+1)/${k * k}`,
    ];
    const mistakes: MistakePattern[] = [
      {
        id: "wrong-shifted-denominator",
        answer: `(${termWithCoeff(k, ePow(upper))}+1)/${k * k}`,
        diagnosis:
          "Used the unshifted power in the denominator after integrating the polynomial factor, instead of the exponent increased by the integration step.",
      },
      {
        id: "lower-boundary-sign-flip",
        answer: `(${termWithCoeff(k, ePow(upper))}-1)/${den}`,
        diagnosis:
          "Forgot to distribute the minus sign to the lower-boundary evaluation, flipping the sign of the constant term in the numerator.",
      },
      {
        id: "dropped-subtracted-integral",
        answer: `${ePow(upper)}/${upper}`,
        diagnosis:
          "Kept only the upper-endpoint boundary product and dropped the subtracted power-integral term.",
      },
    ];
    return attachMentor(
      "integration-by-parts-mastery",
      {
        prompt: `Evaluate $\\int_1^e x^{${k}}\\ln(x) \\, dx$ using integration by parts.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, distractors),
        hint: `Set $u = \\ln(x)$ and $dv = x^{${k}} \\, dx$, then use the values of the logarithm at the endpoints.`,
        steps: [
          `Set $u = \\ln(x)$ and $dv = x^{${k}} \\, dx$, so $du = dx / x$ and $v = x^{${upper}} / ${upper}$.`,
          `Apply the formula and integrate the remaining power term to obtain $\\frac{x^{${upper}}(${upper}\\ln(x) - 1)}{${den}}$.`,
          `Evaluate from $1$ to $e$ using $\\ln(e) = 1$ and $\\ln(1) = 0$, then simplify.`,
        ],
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
