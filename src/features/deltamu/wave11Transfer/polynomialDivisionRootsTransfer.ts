import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intValue(rng: Rng, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function signedConstant(value: number): string {
  if (value >= 0) {
    return `+${value}`;
  }
  return `-${Math.abs(value)}`;
}

export function createPolynomialDivisionRootsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      let a = 1;
      let b = 1;
      let c = 1;
      let d = 1;
      let r = 1;
      let ans = 0;
      let negValue = 0;
      for (let attempt = 0; attempt < 40; attempt++) {
        a = intValue(rng, 1, 3);
        b = intValue(rng, 1, 4);
        c = intValue(rng, 1, 4);
        d = intValue(rng, 1, 5);
        r = intValue(rng, 1, 3);
        ans = a * r ** 3 + b * r ** 2 + c * r + d;
        negValue = -a * r ** 3 + b * r ** 2 - c * r + d;
        if (negValue !== d && negValue !== ans) {
          break;
        }
      }

      const answer = String(ans);
      const polyMath = `P(x)=${a}x^3+${b}x^2+${c}x+${d}`;
      const distractors = [String(negValue), String(d), String(ans + 1)];
      const choices = tools.makeChoices(rng, answer, distractors);

      const draft: ProblemDraft = {
        prompt: `Find the remainder when ${tex(polyMath)} is divided by ${tex(`x-${r}`)}.`,
        answer,
        acceptableAnswers: [answer],
        choices,
        hint: `Use the remainder theorem: dividing by ${tex(`x-${r}`)} leaves the value ${tex("P(r)")}.`,
        steps: [
          `Substitute ${tex(`x=${r}`)} into ${tex(polyMath)}.`,
          `This gives ${tex(`P(${r})=${ans}`)}.`,
          `The remainder is ${tex(String(ans))}.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes: MistakePattern[] = [
        {
          id: "d1-wrong-sign-root",
          answer: String(negValue),
          diagnosis: `Evaluating at ${tex("P(-r)")} instead of ${tex("P(r)")} flips the signs of the odd-power terms.`,
        },
        {
          id: "d1-constant-term",
          answer: String(d),
          diagnosis: `Returning ${tex("d")} instead of evaluating the whole polynomial at the root ignores the other terms.`,
        },
      ];

      return tools.attachMentor("transfer-poly-div-d1", draft, mistakes);
    } else if (level === 2) {
      let r = 2;
      let k = 1;
      let c = 0;
      for (let attempt = 0; attempt < 40; attempt++) {
        r = intValue(rng, 2, 6);
        const sign = tools.pick(rng, [-1, 1] as const);
        k = sign * intValue(rng, 1, 9);
        c = -(r ** 2 + k * r);
        if (c !== 0) {
          break;
        }
      }

      const answer = String(k);
      const polyMath = `P(x)=x^2+kx${signedConstant(c)}`;
      const distractors = [String(-k), String(k + 1), String(k - 1)];
      const choices = tools.makeChoices(rng, answer, distractors);

      const draft: ProblemDraft = {
        prompt: `Find the nonzero integer ${tex("k")} so that ${tex(`x-${r}`)} is an exact factor of ${tex(polyMath)}.`,
        answer,
        acceptableAnswers: [answer],
        choices,
        hint: `Use the factor theorem and set ${tex("P(r)=0")}, then solve for ${tex("k")}.`,
        steps: [
          `The factor theorem requires ${tex("P(r)=0")} when ${tex(`x-${r}`)} is a factor.`,
          `Substitute ${tex(`x=${r}`)} into ${tex(polyMath)}.`,
          `Solve for ${tex("k")} by isolating it and dividing by the root.`,
          `The required value is ${tex(`k=${k}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes: MistakePattern[] = [
        {
          id: "d2-wrong-sign-root",
          answer: String(-k),
          diagnosis: `Evaluating at ${tex("P(-r)")} instead of ${tex("P(r)")} flips the sign of the middle term.`,
        },
        {
          id: "d2-forgot-divide",
          answer: String(k * r),
          diagnosis: `Forgetting to divide by the root after isolating ${tex("k")} leaves the root still multiplied into the result.`,
        },
      ];

      return tools.attachMentor("transfer-poly-div-d2", draft, mistakes);
    } else {
      let a = 1;
      let b = 2;
      let c = 1;
      let r = 2;
      let ans = 0;
      let wrongValue = 0;
      for (let attempt = 0; attempt < 40; attempt++) {
        a = intValue(rng, 1, 3);
        b = intValue(rng, 2, 7);
        c = intValue(rng, 1, 9);
        r = intValue(rng, 2, 4);
        ans = a * r ** 2 - b * r + c;
        wrongValue = a * r ** 2 + b * r + c;
        if (a * r !== b && ans !== wrongValue) {
          break;
        }
      }

      const answer = String(ans);
      const polyMath = `P(x)=${a}x^2+${b}x+${c}`;
      const distractors = [String(wrongValue), String(ans + 1), String(ans - 1)];
      const choices = tools.makeChoices(rng, answer, distractors);

      const draft: ProblemDraft = {
        prompt: `A student divided ${tex(polyMath)} by ${tex(`x+${r}`)} but evaluated ${tex("P(r)")} instead of ${tex("P(-r)")}. Find the true remainder.`,
        answer,
        acceptableAnswers: [answer],
        choices,
        hint: `For a divisor with a plus sign, the remainder theorem uses ${tex("P(-r)")} rather than ${tex("P(r)")}.`,
        steps: [
          `The divisor ${tex(`x+${r}`)} corresponds to ${tex(`x=${-r}`)}.`,
          `Evaluate ${tex(polyMath)} at that value.`,
          `This gives ${tex(`P(-${r})=${ans}`)}.`,
          `The true remainder is ${tex(String(ans))}.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes: MistakePattern[] = [
        {
          id: "d3-wrong-sign-evaluation",
          answer: String(wrongValue),
          diagnosis: `Evaluating at ${tex("P(r)")} instead of ${tex("P(-r)")} uses the wrong sign for a divisor with a plus sign.`,
        },
        {
          id: "d3-constant-term",
          answer: String(c),
          diagnosis: `Returning ${tex("c")} instead of evaluating the polynomial at the divisor root ignores the other terms.`,
        },
      ];

      return tools.attachMentor("transfer-poly-div-d3", draft, mistakes);
    }
  };
}
