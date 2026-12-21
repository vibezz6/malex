import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function pickInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function uniqueDistractors(
  answerValue: number,
  candidates: readonly number[],
): string[] {
  const seen = new Set<number>();
  const result: string[] = [];

  for (const candidate of candidates) {
    if (candidate !== answerValue && !seen.has(candidate)) {
      seen.add(candidate);
      result.push(String(candidate));
      if (result.length === 3) {
        return result;
      }
    }
  }

  let offset = 1;
  while (result.length < 3) {
    const candidate = answerValue + offset;
    offset += 1;
    if (!seen.has(candidate)) {
      seen.add(candidate);
      result.push(String(candidate));
    }
  }

  return result;
}

export function createAbsoluteValueTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel =
      difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const a = pickInt(rng, 3, 14);
      let c = pickInt(rng, 2, 9);
      if (c === a) {
        c = c < 9 ? c + 1 : c - 1;
      }

      const answerNum = 2 * a;
      const answer = String(answerNum);

      const draft = {
        prompt: `Solve ${tex(`|x-${a}|=${c}`)} and find the sum of both solutions.`,
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(
          rng,
          answer,
          uniqueDistractors(answerNum, [a + c, a, a - c, a + c + 1, a - 1]),
        ),
        hint: `The roots are symmetric around the center, so add the root above the center to the root below it in ${tex(`|x-a|=c`)}.`,
        steps: [
          `Write the two cases from ${tex(`|x-${a}|=${c}`)}.`,
          `The roots are ${tex(`x=${a}+${c}`)} and ${tex(`x=${a}-${c}`)}.`,
          `Add them: ${tex(`(${a}+${c})+(${a}-${c})=${answerNum}`)}.`,
        ],
        formatConstraint: "evaluated-integer" as const,
      };

      const mistakes: MistakePattern[] = [
        {
          id: "only-larger-root",
          answer: String(a + c),
          diagnosis:
            "Only the larger symmetric root was returned instead of adding both roots together.",
        },
        {
          id: "center-only",
          answer: String(a),
          diagnosis:
            "The center alone was returned instead of doubling it through the sum of both roots.",
        },
      ];

      return tools.attachMentor("transfer-abs-val-d1", draft, mistakes);
    } else if (level === 2) {
      const h = pickInt(rng, 2, 12);
      let r = pickInt(rng, 3, 9);
      if (r === h) {
        r = r < 9 ? r + 1 : r - 1;
      }
      if (r === 2 * h) {
        r = r < 9 ? r + 1 : r - 1;
      }

      const r1 = h - r;
      const r2 = h + r;
      const answerNum = h;
      const answer = String(answerNum);

      const draft = {
        prompt: `An equation of the form ${tex(`|x-h|=r`)} has the two solutions ${tex(`x=${r1}`)} and ${tex(`x=${r2}`)}. What is the center h?`,
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(
          rng,
          answer,
          uniqueDistractors(answerNum, [r, r1 + r2, r2, r1, 2 * r, h + 1]),
        ),
        hint: `The center is the midpoint between the two roots, so average the given solutions in ${tex(`|x-h|=r`)}.`,
        steps: [
          `The given roots are ${tex(`x=${r1}`)} and ${tex(`x=${r2}`)}.`,
          `Use the midpoint formula ${tex(`(r_1+r_2)/2`)}.`,
          `Average them: ${tex(`(${r1}+${r2})/2=${h}`)}.`,
        ],
        formatConstraint: "evaluated-integer" as const,
      };

      const mistakes: MistakePattern[] = [
        {
          id: "radius-instead-of-center",
          answer: String(r),
          diagnosis:
            "The radius was returned instead of the midpoint between the two roots.",
        },
        {
          id: "full-sum-instead-of-average",
          answer: String(r1 + r2),
          diagnosis:
            "The sum of the two roots was returned without averaging them to locate the midpoint.",
        },
      ];

      return tools.attachMentor("transfer-abs-val-d2", draft, mistakes);
    } else {
      const k = pickInt(rng, 2, 4);
      const r = pickInt(rng, 2, 6);
      const a = pickInt(rng, 3, 10);
      const b = pickInt(rng, 2, 8);
      const d = k * r + b;

      const answerNum = a - r;
      const answer = String(answerNum);

      const draft = {
        prompt: `For the equation ${tex(`${k}|x-${a}|+${b}=${d}`)}, what is the smaller solution?`,
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(
          rng,
          answer,
          uniqueDistractors(answerNum, [
            a + r,
            a - (d - b),
            a + (d - b),
            a,
            a + r + 1,
          ]),
        ),
        hint: `Isolate the absolute value first by undoing addition and multiplication, then split into cases for ${tex(`|x-a|`)}.`,
        steps: [
          `Subtract ${tex(`${b}`)} and divide by ${tex(`${k}`)} to obtain ${tex(`|x-${a}|=${r}`)}.`,
          `Split into ${tex(`x-${a}=${r}`)} or ${tex(`x-${a}=-${r}`)}.`,
          `The smaller root is ${tex(`x=${a}-${r}=${answerNum}`)}.`,
        ],
        formatConstraint: "evaluated-integer" as const,
      };

      const mistakes: MistakePattern[] = [
        {
          id: "larger-root",
          answer: String(a + r),
          diagnosis:
            "The larger root was returned instead of the smaller root on the other side of the center.",
        },
        {
          id: "forgot-division-before-splitting",
          answer: String(a - (d - b)),
          diagnosis:
            "The coefficient division was skipped after isolating the absolute value before splitting into cases.",
        },
      ];

      return tools.attachMentor("transfer-abs-val-d3", draft, mistakes);
    }
  };
}
