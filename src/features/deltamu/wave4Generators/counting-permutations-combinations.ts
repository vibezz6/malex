import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function factorial(value: number): number {
  let result = 1;
  for (let factor = 2; factor <= value; factor += 1) {
    result *= factor;
  }
  return result;
}

function permutationCount(total: number, chosen: number): number {
  if (chosen < 0 || chosen > total) {
    return 0;
  }
  return factorial(total) / factorial(total - chosen);
}

function combinationCount(total: number, chosen: number): number {
  if (chosen < 0 || chosen > total) {
    return 0;
  }
  return Math.round(factorial(total) / (factorial(chosen) * factorial(total - chosen)));
}

function distinctNumericDistractors(answer: number, candidates: number[]): string[] {
  const used = new Set<string>([String(answer)]);
  const out: string[] = [];
  for (const candidate of candidates) {
    if (!Number.isFinite(candidate)) continue;
    const text = String(Math.round(candidate));
    if (used.has(text)) continue;
    used.add(text);
    out.push(text);
    if (out.length >= 5) break;
  }
  return out;
}

function distinctStringCandidates(answer: string, candidates: string[]): string[] {
  const used = new Set<string>([answer]);
  const out: string[] = [];
  for (const candidate of candidates) {
    if (used.has(candidate)) continue;
    used.add(candidate);
    out.push(candidate);
    if (out.length >= 5) break;
  }
  return out;
}

function uniqueMistakes(mistakes: MistakePattern[], correctAnswer: string): MistakePattern[] {
  const seen = new Set<string>([correctAnswer]);
  const out: MistakePattern[] = [];
  for (const mistake of mistakes) {
    if (seen.has(mistake.answer)) continue;
    seen.add(mistake.answer);
    out.push(mistake);
  }
  return out;
}

export function createCountingPermutationsCombinationsGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel, patternId?: string) => ProblemDraft {
  const { randInt, makeChoices, attachMentor, formatFrac } = tools;

  function warmup(rng: Rng): ProblemDraft {
    const a = randInt(rng, 4, 7);
    let b = randInt(rng, 2, a - 1);
    if (2 * b === a) {
      b += 1;
    }
    const ans = permutationCount(a, b);
    const answer = String(ans);
    const mistakes: MistakePattern[] = uniqueMistakes(
      [
        {
          id: "perm-divides-by-chosen-factorial",
          answer: String(factorial(a) / factorial(b)),
          diagnosis: "Divided by the rearrangements of the chosen items, which treats order as irrelevant when order matters.",
        },
        {
          id: "perm-allows-repetition",
          answer: String(a ** b),
          diagnosis: "Allowed the same item to be used again in a later position, so the number of choices did not shrink.",
        },
        {
          id: "perm-counts-unused-items",
          answer: String(factorial(a - b)),
          diagnosis: "Counted arrangements of the items left unused instead of arranging the items placed in the row.",
        },
      ],
      answer,
    );

    return attachMentor(
      "counting-permutations-combinations-warmup",
      {
        prompt: `How many ways can ${b} distinct items be arranged in order from ${a} distinct items? Compute $P(${a}, ${b})$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctNumericDistractors(ans, [
            factorial(a) / factorial(b),
            factorial(a - b),
            a ** b,
            permutationCount(a, b - 1),
            combinationCount(a, b),
            ans + 1,
            ans - 1,
            ans + 2,
          ]),
        ),
        hint: "Fill positions one at a time and multiply the shrinking number of choices.",
        steps: [
          `Count ordered arrangements as $P(${a}, ${b})$.`,
          `Compute $\\dfrac{${a}!}{(${a} - ${b})!}$.`,
          "Simplify to an integer.",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }

  function core(rng: Rng): ProblemDraft {
    const a = randInt(rng, 6, 9);
    let b = randInt(rng, 2, a - 1);
    if (2 * b === a) {
      b += 1;
    }
    const ans = combinationCount(a, b);
    const answer = String(ans);
    const mistakes: MistakePattern[] = uniqueMistakes(
      [
        {
          id: "combo-uses-permutation",
          answer: String(permutationCount(a, b)),
          diagnosis: "Counted ordered arrangements without dividing by the rearrangements of the chosen items.",
        },
        {
          id: "combo-raises-to-power",
          answer: String(a ** b),
          diagnosis: "Raised the group size to the chosen count instead of counting distinct subsets without repetition.",
        },
        {
          id: "combo-forgets-unchosen",
          answer: formatFrac(factorial(a), factorial(b) * factorial(b)),
          diagnosis: "Forgot to account for the unchosen items in the denominator.",
        },
      ],
      answer,
    );

    return attachMentor(
      "counting-permutations-combinations-core",
      {
        prompt: `How many ways can ${b} items be chosen from ${a} distinct items when order does not matter? Compute $\\binom{${a}}{${b}}$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctStringCandidates(answer, [
            String(permutationCount(a, b)),
            String(a ** b),
            formatFrac(factorial(a), factorial(b) * factorial(b)),
            String(a * b),
            String(combinationCount(a, b - 1)),
            String(combinationCount(a, b + 1)),
            String(ans + 1),
            String(ans - 1),
          ]),
        ),
        hint: "Count ordered arrangements first, then divide by the rearrangements of the chosen items.",
        steps: [
          `Start with $P(${a}, ${b}) = \\dfrac{${a}!}{(${a} - ${b})!}$.`,
          `Divide by $(${b})!$ to remove the orderings of the chosen items.`,
          "Simplify to an integer.",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    const m = randInt(rng, 4, 6);
    const a = randInt(rng, 1, m - 1);
    const n = randInt(rng, 3, 5);
    let b = randInt(rng, 1, n - 1);
    if (a === 1 && b === 1) {
      b = 2;
    }
    const ans = combinationCount(m, a) * combinationCount(n, b);
    const answer = String(ans);
    const mistakes: MistakePattern[] = uniqueMistakes(
      [
        {
          id: "two-groups-adds-counts",
          answer: String(combinationCount(m, a) + combinationCount(n, b)),
          diagnosis: "Added the counts for the two groups instead of multiplying independent choices.",
        },
        {
          id: "two-groups-uses-permutations",
          answer: String(permutationCount(m, a) * permutationCount(n, b)),
          diagnosis: "Counted arrangements instead of unordered choices for the groups.",
        },
        {
          id: "two-groups-merges-pools",
          answer: String(combinationCount(m + n, a + b)),
          diagnosis: "Merged the two disjoint groups into one pool and ignored the required split between groups.",
        },
      ],
      answer,
    );

    return attachMentor(
      "counting-permutations-combinations-mastery",
      {
        prompt: `How many ways can ${a} students be chosen from ${m} seniors and ${b} students be chosen from ${n} juniors? Compute $\\binom{${m}}{${a}} \\binom{${n}}{${b}}$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctStringCandidates(answer, [
            String(combinationCount(m + n, a + b)),
            String(permutationCount(m, a) * permutationCount(n, b)),
            String(combinationCount(m, a) + combinationCount(n, b)),
            String(ans + 1),
            String(ans - 1),
            String(ans + 2),
          ]),
        ),
        hint: "Choose from the seniors and juniors separately, then combine the independent choices.",
        steps: [
          `Choose from the seniors first: $\\binom{${m}}{${a}}$.`,
          `Choose from the juniors next: $\\binom{${n}}{${b}}$.`,
          "Multiply the two independent counts.",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }

  return (rng: Rng, difficulty?: DifficultyLevel, patternId?: string): ProblemDraft => {
    if (patternId === "counting-permutations-combinations-warmup") return warmup(rng);
    if (patternId === "counting-permutations-combinations-core") return core(rng);
    if (patternId === "counting-permutations-combinations-mastery") return mastery(rng);
    if (difficulty === 1) return warmup(rng);
    if (difficulty === 2) return core(rng);
    if (difficulty === 3) return mastery(rng);
    const roll = rng();
    if (roll < 0.34) return warmup(rng);
    if (roll < 0.67) return core(rng);
    return mastery(rng);
  };
}
