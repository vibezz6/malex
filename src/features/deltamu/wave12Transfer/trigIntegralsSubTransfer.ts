import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function pickInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function createTrigIntegralsSubTransferGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const patternId = "transfer-trig-int-d1";
      const m = pickInt(rng, 2, 12);
      const k = 3 * m;
      const ans = String(m);
      const distractors: string[] = [String(3 * m), String(2 * m), String(m + 1)];
      const draft: ProblemDraft = {
        prompt:
          "Evaluate the odd-power definite integral " +
          tex("\\int_0^{\\pi/2}" + String(k) + "\\sin^2(x)\\cos(x)\\,dx") +
          " and give the exact integer result.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Substitute " +
          tex("u=\\sin(x)") +
          " so that " +
          tex("du=\\cos(x)\\,dx") +
          " and use the power rule, remembering to divide by the new power.",
        steps: [
          "Let " + tex("u=\\sin(x)") + ", so " + tex("du=\\cos(x)\\,dx") + " and the odd cosine factor disappears.",
          "The integral becomes " + tex(String(k) + "u^2\\,du") + " after substitution.",
          "The antiderivative is " + tex(String(k) + "u^3/3") + " evaluated from " + tex("0") + " to " + tex("1") + ", giving " + tex(String(m)) + "."
        ],
        formatConstraint: "evaluated-integer"
      };
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-divide-by-power",
          answer: String(3 * m),
          diagnosis:
            "Forgot to divide by the power after odd-power substitution, so the leading coefficient stayed too large. Recheck the antiderivative with " +
            tex("u") +
            " before evaluating."
        },
        {
          id: "wrong-power-divisor",
          answer: String(2 * m),
          diagnosis:
            "Divided by a divisor of two instead of the matching power, inflating the antiderivative. Recheck the power rule with " +
            tex("u") +
            " before evaluating."
        }
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "transfer-trig-int-d2";
      const m = pickInt(rng, 2, 12);
      const k = 2 * m;
      const ans = String(m);
      const distractors: string[] = [String(2 * m), "0", String(m + 1)];
      const draft: ProblemDraft = {
        prompt:
          "Evaluate the half-angle reduction integral " +
          tex("\\int_0^{\\pi}" + String(k) + "\\sin^2(x)\\,dx") +
          " and write the result as " +
          tex("K\\pi") +
          ". Give the exact integer " +
          tex("K") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Use the half-angle identity " +
          tex("\\sin^2(x)=(1-\\cos(2x))/2") +
          " and integrate term by term over the full period.",
        steps: [
          "Rewrite with " + tex("\\sin^2(x)=(1-\\cos(2x))/2") + ", so the coefficient is halved before integrating.",
          "The cosine term integrates to " + tex("0") + " over " + tex("[0,\\pi]") + " while the constant term contributes " + tex(String(m) + "\\pi") + ".",
          "Therefore " + tex("K") + " equals " + tex(String(m)) + "."
        ],
        formatConstraint: "evaluated-integer"
      };
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-half-factor",
          answer: String(2 * m),
          diagnosis:
            "Forgot the one-half factor in the half-angle identity, so the coefficient stayed doubled. Recheck " +
            tex("\\sin(x)") +
            " squared through the cosine form."
        },
        {
          id: "cosine-only-zero",
          answer: "0",
          diagnosis:
            "Let the cosine term force the whole integral to zero, but the constant part still contributes over the period. The cosine part averages out while the constant part remains. Check with " +
            tex("x") +
            " over a full period."
        }
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const patternId = "transfer-trig-int-d3";
      const m = pickInt(rng, 2, 9);
      const k = 2 * m;
      const a = pickInt(rng, 2, 6);
      const ans = String(m);
      const candidateNumbers: number[] = [m * a, 2 * m, m + 1, m + 2, m - 1, m + 3];
      const distractorNumbers: number[] = [];
      for (const candidate of candidateNumbers) {
        if (candidate !== m && candidate > 0 && !distractorNumbers.includes(candidate)) {
          distractorNumbers.push(candidate);
        }
        if (distractorNumbers.length === 3) {
          break;
        }
      }
      const distractors: string[] = distractorNumbers.map((value) => String(value));
      const draft: ProblemDraft = {
        prompt:
          "Spot the Jacobian flaw. Evaluate " +
          tex("\\int_0^{" + String(a) + "}" + String(k) + "/\\sqrt{" + String(a) + "^2-x^2}\\,dx") +
          " using " +
          tex("x=" + String(a) + "\\sin(\\theta)") +
          ", and write the result as " +
          tex("K\\pi") +
          ". Give the exact integer " +
          tex("K") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Substitute " +
          tex("x=" + String(a) + "\\sin(\\theta)") +
          " so " +
          tex("dx=" + String(a) + "\\cos(\\theta)\\,d\\theta") +
          " and the square root becomes " +
          tex(String(a) + "\\cos(\\theta)") +
          ". The radius factors cancel.",
        steps: [
          "Set " + tex("x=" + String(a) + "\\sin(\\theta)") + ", giving " + tex("dx=" + String(a) + "\\cos(\\theta)\\,d\\theta") + " and limits from " + tex("0") + " to " + tex("\\pi/2") + ".",
          "The square root simplifies to " + tex(String(a) + "\\cos(\\theta)") + ", so the radius and cosine factors cancel, leaving " + tex(String(k) + "\\,d\\theta") + ".",
          "Integrating to half a period gives " + tex(String(m) + "\\pi") + ", so " + tex("K") + " equals " + tex(String(m)) + "."
        ],
        formatConstraint: "evaluated-integer"
      };
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-jacobian-cancel",
          answer: String(m * a),
          diagnosis:
            "Forgot to cancel the radius factor after substitution, so an extra radius multiplier remained. The differential and denominator should cancel completely before integrating with " +
            tex("\\theta") +
            "."
        },
        {
          id: "forgot-half-period",
          answer: String(2 * m),
          diagnosis:
            "Forgot the half-period endpoint after substitution, so the coefficient stayed doubled. Track the new limits carefully with " +
            tex("\\theta") +
            " after substituting."
        }
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
