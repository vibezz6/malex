import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

export function createVectorSpacesSpanBasisGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const { randInt, makeChoices, attachMentor, formatFrac } = tools;

  const orderedPair = (x: number, y: number): string => `(${x}, ${y})`;

  function distinctIntegerCandidates(answer: number, candidates: number[]): string[] {
    const used = new Set<number>([answer]);
    const out: string[] = [];
    for (const v of candidates) {
      if (!Number.isInteger(v) || used.has(v)) continue;
      used.add(v);
      out.push(String(v));
      if (out.length >= 5) break;
    }
    return out;
  }

  function distinctFractionCandidates(
    pairs: ReadonlyArray<readonly [number, number]>,
  ): string[] {
    const seen: Array<readonly [number, number]> = [];
    const out: string[] = [];
    for (const [num, den] of pairs) {
      if (den === 0) continue;
      const duplicate = seen.some(
        ([seenNum, seenDen]) => seenNum * den === num * seenDen,
      );
      if (duplicate) continue;
      seen.push([num, den]);
      out.push(formatFrac(num, den));
      if (out.length >= 5) break;
    }
    return out;
  }

  function warmup(rng: Rng): ProblemDraft {
    const p = randInt(rng, 1, 9);
    let q = randInt(rng, 1, 9);
    while (q === p) {
      q = randInt(rng, 1, 9);
    }
    const bx = 2 * p - q;
    const by = 2 * q - p;
    const answer = orderedPair(p, q);
    return attachMentor(
      "vector-spaces-span-basis-warmup",
      {
        prompt: `Express $\\mathbf{b} = (${bx}, ${by})$ as $c_1\\mathbf{v}_1 + c_2\\mathbf{v}_2$ where $\\mathbf{v}_1 = (1, 2)$ and $\\mathbf{v}_2 = (2, 1)$. Return $(c_1, c_2)$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          orderedPair(q, p),
          orderedPair(p - 2 * q, q - 2 * p),
          orderedPair(bx, by),
        ]),
        hint: `Solve $c_1 + 2c_2 = ${bx}$ and $2c_1 + c_2 = ${by}$.`,
        steps: [
          `Write $c_1 + 2c_2 = ${bx}$ and $2c_1 + c_2 = ${by}$.`,
          "Eliminate one coordinate to solve for the other coefficient.",
          `Substitute back and return the ordered pair $(${p}, ${q})$.`,
        ],
      },
      [
        {
          id: "swapped-coordinates",
          answer: orderedPair(q, p),
          diagnosis:
            "Swapped the coordinates after solving instead of keeping the first coordinate with the first vector.",
        },
        {
          id: "target-as-answer",
          answer: orderedPair(bx, by),
          diagnosis:
            "Returned the target components instead of solving for the combination coefficients.",
        },
        {
          id: "sign-error",
          answer: orderedPair(p - 2 * q, q - 2 * p),
          diagnosis:
            "Negated one coefficient after isolating it instead of keeping the sign from elimination.",
        },
      ],
    );
  }

  function core(rng: Rng): ProblemDraft {
    let a = 1;
    let b = 1;
    let c = 1;
    let k = 1;
    while (true) {
      a = randInt(rng, 1, 6);
      b = randInt(rng, 1, 6);
      c = randInt(rng, 1, 9);
      if ((b * c) % a !== 0) continue;
      k = (b * c) / a;
      if (k === a || k === b || k === c) continue;
      if (a === b || b === 1 || c === 1 || b === c) continue;
      if (a * a * c === b * b) continue;
      if (a * a === b) continue;
      break;
    }
    const answer = String(k);
    return attachMentor(
      "vector-spaces-span-basis-core",
      {
        prompt: `Find $k$ so that $\\mathbf{v}_1 = (${a}, ${b})$ and $\\mathbf{v}_2 = (${c}, k)$ are linearly dependent.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctFractionCandidates([
            [a * c, b],
            [b, a],
            [c, a],
            [k + 1, 1],
            [k - 1, 1],
            [k + 2, 1],
          ]),
        ),
        hint: "Set the determinant of the two vectors equal to zero and solve for $k$.",
        steps: [
          `Write the determinant condition $${a}k - ${b} \\cdot ${c} = 0$.`,
          `Isolate $k$ by moving the product term and dividing by ${a}.`,
          `Return the resulting value of $k = ${k}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        {
          id: "reversed-ratio",
          answer: formatFrac(a * c, b),
          diagnosis:
            "Set the determinant ratio upside down, dividing by the wrong component.",
        },
        {
          id: "single-component-match",
          answer: formatFrac(b, a),
          diagnosis:
            "Matched only one pair of components and ignored the cross product in the determinant.",
        },
        {
          id: "ratio-of-third-pair",
          answer: formatFrac(c, a),
          diagnosis:
            "Formed a ratio from the wrong pair of components instead of using the cross product condition.",
        },
      ],
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    const n = randInt(rng, 4, 8);
    let r = randInt(rng, 1, n - 1);
    while (2 * r === n) {
      r = randInt(rng, 1, n - 1);
    }
    const ans = n - r;
    const answer = String(ans);
    return attachMentor(
      "vector-spaces-span-basis-mastery",
      {
        prompt: `A matrix $A$ has $n = ${n}$ columns and rank $r = ${r}$. Find $\\dim(\\mathrm{Nul}\\,A)$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctIntegerCandidates(ans, [r, n, n + r, ans + 1, ans - 1, ans + 2]),
        ),
        hint: "Use rank-nullity to relate column dimension, null dimension, and the number of columns, then solve for the null dimension.",
        steps: [
          "Recall $\\dim(\\mathrm{Col}\\,A) + \\dim(\\mathrm{Nul}\\,A) = n$.",
          `Substitute $\\dim(\\mathrm{Col}\\,A) = ${r}$ and $n = ${n}$.`,
          `Subtract rank from the number of columns to get $\\dim(\\mathrm{Nul}\\,A) = ${n} - ${r} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        {
          id: "reported-rank",
          answer: String(r),
          diagnosis:
            "Returned the column dimension instead of subtracting rank from the number of columns.",
        },
        {
          id: "added-rank",
          answer: String(n + r),
          diagnosis:
            "Added the rank to the number of columns instead of subtracting it.",
        },
        {
          id: "off-by-one",
          answer: String(n - r + 1),
          diagnosis:
            "Shifted the count by one when counting free variables after subtracting rank.",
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
