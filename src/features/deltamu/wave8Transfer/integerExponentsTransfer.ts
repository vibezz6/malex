import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intDistractors(answer: number, candidates: readonly number[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const candidate of candidates) {
    if (!Number.isInteger(candidate)) {
      continue;
    }
    const text = String(candidate);
    if (candidate === answer || seen.has(text)) {
      continue;
    }
    seen.add(text);
    result.push(text);
  }
  let offset = 6;
  while (result.length < 5) {
    const candidate = answer + offset;
    const text = String(candidate);
    if (!seen.has(text)) {
      seen.add(text);
      result.push(text);
    }
    offset += 1;
  }
  return result.slice(0, Math.max(5, result.length));
}

function fracDistractors(
  ansNum: number,
  ansDen: number,
  formatFrac: (num: number, den: number) => string,
): string[] {
  const answerText = formatFrac(ansNum, ansDen);
  const pairs: Array<[number, number]> = [
    [ansNum + 1, ansDen],
    [ansNum + 2, ansDen],
    [ansNum + 3, ansDen],
    [ansNum + 4, ansDen],
    [ansNum + 5, ansDen],
    [ansNum + ansDen, ansDen],
    [ansNum, ansDen + 1],
    [ansNum + 1, ansDen + 1],
    [ansNum + 2, ansDen + 1],
    [ansNum + 1, ansDen + 2],
    [ansNum * 2, ansDen],
    [ansNum, ansDen * 2],
    [ansNum + 1, ansDen + 2],
    [ansNum + 3, ansDen + 1],
  ];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const pair of pairs) {
    const num = pair[0];
    const den = pair[1];
    if (num < 0 || den <= 0) {
      continue;
    }
    const text = formatFrac(num, den);
    if (text === answerText || seen.has(text)) {
      continue;
    }
    seen.add(text);
    result.push(text);
  }
  let offset = 6;
  while (result.length < 5) {
    const text = formatFrac(ansNum + offset, ansDen);
    if (text !== answerText && !seen.has(text)) {
      seen.add(text);
      result.push(text);
    }
    offset += 1;
  }
  return result;
}

export function createIntegerExponentsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const form = tools.pick(rng, ["product", "power"] as const);
      if (form === "product") {
        const b = tools.randInt(rng, 2, 5);
        const m = tools.randInt(rng, 2, 4);
        const k = tools.randInt(rng, 1, 6);
        const n = tools.randInt(rng, 1, m + k - 1);
        const t = m + k - n;
        const ans = String(k);
        const mistakes: MistakePattern[] = [
          {
            id: "integer-exponents-subtract-numerator-only",
            diagnosis: "Subtracted the denominator exponent from only one numerator exponent instead of adding the numerator exponents first.",
            answer: String(k - n),
          },
          {
            id: "integer-exponents-multiply-instead-of-add",
            diagnosis: "Multiplied the numerator exponents instead of adding them for a product of powers with the same base.",
            answer: String(m * k),
          },
        ];
        return tools.attachMentor(
          "transfer-integer-exponents-d1",
          {
            prompt:
              "Find " +
              tex("k") +
              " in " +
              tex("(" + b + "^{" + m + "} \\cdot " + b + "^{k}) / " + b + "^{" + n + "} = " + b + "^{" + t + "}") +
              ".",
            answer: ans,
            acceptableAnswers: [ans],
            choices: tools.makeChoices(
              rng,
              ans,
              intDistractors(k, [k - n, k - 2 * n, m * k, t - m, t, k + m, k + n]),
            ),
            hint:
              "Add exponents for the product, subtract the denominator exponent, then solve for " +
              tex("k") +
              ".",
            steps: [
              "Add the exponents in the numerator to get " +
                tex(b + "^{" + m + " + k} / " + b + "^{" + n + "} = " + b + "^{" + t + "}") +
                ".",
              "Subtract the denominator exponent to get " +
                tex(m + " + k - " + n + " = " + t) +
                ".",
              "Solve for " +
                tex("k") +
                " to obtain " +
                tex("k = " + k) +
                ".",
            ],
            formatConstraint: "evaluated-integer",
          },
          mistakes,
        );
      }
      const b = tools.randInt(rng, 2, 5);
      const m = tools.randInt(rng, 2, 4);
      let k = tools.randInt(rng, 1, 6);
      if (m === 2 && k === 2) {
        k = 3;
      }
      const t = m * k;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "integer-exponents-add-instead-of-multiply-power",
          diagnosis: "Added the exponents when a power was raised to a power instead of multiplying them.",
          answer: String(m + k),
        },
        {
          id: "integer-exponents-divide-total-by-base",
          diagnosis: "Divided the total exponent by the base instead of by the outer exponent.",
          answer: String(Math.floor(t / b)),
        },
      ];
      return tools.attachMentor(
        "transfer-integer-exponents-d1",
        {
          prompt:
            "Find " +
            tex("k") +
            " in " +
            tex("(" + b + "^{k})^{" + m + "} = " + b + "^{" + t + "}") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(k, [m + k, Math.floor(t / b), t - m, t - k, k + 1, k + m]),
          ),
          hint:
            "Raising a power to a power multiplies the exponents, so divide the total exponent by the outer exponent.",
          steps: [
            "Multiply the exponents to get " +
              tex(b + "^{k \\cdot " + m + "} = " + b + "^{" + t + "}") +
              ".",
            "So " +
              tex("k \\cdot " + m + " = " + t) +
              ".",
            "Divide both sides by " +
              tex(String(m)) +
              " to obtain " +
              tex("k = " + k) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const pairs: ReadonlyArray<{ small: number; power: number }> = [
        { small: 2, power: 2 },
        { small: 2, power: 3 },
        { small: 3, power: 2 },
        { small: 2, power: 4 },
      ];
      const pair = tools.pick(rng, pairs);
      const small = pair.small;
      const power = pair.power;
      const base = small ** power;
      const a = tools.randInt(rng, 2, 5);
      const bExp = tools.randInt(rng, 1, a * power - 1);
      const k = a * power - bExp;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "integer-exponents-subtract-without-converting-base",
          diagnosis: "Subtracted exponents without first rewriting the larger base as a power of the smaller base.",
          answer: String(a - bExp),
        },
        {
          id: "integer-exponents-add-instead-of-subtract-quotient",
          diagnosis: "Added exponents in a quotient instead of subtracting the denominator exponent.",
          answer: String(a * power + bExp),
        },
      ];
      return tools.attachMentor(
        "transfer-integer-exponents-d2",
        {
          prompt:
            "Rewrite the quotient using the smaller base and find " +
            tex("k") +
            " in " +
            tex(base + "^{" + a + "} / " + small + "^{" + bExp + "} = " + small + "^{k}") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(k, [a - bExp, a * power + bExp, a + power - bExp, k + 1, k + power, a * power]),
          ),
          hint:
            "First rewrite the larger base as a power of the smaller base, then subtract exponents.",
          steps: [
            "Rewrite " +
              tex(base + " = " + small + "^{" + power + "}") +
              " so the numerator becomes " +
              tex(small + "^{" + a * power + "}") +
              ".",
            "Subtract exponents to get " +
              tex(small + "^{" + a * power + " - " + bExp + "} = " + small + "^{k}") +
              ".",
            "Thus " +
              tex("k = " + k) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const form = tools.pick(rng, ["negative", "fraction"] as const);
    if (form === "fraction") {
      const b = tools.randInt(rng, 2, 5);
      const n = tools.randInt(rng, 1, 3);
      const ansDen = b ** n;
      const ans = tools.formatFrac(1, ansDen);
      const mistakes: MistakePattern[] = [
        {
          id: "integer-exponents-negative-keeps-numerator",
          diagnosis: "Kept the base in the numerator when a negative exponent requires moving it to the denominator.",
          answer: tools.formatFrac(b, 1),
        },
        {
          id: "integer-exponents-negative-forgets-power",
          diagnosis: "Moved the base to the denominator but forgot to raise it to the positive exponent.",
          answer: tools.formatFrac(1, b),
        },
      ];
      return tools.attachMentor(
        "transfer-integer-exponents-d3",
        {
          prompt:
            "Write " +
            tex(b + "^{-" + n + "}") +
            " as a fraction in lowest terms.",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, fracDistractors(1, ansDen, tools.formatFrac)),
          hint:
            "A negative exponent means the reciprocal, so move the base to the denominator with a positive exponent of " +
            tex(String(n)) +
            ".",
          steps: [
            "A negative exponent means take the reciprocal: " +
              tex(b + "^{-" + n + "} = 1 / " + b + "^{" + n + "}") +
              ".",
            "Evaluate the denominator power to get " +
              tex("1 / " + ansDen) +
              ".",
            "The fraction is already in lowest terms, so the answer is " +
              tex(ans) +
              ".",
          ],
          formatConstraint: "simplified-fraction",
        },
        mistakes,
      );
    }
    let m = tools.randInt(rng, 1, 3);
    let n = tools.randInt(rng, 1, 3);
    let p = tools.randInt(rng, 1, 2);
    let k = -m + 2 * n - 3 * p;
    while (k < 1) {
      n += 1;
      k += 2;
    }
    while (k > 5) {
      p += 1;
      k -= 3;
    }
    m = Math.max(1, m);
    const ans = String(k);
    const mistakes: MistakePattern[] = [
      {
        id: "integer-exponents-negative-treated-as-positive",
        diagnosis: "Treated the negative exponent as positive instead of subtracting its magnitude.",
        answer: String(m + 2 * n - 3 * p),
      },
      {
        id: "integer-exponents-bases-not-converted",
        diagnosis: "Combined exponents without rewriting every term with a common prime base first.",
        answer: String(-m + n - p),
      },
    ];
    return tools.attachMentor(
      "transfer-integer-exponents-d3",
      {
        prompt:
          "Find " +
          tex("k") +
          " in " +
          tex("(2^{-" + m + "} \\cdot 4^{" + n + "}) / 8^{" + p + "} = 2^{k}") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          intDistractors(k, [m + 2 * n - 3 * p, -m + n - p, 2 * n - 3 * p, k + 1, k + m, -m + 2 * n + 3 * p]),
        ),
        hint:
          "Rewrite 4 and 8 as powers of 2, keep the negative exponent as subtraction, then combine exponents.",
        steps: [
          "Rewrite the bases as powers of 2: " +
            tex("4^{" + n + "} = 2^{" + 2 * n + "}") +
            " and " +
            tex("8^{" + p + "} = 2^{" + 3 * p + "}") +
            ".",
          "Combine exponents to get " +
            tex("-" + m + " + " + 2 * n + " - " + 3 * p + " = " + k) +
            ".",
          "Thus " +
            tex("k = " + k) +
            ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
