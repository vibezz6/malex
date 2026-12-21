import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function greatestCommonDivisor(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const remainder = x % y;
    x = y;
    y = remainder;
  }
  return x || 1;
}

function leastCommonMultiple(a: number, b: number): number {
  return (a / greatestCommonDivisor(a, b)) * b;
}

function uniqueDistractors(answer: number, candidates: readonly number[]): string[] {
  const result: string[] = [];
  const pushValue = (value: number): void => {
    const text = String(value);
    if (value !== answer && !result.includes(text)) {
      result.push(text);
    }
  };
  for (const candidate of candidates) {
    if (result.length >= 3) break;
    pushValue(candidate);
  }
  let offset = 1;
  while (result.length < 3 && offset <= 25) {
    pushValue(answer + offset);
    if (result.length < 3) pushValue(answer - offset);
    offset += 1;
  }
  return result;
}

export function createTier1ArithmeticSentinelGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const buildWarmup = (rng: Rng): ProblemDraft => {
    const a = tools.randInt(rng, 3, 12);
    const b = tools.randInt(rng, 2, 4);
    const c = tools.randInt(rng, 2, 6);
    const d = tools.randInt(rng, 8, 12);
    const inner = c - d;
    const product = b * inner;
    const answerValue = a - product;
    const answer = String(answerValue);

    const choices = tools.makeChoices(
      rng,
      answer,
      uniqueDistractors(answerValue, [
        a - b * (d - c),
        a - b * c - b * d,
        (a - b) * inner,
        a - b * c - d,
        a - b * c + d,
        product - a,
        a + product,
      ]),
    );

    const mistakes: MistakePattern[] = [
      {
        id: "warmup-sign-flip",
        answer: String(a - b * (d - c)),
        diagnosis:
          "The sign of the grouped difference was not carried through when subtracting a negative result.",
      },
      {
        id: "warmup-distribution-sign",
        answer: String(a - b * c - b * d),
        diagnosis:
          "The negative sign in front of the parentheses was applied to only part of the grouped expression.",
      },
      {
        id: "warmup-left-to-right",
        answer: String((a - b) * inner),
        diagnosis:
          "Subtracted before multiplying instead of evaluating the product ahead of subtraction.",
      },
    ];

    return tools.attachMentor(
      "sentinel-t1-warmup",
      {
        difficulty: 1,
        prompt: "Evaluate " + tex(`${a}-${b}(${c}-${d})`) + ".",
        answer,
        acceptableAnswers: [answer],
        choices,
        formatConstraint: "evaluated-integer",
        hint: "Evaluate the grouped difference first, then multiply, then apply the subtraction with the signed result.",
        steps: [
          "Inside the parentheses: " + tex(`${c}-${d}=${inner}`) + ".",
          "Multiply by the factor outside the parentheses: " + tex(`${b}(${inner})=${product}`) + ".",
          "Subtract the signed product: " + tex(`${a}-(${product})=${answerValue}`) + ".",
        ],
      },
      mistakes,
    );
  };

  const buildCore = (rng: Rng): ProblemDraft => {
    const m = tools.randInt(rng, 2, 6);
    const p = tools.randInt(rng, 2, 6);
    let q = tools.randInt(rng, 3, 8);
    if (q === p) q = q === 8 ? 7 : q + 1;
    const first = m * p;
    const second = m * q;
    const divisor = greatestCommonDivisor(first, second);
    const multiple = leastCommonMultiple(first, second);
    const k = tools.randInt(rng, 2, 5);
    const r = tools.randInt(rng, 2, 6);
    const signedProduct = k * -r;
    const answerValue = divisor - signedProduct;
    const answer = String(answerValue);

    const choices = tools.makeChoices(
      rng,
      answer,
      uniqueDistractors(answerValue, [
        divisor - k * r,
        k * r - divisor,
        multiple + k * r,
        multiple - k * r,
        divisor + k - r,
        m + k * r,
        (divisor - k) * -r,
      ]),
    );

    const mistakes: MistakePattern[] = [
      {
        id: "core-ignored-negative",
        answer: String(divisor - k * r),
        diagnosis: "The negative factor in the product was treated as positive when subtracting.",
      },
      {
        id: "core-wrong-measure",
        answer: String(multiple + k * r),
        diagnosis: "A least common multiple was used where the greatest common divisor was required.",
      },
      {
        id: "core-reversed-subtraction",
        answer: String(k * r - divisor),
        diagnosis: "The order of the subtraction was reversed.",
      },
    ];

    return tools.attachMentor(
      "sentinel-t1-core",
      {
        difficulty: 2,
        prompt: "Find " + tex(`\\gcd(${first},${second})-${k}(-${r})`) + ".",
        answer,
        acceptableAnswers: [answer],
        choices,
        formatConstraint: "evaluated-integer",
        hint: "Find the greatest common divisor first, then evaluate the signed product before subtracting.",
        steps: [
          "The greatest common divisor is " + tex(`\\gcd(${first},${second})=${divisor}`) + ".",
          "The signed product is " + tex(`${k}(-${r})=${signedProduct}`) + ".",
          "Subtract the signed product: " + tex(`${divisor}-(${signedProduct})=${answerValue}`) + ".",
        ],
      },
      mistakes,
    );
  };

  const buildMastery = (rng: Rng): ProblemDraft => {
    const first = tools.randInt(rng, 4, 12);
    let second = tools.randInt(rng, 4, 12);
    if (second === first) second = second === 12 ? 11 : second + 1;
    const divisor = greatestCommonDivisor(first, second);
    const multiple = leastCommonMultiple(first, second);
    const ratio = multiple / divisor;
    const coefficient = tools.randInt(rng, 2, 4);
    const left = tools.randInt(rng, 3, 7);
    const right = tools.randInt(rng, 9, 13);
    const difference = left - right;
    const squared = difference * difference;
    const answerValue = ratio + coefficient * squared;
    const answer = String(answerValue);

    const choices = tools.makeChoices(
      rng,
      answer,
      uniqueDistractors(answerValue, [
        ratio + coefficient * difference,
        ratio + coefficient * (right - left),
        multiple + divisor + coefficient * squared,
        ratio - coefficient * squared,
        (ratio + coefficient) * squared,
        multiple - divisor + coefficient * squared,
      ]),
    );

    const mistakes: MistakePattern[] = [
      {
        id: "mastery-missing-square",
        answer: String(ratio + coefficient * difference),
        diagnosis: "The grouped difference was not squared before it was multiplied.",
      },
      {
        id: "mastery-sign-only",
        answer: String(ratio + coefficient * (right - left)),
        diagnosis: "Only the sign of the grouped difference was corrected instead of squaring it.",
      },
      {
        id: "mastery-added-measures",
        answer: String(multiple + divisor + coefficient * squared),
        diagnosis: "Addition was used instead of division when combining the divisor and the multiple.",
      },
    ];

    return tools.attachMentor(
      "sentinel-t1-mastery",
      {
        difficulty: 3,
        prompt:
          "Evaluate " +
          tex(`\\frac{\\operatorname{lcm}(${first},${second})}{\\gcd(${first},${second})}+${coefficient}(${left}-${right})^2`) +
          ".",
        answer,
        acceptableAnswers: [answer],
        choices,
        formatConstraint: "evaluated-integer",
        hint: "Find the divisor and the multiple first, square the grouped difference, then combine in order.",
        steps: [
          "Find the divisor and multiple: " +
            tex(`\\gcd(${first},${second})=${divisor}`) +
            " and " +
            tex(`\\operatorname{lcm}(${first},${second})=${multiple}`) +
            ".",
          "Divide the multiple by the divisor: " + tex(`\\frac{${multiple}}{${divisor}}=${ratio}`) + ".",
          "Square the grouped difference: " + tex(`(${left}-${right})^2=${squared}`) + ".",
          "Combine the results: " + tex(`${ratio}+${coefficient}(${squared})=${answerValue}`) + ".",
        ],
      },
      mistakes,
    );
  };

  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 2) return buildCore(rng);
    if (level === 3) return buildMastery(rng);
    return buildWarmup(rng);
  };
}
