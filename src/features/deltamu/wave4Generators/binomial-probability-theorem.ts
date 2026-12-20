import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function powInt(base: number, exp: number): number {
  let result = 1;
  for (let i = 0; i < exp; i += 1) {
    result *= base;
  }
  return result;
}

function binom(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  const kk = Math.min(k, n - k);
  let result = 1;
  for (let i = 0; i < kk; i += 1) {
    result = (result * (n - i)) / (i + 1);
  }
  return Math.round(result);
}

export function createBinomialProbabilityTheoremGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel, patternId?: string) => ProblemDraft {
  const { randInt, pick, makeChoices, attachMentor, formatFrac } = tools;

  function probabilityString(
    n: number,
    pn: number,
    pd: number,
    kk: number,
    includeCoeff: boolean,
    ep: number,
    eq: number,
  ): string {
    const qn = pd - pn;
    const num = (includeCoeff ? binom(n, kk) : 1) * powInt(pn, ep) * powInt(qn, eq);
    const den = powInt(pd, ep + eq);
    return formatFrac(num, den);
  }

  function makeProbability(
    rng: Rng,
    nMin: number,
    nMax: number,
    patternId: string,
  ): ProblemDraft {
    const n = randInt(rng, nMin, nMax);
    const pOptions: Array<[number, number]> = [
      [1, 3],
      [1, 4],
      [2, 3],
    ];
    const startIndex = randInt(rng, 0, pOptions.length - 1);

    let chosen: { pn: number; pd: number; validKs: number[] } | null = null;
    for (let offset = 0; offset < pOptions.length; offset += 1) {
      const [pn, pd] = pOptions[(startIndex + offset) % pOptions.length]!;
      const validKs: number[] = [];
      for (let k = 1; k < n; k += 1) {
        if (k === n - k) continue;
        const ansStr = probabilityString(n, pn, pd, k, true, k, n - k);
        const swapped = probabilityString(n, pn, pd, k, true, n - k, k);
        const full = probabilityString(n, pn, pd, k, true, k, n);
        const omitted = probabilityString(n, pn, pd, k, false, k, n - k);
        if (new Set([ansStr, swapped, full, omitted]).size === 4) {
          validKs.push(k);
        }
      }
      if (validKs.length > 0) {
        chosen = { pn, pd, validKs };
        break;
      }
    }

    if (!chosen) {
      chosen = { pn: 1, pd: 3, validKs: [1] };
    }

    const { pn, pd } = chosen;
    const qn = pd - pn;
    const k = pick(rng, chosen.validKs);

    const answer = probabilityString(n, pn, pd, k, true, k, n - k);
    const swapped = probabilityString(n, pn, pd, k, true, n - k, k);
    const full = probabilityString(n, pn, pd, k, true, k, n);
    const omitted = probabilityString(n, pn, pd, k, false, k, n - k);

    const mistakes: MistakePattern[] = [
      {
        id: "swapped-success-failure-powers",
        answer: swapped,
        diagnosis:
          "The powers for success and failure were exchanged, so the exponents do not match the requested number of successes.",
      },
      {
        id: "omitted-counting-factor",
        answer: omitted,
        diagnosis:
          "The counting factor for arrangements was omitted, leaving only the product of the individual probabilities.",
      },
      {
        id: "failure-full-power",
        answer: full,
        diagnosis:
          "The failure probability was raised to the total number of trials instead of the number of failures.",
      },
    ];

    return attachMentor(
      patternId,
      {
        prompt: `Find $P(X = ${k})$ when $n = ${n}$ and $p = \\dfrac{${pn}}{${pd}}$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [swapped, full, omitted]),
        steps: [
          `Use the binomial probability formula $\\binom{n}{k} p^{k} (1-p)^{n-k}$ with $n = ${n}$, $k = ${k}$, and $p = \\dfrac{${pn}}{${pd}}$.`,
          `Evaluate $\\binom{${n}}{${k}} = ${binom(n, k)}$, $p^{${k}} = \\dfrac{${powInt(pn, k)}}{${powInt(pd, k)}}$, and $(1-p)^{${n - k}} = \\dfrac{${powInt(qn, n - k)}}{${powInt(pd, n - k)}}$.`,
          `Multiply and simplify to obtain $${answer}$.`,
        ],
        hint: `Multiply the number of arrangements by $p^{${k}} (1-p)^{${n - k}}$.`,
        formatConstraint: "simplified-fraction",
      },
      mistakes,
    );
  }

  function makeMastery(rng: Rng): ProblemDraft {
    const n = randInt(rng, 4, 6);
    const a = randInt(rng, 2, 3);
    const b = a === 2 ? 3 : 2;

    const validKs: number[] = [];
    for (let k = 1; k < n; k += 1) {
      if (k !== n - k) validKs.push(k);
    }
    const k = pick(rng, validKs);

    const coeff = binom(n, k);
    const powA = powInt(a, k);
    const powB = powInt(b, n - k);
    const ansVal = coeff * powA * powB;
    const answer = String(ansVal);

    const candidates = [
      {
        id: "swapped-term-powers",
        value: coeff * powInt(a, n - k) * powInt(b, k),
        diagnosis: "The exponents attached to the two variables were exchanged for this term.",
      },
      {
        id: "constant-full-power",
        value: coeff * powA * powInt(b, n),
        diagnosis:
          "The second variable was raised to the total exponent instead of the exponent belonging to its term.",
      },
      {
        id: "variable-coefficient-full-power",
        value: coeff * powInt(a, n) * powB,
        diagnosis:
          "The first variable was raised to the total exponent instead of the exponent belonging to its term.",
      },
      {
        id: "coefficient-omitted-term",
        value: powA * powB,
        diagnosis: "The counting factor for arrangements was omitted from the term.",
      },
      {
        id: "counting-factor-added",
        value: ansVal + coeff,
        diagnosis: "An extra copy of the counting factor was added to the evaluated result.",
      },
    ];

    const seenValues = new Set<number>([ansVal]);
    const selected: typeof candidates = [];
    for (const candidate of candidates) {
      if (selected.length >= 3) break;
      if (seenValues.has(candidate.value)) continue;
      seenValues.add(candidate.value);
      selected.push(candidate);
    }

    const mistakes: MistakePattern[] = selected.map((candidate) => ({
      id: candidate.id,
      answer: String(candidate.value),
      diagnosis: candidate.diagnosis,
    }));

    return attachMentor(
      "binomial-theorem-mastery",
      {
        prompt: `Find the $a^{${k}} b^{${n - k}}$ term in $(a + b)^{${n}}$, then evaluate it for $a = ${a}$ and $b = ${b}$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          selected.map((candidate) => String(candidate.value)),
        ),
        steps: [
          `The coefficient of the $a^{${k}} b^{${n - k}}$ term is $\\binom{${n}}{${k}} = ${coeff}$.`,
          `Substitute the values to get $${coeff} \\cdot ${a}^{${k}} \\cdot ${b}^{${n - k}} = ${coeff} \\cdot ${powA} \\cdot ${powB}$.`,
          `Multiply to obtain $${answer}$.`,
        ],
        hint: `The coefficient is $\\binom{${n}}{${k}}$, and the exponents add to ${n}.`,
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }

  return (rng: Rng, difficulty?: DifficultyLevel, patternId?: string): ProblemDraft => {
    if (patternId === "binomial-probability-warmup") return makeProbability(rng, 3, 3, "binomial-probability-warmup");
    if (patternId === "binomial-probability-core") return makeProbability(rng, 4, 6, "binomial-probability-core");
    if (patternId === "binomial-theorem-mastery") return makeMastery(rng);
    if (difficulty === 1) return makeProbability(rng, 3, 3, "binomial-probability-warmup");
    if (difficulty === 2) return makeProbability(rng, 4, 6, "binomial-probability-core");
    if (difficulty === 3) return makeMastery(rng);
    const roll = rng();
    if (roll < 0.34) return makeProbability(rng, 3, 3, "binomial-probability-warmup");
    if (roll < 0.67) return makeProbability(rng, 4, 6, "binomial-probability-core");
    return makeMastery(rng);
  };
}
