export interface LabMission<P> {
  id: string;
  difficulty: 1 | 2 | 3;
  xpBonus: number;
  title: string;
  prompt: string;
  hint: string;
  insightBridge: string;
  initialParams: P;
  solutionParams: P;
  checkWin: (params: P) => boolean;
}

export interface NumberTheoryModParams {
  a: number;
  b: number;
  modulus: number;
}

export interface EuclidStep {
  dividend: number;
  divisor: number;
  quotient: number;
  remainder: number;
}

export interface NumberTheoryModAnalysis {
  a: number;
  b: number;
  modulus: number;
  gcd: number;
  lcm: number;
  isCoprime: boolean;
  euclidSteps: EuclidStep[];
  aModM: number;
  bModM: number;
  sumModM: number;
  prodModM: number;
  modInverse: number | null;
  formulaLatex: string;
  summaryText: string;
}

function sanitizeInteger(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  const rounded = Math.round(value);
  if (rounded < min) {
    return min;
  }
  if (rounded > max) {
    return max;
  }
  return rounded;
}

function computeGcd(x: number, y: number): number {
  let p = Math.abs(x);
  let q = Math.abs(y);
  while (q !== 0) {
    const r = p % q;
    p = q;
    q = r;
  }
  return p;
}

export function analyzeNumberTheoryMod(
  params: NumberTheoryModParams,
): NumberTheoryModAnalysis {
  const source: unknown = params;
  let rawA: unknown;
  let rawB: unknown;
  let rawModulus: unknown;
  if (typeof source === "object" && source !== null) {
    const record = source as NumberTheoryModParams;
    rawA = record.a;
    rawB = record.b;
    rawModulus = record.modulus;
  }

  const a = sanitizeInteger(rawA, 1, 48, 36);
  const b = sanitizeInteger(rawB, 1, 48, 24);
  const modulus = sanitizeInteger(rawModulus, 2, 16, 7);

  const euclidSteps: EuclidStep[] = [];
  let dividend = Math.max(a, b);
  let divisor = Math.min(a, b);
  while (divisor !== 0) {
    const quotient = Math.floor(dividend / divisor);
    const remainder = dividend % divisor;
    euclidSteps.push({ dividend, divisor, quotient, remainder });
    dividend = divisor;
    divisor = remainder;
  }
  const gcd = dividend;
  const lcm = Math.round((a * b) / gcd);
  const isCoprime = gcd === 1;

  const aModM = a % modulus;
  const bModM = b % modulus;
  const sumModM = (a + b) % modulus;
  const prodModM = (a * b) % modulus;

  let modInverse: number | null = null;
  if (computeGcd(a, modulus) === 1) {
    for (let candidate = 1; candidate < modulus; candidate += 1) {
      if ((a * candidate) % modulus === 1) {
        modInverse = candidate;
        break;
      }
    }
  }

  let formulaLatex =
    `\\gcd(${a}, ${b}) = ${gcd}, \\quad \\operatorname{lcm}(${a}, ${b}) = ${lcm}, \\quad ${a} \\equiv ${aModM} \\pmod{${modulus}}, \\quad ${b} \\equiv ${bModM} \\pmod{${modulus}}`;
  if (modInverse !== null) {
    formulaLatex += `, \\quad ${a} \\cdot ${modInverse} \\equiv 1 \\pmod{${modulus}}`;
  }

  const inverseText: string =
    modInverse === null
      ? ""
      : `, and the inverse of $a$ modulo ${modulus} is $` +
        modInverse.toString() +
        `$`;

  const summaryText: string =
    `For $a=${a}$ and $b=${b}$, the Euclidean algorithm gives $\\gcd(${a},${b})=${gcd}$ and $\\operatorname{lcm}(${a},${b})=${lcm}$` +
    inverseText +
    `. Modulo ${modulus}, $a \\equiv ${aModM} \\pmod{${modulus}}$ and $b \\equiv ${bModM} \\pmod{${modulus}}$, so the sum is $\\equiv ${sumModM} \\pmod{${modulus}}$ and the product is $\\equiv ${prodModM} \\pmod{${modulus}}$.`;

  return {
    a,
    b,
    modulus,
    gcd,
    lcm,
    isCoprime,
    euclidSteps,
    aModM,
    bModM,
    sumModM,
    prodModM,
    modInverse,
    formulaLatex,
    summaryText,
  };
}

export const NUMBER_THEORY_MOD_MISSIONS: readonly LabMission<NumberTheoryModParams>[] = [
  {
    id: "number-theory-mod-euclid",
    difficulty: 1,
    xpBonus: 15,
    title: "Euclid's greatest common divisor: $\\gcd(36, 24)=12$",
    prompt:
      "Set $a=36$ and $b=24$ with modulus $7$ so the Euclidean algorithm ends with $\\gcd(36,24)=12$.",
    hint:
      "Use $36 \\div 24 = 1$ with remainder $12$, then $24 \\div 12 = 2$ with remainder $0$.",
    insightBridge:
      "Repeated division by remainders shrinks the pair until the last nonzero divisor is $\\gcd(36,24)=12$, and then $\\operatorname{lcm}(36,24)=72$.",
    initialParams: { a: 12, b: 18, modulus: 5 },
    solutionParams: { a: 36, b: 24, modulus: 7 },
    checkWin: (params) => {
      const analysis = analyzeNumberTheoryMod(params);
      return analysis.a === 36 && analysis.b === 24 && analysis.modulus === 7;
    },
  },
  {
    id: "number-theory-mod-coprime-inverse",
    difficulty: 2,
    xpBonus: 15,
    title: "Coprime pair with a modular inverse: $\\gcd(25, 12)=1$",
    prompt:
      "Set $a=25$, $b=12$, and modulus $7$ to make $a$ and $b$ coprime and give $a$ an inverse modulo $7$.",
    hint:
      "Check $\\gcd(25,12)=1$ and use $25 \\equiv 4 \\pmod{7}$ with inverse $2$ because $4 \\times 2 \\equiv 1 \\pmod{7}$.",
    insightBridge:
      "When $\\gcd(a,m)=1$, the residues $a$ and $m$ share no factor, so some multiple of $a$ lands on $1$ modulo $m$.",
    initialParams: { a: 36, b: 24, modulus: 7 },
    solutionParams: { a: 25, b: 12, modulus: 7 },
    checkWin: (params) => {
      const analysis = analyzeNumberTheoryMod(params);
      return analysis.a === 25 && analysis.b === 12 && analysis.modulus === 7;
    },
  },
  {
    id: "number-theory-mod-clock-sum",
    difficulty: 3,
    xpBonus: 15,
    title: "Clock arithmetic: $(36+28) \\equiv 0 \\pmod{8}$",
    prompt:
      "Set $a=36$, $b=28$, and modulus $8$ so that $a \\equiv 4 \\pmod{8}$, $b \\equiv 4 \\pmod{8}$, and the sum wraps to $0 \\pmod{8}$.",
    hint:
      "Reduce first: $36 \\equiv 4 \\pmod{8}$ and $28 \\equiv 4 \\pmod{8}$, then $4+4=8$ reaches the next full turn.",
    insightBridge:
      "Addition on a clock depends only on remainders, so $36+28 \\equiv 4+4 \\equiv 0 \\pmod{8}$ even though $36+28=64$.",
    initialParams: { a: 36, b: 24, modulus: 7 },
    solutionParams: { a: 36, b: 28, modulus: 8 },
    checkWin: (params) => {
      const analysis = analyzeNumberTheoryMod(params);
      return analysis.a === 36 && analysis.b === 28 && analysis.modulus === 8;
    },
  },
];
