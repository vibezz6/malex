import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0 ? 1 : x;
}

function reducePair(num: number, den: number): [number, number] {
  let n = num;
  let d = den;
  if (d < 0) {
    n = -n;
    d = -d;
  }
  if (n === 0) return [0, 1];
  const g = gcd(n, d);
  return [n / g, d / g];
}

export function createPartialFractionsIntegrationGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel, patternId?: string) => ProblemDraft {
  const { randInt, pick, makeChoices, attachMentor, formatFrac } = tools;

  function safeFrac(num: number, den: number): string {
    if (num === 0) return "0";
    const [n, d] = reducePair(num, den);
    return d === 1 ? String(n) : formatFrac(n, d);
  }

  function uniqueStrings(values: string[], exclude?: string): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const value of values) {
      if (value === exclude || seen.has(value)) continue;
      seen.add(value);
      out.push(value);
    }
    return out;
  }

  function factorTerm(r: number): string {
    return r >= 0 ? `(x - ${r})` : `(x + ${-r})`;
  }

  function logExpr(
    coeffNum: number,
    coeffDen: number,
    argNum: number,
    argDen: number,
  ): string {
    const [cn, cd] = reducePair(coeffNum, coeffDen);
    const [an, ad] = reducePair(argNum, argDen);
    if (cn === 0) return "0";
    const arg = safeFrac(an, ad);
    if (cn === cd) return `ln(${arg})`;
    return `${safeFrac(cn, cd)}*ln(${arg})`;
  }

  function masteryExpr(
    ratNum: number,
    ratDen: number,
    coeffNum: number,
    coeffDen: number,
    argNum: number,
    argDen: number,
  ): string {
    const [cn, cd] = reducePair(coeffNum, coeffDen);
    const [an, ad] = reducePair(argNum, argDen);
    const rat = safeFrac(ratNum, ratDen);
    if (cn === 0) return rat;
    const logPart =
      cn === cd ? `ln(${safeFrac(an, ad)})` : `${safeFrac(cn, cd)}*ln(${safeFrac(an, ad)})`;
    return `${rat} + ${logPart}`;
  }

  function warmup(rng: Rng): ProblemDraft {
    const r1 = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
    let r2 = randInt(rng, -4, 4);
    while (r2 === r1 || Math.abs(r1 - r2) < 2) {
      r2 = randInt(rng, -4, 4);
    }
    const p = pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
    let aCoeff = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
    let q = aCoeff * (r1 - r2) - p * r1;
    while (q === 0 || 2 * aCoeff === p) {
      aCoeff += 1;
      if (aCoeff === 0) aCoeff += 1;
      q = aCoeff * (r1 - r2) - p * r1;
    }
    const answer = String(aCoeff);
    const numerator = `${p}x ${q >= 0 ? `+ ${q}` : `- ${Math.abs(q)}`}`;
    const prompt =
      `Find the coefficient $A$ when $\\frac{${numerator}}{${factorTerm(r1)}${factorTerm(r2)}}$ ` +
      `is written as $\\frac{A}{${factorTerm(r1)}} + \\frac{B}{${factorTerm(r2)}}$.`;
    const candidates = uniqueStrings(
      [
        String(-aCoeff),
        String(aCoeff - p),
        safeFrac(p * r1 - q, r1 - r2),
        String(aCoeff + 1),
        String(aCoeff - 1),
        String(aCoeff + 2),
        String(aCoeff - 2),
      ],
      answer,
    );
    const mistakes: MistakePattern[] = [
      {
        id: "warmup-omit-denominator-factor",
        answer: String(p * r1 + q),
        diagnosis: "The denominator factor difference was omitted when solving for the coefficient.",
      },
      {
        id: "warmup-wrong-root-substitution",
        answer: String(aCoeff - p),
        diagnosis: "Subtracted the linear coefficient instead of solving by evaluating at the matching root.",
      },
      {
        id: "warmup-constant-sign-error",
        answer: safeFrac(p * r1 - q, r1 - r2),
        diagnosis: "Flipped the sign of the constant term while evaluating the numerator at the root.",
      },
    ];
    return attachMentor(
      "partial-fractions-warmup",
      {
        prompt,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, candidates),
        hint: "Multiply through by the common denominator, then substitute the root of the first factor.",
        steps: [
          `Clear denominators: $${numerator} = A${factorTerm(r2)} + B${factorTerm(r1)}$.`,
          `Substitute $x = ${r1}$ so the $B$ term vanishes: $${p * r1 + q} = A(${r1 - r2})$.`,
          `Divide by $${r1 - r2}$ to obtain $A = ${aCoeff}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }

  function core(rng: Rng): ProblemDraft {
    const table = [
      { u: 1, v: 2, limit: 1 },
      { u: 1, v: 3, limit: 1 },
      { u: 1, v: 3, limit: 3 },
      { u: 2, v: 4, limit: 2 },
      { u: 1, v: 4, limit: 1 },
      { u: 2, v: 3, limit: 1 },
    ] as const;
    const { u, v, limit } = pick(rng, table);
    const coeffDen = v - u;
    const argNum = v * (limit + u);
    const argDen = u * (limit + v);
    const answer = logExpr(1, coeffDen, argNum, argDen);
    const prompt = `Evaluate the definite integral $\\int_{0}^{${limit}} \\frac{dx}{(x+${u})(x+${v})}$ exactly.`;
    const candidates = uniqueStrings(
      [
        logExpr(-1, coeffDen, argNum, argDen),
        logExpr(1 + coeffDen, coeffDen, argNum, argDen),
        logExpr(1 - coeffDen, coeffDen, argNum, argDen),
        logExpr(1, coeffDen, argDen, argNum),
        logExpr(2, coeffDen, argNum, argDen),
        logExpr(1, coeffDen + 1, argNum, argDen),
      ],
      answer,
    );
    const mistakes: MistakePattern[] = [
      {
        id: "core-sign-error",
        answer: logExpr(-1, coeffDen, argNum, argDen),
        diagnosis: "Reversed the sign of the logarithmic term after splitting into partial fractions.",
      },
      {
        id: "core-reciprocal-ratio",
        answer: logExpr(1, coeffDen, argDen, argNum),
        diagnosis: "Inverted the ratio inside the logarithm when evaluating at the integration bounds.",
      },
      {
        id: "core-coefficient-off-by-one",
        answer: logExpr(1 + coeffDen, coeffDen, argNum, argDen),
        diagnosis: "Used an incorrect leading factor from the difference of the denominator constants.",
      },
    ];
    return attachMentor(
      "partial-fractions-core",
      {
        prompt,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, candidates),
        hint: "Split the integrand into two simple fractions whose coefficients sum to zero, then combine logarithms.",
        steps: [
          `Decompose: $\\frac{1}{(x+${u})(x+${v})} = \\frac{1}{${coeffDen}}\\left(\\frac{1}{x+${u}} - \\frac{1}{x+${v}}\\right)$.`,
          `Integrate to get $\\frac{1}{${coeffDen}}\\ln\\left(\\frac{x+${u}}{x+${v}}\\right)$ from $0$ to $${limit}$.`,
          `Combine the endpoint logarithms to obtain $${answer}$.`,
        ],
      },
      mistakes,
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    const table = [
      { u: 1, v: 2, limit: 1 },
      { u: 1, v: 3, limit: 1 },
      { u: 2, v: 4, limit: 2 },
      { u: 1, v: 2, limit: 3 },
      { u: 2, v: 3, limit: 1 },
    ] as const;
    const { u, v, limit } = pick(rng, table);
    const diff = v - u;
    const coeffNum = 1;
    const coeffDen = diff * diff;
    const ratNum = limit;
    const ratDen = diff * u * (limit + u);
    const argNum = u * (limit + v);
    const argDen = v * (limit + u);
    const answer = masteryExpr(ratNum, ratDen, coeffNum, coeffDen, argNum, argDen);
    const prompt = `Evaluate the definite integral $\\int_{0}^{${limit}} \\frac{dx}{(x+${u})^2(x+${v})}$ exactly.`;
    const candidates = uniqueStrings(
      [
        masteryExpr(ratNum + ratDen, ratDen, coeffNum, coeffDen, argNum, argDen),
        masteryExpr(ratNum - ratDen, ratDen, coeffNum, coeffDen, argNum, argDen),
        masteryExpr(ratNum, ratDen, -coeffNum, coeffDen, argNum, argDen),
        masteryExpr(ratNum, ratDen, coeffNum, coeffDen, argDen, argNum),
        masteryExpr(2 * ratNum, ratDen, coeffNum, coeffDen, argNum, argDen),
        masteryExpr(ratNum, ratDen, 2 * coeffNum, coeffDen, argNum, argDen),
      ],
      answer,
    );
    const mistakes: MistakePattern[] = [
      {
        id: "mastery-rational-term-sign",
        answer: masteryExpr(-ratNum, ratDen, coeffNum, coeffDen, argNum, argDen),
        diagnosis: "Gave the rational term from the repeated linear factor the wrong sign.",
      },
      {
        id: "mastery-log-coefficient-sign",
        answer: masteryExpr(ratNum, ratDen, -coeffNum, coeffDen, argNum, argDen),
        diagnosis: "Negated the logarithmic coefficient while combining the partial fraction terms.",
      },
      {
        id: "mastery-reciprocal-ratio",
        answer: masteryExpr(ratNum, ratDen, coeffNum, coeffDen, argDen, argNum),
        diagnosis: "Inverted the endpoint ratio inside the logarithm after integrating.",
      },
    ];
    return attachMentor(
      "partial-fractions-mastery",
      {
        prompt,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, candidates),
        hint: "Include terms for $(x+u)$, $(x+u)^2$, and $(x+v)$ in the decomposition before integrating.",
        steps: [
          `Decompose into $\\frac{A}{x+${u}} + \\frac{B}{(x+${u})^2} + \\frac{C}{x+${v}}$.`,
          `Integrate the repeated-factor term to a rational expression and the linear terms to logarithms.`,
          `Evaluate from $0$ to $${limit}$ to obtain $${answer}$.`,
        ],
      },
      mistakes,
    );
  }

  return (rng: Rng, difficulty?: DifficultyLevel, patternId?: string): ProblemDraft => {
    if (patternId === "partial-fractions-warmup") return warmup(rng);
    if (patternId === "partial-fractions-core") return core(rng);
    if (patternId === "partial-fractions-mastery") return mastery(rng);
    if (difficulty === 1) return warmup(rng);
    if (difficulty === 2) return core(rng);
    if (difficulty === 3) return mastery(rng);
    const roll = rng();
    if (roll < 0.34) return warmup(rng);
    if (roll < 0.67) return core(rng);
    return mastery(rng);
  };
}
