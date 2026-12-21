import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intPow(base: number, exponent: number): number {
  let result = 1;
  for (let index = 0; index < exponent; index += 1) {
    result *= base;
  }
  return result;
}

function evaluatePoly(coeffs: readonly number[], value: number): number {
  let result = 0;
  for (const coeff of coeffs) {
    result = result * value + coeff;
  }
  return result;
}

function formatTerm(absCoeff: number, power: number, variable: string): string {
  if (power === 0) return String(absCoeff);
  if (power === 1) return absCoeff === 1 ? variable : `${absCoeff}${variable}`;
  return absCoeff === 1 ? `${variable}^${power}` : `${absCoeff}${variable}^${power}`;
}

function polyTex(coeffs: readonly number[], variable: string): string {
  const parts: string[] = [];
  coeffs.forEach((coeff, index) => {
    if (coeff === 0) return;
    const power = coeffs.length - 1 - index;
    const term = formatTerm(Math.abs(coeff), power, variable);
    if (parts.length === 0) {
      parts.push(coeff < 0 ? `-${term}` : term);
    } else {
      parts.push(coeff < 0 ? ` - ${term}` : ` + ${term}`);
    }
  });
  return parts.length === 0 ? "0" : parts.join("");
}

function buildChoices(
  tools: CalcExpansionTools,
  rng: Rng,
  answer: number,
  candidates: readonly number[],
): string[] {
  const distractors: number[] = [];
  const push = (value: number): void => {
    if (Number.isInteger(value) && value !== answer && !distractors.includes(value)) {
      distractors.push(value);
    }
  };
  for (const candidate of candidates) {
    push(candidate);
    if (distractors.length === 3) break;
  }
  let offset = 1;
  while (distractors.length < 3) {
    push(answer + offset);
    if (distractors.length < 3) push(answer - offset);
    offset += 1;
  }
  return tools.makeChoices(rng, String(answer), distractors.slice(0, 3).map(String));
}

export function createTier7FunctionsSentinelGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const b = tools.pick(rng, [2, 3, 4, 5] as const);
      const k = tools.randInt(rng, 2, 4);
      const powValue = intPow(b, k);
      const p = tools.pick(rng, [-3, -2, -1, 1, 2, 3, 4] as const);
      const q = tools.randInt(rng, 4, 12);
      const answerNum = evaluatePoly([1, p, q], k);
      const answer = String(answerNum);

      const signFlipMiddle = evaluatePoly([1, -p, q], k);
      const droppedSquare = k + p * k + q;
      const usedArgInsteadOfLog = powValue + p * k + q;

      const mistakes: MistakePattern[] = [
        {
          id: "t7-sign-flip-middle-term",
          answer: String(signFlipMiddle),
          diagnosis: "Flipped the sign of the linear term when substituting the logarithmic value.",
        },
        {
          id: "t7-dropped-square",
          answer: String(droppedSquare),
          diagnosis: "Substituted into the quadratic without squaring the leading term.",
        },
        {
          id: "t7-used-log-argument",
          answer: String(usedArgInsteadOfLog),
          diagnosis: "Used the argument inside the logarithm instead of evaluating the exponent first.",
        },
      ];

      const pTex = polyTex([1, p, q], "k");
      return tools.attachMentor(
        "sentinel-t7-warmup",
        {
          difficulty: 1,
          prompt:
            "Let " +
            tex(`k = \\log_{${b}}(${powValue})`) +
            ". Evaluate " +
            tex(`P(k) = ${pTex}`) +
            ".",
          hint:
            "Evaluate " +
            tex(`\\log_{${b}}(${powValue})`) +
            " first, then substitute that integer into " +
            tex(`P(k) = ${pTex}`) +
            ".",
          steps: [
            "Evaluate the logarithm: " + tex(`\\log_{${b}}(${powValue}) = ${k}`) + ".",
            "Substitute " + tex(`k = ${k}`) + " into " + tex(`P(k) = ${pTex}`) + ".",
            "Combine the terms to obtain " + tex(`P(${k}) = ${answerNum}`) + ".",
          ],
          answer,
          acceptableAnswers: [answer],
          choices: buildChoices(tools, rng, answerNum, [
            signFlipMiddle,
            droppedSquare,
            usedArgInsteadOfLog,
            answerNum + k,
            answerNum - k,
          ]),
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const b = tools.pick(rng, [2, 3] as const);
      const h = tools.randInt(rng, 1, 2);
      const m = tools.randInt(rng, 2, 4);
      const r = h + m;
      const coeffs: readonly number[] = [
        tools.randInt(rng, 1, 3),
        tools.randInt(rng, 1, 4),
        tools.randInt(rng, -3, 3),
        tools.randInt(rng, 2, 6),
      ];
      const answerNum = evaluatePoly(coeffs, r);
      const answer = String(answerNum);

      const usedM = evaluatePoly(coeffs, m);
      const subtractedShift = evaluatePoly(coeffs, Math.max(1, m - h));
      const usedH = evaluatePoly(coeffs, h);

      const mistakes: MistakePattern[] = [
        {
          id: "t7-forgot-exponent-shift",
          answer: String(usedM),
          diagnosis:
            "Matched the bases but used the right-hand exponent directly without accounting for the horizontal shift.",
        },
        {
          id: "t7-reversed-exponent-shift",
          answer: String(subtractedShift),
          diagnosis:
            "Subtracted the shift instead of adding it when isolating the variable in the exponent equation.",
        },
        {
          id: "t7-evaluated-at-shift",
          answer: String(usedH),
          diagnosis: "Evaluated the polynomial at the shift constant instead of at the solved value.",
        },
      ];

      const pTex = polyTex(coeffs, "x");
      return tools.attachMentor(
        "sentinel-t7-core",
        {
          difficulty: 2,
          prompt:
            "Solve " +
            tex(`${b}^{x-${h}} = ${b}^{${m}}`) +
            " for " +
            tex("x") +
            ", then find the remainder when " +
            tex(`P(x) = ${pTex}`) +
            " is divided by " +
            tex(`x - ${r}`) +
            ".",
          hint: "Equate exponents to find the root first, then apply the Remainder Theorem by evaluating the polynomial at that value.",
          steps: [
            "Match bases and equate exponents: " + tex(`x - ${h} = ${m}`) + ", so " + tex(`x = ${r}`) + ".",
            "By the Remainder Theorem, the remainder is " + tex(`P(${r})`) + ".",
            "Evaluate " + tex(`P(${r}) = ${answerNum}`) + ".",
          ],
          answer,
          acceptableAnswers: [answer],
          choices: buildChoices(tools, rng, answerNum, [
            usedM,
            subtractedShift,
            usedH,
            answerNum + r,
            answerNum - r,
          ]),
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const pair = tools.pick(rng, [
      [1, 2],
      [1, 4],
      [2, 4],
      [1, 8],
      [2, 8],
      [4, 8],
      [2, 16],
      [4, 16],
    ] as const);
    const u1 = pair[0];
    const u2 = pair[1];
    const sumCoeff = u1 + u2;
    const prodCoeff = u1 * u2;
    const x1 = Math.round(Math.log2(u1));
    const x2 = Math.round(Math.log2(u2));
    const answerNum = x1 + x2;
    const answer = String(answerNum);

    const mistakes: MistakePattern[] = [
      {
        id: "t7-summed-u-not-x",
        answer: String(sumCoeff),
        diagnosis:
          "Added the intermediate substitution roots directly without converting back to the original exponent variable.",
      },
      {
        id: "t7-multiplied-roots",
        answer: String(x1 * x2),
        diagnosis: "Multiplied the exponent solutions instead of adding them.",
      },
      {
        id: "t7-single-root-only",
        answer: String(x2),
        diagnosis: "Reported only one solution instead of summing all real solutions.",
      },
    ];

    return tools.attachMentor(
      "sentinel-t7-mastery",
      {
        difficulty: 3,
        prompt:
          "Solve " +
          tex(`2^{2x} - ${sumCoeff} \\cdot 2^x + ${prodCoeff} = 0`) +
          " for all real values of " +
          tex("x") +
          ", and enter the sum of all solutions.",
        hint:
          "Substitute " +
          tex("u = 2^x") +
          " to factor the quadratic, then convert each positive value of " +
          tex("u") +
          " back to " +
          tex("x") +
          ".",
        steps: [
          "Let " + tex("u = 2^x") + " to rewrite as " + tex(`u^2 - ${sumCoeff}u + ${prodCoeff} = 0`) + ".",
          "Factor: " + tex(`(u - ${u1})(u - ${u2}) = 0`) + ", giving " + tex(`u = ${u1}`) + " or " + tex(`u = ${u2}`) + ".",
          "Convert back: " + tex(`2^x = ${u1} \\Rightarrow x = ${x1}`) + " and " + tex(`2^x = ${u2} \\Rightarrow x = ${x2}`) + ".",
          "Sum the solutions: " + tex(`${x1} + ${x2} = ${answerNum}`) + ".",
        ],
        answer,
        acceptableAnswers: [answer],
        choices: buildChoices(tools, rng, answerNum, [
          sumCoeff,
          x1 * x2,
          x2,
          x1,
          answerNum + 1,
          answerNum - 1,
        ]),
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
