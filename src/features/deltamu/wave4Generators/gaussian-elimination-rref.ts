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

export function createGaussianEliminationRrefGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const { randInt, pick, makeChoices, attachMentor } = tools;

  function warmup(rng: Rng): ProblemDraft {
    const a = randInt(rng, 1, 5);
    const b = randInt(rng, 2, 6);
    const cPool = [1, 2, 3, 4, 5].filter((v) => v !== b);
    const c = pick(rng, cPool);
    const d = randInt(rng, 3, 9);
    const ans = d - 2 * c;
    const answer = String(ans);

    return attachMentor(
      "gaussian-elimination-rref-warmup",
      {
        prompt: `Apply $R_2 \\leftarrow R_2 - 2R_1$ to $\\begin{pmatrix} ${a} & ${b} & ${c} \\\\ ${2 * a} & ${b + 1} & ${d} \\end{pmatrix}$ and report the new entry in row two, column three.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctNumericDistractors(ans, [d + 2 * c, d - c, d - 2 * b, d + c, d]),
        ),
        hint: `Subtract twice the row-one column-three entry (${c}$) from the row-two column-three entry (${d}$).`,
        steps: [
          `The third entry of the first row is ${c}, so twice it is $${2 * c}$.`,
          `$${d} - ${2 * c} = ${ans}$.`,
          `The new entry in row two, column three is $${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        {
          id: "gaussian-elimination-rref-warmup-add-instead-of-subtract",
          answer: String(d + 2 * c),
          diagnosis: "The learner added the scaled pivot row instead of subtracting it from the target row.",
        },
        {
          id: "gaussian-elimination-rref-warmup-forgot-to-scale",
          answer: String(d - c),
          diagnosis: "The learner subtracted the pivot entry once instead of scaling it by the required factor.",
        },
        {
          id: "gaussian-elimination-rref-warmup-wrong-column",
          answer: String(d - 2 * b),
          diagnosis: "The learner scaled the wrong column entry from the pivot row instead of the third column.",
        },
      ],
    );
  }

  function core(rng: Rng): ProblemDraft {
    const a = randInt(rng, -3, 3);
    const b = randInt(rng, -2, 4);
    const c = randInt(rng, -2, 4);
    const fullRank = rng() < 0.5;
    const delta = fullRank ? pick(rng, [1, 2, -1]) : 0;
    const rank = fullRank ? 3 : 2;
    const answer = String(rank);

    return attachMentor(
      "gaussian-elimination-rref-core",
      {
        prompt: `Find the rank of $\\begin{pmatrix} 1 & ${a} & ${b} \\\\ 0 & 1 & ${c} \\\\ 1 & ${a + 1} & ${b + c + delta} \\end{pmatrix}$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, distinctNumericDistractors(rank, [fullRank ? 2 : 3, 1, 0, 4])),
        hint: "Eliminate the first two entries of row three using $R_3 \\leftarrow R_3 - R_1 - R_2$, then count nonzero pivot rows.",
        steps: fullRank
          ? [
              "Rows one and two already have pivots in columns one and two.",
              `Apply $R_3 \\leftarrow R_3 - R_1 - R_2$ to reduce row three to $(0, 0, ${delta})$, which supplies a third pivot.`,
              "Three nonzero pivot rows give rank $3$.",
            ]
          : [
              "The first two rows have pivots in different columns, giving two independent rows.",
              "$R_1 + R_2$ gives the third row exactly, so $R_3 - R_1 - R_2 = (0, 0, 0)$ adds no new pivot.",
              "Hence the rank is $2$.",
            ],
        formatConstraint: "evaluated-integer",
      },
      fullRank
        ? [
            {
              id: "gaussian-elimination-rref-core-missed-third-pivot",
              answer: "2",
              diagnosis: "Assumed row three was a sum of rows one and two without checking the third column entry.",
            },
            {
              id: "gaussian-elimination-rref-core-missed-second-pivot",
              answer: "1",
              diagnosis: "Treated independent rows as dependent without checking their pivots.",
            },
            {
              id: "gaussian-elimination-rref-core-reported-zero",
              answer: "0",
              diagnosis: "Reported zero despite the presence of nonzero pivot entries.",
            },
          ]
        : [
            {
              id: "gaussian-elimination-rref-core-counted-all-rows",
              answer: "3",
              diagnosis: "Counted every row instead of counting only independent pivot rows.",
            },
            {
              id: "gaussian-elimination-rref-core-missed-second-pivot",
              answer: "1",
              diagnosis: "Treated the second independent row as dependent without checking its pivot.",
            },
            {
              id: "gaussian-elimination-rref-core-reported-zero",
              answer: "0",
              diagnosis: "Reported zero despite the presence of nonzero pivot entries.",
            },
          ],
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    const a = pick(rng, [-3, 3, 6]);
    const third = a / 3;
    const ans = 5 - third;
    const answer = String(ans);

    return attachMentor(
      "gaussian-elimination-rref-mastery",
      {
        prompt: `Find $k$ so that $\\begin{pmatrix} 2 & 1 & 3 \\\\ 1 & 2 & ${a} \\\\ 3 & 1 & k \\end{pmatrix}$ is rank-deficient.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctNumericDistractors(ans, [5 + third, -third, 15 - a, 5 + 2 * third]),
        ),
        hint: "Set the determinant equal to zero and solve for $k$.",
        steps: [
          "Expand the determinant along row one in terms of $k$.",
          `The determinant simplifies to $3k + (${a}) - 15$.`,
          `Set $3k + (${a}) - 15 = 0$ and solve to get $k = 5 - \\dfrac{${a}}{3} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        {
          id: "gaussian-elimination-rref-mastery-sign-error",
          answer: String(5 + third),
          diagnosis: "The learner made a sign error when isolating the parameter from the determinant equation.",
        },
        {
          id: "gaussian-elimination-rref-mastery-forgot-constant-term",
          answer: String(-third),
          diagnosis: "The learner dropped the constant term that comes from expanding the determinant.",
        },
        {
          id: "gaussian-elimination-rref-mastery-missed-division",
          answer: String(15 - a),
          diagnosis: "The learner forgot to divide by the coefficient of the unknown after setting the determinant to zero.",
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
