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

export function createMultiDigitOpsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const d = randInt(rng, 4, 12);
      const q = randInt(rng, 5, 18);
      const r = randInt(rng, 1, d - 1);
      const dividend = d * q + r;
      const ans = String(dividend);

      const mistakes: MistakePattern[] = [
        {
          id: "subtract-remainder",
          answer: String(d * q - r),
          diagnosis:
            "Subtracting the remainder instead of adding it reverses the step that rebuilds the dividend.",
        },
        {
          id: "combine-quotient-and-remainder",
          answer: String(d * (q + r)),
          diagnosis:
            "Adding the quotient and remainder before multiplying treats the remainder as part of the quotient.",
        },
      ];

      const draft: ProblemDraft = {
        patternId: "transfer-multi-digit-d1",
        prompt: `A number divided by ${tex(`${d}`)} gives quotient ${tex(`${q}`)} and remainder ${tex(`${r}`)}. What is the original number?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, [String(d * q - r), String(d * (q + r)), String(d * q)]),
        hint: `Start with ${tex(`${d}\\times${q}`)} and then restore the leftover part.`,
        steps: [
          `Rebuild the dividend from the quotient and remainder: ${tex(`N=${d}\\times${q}+${r}`)}.`,
          `Multiply first: ${tex(`${d}\\times${q}=${d * q}`)}.`,
          `Add the remainder: ${tex(`${d * q}+${r}=${dividend}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      return tools.attachMentor("transfer-multi-digit-d1", draft, mistakes);
    } else if (level === 2) {
      const a = randInt(rng, 4, 11);
      const offset = randInt(rng, 3, 8);
      const b = a + offset;
      const k = randInt(rng, 2, 6);
      const product = a * b;
      const answerValue = product + a * k;
      const ans = String(answerValue);

      const mistakes: MistakePattern[] = [
        {
          id: "add-increase-only",
          answer: String(product + k),
          diagnosis:
            "Adding only the increase instead of the full correction understates the distributive step.",
        },
        {
          id: "wrong-factor-correction",
          answer: String(product + b * k),
          diagnosis:
            "Multiplying the increase by the second factor uses the wrong factor for the correction term.",
        },
      ];

      const draft: ProblemDraft = {
        patternId: "transfer-multi-digit-d2",
        prompt: `You know ${tex(`${a}\\times${b}=${product}`)}. Without redoing the full multiplication, find ${tex(`${a}\\times(${b}+${k})`)}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, [String(product + k), String(product + b * k), String(product)]),
        hint: `Distribute and add only the new correction to the product you already know.`,
        steps: [
          `Distribute the first factor: ${tex(`${a}\\times(${b}+${k})=${a}\\times${b}+${a}\\times${k}`)}.`,
          `Use the known product and the correction: ${tex(`${a}\\times${b}=${product}`)} and ${tex(`${a}\\times${k}=${a * k}`)}.`,
          `Add the correction to the known product: ${tex(`${product}+${a * k}=${answerValue}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      return tools.attachMentor("transfer-multi-digit-d2", draft, mistakes);
    } else {
      const h = randInt(rng, 2, 6);
      const t2 = randInt(rng, 1, 5);
      const t = t2 + randInt(rng, 1, 3);
      const u1 = randInt(rng, 0, 5);
      const diffOnes = randInt(rng, 1, 4);
      const u2 = u1 + diffOnes;
      const aValue = 100 * h + 10 * t + u1;
      const bValue = 10 * t2 + u2;
      const diff = aValue - bValue;
      const ans = String(diff);
      const noBorrow = 100 * h + 10 * (t - t2) + (u2 - u1);
      const borrowWithoutReducing = diff + 10;
      const extra = noBorrow - 10;

      const mistakes: MistakePattern[] = [
        {
          id: "no-borrow-ones",
          answer: String(noBorrow),
          diagnosis:
            "Subtracting the larger ones digit from the smaller one without borrowing reverses the ones column.",
        },
        {
          id: "borrow-without-reducing-tens",
          answer: String(borrowWithoutReducing),
          diagnosis:
            "Borrowing into the ones column without reducing the tens digit overstates the result.",
        },
      ];

      const draft: ProblemDraft = {
        patternId: "transfer-multi-digit-d3",
        prompt: `A student computing ${tex(`${aValue}-${bValue}`)} subtracted the larger ones digit from the smaller one without borrowing. Find the true exact difference.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, [String(noBorrow), String(borrowWithoutReducing), String(extra)]),
        hint: `Borrow a ten for the ones column and remember to reduce the tens digit before subtracting.`,
        steps: [
          `The ones column needs a borrow because ${tex(`${u1}<${u2}`)}.`,
          `Borrow one ten, giving a ones difference of ${tex(`${10 + u1}-${u2}=${10 + u1 - u2}`)}.`,
          `After borrowing, the tens difference is ${tex(`${t - 1}-${t2}=${t - 1 - t2}`)}.`,
          `Combine the hundreds, tens, and ones: ${tex(`${100 * h}+${10 * (t - 1 - t2)}+${10 + u1 - u2}=${diff}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      return tools.attachMentor("transfer-multi-digit-d3", draft, mistakes);
    }
  };
}
