import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function signedTerm(coefficient: number, variable: string): string {
  if (coefficient === 0) return "";
  const sign = coefficient < 0 ? " - " : " + ";
  const absolute = Math.abs(coefficient);
  const numberPart = absolute === 1 && variable !== "" ? "" : String(absolute);
  return `${sign}${numberPart}${variable}`;
}

function formatQuadString(q1: number, q0: number): string {
  let result = "x^2";
  if (q1 !== 0) result += signedTerm(q1, "x");
  if (q0 !== 0) result += signedTerm(q0, "");
  return result;
}

function formatCubicString(a: number, b: number, c: number): string {
  let result = "x^3";
  if (a !== 0) result += signedTerm(a, "x^2");
  if (b !== 0) result += signedTerm(b, "x");
  if (c !== 0) result += signedTerm(c, "");
  return result;
}

function formatDivisor(r: number): string {
  return r > 0 ? `x - ${r}` : `x + ${-r}`;
}

function formatQuadWithK(a: number): string {
  let result = "x^2";
  if (a !== 0) result += signedTerm(a, "x");
  return `${result} + k`;
}

function formatCubicWithK(a: number, b: number): string {
  let result = "x^3";
  if (a !== 0) result += signedTerm(a, "x^2");
  if (b !== 0) result += signedTerm(b, "x");
  return `${result} + k`;
}

function distinctNumericDistractors(answer: number, candidates: number[]): string[] {
  const used = new Set<number>([answer]);
  const output: string[] = [];
  const pool = [...candidates, answer + 1, answer - 1, answer + 2, answer - 2, answer + 3, answer - 3];
  for (const value of pool) {
    if (!Number.isFinite(value) || used.has(value)) continue;
    used.add(value);
    output.push(String(value));
    if (output.length >= 4) break;
  }
  return output;
}

export function createPolynomialDivisionRootsGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel, patternId?: string) => ProblemDraft {
  const { pick, makeChoices, attachMentor } = tools;

  function warmup(rng: Rng): ProblemDraft {
    let r = 2;
    let a = 1;
    for (let attempt = 0; attempt < 100; attempt++) {
      const candidateR = pick(rng, [-3, -2, -1, 1, 2, 3]);
      const candidateA = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
      const candidateAnswer = -(candidateR * candidateR + candidateA * candidateR);
      if (candidateAnswer === 0) continue;
      r = candidateR;
      a = candidateA;
      break;
    }
    const answerValue = -(r * r + a * r);
    const knownTerms = r * r + a * r;
    const answer = String(answerValue);
    const candidates = distinctNumericDistractors(answerValue, [knownTerms, a * r, r * r, -(r * r - a * r)]);
    const mistakes: MistakePattern[] = [
      {
        id: "poly-div-warmup-sign-error",
        answer: String(knownTerms),
        diagnosis: "A sign error occurred when moving the evaluated terms across the equation while isolating the unknown constant.",
      },
      {
        id: "poly-div-warmup-wrong-root-sign",
        answer: String(-(r * r - a * r)),
        diagnosis: "Substituted the opposite sign of the root from the linear divisor instead of the actual root.",
      },
    ];
    return attachMentor(
      "polynomial-division-roots-warmup",
      {
        prompt: `Find $k$ such that $${formatDivisor(r)}$ divides $${formatQuadWithK(a)}$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, candidates),
        hint: "A divisor of the form $x - r$ means $r$ is a root. Substitute it and solve for $k$.",
        steps: [
          `Set $x = ${r}$ in the quadratic.`,
          `Substitute to get $${knownTerms} + k = 0$.`,
          `Isolate $k$ to get $k = ${answerValue}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }

  function core(rng: Rng): ProblemDraft {
    let r = 2;
    let a = 1;
    let b = 3;
    for (let attempt = 0; attempt < 100; attempt++) {
      const candidateR = pick(rng, [-3, -2, -1, 1, 2, 3]);
      const candidateA = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
      const candidateB = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
      const candidateQ1 = candidateA + candidateR;
      const candidateQ0 = candidateB + candidateA * candidateR + candidateR * candidateR;
      const candidateC = -(candidateR * candidateR * candidateR + candidateA * candidateR * candidateR + candidateB * candidateR);
      if (candidateQ1 === 0 || candidateQ0 === 0 || candidateC === 0) continue;
      const candidateAnswer = formatQuadString(candidateQ1, candidateQ0);
      const distractors = [
        formatQuadString(candidateA - candidateR, candidateQ0),
        formatQuadString(candidateQ1, candidateB - candidateA * candidateR + candidateR * candidateR),
        formatQuadString(candidateQ1, -candidateQ0),
        formatQuadString(candidateA, candidateQ0),
      ];
      if (new Set(distractors).size !== 4) continue;
      if (distractors.includes(candidateAnswer)) continue;
      r = candidateR;
      a = candidateA;
      b = candidateB;
      break;
    }
    const q1 = a + r;
    const q0 = b + a * r + r * r;
    const c = -(r * r * r + a * r * r + b * r);
    const answer = formatQuadString(q1, q0);
    const wrongSignLinear = formatQuadString(a - r, q0);
    const wrongSignConst = formatQuadString(q1, -q0);
    const distractors = [
      wrongSignLinear,
      formatQuadString(q1, b - a * r + r * r),
      wrongSignConst,
      formatQuadString(a, q0),
    ];
    const mistakes: MistakePattern[] = [
      {
        id: "poly-div-core-sign-error",
        answer: wrongSignLinear,
        diagnosis: "Used the opposite sign for the synthetic divisor value when combining the linear quotient coefficient.",
      },
      {
        id: "poly-div-core-constant-sign",
        answer: wrongSignConst,
        diagnosis: "Flipped the sign on the constant term of the quotient after completing synthetic division.",
      },
    ];
    return attachMentor(
      "polynomial-division-roots-core",
      {
        prompt: `Use synthetic division to divide $${formatCubicString(a, b, c)}$ by $${formatDivisor(r)}$ and give the quotient.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, distractors),
        hint: "Perform synthetic division with the signed divisor root and read the quotient coefficients from the bottom row.",
        steps: [
          `Write the dividend coefficients as $${[1, a, b, c].join(", ")}$ in descending order.`,
          `Bring down the leading coefficient $1$; multiply by $${r}$ and add to $${a}$ to get $${q1}$.`,
          `Multiply $${q1}$ by $${r}$ and add to $${b}$ to get $${q0}$; the final remainder is $0$.`,
          `Read the quotient as $${answer}$.`,
        ],
        formatConstraint: "expanded-polynomial",
      },
      mistakes,
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    let r = 2;
    let a = 3;
    let b = 2;
    for (let attempt = 0; attempt < 100; attempt++) {
      const candidateR = pick(rng, [-3, -2, -1, 1, 2, 3]);
      const candidateA = pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
      const candidateB = pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
      const candidateAnswer = -(candidateR * candidateR * candidateR + candidateA * candidateR * candidateR + candidateB * candidateR);
      if (candidateAnswer === 0) continue;
      r = candidateR;
      a = candidateA;
      b = candidateB;
      break;
    }
    const answerValue = -(r * r * r + a * r * r + b * r);
    const knownTerms = r * r * r + a * r * r + b * r;
    const answer = String(answerValue);
    const wrongRootTerms = -((-r) * (-r) * (-r) + a * (-r) * (-r) + b * (-r));
    const candidates = distinctNumericDistractors(answerValue, [knownTerms, wrongRootTerms, a * r * r, b * r]);
    const mistakes: MistakePattern[] = [
      {
        id: "poly-div-mastery-sign-error",
        answer: String(knownTerms),
        diagnosis: "A sign error occurred when moving the evaluated cubic terms across the equation to isolate the constant.",
      },
      {
        id: "poly-div-mastery-opposite-root",
        answer: String(wrongRootTerms),
        diagnosis: "Substituted the opposite sign of the divisor root into the polynomial instead of the true root.",
      },
    ];
    return attachMentor(
      "polynomial-division-roots-mastery",
      {
        prompt: `Find $k$ such that $${formatDivisor(r)}$ divides $P(x) = ${formatCubicWithK(a, b)}$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, candidates),
        hint: `Require $P(${r}) = 0$ and solve for $k$.`,
        steps: [
          `Set $x = ${r}$ in the polynomial.`,
          `Evaluate $P(${r}) = ${knownTerms} + k$.`,
          `Set $P(${r}) = 0$ and isolate $k$ to get $k = ${answerValue}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }

  return (rng: Rng, difficulty?: DifficultyLevel, patternId?: string): ProblemDraft => {
    if (patternId === "polynomial-division-roots-warmup") return warmup(rng);
    if (patternId === "polynomial-division-roots-core") return core(rng);
    if (patternId === "polynomial-division-roots-mastery") return mastery(rng);
    if (difficulty === 1) return warmup(rng);
    if (difficulty === 2) return core(rng);
    if (difficulty === 3) return mastery(rng);
    const roll = rng();
    if (roll < 0.34) return warmup(rng);
    if (roll < 0.67) return core(rng);
    return mastery(rng);
  };
}
