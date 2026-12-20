import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function distinctNumericDistractors(answer: number, candidates: number[]): string[] {
  const used = new Set<number>([answer]);
  const out: string[] = [];
  for (const v of [...candidates, answer + 1, answer - 1, answer + 2, answer - 2, answer + 3]) {
    if (!Number.isFinite(v) || used.has(v)) continue;
    used.add(v);
    out.push(String(v));
    if (out.length >= 4) break;
  }
  return out;
}

export function createLogicSetsProofsGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const { randInt, pick, makeChoices, attachMentor } = tools;

  function warmup(rng: Rng): ProblemDraft {
    const a = randInt(rng, 5, 40);
    const b = randInt(rng, 5, 40);
    const c = randInt(rng, 1, Math.min(a, b));
    const ans = a + b - c;
    const answer = String(ans);
    return attachMentor(
      "logic-sets-proofs-warmup",
      {
        prompt: `Set $A$ has ${a} elements and set $B$ has ${b} elements. Their intersection has ${c} elements. How many elements are in $A \\cup B$?`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctNumericDistractors(ans, [a + b, a + b - 2 * c, a + b + c]),
        ),
        hint: "Add the two set sizes, then subtract the overlap counted twice.",
        steps: [
          "Write down the sizes of $A$ and $B$ and their intersection.",
          "Apply $|A \\cup B| = |A| + |B| - |A \\cap B|$.",
          `Substitute the given values: $${a} + ${b} - ${c} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        {
          id: "forgot-subtract-overlap",
          answer: String(a + b),
          diagnosis: "Forgot to correct for elements counted in both sets, so the overlap is counted twice.",
        },
        {
          id: "subtracted-twice",
          answer: String(a + b - 2 * c),
          diagnosis: "Subtracted the shared part twice instead of once, removing elements that should still be counted.",
        },
        {
          id: "added-overlap",
          answer: String(a + b + c),
          diagnosis: "Added the overlap instead of subtracting it, inflating the union count.",
        },
      ],
    );
  }

  function core(rng: Rng): ProblemDraft {
    // Construct from 7 strictly positive disjoint Venn regions so every region is realizable
    const onlyA = randInt(rng, 2, 10);
    const onlyB = randInt(rng, 2, 10);
    const onlyC = randInt(rng, 2, 10);
    const abOnly = randInt(rng, 1, 6);
    const acOnly = randInt(rng, 1, 6);
    const bcOnly = randInt(rng, 1, 6);
    const g = randInt(rng, 1, 5);
    const d = abOnly + g;
    const e = acOnly + g;
    const f = bcOnly + g;
    const a = onlyA + abOnly + acOnly + g;
    const b = onlyB + abOnly + bcOnly + g;
    const c = onlyC + acOnly + bcOnly + g;
    const ans = a + b + c - d - e - f + g;
    const answer = String(ans);
    return attachMentor(
      "logic-sets-proofs-core",
      {
        prompt: `Sets $A$, $B$, and $C$ have ${a}, ${b}, and ${c} elements. The pairwise intersections $A \\cap B$, $A \\cap C$, and $B \\cap C$ have ${d}, ${e}, and ${f} elements, and the triple intersection has ${g} elements. How many elements are in $A \\cup B \\cup C$?`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctNumericDistractors(ans, [
            a + b + c - d - e - f,
            a + b + c - d - e - f - g,
            a + b + c + d + e + f + g,
          ]),
        ),
        hint: "Add all three set sizes, subtract each pairwise overlap, then add the triple overlap.",
        steps: [
          "Write down the three single sizes and the three pairwise intersections.",
          "Apply $|A \\cup B \\cup C| = |A| + |B| + |C| - |A \\cap B| - |A \\cap C| - |B \\cap C| + |A \\cap B \\cap C|$.",
          `Substitute the given values: $${a} + ${b} + ${c} - ${d} - ${e} - ${f} + ${g} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        {
          id: "forgot-add-triple",
          answer: String(a + b + c - d - e - f),
          diagnosis: "Stopped after subtracting pairwise overlaps and never restored elements belonging to all three sets.",
        },
        {
          id: "subtracted-triple",
          answer: String(a + b + c - d - e - f - g),
          diagnosis: "Subtracted the triple overlap instead of adding it back after pairwise subtraction.",
        },
        {
          id: "added-pairwise",
          answer: String(a + b + c + d + e + f + g),
          diagnosis: "Added pairwise overlaps instead of subtracting them, so shared elements were counted extra times.",
        },
      ],
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    const a = randInt(rng, 1, 6);
    const b = randInt(rng, 1, 5);
    const n = pick(rng, [6, 8, 10, 12, 14, 16, 18, 20]);
    const triangular = (n * (n + 1)) / 2;
    const ans = a * triangular + b * n;
    const answer = String(ans);
    return attachMentor(
      "logic-sets-proofs-mastery",
      {
        prompt: `Using the induction-proved sum identity $\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}$, evaluate $\\sum_{k=1}^{${n}} \\left(${a}k + ${b}\\right)$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctNumericDistractors(ans, [
            a * triangular,
            (a * n * n) / 2 + b * n,
            a * triangular + b * (n + 1),
          ]),
        ),
        hint: "Use the triangular-number formula for the part involving $k$ and count how many times the constant part appears.",
        steps: [
          "Split the sum into the part involving $k$ and the constant part repeated for each value of $k$.",
          "Use $\\sum_{k=1}^{n} k = \\dfrac{n(n+1)}{2}$ and multiply the constant by $n$.",
          `Substitute $a = ${a}$, $b = ${b}$, and $n = ${n}$, then simplify to get $${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        {
          id: "omitted-constant-part",
          answer: String(a * triangular),
          diagnosis: "Kept only the arithmetic progression part and omitted the constant contribution accumulated over each term.",
        },
        {
          id: "used-square-instead-of-triangular",
          answer: String((a * n * n) / 2 + b * n),
          diagnosis: "Replaced the triangular factor involving successive integers with a plain square, missing the correction from the upper limit.",
        },
        {
          id: "extra-constant-term",
          answer: String(a * triangular + b * (n + 1)),
          diagnosis: "Counted the constant term one extra time, as if there were one more term than the range allows.",
        },
      ],
    );
  }

  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    if (difficulty === 1) return warmup(rng);
    if (difficulty === 2) return core(rng);
    if (difficulty === 3) return mastery(rng);
    const roll = rng();
    if (roll < 0.34) return warmup(rng);
    if (roll < 0.67) return core(rng);
    return mastery(rng);
  };
}
