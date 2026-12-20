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

function pairStr(x: number, y: number): string {
  return `(${x}, ${y})`;
}

export function createOrthogonalityProjectionsGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const { randInt, makeChoices, attachMentor } = tools;

  function warmup(rng: Rng): ProblemDraft {
    const a = randInt(rng, 2, 5);
    const b = randInt(rng, 1, 4);
    const ans = -a - 2 * b;
    const answer = String(ans);
    return attachMentor(
      "orthogonality-projections-warmup",
      {
        prompt: `Find the value of $k$ so that $\\mathbf{u}=(${a}, ${b}, 1)$ and $\\mathbf{v}=(1, 2, k)$ are orthogonal.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctNumericDistractors(ans, [-a + 2 * b, a - 2 * b, -a - b]),
        ),
        hint: "Orthogonal vectors have dot product zero. Expand the full dot product first, then isolate $k$.",
        steps: [
          `Compute the dot product: $(${a}, ${b}, 1) \\cdot (1, 2, k) = ${a} + ${2 * b} + k$.`,
          `Set the dot product equal to zero: $${a} + ${2 * b} + k = 0$.`,
          `Solve for $k$ by isolating it: $k = -${a} - ${2 * b} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        {
          id: "warmup-missing-component",
          answer: String(-a - b),
          diagnosis: "The learner omitted a contribution from the dot product before setting the result to zero.",
        },
        {
          id: "warmup-sign-error",
          answer: String(-a + 2 * b),
          diagnosis: "The learner mishandled a sign when moving a term across the equation.",
        },
        {
          id: "warmup-partial-sum",
          answer: String(a - 2 * b),
          diagnosis: "The learner used only part of the dot product instead of expanding every component.",
        },
      ],
    );
  }

  function core(rng: Rng): ProblemDraft {
    const a = randInt(rng, 2, 4);
    // b >= 2 keeps the projection distinct from u itself.
    const b = randInt(rng, 2, 3);
    const vx = a * b + 1;
    const vy = b - a;
    const answer = pairStr(a * b, b);
    const vPair = pairStr(vx, vy);
    const uPair = pairStr(a, 1);
    const swappedPair = pairStr(b, a * b);
    const extraPair = pairStr(a * b, b + 1);
    const vDot = vx * a + vy;
    const uDot = a * a + 1;
    return attachMentor(
      "orthogonality-projections-core",
      {
        prompt: `Find $\\mathrm{proj}_{\\mathbf{u}}(\\mathbf{v})$ where $\\mathbf{u}=(${a}, 1)$ and $\\mathbf{v}=(${vx}, ${vy})$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [vPair, uPair, swappedPair, extraPair]),
        hint: "Compute both dot products first, then scale the target vector by the resulting ratio.",
        steps: [
          `Compute $\\mathbf{v}\\cdot\\mathbf{u} = ${vDot}$ and $\\mathbf{u}\\cdot\\mathbf{u} = ${uDot}$ for $\\mathbf{u}=(${a}, 1)$ and $\\mathbf{v}=(${vx}, ${vy})$.`,
          `Divide the first dot product by the second to get the scalar coefficient: $\\frac{${vDot}}{${uDot}} = ${b}$.`,
          `Multiply the coefficient by $\\mathbf{u}$: $${b} \\cdot (${a}, 1) = ${answer}$.`,
        ],
      },
      [
        {
          id: "core-returns-v",
          answer: vPair,
          diagnosis: "The learner returned the original vector instead of scaling the target direction.",
        },
        {
          id: "core-returns-u",
          answer: uPair,
          diagnosis: "The learner forgot to apply the scalar coefficient from the dot product ratio.",
        },
        {
          id: "core-swapped-coordinates",
          answer: swappedPair,
          diagnosis: "The learner reversed the coordinates when scaling the target vector.",
        },
      ],
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    const a = randInt(rng, 2, 4);
    const b = randInt(rng, 1, 3);
    const v2x = a * b + 1;
    const v2y = b - a;
    const answer = pairStr(1, -a);
    const projPair = pairStr(a * b, b);
    const v2Pair = pairStr(v2x, v2y);
    const signPair = pairStr(1, a);
    const extraPair = pairStr(1, -a + 1);
    const vDot = v2x * a + v2y;
    const uDot = a * a + 1;
    return attachMentor(
      "orthogonality-projections-mastery",
      {
        prompt: `Perform one Gram-Schmidt step: given $\\mathbf{v}_1=(${a}, 1)$ and $\\mathbf{v}_2=(${v2x}, ${v2y})$, find $\\mathbf{w}_2 = \\mathbf{v}_2 - \\mathrm{proj}_{\\mathbf{v}_1}(\\mathbf{v}_2)$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [projPair, v2Pair, signPair, extraPair]),
        hint: "First project the second vector onto the first, then subtract that projection from the second vector.",
        steps: [
          `Compute $\\mathbf{v}_2\\cdot\\mathbf{v}_1 = ${vDot}$ and $\\mathbf{v}_1\\cdot\\mathbf{v}_1 = ${uDot}$, so the projection is $\\mathrm{proj}_{\\mathbf{v}_1}(\\mathbf{v}_2) = ${projPair}$.`,
          `Subtract the projection component by component: $(${v2x}, ${v2y}) - ${projPair} = ${answer}$.`,
          `Verify orthogonality: $(${a}, 1)\\cdot${answer} = 0$.`,
        ],
      },
      [
        {
          id: "mastery-stops-at-projection",
          answer: projPair,
          diagnosis: "The learner stopped at the projection and did not subtract it from the second vector.",
        },
        {
          id: "mastery-returns-v2",
          answer: v2Pair,
          diagnosis: "The learner returned the original second vector without removing its projection.",
        },
        {
          id: "mastery-sign-error",
          answer: signPair,
          diagnosis: "The learner mishandled a sign during the final componentwise subtraction.",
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
