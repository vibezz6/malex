import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function distinctDistractors(answer: number, candidates: readonly number[]): string[] {
  const seen = new Set<string>([String(answer)]);
  const result: string[] = [];
  for (const candidate of candidates) {
    const text = String(candidate);
    if (!seen.has(text)) {
      seen.add(text);
      result.push(text);
    }
    if (result.length === 3) {
      break;
    }
  }
  let offset = 1;
  while (result.length < 3) {
    const text = String(answer + offset);
    offset += 1;
    if (!seen.has(text)) {
      seen.add(text);
      result.push(text);
    }
  }
  return result;
}

export function createComplexNumbersTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const a = randInt(rng, 2, 8);
      let b = randInt(rng, 2, 8);
      while (b === a) {
        b = randInt(rng, 2, 8);
      }
      const answerValue = a * a + b * b;
      const answer = String(answerValue);
      const distractors = distinctDistractors(answerValue, [
        a * a - b * b,
        2 * a,
        2 * a * b,
        answerValue + 1,
      ]);
      const choices = tools.makeChoices(rng, answer, distractors);
      const prompt = `Evaluate ${tex(`(${a}+${b}i)(${a}-${b}i)`)} . The two factors are conjugates, so find the exact integer result.`;
      const hint = `The conjugate product simplifies using ${tex("i^2=-1")} and the middle terms cancel.`;
      const steps = [
        `Expand ${tex(`(${a}+${b}i)(${a}-${b}i)`)} and group the real and imaginary parts.`,
        `The middle terms ${tex(`${a * b}i`)} and ${tex(`-${a * b}i`)} cancel.`,
        `The last term is ${tex(`-${b * b}i^2`)} , and using ${tex("i^2=-1")} turns it into ${tex(`+${b * b}`)}.`,
        `Add ${tex(`${a * a}`)} and ${tex(`${b * b}`)} to obtain ${tex(`${answerValue}`)}.`,
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "transfer-complex-d1-difference-of-squares",
          answer: String(a * a - b * b),
          diagnosis: `Subtracting the squares forgets that the square of ${tex("i")} is negative, so the second square should be added.`,
        },
        {
          id: "transfer-complex-d1-doubling-first-part",
          answer: String(2 * a),
          diagnosis: `Doubling only the first part ignores the product of the imaginary parts and the square of ${tex("i")}.`,
        },
      ];
      const draft = {
        patternId: "transfer-complex-numbers-d1",
        prompt,
        answer,
        acceptableAnswers: [answer],
        choices,
        hint,
        steps,
        formatConstraint: "evaluated-integer" as const,
      };
      return tools.attachMentor("transfer-complex-numbers-d1", draft, mistakes);
    } else if (level === 2) {
      const a = randInt(rng, 2, 7);
      let b = randInt(rng, 2, 7);
      while (b === a) {
        b = randInt(rng, 2, 7);
      }
      const c = randInt(rng, 2, 7);
      let d = randInt(rng, 2, 7);
      while (d === c) {
        d = randInt(rng, 2, 7);
      }
      while (a * d + b * c === a * c - b * d) {
        d = randInt(rng, 2, 7);
        while (d === c) {
          d = randInt(rng, 2, 7);
        }
      }
      const answerValue = a * c - b * d;
      const answer = String(answerValue);
      const distractors = distinctDistractors(answerValue, [
        a * c + b * d,
        a * d + b * c,
        a * c,
        b * d,
        a * d - b * c,
      ]);
      const choices = tools.makeChoices(rng, answer, distractors);
      const prompt = `Find the real part of ${tex(`(${a}+${b}i)(${c}+${d}i)`)} . Give the exact integer value.`;
      const hint = `Expand the product and use ${tex("i^2=-1")} for the term containing the square of ${tex("i")}. Keep only the terms without ${tex("i")}.`;
      const steps = [
        `Expand ${tex(`(${a}+${b}i)(${c}+${d}i)`)} and separate the real and imaginary parts.`,
        `The first real term is ${tex(`${a * c}`)} .`,
        `The product of the imaginary parts gives ${tex(`${b * d}i^2`)} , which becomes ${tex(`-${b * d}`)} after using ${tex("i^2=-1")} .`,
        `The imaginary terms combine into ${tex(`${a * d + b * c}i`)} , so they do not belong in the real part.`,
        `Subtract to obtain the real part ${tex(`${a * c}-${b * d}=${answerValue}`)}.`,
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "transfer-complex-d2-add-imaginary-product",
          answer: String(a * c + b * d),
          diagnosis: `Adding the products of the imaginary parts forgets that the square of ${tex("i")} is negative, so that product should be subtracted.`,
        },
        {
          id: "transfer-complex-d2-imaginary-part",
          answer: String(a * d + b * c),
          diagnosis: `Taking the coefficient of ${tex("i")} gives the imaginary part rather than the real part of the product.`,
        },
      ];
      const draft = {
        patternId: "transfer-complex-numbers-d2",
        prompt,
        answer,
        acceptableAnswers: [answer],
        choices,
        hint,
        steps,
        formatConstraint: "evaluated-integer" as const,
      };
      return tools.attachMentor("transfer-complex-numbers-d2", draft, mistakes);
    } else {
      const a = randInt(rng, 2, 9);
      let b = randInt(rng, 2, 9);
      while (b === a) {
        b = randInt(rng, 2, 9);
      }
      const k = randInt(rng, 2, 7);
      const m = randInt(rng, 2, 7);
      const firstExponent = 4 * k + 2;
      const secondExponent = 4 * m;
      const answerValue = -a + b;
      const answer = String(answerValue);
      const distractors = distinctDistractors(answerValue, [
        a + b,
        a - b,
        -a - b,
        2 * b - a,
        2 * a - b,
      ]);
      const choices = tools.makeChoices(rng, answer, distractors);
      const prompt = `A student evaluated ${tex(`${a}i^{${firstExponent}}+${b}i^{${secondExponent}}`)} as ${tex(`${a}+${b}`)} by treating every even power of ${tex("i")} as positive. Find the true exact integer value of the original expression.`;
      const hint = `Powers of ${tex("i")} repeat in a cycle of length four. A power leaving remainder two gives ${tex("-1")}, and a power that is a multiple of four gives ${tex("1")}.`;
      const steps = [
        `The exponent ${tex(`${firstExponent}`)} leaves remainder two when divided by four, so ${tex(`i^{${firstExponent}}`)} equals ${tex("-1")}.`,
        `The exponent ${tex(`${secondExponent}`)} is a multiple of four, so ${tex(`i^{${secondExponent}}`)} equals ${tex("1")}.`,
        `The expression becomes ${tex(`-${a}+${b}`)} .`,
        `Combine the terms to obtain ${tex(`${answerValue}`)}.`,
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "transfer-complex-d3-even-power-positive",
          answer: String(a + b),
          diagnosis: `Treating every even power of ${tex("i")} as positive misses that a power leaving remainder two gives a negative result.`,
        },
        {
          id: "transfer-complex-d3-wrong-sign-term",
          answer: String(a - b),
          diagnosis: `Changing the sign on the wrong term reverses the effect of the power of ${tex("i")} that should become negative.`,
        },
      ];
      const draft = {
        patternId: "transfer-complex-numbers-d3",
        prompt,
        answer,
        acceptableAnswers: [answer],
        choices,
        hint,
        steps,
        formatConstraint: "evaluated-integer" as const,
      };
      return tools.attachMentor("transfer-complex-numbers-d3", draft, mistakes);
    }
  };
}
