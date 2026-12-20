import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function distinctNumericDistractors(answer: number, candidates: readonly number[]): string[] {
  const seen = new Set<number>([answer]);
  const out: string[] = [];
  const sequence: number[] = [
    ...candidates,
    answer + 1,
    answer - 1,
    answer + 2,
    answer - 2,
    answer + 3,
    answer - 3,
    answer + 4,
    answer - 4,
  ];
  for (const value of sequence) {
    if (Number.isInteger(value) && !seen.has(value)) {
      seen.add(value);
      out.push(String(value));
    }
    if (out.length === 4) break;
  }
  return out;
}

function distinctPairDistractors(answer: string, candidates: readonly string[]): string[] {
  const seen = new Set<string>([answer]);
  const out: string[] = [];
  for (const candidate of candidates) {
    if (!seen.has(candidate)) {
      seen.add(candidate);
      out.push(candidate);
    }
    if (out.length === 4) break;
  }
  const match = /^\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)$/.exec(answer);
  if (match !== null && out.length < 4) {
    const x = Number(match[1]);
    const y = Number(match[2]);
    const fallbacks: string[] = [
      `(${x + 1}, ${y})`,
      `(${x - 1}, ${y})`,
      `(${x}, ${y + 1})`,
      `(${x}, ${y - 1})`,
      `(${x + 2}, ${y})`,
      `(${x}, ${y + 2})`,
    ];
    for (const fallback of fallbacks) {
      if (!seen.has(fallback)) {
        seen.add(fallback);
        out.push(fallback);
      }
      if (out.length === 4) break;
    }
  }
  return out;
}

export function createDiagonalizationMatrixPowersGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel, patternId?: string) => ProblemDraft {
  const { pick, makeChoices, attachMentor } = tools;

  const generateWarmup = (rng: Rng): ProblemDraft => {
    const values: readonly number[] = [-4, -3, -2, 2, 3, 4];
    const a = pick(rng, values);
    let b = pick(rng, values);
    while (b === a) {
      b = pick(rng, values);
    }
    const k = pick(rng, [2, 3]);
    const ak = a ** k;
    const bk = b ** k;
    const ans = ak + bk;
    const answer = String(ans);
    const unpoweredSum = a + b;
    const onePowered = ak + b;
    const distractors = distinctNumericDistractors(ans, [
      unpoweredSum,
      onePowered,
      ak - bk,
      a + bk,
      (a + b) ** k,
    ]);
    const mistakes: MistakePattern[] = [
      {
        id: "diag-unpowered-trace",
        answer: String(unpoweredSum),
        diagnosis:
          "Added the eigenvalues without raising each one to the given power when forming the trace of the powered matrix.",
      },
      {
        id: "diag-only-one-powered",
        answer: String(onePowered),
        diagnosis:
          "Raised only one eigenvalue to the given power and left the other unchanged instead of powering every diagonal entry.",
      },
    ];
    return attachMentor(
      "diagonalization-matrix-powers-warmup",
      {
        prompt: `Suppose $A = P D P^{-1}$ where $D = \\mathrm{diag}(${a}, ${b})$ and $P$ is invertible. Find the trace of $A^{${k}}$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, distractors),
        hint: "Use $A^k = P D^k P^{-1}$ and remember that similar matrices have the same trace.",
        steps: [
          `Write $A^{${k}} = P D^{${k}} P^{-1}$, so $\\mathrm{tr}(A^{${k}}) = \\mathrm{tr}(D^{${k}})$.`,
          `Raise each diagonal entry to the power: $D^{${k}} = \\mathrm{diag}(${ak}, ${bk})$.`,
          `Add the diagonal entries: $${ak} + ${bk} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };

  const generateCore = (rng: Rng): ProblemDraft => {
    const m = pick(rng, [2, 3, 4]);
    const k = pick(rng, [2, 3]);
    const high = m + 1;
    const low = m - 1;
    const highPow = high ** k;
    const lowPow = low ** k;
    const ans = (highPow + lowPow) / 2;
    const answer = String(ans);
    const unaveraged = highPow + lowPow;
    const subtracted = (highPow - lowPow) / 2;
    const distractors = distinctNumericDistractors(ans, [
      unaveraged,
      subtracted,
      highPow,
      lowPow,
      m ** k,
    ]);
    const mistakes: MistakePattern[] = [
      {
        id: "diag-missing-average",
        answer: String(unaveraged),
        diagnosis:
          "Added the powered eigenvalues without accounting for the averaging scale from the inverse change-of-basis matrix.",
      },
      {
        id: "diag-subtracted-eigenvalues",
        answer: String(subtracted),
        diagnosis:
          "Subtracted the powered eigenvalues instead of adding their contributions from the two eigenvector components.",
      },
    ];
    return attachMentor(
      "diagonalization-matrix-powers-core",
      {
        prompt: `Let $A = \\begin{pmatrix} ${m} & 1 \\\\ 1 & ${m} \\end{pmatrix}$. Find the $(1,1)$ entry of $A^{${k}}$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, distractors),
        hint: "Diagonalize with eigenvectors $(1, 1)$ and $(1, -1)$, raise the eigenvalues to the power, and average them.",
        steps: [
          `Identify eigenvalues $${high}$ and $${low}$ with eigenvectors $(1, 1)$ and $(1, -1)$.`,
          `Form $P D^{${k}} P^{-1}$ with $D = \\mathrm{diag}(${high}, ${low})$.`,
          `Read the $(1, 1)$ entry as the average of the powered eigenvalues: $\\dfrac{${highPow} + ${lowPow}}{2} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };

  const generateMastery = (rng: Rng): ProblemDraft => {
    const a = pick(rng, [-3, -2, -1, 0, 1, 2, 3]);
    const b = pick(rng, [-4, -2, 2]);
    const k = pick(rng, [2, 3]);
    const half = b / 2;
    const alpha = a + half;
    const beta = -half;
    const firstScale = 4 ** k;
    const secondScale = 2 ** k;
    const x = alpha * firstScale + beta * secondScale;
    const y = beta * secondScale * -2;
    const answer = `(${x}, ${y})`;
    const directScale = `(${a * firstScale}, ${b * secondScale})`;
    const swappedX = alpha * secondScale + beta * firstScale;
    const swappedY = beta * firstScale * -2;
    const swapped = `(${swappedX}, ${swappedY})`;
    const pairCandidates: string[] = [
      directScale,
      swapped,
      `(${alpha * firstScale}, ${y})`,
      `(${x}, ${beta * secondScale})`,
      `(${x + 1}, ${y})`,
      `(${x}, ${y + 1})`,
    ];
    const distractors = distinctPairDistractors(answer, pairCandidates);
    const mistakes: MistakePattern[] = [
      {
        id: "diag-direct-coord-scale",
        answer: directScale,
        diagnosis:
          "Scaled each coordinate of the original vector directly instead of decomposing it into eigenvector components first.",
      },
      {
        id: "diag-swapped-eigenvalues",
        answer: swapped,
        diagnosis:
          "Attached the larger powered eigenvalue to the wrong eigenvector component when recombining after scaling.",
      },
    ];
    return attachMentor(
      "diagonalization-matrix-powers-mastery",
      {
        prompt: `Let $A = \\begin{pmatrix} 4 & 1 \\\\ 0 & 2 \\end{pmatrix}$ and $\\mathbf{v} = \\begin{pmatrix} ${a} \\\\ ${b} \\end{pmatrix}$. Find $A^{${k}} \\mathbf{v}$ as an ordered pair $(x, y)$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, distractors),
        hint: "Decompose $\\mathbf{v}$ into multiples of $(1, 0)$ and $(1, -2)$, scale by $4^k$ and $2^k$, and recombine.",
        steps: [
          "Identify eigenvectors $(1, 0)$ for eigenvalue $4$ and $(1, -2)$ for eigenvalue $2$.",
          `Write $\\mathbf{v} = ${alpha}(1, 0) + ${beta}(1, -2)$.`,
          `Scale the first component by $4^{${k}}$ and the second by $2^{${k}}$ to obtain $(${x}, ${y})$.`,
        ],
      },
      mistakes,
    );
  };

  return (rng: Rng, difficulty?: DifficultyLevel, patternId?: string): ProblemDraft => {
    if (patternId === "diagonalization-matrix-powers-warmup") return generateWarmup(rng);
    if (patternId === "diagonalization-matrix-powers-core") return generateCore(rng);
    if (patternId === "diagonalization-matrix-powers-mastery") return generateMastery(rng);
    if (difficulty === 1) return generateWarmup(rng);
    if (difficulty === 2) return generateCore(rng);
    if (difficulty === 3) return generateMastery(rng);
    const roll = rng();
    if (roll < 0.34) return generateWarmup(rng);
    if (roll < 0.67) return generateCore(rng);
    return generateMastery(rng);
  };
}
