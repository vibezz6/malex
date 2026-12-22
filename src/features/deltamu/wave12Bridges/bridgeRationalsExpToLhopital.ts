import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string { return "$" + math.trim() + "$"; }

function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function createBridgeRationalsExpToLhopitalGenerator(tools: CalcExpansionTools): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const a = randInt(rng, 2, 7);
      const k = randInt(rng, 2, 5);
      const ansVal = 2 * k * a;
      const ans = String(ansVal);
      const distractors = [String(k * a), "0", String(2 * k * (a + 1))];
      const prompt =
        "Evaluate the limit " +
        tex("\\lim_{x\\to" + a + "}\\frac{" + k + "x^2-" + k * a * a + "}{x-" + a + "}") +
        ". First confirm the indeterminate form, then use L'Hôpital's rule or factoring and give the exact integer value.";
      const hint =
        "Differentiate the numerator with the power rule and the denominator once, then substitute " +
        tex("x=" + a) +
        ". Keep the power rule factor in the coefficient.";
      const steps = [
        "Substitute " + tex("x=" + a) + " first: both numerator and denominator become " + tex("0") + ", so the form is indeterminate.",
        "Apply L'Hôpital's rule: differentiate the numerator to get " + tex(2 * k + "x") + " and the denominator derivative is " + tex("1") + ".",
        "Substitute " + tex("x=" + a) + " into the derivative ratio to get " + tex(String(ansVal)) + ".",
      ];
      const draft = {
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer" as const,
      };
      const mistakes: MistakePattern[] = [
        {
          id: "d1-dropped-power-rule-factor",
          answer: String(k * a),
          diagnosis: "The power rule factor was dropped while differentiating the numerator. Keep the full derivative of " + tex("x") + " in the ratio.",
        },
        {
          id: "d1-stopped-at-indeterminate",
          answer: "0",
          diagnosis: "Direct substitution was stopped at an indeterminate form instead of differentiating first. Apply L'Hôpital's rule before claiming a value for " + tex("x") + " near the limit point.",
        },
      ];
      return tools.attachMentor("bridge-lhopital-d1", draft, mistakes);
    } else if (level === 2) {
      const b = randInt(rng, 2, 5);
      const m = randInt(rng, 2, 8);
      const a = m * b;
      const ansVal = m;
      const ans = String(ansVal);
      const distractors = [String(a), "1", String(m + 1)];
      const prompt =
        "Evaluate the limit " +
        tex("\\lim_{x\\to0}\\frac{e^{" + a + "x}-1}{" + b + "x}") +
        " using L'Hôpital's rule. Give the exact integer value.";
      const hint =
        "Use the chain rule on the exponential and keep the inner factor, then divide by the derivative of the denominator before substituting " +
        tex("x=0") +
        ".";
      const steps = [
        "Substitute " + tex("x=0") + " first: both numerator and denominator become " + tex("0") + ", so the form is indeterminate.",
        "Differentiate with the chain rule to get " + tex(a + "e^{" + a + "x}") + " for the numerator and " + tex(String(b)) + " for the denominator.",
        "Substitute " + tex("x=0") + " and simplify to get " + tex(String(ansVal)) + ".",
      ];
      const draft = {
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer" as const,
      };
      const mistakes: MistakePattern[] = [
        {
          id: "d2-forgot-divide-by-denominator",
          answer: String(a),
          diagnosis: "The derivative of the denominator was ignored, so the inner factor was left alone. Divide by the denominator derivative after differentiating the ratio for " + tex("x") + ".",
        },
        {
          id: "d2-dropped-chain-rule-factor",
          answer: "1",
          diagnosis: "The chain rule inner factor was dropped from the exponential derivative. Keep the factor from the exponent when differentiating the exponential for " + tex("x") + ".",
        },
      ];
      return tools.attachMentor("bridge-lhopital-d2", draft, mistakes);
    } else {
      const c = randInt(rng, 1, 4);
      const a = randInt(rng, 2, 6);
      let q = randInt(rng, 2, 9);
      let b = q * (1 + c) - a;
      while (q === 2 * a || b <= 0 || b === a) {
        q = randInt(rng, 2, 9);
        b = q * (1 + c) - a;
      }
      const ansVal = q;
      const ans = String(ansVal);
      const distractors = [String(2 * a), String(a + b), String(2 * q + 1)];
      const prompt =
        "A student differentiated the numerator and denominator of " +
        tex("\\lim_{x\\to1}\\frac{" + a + "x^2+" + b + "}{x+" + c + "}") +
        " and claimed " +
        tex(String(2 * a)) +
        ", but that step is only valid for an indeterminate form. Give the true exact integer limit by direct substitution.";
      const hint =
        "Check direct substitution first. The numerator and denominator at " +
        tex("x=1") +
        " are not both zero, so L'Hôpital's rule does not apply.";
      const steps = [
        "Substitute " + tex("x=1") + " directly: the numerator becomes " + tex(String(a + b)) + " and the denominator becomes " + tex(String(1 + c)) + ".",
        "Neither value is zero, so the limit is not an indeterminate form and differentiation is not needed.",
        "Divide to obtain " + tex(String(ansVal)) + ".",
      ];
      const draft = {
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer" as const,
      };
      const mistakes: MistakePattern[] = [
        {
          id: "d3-blind-lhopital",
          answer: String(2 * a),
          diagnosis: "Blind differentiation was used even though direct substitution does not give an indeterminate form. Check the form before applying L'Hôpital's rule to " + tex("x") + ".",
        },
        {
          id: "d3-forgot-denominator",
          answer: String(a + b),
          diagnosis: "Direct substitution gave only the numerator value and the denominator was forgotten. Divide the substituted numerator by the substituted denominator for " + tex("x") + ".",
        },
      ];
      return tools.attachMentor("bridge-lhopital-d3", draft, mistakes);
    }
  };
}
