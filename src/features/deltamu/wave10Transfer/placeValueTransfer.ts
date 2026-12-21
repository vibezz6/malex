import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createPlaceValueTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  function pickInt(rng: Rng, min: number, max: number): number {
    const values: number[] = [];
    for (let value = min; value <= max; value += 1) {
      values.push(value);
    }
    return tools.pick(rng, values);
  }

  function pickIntExcluding(
    rng: Rng,
    min: number,
    max: number,
    excluded: readonly number[],
  ): number {
    const values: number[] = [];
    for (let value = min; value <= max; value += 1) {
      if (!excluded.includes(value)) {
        values.push(value);
      }
    }
    return tools.pick(rng, values);
  }

  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "transfer-place-value-d1";
      const a = pickInt(rng, 1, 9);
      const d = pickInt(rng, 1, 9);
      const b = pickIntExcluding(rng, 0, 9, [d]);
      const c = pickInt(rng, 0, 9);
      const n = a * 1000 + d * 100 + b * 10 + c;
      const known = a * 1000 + b * 10 + c;
      const remainder = n - known;
      const ans = String(d);

      const candidates: number[] = [d * 100, b, a, d + 1, d - 1, 0, 9];
      const seen = new Set<number>([d]);
      const distractors: string[] = [];
      for (const candidate of candidates) {
        if (seen.has(candidate)) {
          continue;
        }
        seen.add(candidate);
        distractors.push(String(candidate));
        if (distractors.length === 3) {
          break;
        }
      }

      const draft: ProblemDraft = {
        patternId,
        prompt: `The expanded form is ${tex(`${a}\\times1000+d\\times100+${b}\\times10+${c}`)}, and the total is ${tex(`${n}`)}. Find the digit ${tex("d")}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Add the thousands, tens, and ones parts, subtract them from the total, and then divide by the hundreds place value.",
        steps: [
          `The known parts add to ${tex(`${a}\\times1000+${b}\\times10+${c}=${known}`)}.`,
          `Subtract the known parts from the total: ${tex(`${n}-${known}=${remainder}`)}.`,
          `The hundreds part is ${tex(`${d}\\times100=${remainder}`)}, so ${tex("d")} equals ${tex(`${d}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes: MistakePattern[] = [
        {
          id: "place-value-digit-vs-place-value",
          answer: String(d * 100),
          diagnosis: "This gives the place value of the digit instead of the digit itself.",
        },
        {
          id: "place-value-tens-digit-confusion",
          answer: String(b),
          diagnosis: "This copies the tens digit instead of solving for the hundreds digit.",
        },
      ];

      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "transfer-place-value-d2";
      const h = pickInt(rng, 2, 9);
      const u = pickInt(rng, 0, h - 1);
      const t = pickInt(rng, 0, 9);
      const original = h * 100 + t * 10 + u;
      const swapped = u * 100 + t * 10 + h;
      const gap = h - u;
      const diff = 99 * gap;
      const ans = String(diff);
      const distractors: string[] = [String(gap), String(100 * gap), String(90 * gap)];

      const draft: ProblemDraft = {
        patternId,
        prompt: `A three-digit number has hundreds digit ${tex(`${h}`)}, tens digit ${tex(`${t}`)}, and ones digit ${tex(`${u}`)}. The number is ${tex(`${h}${t}${u}`)}. If the hundreds and ones digits are swapped, by how much does the number decrease?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Find the original and swapped numbers, then subtract. Remember that both end places change.",
        steps: [
          `The original number is ${tex(`${h}\\times100+${t}\\times10+${u}=${original}`)}.`,
          `After swapping the end digits, the number is ${tex(`${u}\\times100+${t}\\times10+${h}=${swapped}`)}.`,
          `The decrease is ${tex(`${original}-${swapped}=${diff}`)}.`,
          `Equivalently, the decrease is ${tex(`99\\times(${h}-${u})=${diff}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes: MistakePattern[] = [
        {
          id: "place-value-digits-only",
          answer: String(gap),
          diagnosis: "This subtracts the digits only and ignores their place values.",
        },
        {
          id: "place-value-hundreds-only",
          answer: String(100 * gap),
          diagnosis:
            "This counts only the hundreds change and forgets that the ones place moves in the opposite direction.",
        },
        {
          id: "place-value-tens-based",
          answer: String(90 * gap),
          diagnosis:
            "This treats the change as a tens based difference instead of combining the hundreds and ones changes.",
        },
      ];

      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const patternId = "transfer-place-value-d3";
      const d = pickInt(rng, 2, 9);
      const thousandsValue = d * 1000;
      const tensValue = d * 10;
      const diff = thousandsValue - tensValue;
      const ans = String(diff);
      const distractors: string[] = [String(900 * d), String(90 * d), String(thousandsValue)];

      const draft: ProblemDraft = {
        patternId,
        prompt: `A student claimed that the digit ${tex(`${d}`)} in the thousands place is worth ${tex("10")} times as much as the same digit in the tens place. Find the exact difference between the value of ${tex(`${d}`)} in the thousands place and its value in the tens place.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Write each place value as the digit times a power of ten, then subtract.",
        steps: [
          `In the thousands place, the digit is worth ${tex(`${d}\\times1000=${thousandsValue}`)}.`,
          `In the tens place, the digit is worth ${tex(`${d}\\times10=${tensValue}`)}.`,
          `Subtract: ${tex(`${thousandsValue}-${tensValue}=${diff}`)}.`,
          `So the difference is ${tex(`${diff}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes: MistakePattern[] = [
        {
          id: "place-value-hundreds-subtraction",
          answer: String(900 * d),
          diagnosis: "This subtracts the hundreds value instead of the tens value.",
        },
        {
          id: "place-value-tens-based-difference",
          answer: String(90 * d),
          diagnosis:
            "This uses a tens based difference instead of the full gap between thousands and tens.",
        },
        {
          id: "place-value-thousands-only",
          answer: String(thousandsValue),
          diagnosis: "This gives only the thousands value and forgets to subtract the tens value.",
        },
      ];

      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
