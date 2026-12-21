import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function coeffVar(coeff: number, variable: string): string {
  if (coeff === 1) {
    return variable;
  }
  return String(coeff) + variable;
}

function lin(coeff: number, variable: string, constant: number): string {
  const base = coeffVar(coeff, variable);
  if (constant >= 0) {
    return base + " + " + String(constant);
  }
  return base + " - " + String(Math.abs(constant));
}

function exprWithValue(coeff: number, value: number, constant: number): string {
  const base = String(coeff) + "(" + String(value) + ")";
  if (constant >= 0) {
    return base + " + " + String(constant);
  }
  return base + " - " + String(Math.abs(constant));
}

function intDistractors(ans: number, wrongs: readonly number[]): string[] {
  const used = new Set<number>([ans]);
  const out: string[] = [];
  for (const w of [...wrongs, ans + 1, ans - 1, ans + 2, ans - 2, ans + 3, ans - 3, -ans]) {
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

export function createTwoStepEquationsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const a = tools.randInt(rng, 2, 7);
      let x0 = tools.randInt(rng, -5, 6);
      while (x0 === 0) {
        x0 = tools.randInt(rng, -5, 6);
      }
      let k = tools.randInt(rng, -12, 12);
      while (k === 0) {
        k = tools.randInt(rng, -12, 12);
      }
      const c = a * x0 + k;
      const ans = String(k);
      const wrongAdded = c + a * x0;
      const wrongNoMultiply = c - x0;
      const mistakes: MistakePattern[] = [
        {
          id: "added-product-instead-of-subtracting",
          answer: String(wrongAdded),
          diagnosis: "Added the product instead of subtracting it when isolating the constant term.",
        },
        {
          id: "forgot-to-multiply-root",
          answer: String(wrongNoMultiply),
          diagnosis: "Forgot to multiply the root by the coefficient before isolating the constant term.",
        },
      ];
      return tools.attachMentor(
        "transfer-two-step-d1",
        {
          prompt:
            "Find the exact integer " +
            tex("k") +
            " so that " +
            tex(a + "x + k = " + c) +
            " has solution " +
            tex("x = " + x0) +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(k, [wrongAdded, wrongNoMultiply, k + 1, k - 1, -k]),
          ),
          hint: "Substitute the given root into the equation, then isolate " + tex("k") + ".",
          steps: [
            "Substitute " +
              tex("x = " + x0) +
              " to get " +
              tex(a + "(" + x0 + ") + k = " + c) +
              ".",
            "Simplify the product to get " + tex(String(a * x0) + " + k = " + c) + ".",
            "Isolate " +
              tex("k") +
              " from " +
              tex(String(a * x0) + " + k = " + c) +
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
      const a = tools.randInt(rng, 2, 5);
      let x0 = tools.randInt(rng, -4, 5);
      while (x0 === 0) {
        x0 = tools.randInt(rng, -4, 5);
      }
      let m = tools.randInt(rng, -3, 3);
      while (m === 0) {
        m = tools.randInt(rng, -3, 3);
      }
      const b = a * m;
      const c = a * x0 + b;
      const p = tools.randInt(rng, 2, 5);
      let q = tools.randInt(rng, -6, 6);
      const wrongX = x0 + 2 * m;
      let ansVal = p * x0 + q;
      while (ansVal === x0 || p * wrongX + q === x0) {
        q += 1;
        ansVal = p * x0 + q;
      }
      const wrongAns = p * wrongX + q;
      const ans = String(ansVal);
      const mistakes: MistakePattern[] = [
        {
          id: "stopped-at-shared-root",
          answer: String(x0),
          diagnosis: "Stopped at the shared root without substituting it into the new expression.",
        },
        {
          id: "reversed-sign-of-constant",
          answer: String(wrongAns),
          diagnosis: "Reversed the sign of the constant term when solving for the shared root.",
        },
      ];
      return tools.attachMentor(
        "transfer-two-step-d2",
        {
          prompt:
            "If " +
            tex(lin(a, "x", b) + " = " + c) +
            " has solution " +
            tex("x = " + x0) +
            ", evaluate " +
            tex(lin(p, "x", q)) +
            " using this shared solution.",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansVal, [x0, wrongAns, ansVal + 1, ansVal - 1, -ansVal]),
          ),
          hint:
            "Use the shared solution as the value of " +
            tex("x") +
            " in the new expression, then evaluate.",
          steps: [
            "Confirm the shared solution by isolating " +
              tex("x") +
              " in " +
              tex(lin(a, "x", b) + " = " + c) +
              " to get " +
              tex("x = " + x0) +
              ".",
            "Substitute " +
              tex("x = " + x0) +
              " into " +
              tex(lin(p, "x", q)) +
              " to get " +
              tex(exprWithValue(p, x0, q)) +
              ".",
            "Evaluate " +
              tex(exprWithValue(p, x0, q)) +
              " to obtain " +
              tex(String(ansVal)) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const a = tools.randInt(rng, 2, 5);
    let m = tools.randInt(rng, -3, 3);
    while (m === 0) {
      m = tools.randInt(rng, -3, 3);
    }
    const b = a * m;
    let x0 = tools.randInt(rng, -5, 6);
    while (x0 === 0) {
      x0 = tools.randInt(rng, -5, 6);
    }
    const c = a * x0 + b;
    const studentAns = c / a - b;
    const forgotAns = c / a;
    const ans = String(x0);
    const mistakes: MistakePattern[] = [
      {
        id: "partial-division-before-subtraction",
        answer: String(studentAns),
        diagnosis: "Divided the constant by the coefficient before subtracting the constant term.",
      },
      {
        id: "forgot-to-subtract-constant",
        answer: String(forgotAns),
        diagnosis: "Forgot to subtract the constant term before dividing by the coefficient.",
      },
    ];
    return tools.attachMentor(
      "transfer-two-step-d3",
      {
        prompt:
          "Solve " +
          tex(lin(a, "x", b) + " = " + c) +
          " for " +
          tex("x") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          intDistractors(x0, [studentAns, forgotAns, x0 + 1, x0 - 1, -x0]),
        ),
        hint:
          "First isolate the term containing " +
          tex("x") +
          ", then divide by its coefficient.",
        steps: [
          "Subtract " +
            tex(String(b)) +
            " from both sides of " +
            tex(lin(a, "x", b) + " = " + c) +
            " to get " +
            tex(a + "x = " + (c - b)) +
            ".",
          "Divide both sides by " +
            tex(String(a)) +
            " to get " +
            tex("x = " + x0) +
            ".",
          "Check that " +
            tex(lin(a, "x", b)) +
            " equals " +
            tex(String(c)) +
            " when " +
            tex("x = " + x0) +
            ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
