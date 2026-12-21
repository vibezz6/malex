import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intPow(base: number, exp: number): number {
  let out = 1;
  for (let i = 0; i < exp; i += 1) out *= base;
  return out;
}

function intDistractors(answerValue: number, candidates: readonly number[]): string[] {
  const seen = new Set<number>([answerValue]);
  const result: string[] = [];
  for (const candidate of candidates) {
    if (!Number.isInteger(candidate) || seen.has(candidate)) continue;
    seen.add(candidate);
    result.push(String(candidate));
    if (result.length >= 3) return result;
  }
  let offset = 1;
  while (result.length < 3) {
    for (const candidate of [answerValue + offset, answerValue - offset]) {
      if (!seen.has(candidate)) {
        seen.add(candidate);
        result.push(String(candidate));
        if (result.length >= 3) return result;
      }
    }
    offset += 1;
  }
  return result;
}

export function createTier4ExpressionsSentinelGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const x = tools.randInt(rng, 3, 7);
      const b = tools.randInt(rng, 1, x - 1);
      const a = tools.randInt(rng, 2, 6);
      const c = tools.randInt(rng, 2, 5);
      const answerValue = a * (x - b) + c * x * x;
      const answer = String(answerValue);

      const mistakeDistribute = a * x - b + c * x * x;
      const mistakePower = a * (x - b) + c * x;
      const mistakeSquareCoeff = a * (x - b) + (c * x) * (c * x);

      const mistakes: MistakePattern[] = [
        {
          id: "t4-missed-distribution",
          answer: String(mistakeDistribute),
          diagnosis:
            "Multiplied only the variable inside the parentheses and forgot to distribute across the subtracted constant.",
        },
        {
          id: "t4-missed-square",
          answer: String(mistakePower),
          diagnosis:
            "Substituted into the squared term without actually squaring the variable value.",
        },
        {
          id: "t4-squared-coefficient",
          answer: String(mistakeSquareCoeff),
          diagnosis:
            "Squared the coefficient along with the variable instead of applying the exponent only to the variable.",
        },
      ];

      return tools.attachMentor(
        "sentinel-t4-warmup",
        {
          difficulty: 1,
          prompt:
            "Evaluate " +
            tex(`${a}(x - ${b}) + ${c}x^2`) +
            " when " +
            tex(`x = ${x}`) +
            ".",
          answer,
          acceptableAnswers: [answer],
          choices: tools.makeChoices(
            rng,
            answer,
            intDistractors(answerValue, [
              mistakeDistribute,
              mistakePower,
              mistakeSquareCoeff,
              answerValue + a,
              answerValue - a,
            ]),
          ),
          hint: "Evaluate the grouped difference and the squared term first, then multiply and combine.",
          steps: [
            "Substitute " +
              tex(`x = ${x}`) +
              ": " +
              tex(`${a}(${x} - ${b}) + ${c}(${x})^2 = ${a}(${x - b}) + ${c}(${x * x})`) +
              ".",
            "Multiply each term: " + tex(`${a * (x - b)} + ${c * x * x} = ${answerValue}`) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const b = tools.pick(rng, [2, 3, 5] as const);
      const q = b === 5 ? 1 : tools.randInt(rng, 1, 2);
      const m = tools.randInt(rng, 2, 5);
      const n = tools.randInt(rng, 2, 5);
      const p = m + n - q;
      const k = tools.randInt(rng, 2, 6);
      const bq = intPow(b, q);
      const answerValue = (1 + k) * bq;
      const answer = String(answerValue);

      const forgotLeadingOne = k * bq;
      const addedExponentsWrong = intPow(b, Math.min(5, q + 1)) + k * bq;
      const multipliedInsteadOfAdded = (1 + k) * b * q;

      const mistakes: MistakePattern[] = [
        {
          id: "t4-dropped-unit-coeff",
          answer: String(forgotLeadingOne),
          diagnosis:
            "Combined the like power terms while forgetting the implicit unit coefficient on the first power.",
        },
        {
          id: "t4-exponent-mismatch",
          answer: String(addedExponentsWrong),
          diagnosis:
            "Check the net exponent by adding the numerator exponents and subtracting the denominator exponent.",
        },
        {
          id: "t4-multiplied-base-exp",
          answer: String(multipliedInsteadOfAdded),
          diagnosis:
            "Multiplied the base by its exponent instead of evaluating repeated multiplication.",
        },
      ];

      return tools.attachMentor(
        "sentinel-t4-core",
        {
          difficulty: 2,
          prompt:
            "Simplify using exponent laws and evaluate: " +
            tex(`\\frac{${b}^{${m}} \\cdot ${b}^{${n}}}{${b}^{${p}}} + ${k} \\cdot ${b}^{${q}}`) +
            ".",
          answer,
          acceptableAnswers: [answer],
          choices: tools.makeChoices(
            rng,
            answer,
            intDistractors(answerValue, [
              forgotLeadingOne,
              addedExponentsWrong,
              multipliedInsteadOfAdded,
              answerValue + bq,
              answerValue - bq,
            ]),
          ),
          hint: "Combine the exponents in the fraction first, then combine like powers before evaluating.",
          steps: [
            "Apply the product and quotient rules: " +
              tex(`\\frac{${b}^{${m}} \\cdot ${b}^{${n}}}{${b}^{${p}}} = ${b}^{${m}+${n}-${p}} = ${b}^{${q}}`) +
              ".",
            "Combine like terms: " +
              tex(`1 \\cdot ${b}^{${q}} + ${k} \\cdot ${b}^{${q}} = ${1 + k} \\cdot ${b}^{${q}}`) +
              ".",
            "Evaluate: " + tex(`${1 + k} \\times ${bq} = ${answerValue}`) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const c = tools.pick(rng, [2, 3, 4, 5] as const);
    const k1 = tools.randInt(rng, 2, 4);
    const a = c * k1;
    const b = tools.randInt(rng, 2, 6);
    const coeffQuotient = k1 * b;
    const m = tools.randInt(rng, 3, 6);
    const n = tools.randInt(rng, 2, 5);
    const netExp = tools.randInt(rng, 1, 3);
    const p = m + n - netExp;
    const scale = intPow(10, netExp);
    const answerValue = coeffQuotient * scale;
    const answer = String(answerValue);

    const offByTenHigh = coeffQuotient * intPow(10, netExp + 1);
    const offByTenLow = Math.max(1, Math.floor(answerValue / 10));
    const forgotDivideC = a * b * scale;

    const mistakes: MistakePattern[] = [
      {
        id: "t4-power-of-ten-high",
        answer: String(offByTenHigh),
        diagnosis:
          "The net power of ten is too large; add the numerator exponents and subtract the denominator exponent.",
      },
      {
        id: "t4-power-of-ten-low",
        answer: String(offByTenLow),
        diagnosis:
          "The net power of ten is too small; check the exponent subtraction carefully.",
      },
      {
        id: "t4-missed-coeff-division",
        answer: String(forgotDivideC),
        diagnosis:
          "Multiplied the leading factors without dividing by the denominator coefficient.",
      },
    ];

    return tools.attachMentor(
      "sentinel-t4-mastery",
      {
        difficulty: 3,
        prompt:
          "Evaluate the scientific-notation ratio as an exact integer: " +
          tex(`\\frac{(${a} \\times 10^{${m}})(${b} \\times 10^{${n}})}{${c} \\times 10^{${p}}}`) +
          ".",
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(
          rng,
          answer,
          intDistractors(answerValue, [
            offByTenHigh,
            offByTenLow,
            forgotDivideC,
            coeffQuotient,
            answerValue + scale,
          ]),
        ),
        hint: "Separate the leading coefficients from the powers of ten, simplify each part, then multiply.",
        steps: [
          "Simplify the coefficients: " + tex(`\\frac{${a} \\times ${b}}{${c}} = ${coeffQuotient}`) + ".",
          "Combine the powers of ten: " +
            tex(`\\frac{10^{${m}} \\cdot 10^{${n}}}{10^{${p}}} = 10^{${m}+${n}-${p}} = 10^{${netExp}} = ${scale}`) +
            ".",
          "Multiply: " + tex(`${coeffQuotient} \\times ${scale} = ${answerValue}`) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
