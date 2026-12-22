import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function createImproperIntegralsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const p = randInt(rng, 3, 5);
      const m = randInt(rng, 2, 12);
      const k = m * (p - 1);
      const ans = String(m);
      const distractors = [String(k), String(-m), String(m + 1)];
      const patternId = "transfer-improper-d1";
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-divide-by-offset",
          answer: String(k),
          diagnosis:
            "The division by the exponent offset was skipped, so the raw numerator " +
            tex("k") +
            " was kept instead of scaling it down by the offset.",
        },
        {
          id: "sign-flip-on-limits",
          answer: String(-m),
          diagnosis:
            "Subtracting the limits in the wrong order reversed the sign, giving the negative of the convergent tail value " +
            tex("m") +
            ".",
        },
      ];
      const draft = {
        patternId,
        prompt:
          "Find the exact value of the convergent improper integral " +
          tex("\\int_{1}^{\\infty} \\frac{" + String(k) + "}{x^{" + String(p) + "}} dx") +
          ". The tail converges because the exponent exceeds one.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Integrate the power, let the upper limit tend to infinity, and subtract the lower-limit term. The final value is the numerator divided by " +
          tex("p-1") +
          ".",
        steps: [
          "Integrate the integrand: " +
            tex("\\int \\frac{" + String(k) + "}{-" + String(p - 1) + "} x^{-" + String(p - 1) + "} + C"),
          "Evaluate from " +
            tex(String(1)) +
            " to " +
            tex("\\infty") +
            ": the term at infinity vanishes, leaving " +
            tex("\\frac{" + String(k) + "}{" + String(p - 1) + "}") +
            ".",
          "Compute the quotient: " +
            tex("\\frac{" + String(k) + "}{" + String(p - 1) + "} = " + String(m)) +
            ", which is the exact integer value.",
        ],
        formatConstraint: "evaluated-integer" as const,
        mistakePatterns: mistakes,
      };
      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const a = randInt(rng, 2, 6);
      const m = randInt(rng, 2, 12);
      const k = a * m;
      const ans = String(m);
      const distractors = [String(k * a), String(-m), String(m + 1)];
      const patternId = "transfer-improper-d2";
      const mistakes: MistakePattern[] = [
        {
          id: "multiplied-by-decay-rate",
          answer: String(k * a),
          diagnosis:
            "The coefficient was multiplied by the decay rate instead of divided by it, inflating the tail value " +
            tex("m") +
            ".",
        },
        {
          id: "sign-flip-on-limits",
          answer: String(-m),
          diagnosis:
            "Evaluating the limits in the wrong order reversed the sign, giving the negative of the decaying tail value " +
            tex("m") +
            ".",
        },
      ];
      const draft = {
        patternId,
        prompt:
          "Find the exact value of the exponential tail integral " +
          tex("\\int_{0}^{\\infty} " + String(k) + " e^{-" + String(a) + " x} dx") +
          ". The decay is strong enough for the tail to converge.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Integrate the exponential, then let the upper limit tend to infinity. The surviving term is the coefficient divided by the decay rate " +
          tex("a") +
          ".",
        steps: [
          "Integrate the exponential: " +
            tex("\\int " + String(k) + " e^{-" + String(a) + " x} dx = \\frac{" + String(k) + "}{-" + String(a) + "} e^{-" + String(a) + " x} + C"),
          "Evaluate from " +
            tex(String(0)) +
            " to " +
            tex("\\infty") +
            ": the exponential vanishes at infinity, leaving " +
            tex("\\frac{" + String(k) + "}{" + String(a) + "}") +
            ".",
          "Compute the quotient: " +
            tex("\\frac{" + String(k) + "}{" + String(a) + "} = " + String(m)) +
            ", which is the exact integer value.",
        ],
        formatConstraint: "evaluated-integer" as const,
        mistakePatterns: mistakes,
      };
      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const a = randInt(rng, 2, 6);
      const m = randInt(rng, 2, 10);
      const k = a * m;
      const ans = String(m);
      const distractors = [String(k), String(-m), String(m + 1)];
      const patternId = "transfer-improper-d3";
      const mistakes: MistakePattern[] = [
        {
          id: "used-one-for-lower-bound",
          answer: String(k),
          diagnosis:
            "The lower limit was replaced by one instead of using the stated lower bound, so the numerator " +
            tex("k") +
            " was returned unchanged.",
        },
        {
          id: "sign-flip-on-limits",
          answer: String(-m),
          diagnosis:
            "Subtracting the limits in the wrong order reversed the sign, giving the negative of the true tail value " +
            tex("m") +
            ".",
        },
      ];
      const draft = {
        patternId,
        prompt:
          "A student evaluated " +
          tex("\\int_{" + String(a) + "}^{\\infty} \\frac{" + String(k) + "}{x^{2}} dx") +
          " by substituting the lower limit as " +
          tex(String(1)) +
          " and reported " +
          tex(String(k)) +
          ". Spot the flaw: what is the true exact integer value?",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "The antiderivative is " +
          tex("-\\frac{k}{x}") +
          ", so only the lower limit survives after the upper limit vanishes. Substitute the actual lower limit, not " +
          tex(String(1)) +
          ".",
        steps: [
          "Integrate: " +
            tex("\\int \\frac{" + String(k) + "}{x^{2}} dx = -\\frac{" + String(k) + "}{x} + C"),
          "Evaluate from " +
            tex(String(a)) +
            " to " +
            tex("\\infty") +
            ": the term at infinity vanishes, leaving " +
            tex("\\frac{" + String(k) + "}{" + String(a) + "}") +
            ".",
          "Compute the quotient: " +
            tex("\\frac{" + String(k) + "}{" + String(a) + "} = " + String(m)) +
            ", which is the true exact integer value.",
        ],
        formatConstraint: "evaluated-integer" as const,
        mistakePatterns: mistakes,
      };
      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
