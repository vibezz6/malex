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
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 6) break;
  }
  return out;
}

export function createUSubIntegralsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const a = tools.randInt(rng, 2, 5);
      const b = tools.randInt(rng, 1, 3);
      const x1 = tools.randInt(rng, 0, 2);
      const step = tools.randInt(rng, 1, 2);
      const x2 = x1 + step;
      const q = tools.randInt(rng, 2, 7);
      const given = a * q;
      const u1 = a * x1 + b;
      const u2 = a * x2 + b;
      const ans = String(q);
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-reciprocal-factor",
          answer: String(given),
          diagnosis:
            "Forgot to divide by the coefficient when converting the differential, so the reciprocal scaling factor was omitted.",
        },
        {
          id: "multiplied-instead-of-dividing",
          answer: String(a * given),
          diagnosis:
            "Multiplied by the coefficient instead of dividing, reversing the scaling from the differential conversion.",
        },
      ];
      return tools.attachMentor(
        "transfer-usub-d1",
        {
          prompt:
            "Suppose " +
            tex("\\int_{" + u1 + "}^{" + u2 + "} f(u) \\, du = " + given) +
            " and consider the substitution " +
            tex("u = " + a + "x + " + b) +
            ". Evaluate " +
            tex("\\int_{" + x1 + "}^{" + x2 + "} f(" + a + "x + " + b + ") \\, dx") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(q, [given, a * given, q + 1, q - 1])),
          hint: "Convert the differential first, then transform both limits before using the given value.",
          steps: [
            "The substitution gives " +
              tex("du = " + a + " dx") +
              ", so " +
              tex("dx = \\frac{du}{" + a + "}") +
              ".",
            "The limits change to " +
              tex("u = " + u1) +
              " when " +
              tex("x = " + x1) +
              " and " +
              tex("u = " + u2) +
              " when " +
              tex("x = " + x2) +
              ".",
            "Divide the given value by " + tex(String(a)) + " to obtain " + tex(String(q)) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    } else if (level === 2) {
      const a = tools.randInt(rng, 2, 4);
      const b = tools.randInt(rng, 1, 3);
      const c = tools.randInt(rng, 1, 5);
      const upper = a * b + c;
      const ansValue = upper * upper - c * c;
      const ans = String(ansValue);
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-lower-endpoint",
          answer: String(upper * upper),
          diagnosis:
            "Forgot to subtract the value at the lower endpoint after antidifferentiating.",
        },
        {
          id: "kept-extra-coefficient",
          answer: String(2 * ansValue),
          diagnosis:
            "Kept the outer coefficient after cancelling it with the differential scaling, doubling the true value.",
        },
      ];
      return tools.attachMentor(
        "transfer-usub-d2",
        {
          prompt:
            "Evaluate " +
            tex("\\int_{0}^{" + b + "} " + 2 * a + "(" + a + "x + " + c + ") \\, dx") +
            " by substituting " +
            tex("u = " + a + "x + " + c) +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansValue, [upper * upper, 2 * ansValue, ansValue + c, ansValue - 1]),
          ),
          hint: "Substitute for the linear expression, convert the differential, then evaluate between the transformed limits.",
          steps: [
            "The substitution gives " +
              tex("du = " + a + " dx") +
              ", so the integrand becomes " +
              tex("2u \\, du") +
              " after the coefficient cancels.",
            "The limits become " +
              tex("u = " + c) +
              " and " +
              tex("u = " + upper) +
              ", so the antiderivative is " +
              tex("u^2") +
              " evaluated between those values.",
            "Subtracting the lower value gives " + tex(String(ansValue)) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    } else {
      const a = tools.randInt(rng, 2, 3);
      const b = tools.randInt(rng, 1, 3);
      const h = tools.randInt(rng, 1, 2);
      const upper = a * h + b;
      const ansValue = upper * upper * upper - b * b * b;
      const ans = String(ansValue);
      const mistakes: MistakePattern[] = [
        {
          id: "kept-original-limits",
          answer: String(h * h * h),
          diagnosis:
            "Kept the original limits after substituting, so the bounds were never transformed into the new variable.",
        },
        {
          id: "forgot-lower-limit",
          answer: String(upper * upper * upper),
          diagnosis:
            "Transformed only the upper limit and forgot to transform the lower limit as well.",
        },
      ];
      return tools.attachMentor(
        "transfer-usub-d3",
        {
          prompt:
            "A student set " +
            tex("u = " + a + "x + " + b) +
            " for " +
            tex("\\int_{0}^{" + h + "} " + 3 * a + "(" + a + "x + " + b + ")^2 \\, dx") +
            " but kept the original limits. Evaluate the integral correctly.",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansValue, [h * h * h, upper * upper * upper, ansValue + 1, ansValue - 1]),
          ),
          hint: "Transform both limits into the new variable before antidifferentiating.",
          steps: [
            "The substitution gives " +
              tex("du = " + a + " dx") +
              ", so the integrand becomes " +
              tex("3u^2 \\, du") +
              " after the coefficient cancels.",
            "The limits become " +
              tex("u = " + b) +
              " and " +
              tex("u = " + upper) +
              ", so use the antiderivative " +
              tex("u^3") +
              " between those values.",
            "Subtracting the lower endpoint contribution gives " + tex(String(ansValue)) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }
  };
}
