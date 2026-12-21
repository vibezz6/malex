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

export function createDerivativesPowerChainTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const x0 = tools.randInt(rng, 1, 4);
      const k = tools.randInt(rng, 2, 7);
      const b = 2 * x0;
      const c = tools.randInt(rng, 1, 5);
      const m = 2 * k * x0 + b;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-power-factor-of-two",
          answer: String(2 * k),
          diagnosis:
            "The power rule multiplies the coefficient by the exponent before evaluating, so the factor of two was dropped.",
        },
        {
          id: "dropped-linear-term",
          answer: String(k + 1),
          diagnosis: "Subtract the linear term before dividing by twice the evaluation point.",
        },
      ];
      return tools.attachMentor(
        "transfer-deriv-power-chain-d1",
        {
          prompt:
            "Suppose " +
            tex("f(x) = kx^2 + " + b + "x + " + c) +
            ". Find the integer " +
            tex("k") +
            " so that " +
            tex("f'(" + x0 + ") = " + m) +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(k, [2 * k, k + 1, k - 1, -k, k + 2])),
          hint: "Differentiate first, then substitute the given point and solve for the unknown coefficient.",
          steps: [
            "Differentiate using the power rule to get " + tex("f'(x) = 2kx + " + b) + ".",
            "Evaluate at " + tex("x = " + x0) + " to get " + tex("2k \\cdot " + x0 + " + " + b + " = " + m) + ".",
            "Subtract " + tex(String(b)) + " and divide by " + tex("2 \\cdot " + x0) + " to obtain " + tex("k = " + k) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    } else if (level === 2) {
      const a = tools.randInt(rng, 2, 5);
      const x0 = tools.randInt(rng, 1, 4);
      const c = tools.randInt(rng, 1, 5);
      const k = 2 * a * x0;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-power-factor-of-two",
          answer: String(a * x0),
          diagnosis: "The power rule multiplies the coefficient by the exponent before setting the derivative to zero.",
        },
        {
          id: "flipped-sign",
          answer: String(-k),
          diagnosis:
            "A horizontal tangent requires the derivative to equal zero, so moving the unknown term across the equation changes its sign.",
        },
      ];
      return tools.attachMentor(
        "transfer-deriv-power-chain-d2",
        {
          prompt:
            "Suppose " +
            tex("f(x) = " + a + "x^2 - kx + " + c) +
            ". Find the integer " +
            tex("k") +
            " so that the tangent line at " +
            tex("x = " + x0) +
            " is horizontal.",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(k, [a * x0, -k, a * x0 + 1, k - 1, k + 1])),
          hint: "A horizontal tangent has slope zero, so set the derivative equal to zero at the given point.",
          steps: [
            "Differentiate using the power rule to get " + tex("f'(x) = " + 2 * a + "x - k") + ".",
            "Set the derivative equal to zero at " + tex("x = " + x0) + " to get " + tex(2 * a + " \\cdot " + x0 + " - k = 0") + ".",
            "Solve for " + tex("k") + " to obtain " + tex("k = " + k) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    } else {
      const a = tools.randInt(rng, 2, 5);
      const x0 = tools.randInt(rng, 1, 3);
      const b = tools.randInt(rng, 1, 5);
      const u0 = a * x0 + b;
      const trueValue = 2 * a * u0;
      const ans = String(trueValue);
      const mistakes: MistakePattern[] = [
        {
          id: "dropped-inner-derivative",
          answer: String(2 * u0),
          diagnosis: "The chain rule also multiplies by the derivative of the inside expression.",
        },
        {
          id: "dropped-outer-exponent",
          answer: String(a * u0),
          diagnosis: "The outer power contributes a factor equal to its exponent, which was omitted.",
        },
      ];
      return tools.attachMentor(
        "transfer-deriv-power-chain-d3",
        {
          prompt:
            "A student differentiated " +
            tex("h(x) = (" + a + "x + " + b + ")^2") +
            " as " +
            tex("2(" + a + "x + " + b + ")") +
            ". Find the true value of " +
            tex("h'(" + x0 + ")") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(trueValue, [2 * u0, a * u0, trueValue - 2 * a, trueValue + 2 * a, 2 * a]),
          ),
          hint: "Use the chain rule: multiply by both the outer power factor and the derivative of the inside expression.",
          steps: [
            "Apply the chain rule to get " + tex("h'(x) = 2(" + a + "x + " + b + ") \\cdot " + a) + ".",
            "Substitute " + tex("x = " + x0) + " so the inside becomes " + tex(a + " \\cdot " + x0 + " + " + b + " = " + u0) + ".",
            "Then " + tex("h'(" + x0 + ") = 2 \\cdot " + a + " \\cdot " + u0 + " = " + trueValue) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }
  };
}
