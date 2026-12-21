import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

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

function intDistractors(ans: number, wrongs: readonly number[]): string[] {
  const seen = new Set<number>([ans]);
  const out: string[] = [];
  for (const value of [...wrongs, ans + 1, ans - 1, ans + 2, ans - 2, ans + 3, ans * 2, ans + 4]) {
    if (value > 0 && !seen.has(value)) {
      seen.add(value);
      out.push(String(value));
      if (out.length >= 6) break;
    }
  }
  return out;
}

function makeFracDistractors(
  tools: CalcExpansionTools,
  ans: string,
  candidates: readonly (readonly [number, number])[],
): string[] {
  const used = new Set<string>([ans]);
  const out: string[] = [];
  const pool: (readonly [number, number])[] = [
    ...candidates,
    [1, 2],
    [2, 1],
    [3, 2],
    [2, 3],
    [4, 3],
    [3, 4],
    [5, 2],
    [2, 5],
    [5, 3],
    [3, 5],
    [7, 2],
    [2, 7],
    [9, 4],
    [6, 5],
    [5, 6],
  ];
  for (const [num, den] of pool) {
    if (num <= 0 || den <= 0) continue;
    const value = tools.formatFrac(num, den);
    if (used.has(value)) continue;
    used.add(value);
    out.push(value);
    if (out.length >= 6) break;
  }
  return out;
}

export function createFractionMulDivTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const n2 = tools.randInt(rng, 2, 6);
      const m = tools.randInt(rng, 2, 7);
      const k = m * n2;
      let d1 = 3;
      for (let attempt = 0; attempt < 20; attempt += 1) {
        const candidate = tools.randInt(rng, 3, 9);
        if (gcd(candidate, n2) === 1 && candidate !== m) {
          d1 = candidate;
          break;
        }
      }
      if (gcd(d1, n2) !== 1 || d1 === m) {
        for (let cand = 3; cand <= 9; cand += 1) {
          if (gcd(cand, n2) === 1 && cand !== m) {
            d1 = cand;
            break;
          }
        }
      }
      const ans = String(k);
      const expr = "\\frac{k}{" + d1 + "} \\div \\frac{" + m + "}{" + d1 + "} = " + n2;
      const mistakes: MistakePattern[] = [
        {
          id: "multiplied-by-denominator",
          answer: String(n2 * d1),
          diagnosis:
            "The missing numerator equals the quotient times the divisor numerator, not times the shared denominator.",
        },
        {
          id: "returned-divisor-numerator",
          answer: String(m),
          diagnosis: "Returning the divisor numerator skips scaling the target quotient by that factor.",
        },
      ];
      return tools.attachMentor(
        "transfer-fraction-mul-div-d1",
        {
          prompt: "Find the positive integer " + tex("k") + " so that " + tex(expr) + ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(k, [n2 * d1, m, n2 + m])),
          hint: "Dividing by a fraction means multiplying by its reciprocal, so the shared denominators cancel.",
          steps: [
            "Rewrite the division using the reciprocal: " +
              tex("\\frac{k}{" + d1 + "} \\times \\frac{" + d1 + "}{" + m + "} = " + n2) +
              ".",
            "Cancel the common denominator " + tex(String(d1)) + " to get " + tex("\\frac{k}{" + m + "} = " + n2) + ".",
            "Multiply both sides by " + tex(String(m)) + " to obtain " + tex("k = " + k) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      let a = 2;
      let b = 3;
      let c = 4;
      let d = 5;
      let e = 6;
      let f = 7;
      let rNum = 5;
      let rDen = 7;
      for (let attempt = 0; attempt < 40; attempt += 1) {
        const candA = tools.randInt(rng, 2, 9);
        const candB = tools.randInt(rng, 2, 9);
        const candC = tools.randInt(rng, 2, 9);
        const candD = tools.randInt(rng, 2, 9);
        const candE = tools.randInt(rng, 2, 9);
        const candF = tools.randInt(rng, 2, 9);
        if (candA === candB || candC === candD || candE === candF) continue;
        const num = candA * candD * candE;
        const den = candB * candC * candF;
        const g = gcd(num, den);
        const rn = num / g;
        const rd = den / g;
        if (rd === 1 || rn === 1) continue;
        const correctStr = tools.formatFrac(rn, rd);
        const flippedFirstStr = tools.formatFrac(candB * candC * candE, candA * candD * candF);
        const forgotStr = tools.formatFrac(candA * candC * candE, candB * candD * candF);
        if (flippedFirstStr === correctStr || forgotStr === correctStr || flippedFirstStr === forgotStr) {
          continue;
        }
        a = candA;
        b = candB;
        c = candC;
        d = candD;
        e = candE;
        f = candF;
        rNum = rn;
        rDen = rd;
        break;
      }
      const ans = tools.formatFrac(rNum, rDen);
      const flippedFirst = tools.formatFrac(b * c * e, a * d * f);
      const forgotFlip = tools.formatFrac(a * c * e, b * d * f);
      const expr =
        "\\frac{" + a + "}{" + b + "} \\div \\frac{" + c + "}{" + d + "} \\times \\frac{" + e + "}{" + f + "}";
      const mistakes: MistakePattern[] = [
        {
          id: "flipped-first-fraction",
          answer: flippedFirst,
          diagnosis: "Flip only the divisor fraction, not the starting dividend fraction.",
        },
        {
          id: "forgot-reciprocal",
          answer: forgotFlip,
          diagnosis: "Multiplying by the divisor instead of its reciprocal keeps the wrong scaling orientation.",
        },
      ];
      return tools.attachMentor(
        "transfer-fraction-mul-div-d2",
        {
          prompt: "Evaluate " + tex(expr) + " and write your answer as a simplified fraction.",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            makeFracDistractors(tools, ans, [
              [b * c * e, a * d * f],
              [a * c * e, b * d * f],
              [rNum + 1, rDen],
              [rNum, rDen + 1],
              [rDen, rNum],
            ]),
          ),
          hint: "Flip only the divisor fraction, then multiply numerators and denominators and reduce.",
          steps: [
            "Rewrite the division as multiplication by the reciprocal: " +
              tex(
                "\\frac{" + a + "}{" + b + "} \\times \\frac{" + d + "}{" + c + "} \\times \\frac{" + e + "}{" + f + "}",
              ) +
              ".",
            "Multiply across to get " +
              tex("\\frac{" + a * d * e + "}{" + b * c * f + "}") +
              ".",
            "Reduce by the greatest common factor to obtain " + tex("\\frac{" + rNum + "}{" + rDen + "}") + ".",
          ],
          formatConstraint: "simplified-fraction",
        },
        mistakes,
      );
    }

    const k = tools.randInt(rng, 2, 5);
    const m = tools.randInt(rng, 2, 5);
    let b = 3;
    let c = 4;
    for (let attempt = 0; attempt < 30; attempt += 1) {
      const candB = tools.randInt(rng, 2, 6);
      const candC = tools.randInt(rng, 2, 6);
      const candA = m * candC;
      const candD = k * candB;
      const flawed = tools.formatFrac(candA * candC, candB * candD);
      const flippedBoth = tools.formatFrac(candB * candD, candA * candC);
      const qStr = String(k * m);
      if (flawed !== qStr && flippedBoth !== qStr && flawed !== flippedBoth) {
        b = candB;
        c = candC;
        break;
      }
    }
    const a = m * c;
    const d = k * b;
    const q = k * m;
    const ans = String(q);
    const expr = "\\frac{" + a + "}{" + b + "} \\div \\frac{" + c + "}{" + d + "}";
    const mistakes: MistakePattern[] = [
      {
        id: "multiplied-straight-across",
        answer: tools.formatFrac(a * c, b * d),
        diagnosis: "Multiplying straight across ignores the reciprocal needed when dividing by a fraction.",
      },
      {
        id: "flipped-both-fractions",
        answer: tools.formatFrac(b * d, a * c),
        diagnosis: "Flipping both fractions reverses the quotient instead of flipping only the divisor.",
      },
    ];
    return tools.attachMentor(
      "transfer-fraction-mul-div-d3",
      {
        prompt:
          "A student computed " +
          tex(expr) +
          " by multiplying straight across without flipping the divisor. Find the true exact value.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, intDistractors(q, [k + m, Math.abs(k - m) || q + 1, k * m + 2])),
        hint: "Keep the first fraction, multiply by the reciprocal of the divisor, then cancel common factors.",
        steps: [
          "Multiply by the reciprocal of the divisor: " +
            tex("\\frac{" + a + "}{" + b + "} \\times \\frac{" + d + "}{" + c + "}") +
            ".",
          "Cancel common factors: " +
            tex("\\frac{" + a + "}{" + c + "} = " + m) +
            " and " +
            tex("\\frac{" + d + "}{" + b + "} = " + k) +
            ".",
          "Multiply to get " + tex(m + " \\times " + k + " = " + q) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
