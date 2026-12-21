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

function nextDistinct(value: number, forbidden: ReadonlySet<number>, minValue = 1): number {
  let candidate = value;
  if (candidate < minValue) {
    candidate = minValue;
  }
  while (forbidden.has(candidate)) {
    candidate += 1;
  }
  return candidate;
}

export function createWordProblemModelingTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const fee = randInt(rng, 15, 60);
      const rate = randInt(rng, 6, 18);
      const hours = randInt(rng, 3, 12);
      const total = fee + rate * hours;
      const ans = String(hours);

      const forbidden = new Set<number>([hours]);
      const wrongDivide = nextDistinct(Math.round(total / rate), forbidden);
      forbidden.add(wrongDivide);
      const wrongAdd = nextDistinct(Math.round((total + fee) / rate), forbidden);
      forbidden.add(wrongAdd);
      const wrongExtra = nextDistinct(hours + 1, forbidden);

      const draft = {
        prompt: `A studio charges a fixed setup fee of ${fee} dollars and ${rate} dollars for each hour. One booking totaled ${total} dollars. Using ${tex(`${fee} + ${rate}h = ${total}`)}, how many hours ${tex("h")} were booked?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, [String(wrongDivide), String(wrongAdd), String(wrongExtra)]),
        hint: `Remove the fixed fee first, then divide by the hourly rate. In symbols, compute ${tex("(T - F) / r")} where ${tex("T")} is the total.`,
        steps: [
          `The total is ${tex(`${fee} + ${rate}h = ${total}`)}.`,
          `Subtract the setup fee: ${tex(`${rate}h = ${total - fee}`)}.`,
          `Divide by the hourly rate: ${tex(`h = (${total - fee}) / ${rate} = ${hours}`)}.`,
          `So ${tex(`h = ${hours}`)} hours were booked.`,
        ],
        formatConstraint: "evaluated-integer" as const,
      };

      const mistakes: MistakePattern[] = [
        {
          id: "divide-total-by-rate",
          answer: String(wrongDivide),
          diagnosis: "Dividing the whole total by the hourly rate keeps the fixed fee inside the calculation, so the fixed fee must be removed before dividing.",
        },
        {
          id: "add-fee-instead-of-subtract",
          answer: String(wrongAdd),
          diagnosis: "Adding the fixed fee instead of removing it moves the total in the wrong direction before dividing by the rate.",
        },
        {
          id: "extra-hour",
          answer: String(wrongExtra),
          diagnosis: "Counting one extra hour shifts the result away from the value obtained after removing the fee and dividing.",
        },
      ];

      return tools.attachMentor("transfer-word-model-d1", draft, mistakes);
    } else if (level === 2) {
      const smaller = randInt(rng, 8, 25);
      const difference = randInt(rng, 2, 8) * 2;
      const larger = smaller + difference;
      const sum = smaller + larger;
      const ans = String(larger);

      const wrongSmaller = smaller;
      const wrongHalf = sum / 2;
      const wrongExtra = larger + 1;

      const draft = {
        prompt: `Two numbers add to ${tex(String(sum))}. The larger number is ${tex(String(difference))} greater than the smaller number. What is the larger number?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, [String(wrongSmaller), String(wrongHalf), String(wrongExtra)]),
        hint: `Let the smaller number be ${tex("y")}, so the larger number is ${tex("y + d")}. Build the sum equation in ${tex("y")} and solve.`,
        steps: [
          `Let the smaller number be ${tex("y")} and the larger number be ${tex(`y + ${difference}`)}.`,
          `The sum gives ${tex(`y + (y + ${difference}) = ${sum}`)}.`,
          `Simplify to ${tex(`2y + ${difference} = ${sum}`)}, so ${tex(`y = ${smaller}`)}.`,
          `The larger number is ${tex(`${smaller} + ${difference} = ${larger}`)}.`,
        ],
        formatConstraint: "evaluated-integer" as const,
      };

      const mistakes: MistakePattern[] = [
        {
          id: "return-smaller-number",
          answer: String(wrongSmaller),
          diagnosis: "Returning the smaller number ignores the difference, so the larger number must include that extra amount.",
        },
        {
          id: "halve-sum-only",
          answer: String(wrongHalf),
          diagnosis: "Halving the sum alone treats both numbers as equal and misses the difference between them.",
        },
        {
          id: "extra-unit",
          answer: String(wrongExtra),
          diagnosis: "Adding one extra unit shifts the larger number beyond the amount required by the sum and difference.",
        },
      ];

      return tools.attachMentor("transfer-word-model-d2", draft, mistakes);
    } else {
      let multiplier = 2;
      let value = 4;
      let offset = 3;
      let target = 0;
      do {
        multiplier = randInt(rng, 2, 5);
        value = randInt(rng, 4, 12);
        offset = randInt(rng, 3, 11);
        target = multiplier * value - offset;
      } while (target <= 0);

      const ans = String(value);
      let wrongSubtract = Math.round((target - offset) / multiplier);
      if (wrongSubtract <= 0 || wrongSubtract === value) {
        wrongSubtract = value - 1;
      }
      const wrongAddToResult = value + offset;
      const wrongShift = value + 1;

      const draft = {
        prompt: `${offset} less than ${multiplier} times a number ${tex("x")} equals ${tex(String(target))}. The correct translation is ${tex(`${multiplier}x - ${offset} = ${target}`)}, not the reversed order. Find ${tex("x")}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, [String(wrongSubtract), String(wrongAddToResult), String(wrongShift)]),
        hint: `Undo the subtraction first by adding the offset to both sides, then divide by the multiplier. The offset is subtracted from the product, so it must be added back when solving. Check ${tex(`${multiplier}x = ${target + offset}`)}.`,
        steps: [
          `The translation is ${tex(`${multiplier}x - ${offset} = ${target}`)}.`,
          `Add ${tex(String(offset))} to both sides: ${tex(`${multiplier}x = ${target + offset}`)}.`,
          `Divide by ${tex(String(multiplier))}: ${tex(`x = ${(target + offset) / multiplier}`)}.`,
          `So ${tex(`x = ${value}`)} fits the statement.`,
        ],
        formatConstraint: "evaluated-integer" as const,
      };

      const mistakes: MistakePattern[] = [
        {
          id: "subtract-offset-instead-of-adding",
          answer: String(wrongSubtract),
          diagnosis: "Subtracting the offset instead of adding it back reverses the undoing step for the subtraction in the original statement.",
        },
        {
          id: "add-offset-to-result",
          answer: String(wrongAddToResult),
          diagnosis: "Adding the offset to the solved value repeats the offset instead of undoing the subtraction.",
        },
        {
          id: "shift-by-one",
          answer: String(wrongShift),
          diagnosis: "Shifting the result by one unit breaks the check when the value is substituted back into the original equation.",
        },
      ];

      return tools.attachMentor("transfer-word-model-d3", draft, mistakes);
    }
  };
}
