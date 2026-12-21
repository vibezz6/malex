import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function distinctIntDistractors(
  ans: number,
  candidates: readonly number[],
): string[] {
  const used = new Set<number>([ans]);
  const out: string[] = [];
  const pool: number[] = [
    ...candidates,
    ans + 1,
    ans - 1,
    ans + 2,
    ans - 2,
    ans + 3,
    ans - 3,
    ans + 4,
    ans - 4,
    ans + 5,
    ans - 5,
    ans + 6,
    ans - 6,
    ans * 2,
    ans + 7,
    ans - 7,
  ];
  for (const w of pool) {
    if (used.has(w)) {
      continue;
    }
    used.add(w);
    out.push(String(w));
    if (out.length >= 6) {
      break;
    }
  }
  return out;
}

export function createLikeTermsDistributiveTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel =
      difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const a = tools.randInt(rng, 2, 5);
      const t = tools.randInt(rng, 1, 3);
      const k = tools.randInt(rng, 3, 9);
      const b = tools.randInt(rng, 2, 7);
      const c = a * t;
      const d = a * k + c;
      const e = k * b;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "divided-without-subtracting-standalone-term",
          answer: String(k + t),
          diagnosis:
            "The standalone term must be removed from the right-hand coefficient before dividing by the inner coefficient.",
        },
        {
          id: "skipped-isolation-step",
          answer: String(k - 1),
          diagnosis:
            "Isolating the multiplier requires subtracting first and dividing second; skipping a step shifts the result.",
        },
      ];
      return tools.attachMentor(
        "transfer-like-terms-d1",
        {
          prompt:
            "Suppose " +
            tex("k(" + a + "x + " + b + ") + " + c + "x = " + d + "x + " + e) +
            " holds for every value of " +
            tex("x") +
            ". Match the coefficients of " +
            tex("x") +
            " to find the exact integer " +
            tex("k") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            distinctIntDistractors(k, [k + t, k - 1, d, e, a + k, c]),
          ),
          hint: "Subtract the standalone coefficient from the right-hand coefficient first, then divide by the inner coefficient.",
          steps: [
            "Matching the coefficients of " +
              tex("x") +
              " gives " +
              tex("k(" + a + ") + " + c + " = " + d) +
              ".",
            "Subtract " +
              tex(String(c)) +
              " from both sides to get " +
              tex("k(" + a + ") = " + (d - c)) +
              ".",
            "Divide by " + tex(String(a)) + " to obtain " + tex("k = " + k) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const a = tools.randInt(rng, 2, 5);
      const b = tools.randInt(rng, 2, 7);
      const c = tools.randInt(rng, 2, 7);
      const d = tools.randInt(rng, 2, 6);
      const e = tools.randInt(rng, 2, 6);
      const P = a * b - d;
      const Q = -a * c + d * e;
      const sum = P + Q;
      const ans = String(sum);
      const signMistake = P + (-a * c - d * e);
      const firstFactorMistake = P + (-c + d * e);
      const combined =
        P + "x" + (Q >= 0 ? " + " + Q : " - " + (-Q));
      const mistakes: MistakePattern[] = [
        {
          id: "dropped-sign-on-second-constant",
          answer: String(signMistake),
          diagnosis:
            "Distributing the outer minus to the subtracted term flips its sign, so that constant contribution becomes positive.",
        },
        {
          id: "first-coefficient-missed-constant",
          answer: String(firstFactorMistake),
          diagnosis:
            "The first coefficient must multiply every term inside the parentheses, not only the term containing the variable.",
        },
      ];
      return tools.attachMentor(
        "transfer-like-terms-d2",
        {
          prompt:
            "Suppose " +
            tex(a + "(" + b + "x - " + c + ") - " + d + "(x - " + e + ") = Px + Q") +
            " holds for every value of " +
            tex("x") +
            ". Find " +
            tex("P + Q") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            distinctIntDistractors(sum, [
              signMistake,
              firstFactorMistake,
              P,
              Q,
              sum + d,
              sum - d,
            ]),
          ),
          hint: "Distribute both outer factors, remembering that a minus outside parentheses flips the sign of every term inside, then combine like terms.",
          steps: [
            "Distribute the first product to get " +
              tex(a + "(" + b + "x - " + c + ") = " + a * b + "x - " + a * c) +
              ", and distribute the second product to get " +
              tex("-" + d + "(x - " + e + ") = -" + d + "x + " + d * e) +
              ".",
            "Combining like terms gives " +
              tex(combined) +
              ", so " +
              tex("P = " + P) +
              " and " +
              tex("Q = " + Q) +
              ".",
            "Adding the two coefficients gives " + tex("P + Q = " + sum) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const p = tools.randInt(rng, 2, 3);
    const q = tools.randInt(rng, 2, 4);
    const r = tools.randInt(rng, 3, 6);
    const s = tools.randInt(rng, 4, 8);
    const flawed = p * q - r * s;
    const forgottenFirst = q + r * s;
    const ansNum = p * q + r * s;
    const ans = String(ansNum);
    const mistakes: MistakePattern[] = [
      {
        id: "forgot-to-flip-sign-inside-second-parentheses",
        answer: String(flawed),
        diagnosis:
          "The outer minus must also flip the sign of the subtracted term inside the second parentheses.",
      },
      {
        id: "forgot-to-multiply-first-constant",
        answer: String(forgottenFirst),
        diagnosis:
          "Each outer factor must multiply every term inside its parentheses, including the constant term.",
      },
    ];
    return tools.attachMentor(
      "transfer-like-terms-d3",
      {
        prompt:
          "A student simplified " +
          tex(p + "(x + " + q + ") - " + r + "(x - " + s + ")") +
          " as " +
          tex("(" + (p - r) + ")x + (" + flawed + ")") +
          ", but missed a sign when distributing the outer minus. Find the true constant term of the original expression.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          distinctIntDistractors(ansNum, [
            flawed,
            forgottenFirst,
            p * q,
            r * s,
            ansNum + 1,
            ansNum - 1,
          ]),
        ),
        hint: "Distribute the outer minus to both terms inside the second parentheses, then collect only the terms without the variable.",
        steps: [
          "Distribute the first product to get " +
            tex(p + "(x + " + q + ") = " + p + "x + " + p * q) +
            ".",
          "Distribute the second product with the sign flip to get " +
            tex("-" + r + "(x - " + s + ") = -" + r + "x + " + r * s) +
            ".",
          "Collect the constant terms from both products to obtain " +
            tex(p * q + " + " + r * s + " = " + ansNum) +
            ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
