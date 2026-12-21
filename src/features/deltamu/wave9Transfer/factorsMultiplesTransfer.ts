import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intDistractors(ans: number, wrongs: readonly number[]): string[] {
  const used = new Set<number>([ans]);
  const out: string[] = [];
  for (const w of [...wrongs, ans + 1, ans - 1, ans + 2, ans - 2, ans + 3, ans - 3, -ans]) {
    if (!Number.isFinite(w) || used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 6) break;
  }
  return out;
}

function distinctExponent(
  tools: CalcExpansionTools,
  rng: Rng,
  excluded: number,
): number {
  const others = [1, 2, 3, 4].filter((v) => v !== excluded);
  return others[tools.randInt(rng, 0, others.length - 1)];
}

const COPRIME_PAIRS: readonly [number, number][] = [
  [2, 3],
  [2, 5],
  [3, 4],
  [3, 5],
  [3, 7],
  [4, 5],
  [5, 6],
];

export function createFactorsMultiplesTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const pair = tools.pick(rng, COPRIME_PAIRS);
      const p = pair[0];
      const q = pair[1];
      const g = tools.randInt(rng, 2, 7);
      const aNum = g * p;
      const bNum = g * q;
      const lcmVal = g * p * q;
      const ans = String(bNum);
      const mistakes: MistakePattern[] = [
        {
          id: "returned-lcm",
          answer: String(lcmVal),
          diagnosis: "The least common multiple itself was returned instead of solving the product identity for the missing number.",
        },
        {
          id: "returned-known-number",
          answer: String(aNum),
          diagnosis: "The known number was returned instead of the missing number that pairs with it.",
        },
      ];
      return tools.attachMentor(
        "transfer-factors-multiples-d1",
        {
          prompt:
            "Suppose " +
            tex("a = " + aNum) +
            " and " +
            tex("\\gcd(a, b) = " + g) +
            " and " +
            tex("\\operatorname{lcm}(a, b) = " + lcmVal) +
            ". Use " +
            tex("a \\cdot b = \\gcd(a, b) \\cdot \\operatorname{lcm}(a, b)") +
            " to find " +
            tex("b") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(bNum, [lcmVal, p * q, aNum, g, bNum + 1, bNum - 1]),
          ),
          hint: "Multiply the greatest common factor by the least common multiple, then divide by the known number.",
          steps: [
            "Use the identity to get " + tex("a \\cdot b = " + g + " \\cdot " + lcmVal) + ".",
            "Divide both sides by " + tex(String(aNum)) + " to obtain " + tex("b = " + bNum) + ".",
            "Check that " +
              tex("a = " + g + " \\cdot " + p) +
              " and " +
              tex("b = " + g + " \\cdot " + q) +
              " share only the factor " +
              tex(String(g)) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const mode = tools.pick(rng, ["gcd", "divisors"] as const);
      const a = tools.randInt(rng, 1, 4);
      const c = distinctExponent(tools, rng, a);
      const bExp = tools.randInt(rng, 1, 4);
      const dExp = distinctExponent(tools, rng, bExp);
      const nValue = 2 ** a * (3 ** bExp);
      const mValue = 2 ** c * (3 ** dExp);

      if (mode === "gcd") {
        const minA = Math.min(a, c);
        const minB = Math.min(bExp, dExp);
        const maxA = Math.max(a, c);
        const maxB = Math.max(bExp, dExp);
        const gcdVal = 2 ** minA * (3 ** minB);
        const lcmVal = 2 ** maxA * (3 ** maxB);
        const ans = String(gcdVal);
        const mistakes: MistakePattern[] = [
          {
            id: "used-max-exponents",
            answer: String(lcmVal),
            diagnosis: "The largest exponents were used, which gives the least common multiple rather than the greatest common divisor.",
          },
          {
            id: "returned-first-number",
            answer: String(nValue),
            diagnosis: "One of the given numbers was returned instead of combining the shared prime factors with their smaller exponents.",
          },
        ];
        return tools.attachMentor(
          "transfer-factors-multiples-d2-gcd",
          {
            prompt:
              "Let " +
              tex("n = 2^{" + a + "} \\cdot 3^{" + bExp + "} = " + nValue) +
              " and " +
              tex("m = 2^{" + c + "} \\cdot 3^{" + dExp + "} = " + mValue) +
              ". Find " +
              tex("\\gcd(n, m)") +
              ".",
            answer: ans,
            acceptableAnswers: [ans],
            choices: tools.makeChoices(
              rng,
              ans,
              intDistractors(gcdVal, [lcmVal, nValue, mValue, nValue * mValue, gcdVal + 1, gcdVal - 1]),
            ),
            hint: "For each prime, keep the smaller exponent in the greatest common divisor.",
            steps: [
              "Compare the exponents of " + tex("2") + ": use " + tex("\\min(" + a + ", " + c + ") = " + minA) + ".",
              "Compare the exponents of " + tex("3") + ": use " + tex("\\min(" + bExp + ", " + dExp + ") = " + minB) + ".",
              "Combine the shared factors to get " + tex("\\gcd(n, m) = 2^{" + minA + "} \\cdot 3^{" + minB + "} = " + gcdVal) + ".",
            ],
            formatConstraint: "evaluated-integer",
          },
          mistakes,
        );
      }

      const divisorCount = (a + 1) * (bExp + 1);
      const ans = String(divisorCount);
      const mistakes: MistakePattern[] = [
        {
          id: "multiplied-exponents",
          answer: String(a * bExp),
          diagnosis: "The exponents themselves were multiplied instead of increasing each exponent by one before multiplying.",
        },
        {
          id: "added-exponents",
          answer: String(a + bExp),
          diagnosis: "The exponents were added instead of counting the choices for each prime factor separately.",
        },
      ];
      return tools.attachMentor(
        "transfer-factors-multiples-d2-divisors",
        {
          prompt:
            "How many positive divisors does " +
            tex("n = 2^{" + a + "} \\cdot 3^{" + bExp + "} = " + nValue) +
            " have?",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(divisorCount, [a * bExp, a + bExp, (a + 1) + (bExp + 1), nValue, divisorCount + 1, divisorCount - 1]),
          ),
          hint: "For each prime power, the exponent in a divisor can range from zero up to the exponent in the number.",
          steps: [
            "The exponent of " + tex("2") + " in a divisor can be " + tex("0, 1, \\ldots, " + a) + ", giving " + tex(String(a + 1)) + " choices.",
            "The exponent of " + tex("3") + " in a divisor can be " + tex("0, 1, \\ldots, " + bExp) + ", giving " + tex(String(bExp + 1)) + " choices.",
            "Multiply the independent choices to get " + tex("(" + (a + 1) + ")(" + (bExp + 1) + ") = " + divisorCount) + " divisors.",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const a = tools.randInt(rng, 1, 3);
    const bExp = tools.randInt(rng, 1, 3);
    const cExp = tools.randInt(rng, 1, 3);
    const d = distinctExponent(tools, rng, a);
    const e = distinctExponent(tools, rng, bExp);
    const f = distinctExponent(tools, rng, cExp);
    const nValue = 2 ** a * (3 ** bExp) * (5 ** cExp);
    const mValue = 2 ** d * (3 ** e) * (5 ** f);
    const maxA = Math.max(a, d);
    const maxB = Math.max(bExp, e);
    const maxC = Math.max(cExp, f);
    const minA = Math.min(a, d);
    const minB = Math.min(bExp, e);
    const minC = Math.min(cExp, f);
    const lcmVal = 2 ** maxA * (3 ** maxB) * (5 ** maxC);
    const gcdVal = 2 ** minA * (3 ** minB) * (5 ** minC);
    const ans = String(lcmVal);
    const mistakes: MistakePattern[] = [
      {
        id: "used-min-exponents",
        answer: String(gcdVal),
        diagnosis: "The smaller exponents were used, which gives the greatest common divisor rather than the least common multiple.",
      },
      {
        id: "multiplied-numbers",
        answer: String(nValue * mValue),
        diagnosis: "The two numbers were multiplied without removing the shared prime factors that should appear only once with their larger exponent.",
      },
    ];
    return tools.attachMentor(
      "transfer-factors-multiples-d3",
      {
        prompt:
          "Let " +
          tex("n = 2^{" + a + "} \\cdot 3^{" + bExp + "} \\cdot 5^{" + cExp + "} = " + nValue) +
          " and " +
          tex("m = 2^{" + d + "} \\cdot 3^{" + e + "} \\cdot 5^{" + f + "} = " + mValue) +
          ". Find " +
          tex("\\operatorname{lcm}(n, m)") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          intDistractors(lcmVal, [gcdVal, nValue * mValue, nValue, mValue, lcmVal + 1, lcmVal - 1]),
        ),
        hint: "For each prime, keep the larger exponent in the least common multiple.",
        steps: [
          "For " + tex("2") + ", use the larger exponent " + tex("\\max(" + a + ", " + d + ") = " + maxA) + ".",
          "For " + tex("3") + ", use the larger exponent " + tex("\\max(" + bExp + ", " + e + ") = " + maxB) + ".",
          "For " + tex("5") + ", use the larger exponent " + tex("\\max(" + cExp + ", " + f + ") = " + maxC) + ".",
          "Combine the factors to get " + tex("\\operatorname{lcm}(n, m) = 2^{" + maxA + "} \\cdot 3^{" + maxB + "} \\cdot 5^{" + maxC + "} = " + lcmVal) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
