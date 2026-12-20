import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function gcd(x: number, y: number): number {
  let a = Math.abs(x);
  let b = Math.abs(y);
  while (b !== 0) {
    const remainder = a % b;
    a = b;
    b = remainder;
  }
  return a;
}

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

function modInverse(a: number, m: number): number {
  let oldR = mod(a, m);
  let r = m;
  let oldS = 1;
  let s = 0;
  while (r !== 0) {
    const q = Math.floor(oldR / r);
    const nextR = oldR - q * r;
    const nextS = oldS - q * s;
    oldR = r;
    r = nextR;
    oldS = s;
    s = nextS;
  }
  return mod(oldS, m);
}

function distinctNumericDistractors(answer: number, candidates: number[]): string[] {
  const used = new Set<number>([answer]);
  const out: string[] = [];
  const extras = [answer + 1, answer - 1, answer + 2, answer - 2, answer + 3, answer - 3, answer + 4];
  for (const v of [...candidates, ...extras]) {
    if (!Number.isFinite(v) || used.has(v)) continue;
    used.add(v);
    out.push(String(v));
    if (out.length >= 4) break;
  }
  return out;
}

export function createModularArithmeticNumberTheoryGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel, patternId?: string) => ProblemDraft {
  const { makeChoices, attachMentor } = tools;

  function warmup(rng: Rng): ProblemDraft {
    let a = 5;
    let b = 4;
    let m = 7;
    let answerVal = 2;
    let residueDistractor = 5;
    let negativeDistractor = -5;
    let quotientDistractor = 4;
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const candM = 7 + Math.floor(rng() * 5);
      const candA = 3 + Math.floor(rng() * 6);
      const candB = 2 + Math.floor(rng() * 5);
      const candAns = mod(candA + candB, candM);
      const candResidue = candA % candM;
      const candNegative = candAns - candM;
      const candQuotient = Math.floor((candA + candB) / candM);
      const values = [candAns, candResidue, candNegative, candQuotient];
      if (new Set(values).size === 4 && candQuotient !== candAns) {
        a = candA;
        b = candB;
        m = candM;
        answerVal = candAns;
        residueDistractor = candResidue;
        negativeDistractor = candNegative;
        quotientDistractor = candQuotient;
        break;
      }
    }
    const answer = String(answerVal);
    const mistakes: MistakePattern[] = [
      {
        id: "warmup-residue-of-first-term",
        answer: String(residueDistractor),
        diagnosis: "Reduced only the first term and forgot to include the second term before taking the remainder.",
      },
      {
        id: "warmup-negative-representative",
        answer: String(negativeDistractor),
        diagnosis: "Gave a negative representative instead of converting it to the least nonnegative residue.",
      },
      {
        id: "warmup-quotient-instead-of-residue",
        answer: String(quotientDistractor),
        diagnosis: "Reported the quotient from division instead of reporting the remainder.",
      },
    ];
    return attachMentor(
      "modular-arithmetic-warmup",
      {
        prompt: `Compute $(${a} + ${b})$ modulo $${m}$. Give the least nonnegative residue.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctNumericDistractors(answerVal, [
            residueDistractor,
            negativeDistractor,
            quotientDistractor,
            mod(a - b, m),
          ]),
        ),
        hint: `Add $${a}$ and $${b}$ first, then divide by $${m}$ and keep the nonnegative remainder.`,
        steps: [
          `Add the two integers: $${a} + ${b} = ${a + b}$.`,
          `Divide $${a + b}$ by $${m}$ and take the remainder.`,
          `The least nonnegative residue is $${answerVal}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }

  function core(rng: Rng): ProblemDraft {
    let a = 2;
    let k = 8;
    let m = 7;
    let answerVal = 4;
    let swapped = 1;
    let exponentReduced = 2;
    let wrongModulus = 0;
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const candA = 2 + Math.floor(rng() * 4);
      const candK = 6 + Math.floor(rng() * 5);
      const candM = 5 + Math.floor(rng() * 4);
      if (gcd(candA, candM) !== 1 || candA % candM === 0 || candA % candM === 1) continue;
      const candAns = mod(Math.pow(candA, candK), candM);
      const candSwapped = mod(Math.pow(candK, candA), candM);
      const candExponentReduced = mod(Math.pow(candA, candK % candM), candM);
      const candWrongModulus = mod(Math.pow(candA, candK), candM + 1);
      if (candAns === Math.pow(candA % candM, candK)) continue;
      const values = [candAns, candSwapped, candExponentReduced, candWrongModulus];
      if (new Set(values).size !== 4) continue;
      a = candA;
      k = candK;
      m = candM;
      answerVal = candAns;
      swapped = candSwapped;
      exponentReduced = candExponentReduced;
      wrongModulus = candWrongModulus;
      break;
    }
    const answer = String(answerVal);
    const mistakes: MistakePattern[] = [
      {
        id: "core-swapped-base-exponent",
        answer: String(swapped),
        diagnosis: "Swapped the base and the exponent before reducing modulo the given modulus.",
      },
      {
        id: "core-reduced-exponent-by-modulus",
        answer: String(exponentReduced),
        diagnosis: "Reduced the exponent directly by the modulus instead of following the power cycle length.",
      },
      {
        id: "core-used-wrong-modulus",
        answer: String(wrongModulus),
        diagnosis: "Reduced with a neighboring modulus rather than the modulus stated in the problem.",
      },
    ];
    return attachMentor(
      "modular-arithmetic-core",
      {
        prompt: `Find $${a}^{${k}} \\pmod{${m}}$ as a least nonnegative residue.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctNumericDistractors(answerVal, [swapped, exponentReduced, wrongModulus, a % m]),
        ),
        hint: `Reduce the base $${a}$ modulo $${m}$ and trace the repeating power cycle.`,
        steps: [
          `Reduce the base modulo $${m}$: $${a} \\equiv ${a % m} \\pmod{${m}}$.`,
          `Track consecutive powers modulo $${m}$ until the cycle repeats.`,
          `Use the cycle position for exponent $${k}$ to get $${answerVal}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    let a = 3;
    let b = 7;
    let m = 10;
    let answerVal = 9;
    let noInverseDistractor = 2;
    let reciprocalDistractor = 3;
    let quotientDistractor = 1;
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const candA = 3 + Math.floor(rng() * 6);
      const candB = 5 + Math.floor(rng() * 5);
      const candM = 10 + Math.floor(rng() * 4);
      if (candA === candB || gcd(candA, candM) !== 1 || gcd(candB, candM) !== 1) continue;
      const candInvA = modInverse(candA, candM);
      const candAns = mod(candInvA * candB, candM);
      const candNoInverse = mod(Math.floor(candB / candA), candM);
      const candReciprocal = modInverse(candB, candM);
      const candQuotient = Math.floor((candInvA * candB) / candM);
      const values = [candAns, candNoInverse, candReciprocal, candQuotient];
      if (new Set(values).size !== 4) continue;
      a = candA;
      b = candB;
      m = candM;
      answerVal = candAns;
      noInverseDistractor = candNoInverse;
      reciprocalDistractor = candReciprocal;
      quotientDistractor = candQuotient;
      break;
    }
    const invA = modInverse(a, m);
    const answer = String(answerVal);
    const mistakes: MistakePattern[] = [
      {
        id: "mastery-divided-without-inverse",
        answer: String(noInverseDistractor),
        diagnosis: "Divided as if the congruence were an ordinary equation instead of multiplying by a modular inverse.",
      },
      {
        id: "mastery-inverted-wrong-coefficient",
        answer: String(reciprocalDistractor),
        diagnosis: "Inverted the right-hand constant instead of inverting the coefficient multiplying the unknown.",
      },
      {
        id: "mastery-reported-quotient",
        answer: String(quotientDistractor),
        diagnosis: "Reported an ordinary division quotient instead of reducing the inverse product modulo the modulus.",
      },
    ];
    return attachMentor(
      "modular-arithmetic-mastery",
      {
        prompt: `Solve $${a}x \\equiv ${b} \\pmod{${m}}$ for the unique integer $x$ with $0 \\le x < ${m}$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctNumericDistractors(answerVal, [
            noInverseDistractor,
            reciprocalDistractor,
            quotientDistractor,
            mod(b - a, m),
          ]),
        ),
        hint: `Find the inverse of $${a}$ modulo $${m}$, multiply it by $${b}$, then reduce modulo $${m}$.`,
        steps: [
          `Find the modular inverse: $${a} \\cdot ${invA} \\equiv 1 \\pmod{${m}}$, so $${a}^{-1} \\equiv ${invA}$.`,
          `Multiply both sides by $${invA}$: $x \\equiv ${invA} \\cdot ${b} = ${invA * b} \\pmod{${m}}$.`,
          `Reduce modulo $${m}$ to obtain $x = ${answerVal}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }

  return (rng: Rng, difficulty?: DifficultyLevel, patternId?: string): ProblemDraft => {
    if (patternId === "modular-arithmetic-warmup") return warmup(rng);
    if (patternId === "modular-arithmetic-core") return core(rng);
    if (patternId === "modular-arithmetic-mastery") return mastery(rng);
    if (difficulty === 1) return warmup(rng);
    if (difficulty === 2) return core(rng);
    if (difficulty === 3) return mastery(rng);
    const roll = rng();
    if (roll < 0.34) return warmup(rng);
    if (roll < 0.67) return core(rng);
    return mastery(rng);
  };
}
