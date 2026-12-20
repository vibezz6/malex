import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function distinctNumericDistractors(
  answerValue: number,
  candidates: number[]
): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  seen.add(String(answerValue));
  for (const candidate of candidates) {
    const text = String(candidate);
    if (!seen.has(text)) {
      seen.add(text);
      result.push(text);
    }
  }
  let offset = 1;
  while (result.length < 4) {
    const text = String(answerValue + offset);
    if (!seen.has(text)) {
      seen.add(text);
      result.push(text);
    }
    offset += 1;
  }
  return result.slice(0, 4);
}

function formatRadical(value: number): string {
  const integerValue = Math.round(value);
  let factor = Math.floor(Math.sqrt(integerValue));
  while (factor > 1 && integerValue % (factor * factor) !== 0) {
    factor -= 1;
  }
  const squarefree = integerValue / (factor * factor);
  if (squarefree === 1) {
    return String(factor);
  }
  if (factor === 1) {
    return `sqrt(${squarefree})`;
  }
  return `${factor}*sqrt(${squarefree})`;
}

function greatestCommonDivisor(first: number, second: number): number {
  let a = Math.abs(first);
  let b = Math.abs(second);
  while (b !== 0) {
    const remainder = a % b;
    a = b;
    b = remainder;
  }
  return a;
}

interface CoreParams {
  a: number;
  m: number;
  b: number;
  y0: number;
}

// Every tuple satisfies: exact integer radicands (no rounding), perfect-square answer, and b !== 2 (distinct distractors).
const CORE_PARAMS: readonly CoreParams[] = [
  { a: 6, m: 1, b: 4, y0: 2 }, // y^2 = 4 + 96 = 100 -> 10; missing=52, wrongExp=28
  { a: 7, m: 1, b: 4, y0: 3 }, // y^2 = 9 + 112 = 121 -> 11; missing=65, wrongExp=37
  { a: 8, m: 1, b: 4, y0: 4 }, // y^2 = 16 + 128 = 144 -> 12; missing=80, wrongExp=48
  { a: 4, m: 1, b: 3, y0: 8 }, // y^2 = 64 + 36 = 100 -> 10; missing=82, wrongExp=76
  { a: 6, m: 2, b: 3, y0: 6 }, // y^2 = 36 + 108 = 144 -> 12; missing=90, wrongExp=72
  { a: 3, m: 2, b: 4, y0: 4 }, // y^2 = 16 + 128 = 144 -> 12; missing=80, wrongExp=48
];

export function createSeparableFirstOrderOdesGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel, patternId?: string) => ProblemDraft {
  const { randInt, pick, makeChoices, attachMentor, formatFrac } = tools;

  function warmup(rng: Rng): ProblemDraft {
    const y0 = randInt(rng, 2, 5);
    const a = randInt(rng, 2, 4);
    const answerValue = y0 * a;
    const answer = String(answerValue);
    const draft: ProblemDraft = {
      prompt: `Solve $\\frac{dy}{dx} = (\\ln ${a}) y$ with $y(0) = ${y0}$. Find $y(1)$.`,
      answer,
      acceptableAnswers: [answer],
      choices: makeChoices(
        rng,
        answer,
        distinctNumericDistractors(answerValue, [y0 + a, a * a, y0 + 1])
      ),
      hint: `Separate as $\\frac{dy}{y} = (\\ln ${a}) dx$, integrate, use $y(0) = ${y0}$, then evaluate at $x = 1$.`,
      steps: [
        `Separate the equation as $\\frac{dy}{y} = (\\ln ${a}) dx$.`,
        `Integrate to get $\\ln y = x \\ln ${a} + C$, so $y = K a^x$.`,
        `Use $y(0) = ${y0}$ to find $K = ${y0}$, then evaluate at $x = 1$ to get $y(1) = ${y0} \\cdot ${a} = ${answer}$.`,
      ],
      formatConstraint: "evaluated-integer",
    };
    const mistakes: MistakePattern[] = [
      {
        id: "warmup-forgot-initial-value",
        answer: String(a),
        diagnosis:
          "The initial value was not used when fixing the constant in the solution.",
      },
      {
        id: "warmup-added-instead-of-multiplied",
        answer: String(y0 + a),
        diagnosis:
          "Addition was used instead of multiplication when evaluating the exponential form.",
      },
    ];
    return attachMentor("separable-warmup", draft, mistakes);
  }

  function core(rng: Rng): ProblemDraft {
    const { a, m, b, y0 } = pick(rng, CORE_PARAMS);
    const mPlusOne = m + 1;
    const correctRadicand = Math.round(
      y0 * y0 + (2 * a * Math.pow(b, mPlusOne)) / mPlusOne
    );
    const missingFactorRadicand = Math.round(
      y0 * y0 + (a * Math.pow(b, mPlusOne)) / mPlusOne
    );
    const wrongExponentRadicand = Math.round(
      y0 * y0 + (2 * a * Math.pow(b, m)) / mPlusOne
    );
    const answer = formatRadical(correctRadicand);
    const missingFactorAnswer = formatRadical(missingFactorRadicand);
    const wrongExponentAnswer = formatRadical(wrongExponentRadicand);
    const numericAnswer = Math.round(Math.sqrt(correctRadicand));
    const draft: ProblemDraft = {
      prompt: `Solve $\\frac{dy}{dx} = \\frac{${a} x^{${m}}}{y}$ with $y(0) = ${y0}$. Find $y(${b})$.`,
      answer,
      acceptableAnswers: [answer],
      choices: makeChoices(rng, answer, [
        missingFactorAnswer,
        wrongExponentAnswer,
        `-${answer}`,
        String(numericAnswer + 1),
      ]),
      hint: `Separate as $y dy = ${a} x^{${m}} dx$, integrate, use $y(0) = ${y0}$, then evaluate at $x = ${b}$ and take the positive root.`,
      steps: [
        `Separate the equation as $y dy = ${a} x^{${m}} dx$.`,
        `Integrate to get $\\frac{y^2}{2} = ${a} \\frac{x^{${mPlusOne}}}{${mPlusOne}} + C$.`,
        `Use $y(0) = ${y0}$ to find the constant, evaluate at $x = ${b}$, and take the positive root.`,
      ],
      formatConstraint: "evaluated-integer",
    };
    const mistakes: MistakePattern[] = [
      {
        id: "core-missing-factor-two",
        answer: missingFactorAnswer,
        diagnosis:
          "The factor from integrating with respect to y was dropped when doubling both sides.",
      },
      {
        id: "core-negative-root",
        answer: `-${answer}`,
        diagnosis:
          "The negative square root was chosen even though the initial value is positive and the solution stays positive.",
      },
    ];
    return attachMentor("separable-core", draft, mistakes);
  }

  function mastery(rng: Rng): ProblemDraft {
    const p = randInt(rng, 2, 4);
    let q = randInt(rng, 4, 9);
    const y0 = randInt(rng, 2, 6);
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const values: ReadonlyArray<readonly [number, number]> = [
        [q, p],
        [y0, 1],
        [p, q],
        [q - p, 1],
        [y0 + 1, 1],
      ];
      let distinct = greatestCommonDivisor(q, p) === 1;
      for (let firstIndex = 0; firstIndex < values.length && distinct; firstIndex += 1) {
        for (
          let secondIndex = firstIndex + 1;
          secondIndex < values.length;
          secondIndex += 1
        ) {
          const left = values[firstIndex];
          const right = values[secondIndex];
          if (left[0] * right[1] === right[0] * left[1]) {
            distinct = false;
            break;
          }
        }
      }
      if (distinct) {
        break;
      }
      q += 1;
    }
    const answer = formatFrac(q, p);
    const reciprocalAnswer = formatFrac(p, q);
    const draft: ProblemDraft = {
      prompt: `Solve $\\frac{dy}{dx} = ${q} - ${p} y$ with $y(0) = ${y0}$. Find $\\lim_{x \\to \\infty} y(x)$.`,
      answer,
      acceptableAnswers: [answer],
      choices: makeChoices(rng, answer, [
        String(y0),
        reciprocalAnswer,
        String(q - p),
        String(y0 + 1),
      ]),
      hint: `Separate as $\\frac{dy}{${q} - ${p} y} = dx$, find the closed form, then let the decaying exponential term vanish as $x$ grows.`,
      steps: [
        `Separate the equation as $\\frac{dy}{${q} - ${p} y} = dx$.`,
        `Integrate and use $y(0) = ${y0}$ to obtain a closed form with a decaying exponential term.`,
        `As $x$ grows without bound, the decaying exponential term vanishes, leaving the limiting value.`,
      ],
      formatConstraint: "simplified-fraction",
    };
    const mistakes: MistakePattern[] = [
      {
        id: "mastery-reciprocal-limit",
        answer: reciprocalAnswer,
        diagnosis:
          "The numerator and denominator of the equilibrium value were swapped.",
      },
      {
        id: "mastery-initial-value-as-limit",
        answer: String(y0),
        diagnosis:
          "The initial value was reported instead of following the solution toward its long term limit.",
      },
    ];
    return attachMentor("separable-mastery", draft, mistakes);
  }

  return (rng: Rng, difficulty?: DifficultyLevel, patternId?: string): ProblemDraft => {
    if (patternId === "separable-warmup") return warmup(rng);
    if (patternId === "separable-core") return core(rng);
    if (patternId === "separable-mastery") return mastery(rng);
    if (difficulty === 1) {
      return warmup(rng);
    }
    if (difficulty === 2) {
      return core(rng);
    }
    if (difficulty === 3) {
      return mastery(rng);
    }
    const roll = rng();
    if (roll < 0.34) {
      return warmup(rng);
    }
    if (roll < 0.67) {
      return core(rng);
    }
    return mastery(rng);
  };
}
