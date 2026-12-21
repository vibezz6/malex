import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function signedConst(value: number): string {
  if (value === 0) return "";
  return value > 0 ? " + " + value : " - " + Math.abs(value);
}

function intDistractors(ans: number, wrongs: readonly number[]): string[] {
  const used = new Set<number>([ans]);
  const out: string[] = [];
  for (const w of [...wrongs, ans + 1, ans - 1, ans + 2, ans - 2, ans + 3, ans - 3, -ans]) {
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 6) break;
  }
  return out;
}

export function createLimitsContinuityTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const a = tools.randInt(rng, 2, 5);
      let b = tools.randInt(rng, 1, 6);
      if (b === a) b = b === 6 ? 5 : b + 1;
      const c = tools.randInt(rng, 2, 5);
      const d = tools.randInt(rng, -4, 6);
      const k = (b - a) * c + d;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "ignored-slope-term",
          answer: String(d),
          diagnosis: "Match the full left-hand limit at the breakpoint, not only the constant offset.",
        },
        {
          id: "sign-error-on-slope",
          answer: String(-(b - a) * c + d),
          diagnosis: "Preserve the sign of the slope contribution when matching the left and right pieces.",
        },
      ];
      return tools.attachMentor(
        "transfer-limits-continuity-d1",
        {
          prompt:
            "Find the integer " +
            tex("k") +
            " so that " +
            tex("f") +
            " is continuous at " +
            tex("x = " + c) +
            ", where " +
            tex("f(x) = " + a + "x + k") +
            " for " +
            tex("x < " + c) +
            " and " +
            tex("f(x) = " + b + "x" + signedConst(d)) +
            " for " +
            tex("x \\ge " + c) +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(k, [d, -(b - a) * c + d, (b + a) * c + d])),
          hint: "Set the left-hand limit equal to the right-hand value at the breakpoint and solve for " + tex("k") + ".",
          steps: [
            "Evaluate both pieces at " + tex("x = " + c) + ": " + tex(a + "(" + c + ") + k = " + b + "(" + c + ")" + signedConst(d)) + ".",
            "Simplify to get " + tex(a * c + " + k = " + (b * c + d)) + ".",
            "Subtract " + tex(String(a * c)) + " to obtain " + tex("k = " + k) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const c = tools.randInt(rng, 1, 5);
      const a = tools.randInt(rng, 2, 5);
      const L = tools.randInt(rng, 2, 6);
      const M = tools.pick(rng, [-4, -3, -2, 2, 3, 4] as const);
      const k = tools.pick(rng, [-5, -4, -3, -2, 2, 3, 4, 5] as const);
      const T = a * L + k * M;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "added-instead-of-subtracting",
          answer: String(Math.round((T + a * L) / M)),
          diagnosis: "Subtract the scaled first limit from the target before dividing by the second limit.",
        },
        {
          id: "flipped-sign",
          answer: String(-k),
          diagnosis: "Watch the sign when dividing by a negative limit value.",
        },
      ];
      return tools.attachMentor(
        "transfer-limits-continuity-d2",
        {
          prompt:
            "Suppose " +
            tex("\\lim_{x \\to " + c + "} f(x) = " + L) +
            " and " +
            tex("\\lim_{x \\to " + c + "} g(x) = " + M) +
            ". Find the integer " +
            tex("k") +
            " such that " +
            tex("\\lim_{x \\to " + c + "} (" + a + "f(x) + k g(x)) = " + T) +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(k, [-k, k + 2, k - 2, a * L])),
          hint: "Apply the sum and constant-multiple limit laws, substitute the known limits, then solve for " + tex("k") + ".",
          steps: [
            "By limit laws, " + tex(a + "(" + L + ") + k(" + M + ") = " + T) + ".",
            "Subtract " + tex(String(a * L)) + " from both sides to get " + tex(M + "k = " + (T - a * L)) + ".",
            "Divide by " + tex(String(M)) + " to obtain " + tex("k = " + k) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const r = tools.randInt(rng, 2, 7);
    const ansNum = 2 * r;
    const shift = tools.pick(rng, [-4, -3, -2, 2, 3, 5] as const);
    const w = ansNum + shift;
    const ans = String(ansNum);
    const mistakes: MistakePattern[] = [
      {
        id: "confused-point-value-with-limit",
        answer: String(w),
        diagnosis: "A limit depends on values approaching the point, not on the isolated value assigned at the hole.",
      },
      {
        id: "dropped-factor-of-two",
        answer: String(r),
        diagnosis: "After cancelling the common factor, substituting into the surviving sum doubles the root.",
      },
      {
        id: "indeterminate-zero",
        answer: "0",
        diagnosis: "Direct substitution yields an indeterminate quotient, so factor and cancel before evaluating.",
      },
    ];
    return tools.attachMentor(
      "transfer-limits-continuity-d3",
      {
        prompt:
          "Let " +
          tex("f(x) = \\frac{x^2 - " + r * r + "}{x - " + r + "}") +
          " for " +
          tex("x \\ne " + r) +
          ", and " +
          tex("f(" + r + ") = " + w) +
          ". A student claimed " +
          tex("\\lim_{x \\to " + r + "} f(x) = " + w) +
          ". Find the true value of " +
          tex("\\lim_{x \\to " + r + "} f(x)") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, intDistractors(ansNum, [w, r, 0, -ansNum])),
        hint: "Ignore the isolated point value at the hole; factor the numerator and cancel before substituting.",
        steps: [
          "Factor the numerator: " + tex("x^2 - " + r * r + " = (x - " + r + ")(x + " + r + ")") + ".",
          "Cancel " + tex("x - " + r) + " for " + tex("x \\ne " + r) + " to get " + tex("x + " + r) + ".",
          "Evaluate the limit as " + tex("x \\to " + r) + ": " + tex(r + " + " + r + " = " + ansNum) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
