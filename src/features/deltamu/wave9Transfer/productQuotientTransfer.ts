import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intDistractors(ans: number, wrongs: readonly number[]): string[] {
  const seen = new Set<number>([ans]);
  const out: string[] = [];
  for (const w of [...wrongs, ans + 1, ans - 1, ans + 2, ans - 2, ans + 3, ans - 3, -ans]) {
    if (seen.has(w)) continue;
    seen.add(w);
    out.push(String(w));
    if (out.length >= 6) break;
  }
  return out;
}

export function createProductQuotientTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const a = tools.randInt(rng, 2, 5);
      const f0 = tools.pick(rng, [-5, -4, -3, -2, 2, 3, 4, 5] as const);
      const fp = tools.pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4] as const);
      const g0 = tools.pick(rng, [-4, -3, -2, 2, 3, 4] as const);
      let gp: number = tools.pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4] as const);
      const isBadGp = (cand: number): boolean => {
        const val = fp * g0 + f0 * cand;
        return fp * cand === val || fp * g0 - f0 * cand === val;
      };
      if (isBadGp(gp)) {
        for (const cand of [-4, -3, -2, -1, 1, 2, 3, 4] as const) {
          if (!isBadGp(cand)) {
            gp = cand;
            break;
          }
        }
      }
      const ansVal = fp * g0 + f0 * gp;
      const ans = String(ansVal);
      const mistakes: MistakePattern[] = [
        {
          id: "multiply-derivatives-directly",
          answer: String(fp * gp),
          diagnosis: "The derivative of a product is not the product of the derivatives; include both cross terms.",
        },
        {
          id: "subtract-instead-of-add",
          answer: String(fp * g0 - f0 * gp),
          diagnosis: "The product rule adds the two cross terms rather than subtracting them.",
        },
      ];
      return tools.attachMentor(
        "transfer-product-quotient-d1",
        {
          prompt:
            "Find " +
            tex("(f \\cdot g)'(" + a + ")") +
            " when " +
            tex("f(" + a + ") = " + f0) +
            ", " +
            tex("f'(" + a + ") = " + fp) +
            ", " +
            tex("g(" + a + ") = " + g0) +
            ", and " +
            tex("g'(" + a + ") = " + gp) +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(ansVal, [fp * gp, fp * g0 - f0 * gp])),
          hint: "Apply " + tex("(f \\cdot g)' = f'g + fg'") + " using the given values.",
          steps: [
            "Substitute into the product rule: " +
              tex("(" + fp + ")(" + g0 + ") + (" + f0 + ")(" + gp + ")") +
              ".",
            "Compute each cross term and add: " + tex(fp * g0 + " + (" + f0 * gp + ") = " + ansVal) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const a = tools.randInt(rng, 1, 5);
      const g0 = tools.pick(rng, [2, 3] as const);
      const q = tools.pick(rng, [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7] as const);
      const m = tools.pick(rng, [-3, -2, -1, 1, 2, 3] as const);
      const gp = tools.randInt(rng, 1, 4);
      const f0 = m * g0;
      const fp = q * g0 + m * gp;
      // (fp * g0 - f0 * gp) / g0^2 = (q*g0^2 + m*gp*g0 - m*g0*gp) / g0^2 = q
      const ans = String(q);
      const mistakes: MistakePattern[] = [
        {
          id: "reversed-quotient-numerator",
          answer: String(-q),
          diagnosis: "In the quotient rule, subtract the denominator-derivative term from the numerator-derivative term, not the reverse.",
        },
        {
          id: "forgot-to-square-denominator",
          answer: String(q * g0),
          diagnosis: "Divide the quotient-rule numerator by the square of the denominator function, not the unsquared value.",
        },
      ];
      return tools.attachMentor(
        "transfer-product-quotient-d2",
        {
          prompt:
            "Given " +
            tex("f(" + a + ") = " + f0) +
            ", " +
            tex("f'(" + a + ") = " + fp) +
            ", " +
            tex("g(" + a + ") = " + g0) +
            ", and " +
            tex("g'(" + a + ") = " + gp) +
            ", evaluate " +
            tex("\\left(\\frac{f}{g}\\right)'(" + a + ")") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(q, [-q, q * g0, q + 1, q - 1])),
          hint: "Apply " + tex("\\left(\\frac{f}{g}\\right)' = \\frac{f'g - fg'}{g^2}") + ".",
          steps: [
            "Compute the numerator: " +
              tex("(" + fp + ")(" + g0 + ") - (" + f0 + ")(" + gp + ") = " + (fp * g0 - f0 * gp)) +
              ".",
            "Divide by " + tex("g(" + a + ")^2 = " + g0 * g0) + " to obtain " + tex("\\frac{" + q * g0 * g0 + "}{" + g0 * g0 + "} = " + q) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const a = tools.randInt(rng, 1, 5);
    const g0 = tools.pick(rng, [2, 3, 4] as const);
    const f0 = tools.pick(rng, [-4, -3, -2, 2, 3, 4] as const);
    const gp = tools.pick(rng, [-3, -2, 2, 3] as const);
    const fp = tools.pick(rng, [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6] as const);
    const T = fp * g0 + f0 * gp;
    const ans = String(fp);
    const mistakes: MistakePattern[] = [
      {
        id: "added-second-cross-term",
        answer: String(Math.round((T + f0 * gp) / g0)),
        diagnosis: "Subtract the second product-rule term from the total before dividing by the function value.",
      },
      {
        id: "forgot-to-divide-by-g",
        answer: String(T - f0 * gp),
        diagnosis: "After isolating the first cross term, divide by the value of the second function.",
      },
    ];
    return tools.attachMentor(
      "transfer-product-quotient-d3",
      {
        prompt:
          "Suppose " +
          tex("f(" + a + ") = " + f0) +
          ", " +
          tex("g(" + a + ") = " + g0) +
          ", " +
          tex("g'(" + a + ") = " + gp) +
          ", and " +
          tex("(f \\cdot g)'(" + a + ") = " + T) +
          ". Find " +
          tex("f'(" + a + ")") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, intDistractors(fp, [T - f0 * gp, -fp, fp + 2, fp - 2])),
        hint: "Write " + tex("(f \\cdot g)' = f'g + fg'") + ", substitute the known values, and solve for " + tex("f'") + ".",
        steps: [
          "Set up the product rule: " + tex("f'(" + a + ")(" + g0 + ") + (" + f0 + ")(" + gp + ") = " + T) + ".",
          "Isolate the first term: " + tex(g0 + " f'(" + a + ") = " + (T - f0 * gp)) + ".",
          "Divide by " + tex(String(g0)) + " to get " + tex("f'(" + a + ") = " + fp) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
