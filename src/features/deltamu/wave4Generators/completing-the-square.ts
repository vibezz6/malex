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

function signedTerm(coeff: number, variable: string): string {
  return coeff >= 0 ? `+ ${coeff}${variable}` : `- ${-coeff}${variable}`;
}

function signedConst(c: number): string {
  if (c === 0) return "";
  if (c > 0) return `+ ${c}`;
  return `- ${-c}`;
}

function binomial(h: number): string {
  return h >= 0 ? `x - ${h}` : `x + ${-h}`;
}

function quadTerm(a: number): string {
  if (a === 1) return "x^2";
  if (a === -1) return "-x^2";
  return `${a}x^2`;
}

function leadingPrefix(a: number): string {
  if (a === 1) return "";
  if (a === -1) return "-";
  return `${a}`;
}

export function createCompletingTheSquareGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const { randInt, pick, makeChoices, attachMentor } = tools;

  function warmup(rng: Rng): ProblemDraft {
    // m is excluded from 1 so that b/2 is never equal to the answer m^2.
    const m = pick(rng, [-6, -5, -4, -3, -2, -1, 2, 3, 4, 5, 6]);
    const b = 2 * m;
    const ans = m * m;
    const answer = String(ans);
    return attachMentor(
      "completing-the-square-warmup",
      {
        prompt: `Find $c$ so that $x^2 ${signedTerm(b, "x")} + c$ is a perfect square.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctNumericDistractors(ans, [b / 2, b * b, (b * b) / 2]),
        ),
        hint: "Halve the linear coefficient, then square the result.",
        steps: [
          `Halve the linear coefficient: $\\frac{${b}}{2} = ${m}$.`,
          `Square the halved coefficient: $(${m})^2 = ${ans}$.`,
          `That square is the required constant, so $c = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      [
        {
          id: "forgot-to-halve",
          answer: String(b * b),
          diagnosis: "Squared the linear coefficient without halving it first.",
        },
        {
          id: "halved-but-not-squared",
          answer: String(b / 2),
          diagnosis: "Stopped at half of the linear coefficient and never squared it.",
        },
        {
          id: "divided-by-two-only-once",
          answer: String((b * b) / 2),
          diagnosis: "Divided the square by two instead of dividing the coefficient by two before squaring.",
        },
      ],
    );
  }

  function core(rng: Rng): ProblemDraft {
    const b = 2 * pick(rng, [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]);
    const c = randInt(rng, -4, 10);
    const m = b / 2;
    const correction = m * m;
    const h = -m;
    const k = c - correction;
    const answer = `(${h}, ${k})`;
    const cSuffix = signedConst(c) ? ` ${signedConst(c)}` : "";
    const kSuffix = signedConst(k) ? ` ${signedConst(k)}` : "";
    return attachMentor(
      "completing-the-square-core",
      {
        prompt: `Rewrite $y = x^2 ${signedTerm(b, "x")}${cSuffix}$ in vertex form and give the vertex $(h, k)$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          `(${m}, ${k})`,
          `(${h}, ${c + correction})`,
          `(${h}, ${c})`,
          `(${h + 1}, ${k})`,
          `(${h}, ${k - 1})`,
        ]),
        hint: "Halve $b$, complete the square, then subtract the completing amount from $c$.",
        steps: [
          `Halve the linear coefficient and square it: $\\frac{${b}}{2} = ${m}$, so the completing amount is $(${m})^2 = ${correction}$.`,
          `Write the quadratic as $y = (${binomial(h)})^2${kSuffix}$.`,
          `Read the vertex, reversing the sign inside the parentheses: $(${h}, ${k})$.`,
        ],
      },
      [
        {
          id: "reversed-sign-of-h",
          answer: `(${m}, ${k})`,
          diagnosis: "Copied the sign inside the squared factor instead of reversing it for the vertex coordinate.",
        },
        {
          id: "added-completing-amount",
          answer: `(${h}, ${c + correction})`,
          diagnosis: "Added the completing amount to the constant instead of subtracting it after rewriting as a square.",
        },
        {
          id: "omitted-constant-adjustment",
          answer: `(${h}, ${c})`,
          diagnosis: "Kept the original constant after adding the completing amount inside the parentheses.",
        },
      ],
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    const a = pick(rng, [-3, -2, -1, 2, 3]);
    const possibleH: number[] = [];
    for (let hh = -6; hh <= 6; hh++) {
      if (hh === 0) continue;
      const bb = -2 * a * hh;
      if (Math.abs(bb) >= 4 && Math.abs(bb) <= 12) possibleH.push(hh);
    }
    const h = pick(rng, possibleH);
    const b = -2 * a * h;
    const c = randInt(rng, -4, 8);
    const k = c - a * h * h;
    const answer = `(${h}, ${k})`;
    const bDivA = b / a;
    const halfInside = bDivA / 2;
    const cSuffix = signedConst(c) ? ` ${signedConst(c)}` : "";
    const kSuffix = signedConst(k) ? ` ${signedConst(k)}` : "";
    const aPrefix = leadingPrefix(a);
    return attachMentor(
      "completing-the-square-mastery",
      {
        prompt: `Rewrite $y = ${quadTerm(a)} ${signedTerm(b, "x")}${cSuffix}$ in the form $y = a(x-h)^2 + k$ and give the vertex $(h, k)$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          `(${-h}, ${k})`,
          `(${h}, ${c})`,
          `(${2 * h}, ${k})`,
          `(${-h}, ${k + 1})`,
          `(${2 * h}, ${k + 1})`,
        ]),
        hint: "Factor $a$ from the $x$ terms first, complete the square inside, then multiply the correction by $a$.",
        steps: [
          `Factor $a$ from the quadratic and linear terms: $y = ${aPrefix}(x^2 ${signedTerm(bDivA, "x")})${cSuffix}$.`,
          `Complete the square inside the parentheses: halving ${bDivA} gives ${halfInside}, and squaring that value gives the correction ${h * h}. The squared binomial is ${binomial(h)} squared.`,
          `Multiply the correction by $a$ and adjust the constant: $y = ${aPrefix}(${binomial(h)})^2${kSuffix}$.`,
          `The vertex is $(${h}, ${k})$.`,
        ],
      },
      [
        {
          id: "reversed-sign-of-h",
          answer: `(${-h}, ${k})`,
          diagnosis: "Copied the sign inside the squared factor instead of reversing it for the vertex coordinate.",
        },
        {
          id: "omitted-constant-adjustment",
          answer: `(${h}, ${c})`,
          diagnosis: "Kept the original constant after adding the completing amount inside the parentheses.",
        },
        {
          id: "forgot-factor-of-two",
          answer: `(${2 * h}, ${k})`,
          diagnosis: "Divided by the leading coefficient but forgot the additional halving needed to locate the vertex.",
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
