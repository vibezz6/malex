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

export function createIntegrationByPartsTransferGenerator(tools: CalcExpansionTools): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const patternId = "transfer-ibp-d1";
      const k = pickInt(rng, 3, 18);
      const ans = String(k);
      const distractors = [String(-k), String(2 * k), "0"];
      const draft: ProblemDraft = {
        prompt: "Evaluate " + tex("\\int_0^1" + k + "xe^x\\,dx") + " by integration by parts. What is the exact integer value?",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Use an antiderivative and evaluate at both limits, subtracting the lower value with its sign. " + tex(k + "(x-1)e^x") + " is the antiderivative.",
        steps: [
          "Take " + tex("u=" + k + "x") + " and " + tex("dv=e^x\\,dx") + ", so " + tex("du=" + k + "\\,dx") + " and " + tex("v=e^x") + ".",
          "Apply " + tex("uv-\\int v\\,du") + " to get the antiderivative " + tex(k + "(x-1)e^x") + ".",
          "At the upper limit the value is " + tex("0") + ", and at the lower limit the value is " + tex("-" + k) + ".",
          "Subtracting the lower value gives " + tex(String(k)) + "."
        ],
        formatConstraint: "evaluated-integer"
      };
      const mistakes: MistakePattern[] = [
        { id: "ibp-lower-sign", answer: String(-k), diagnosis: "The lower limit term was subtracted with the wrong sign, so the negative value became a negative result." },
        { id: "ibp-double-count", answer: String(2 * k), diagnosis: "Both boundary terms were added instead of cancelling, doubling the correct value." },
        { id: "ibp-upper-only", answer: "0", diagnosis: "Only the upper limit was evaluated and the lower limit term was ignored entirely." }
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "transfer-ibp-d2";
      let a = pickInt(rng, 2, 8);
      let b = pickInt(rng, 1, 10);
      let q = 2 * a - b;
      while (q === 0 || q === b || q === a) {
        a = pickInt(rng, 2, 8);
        b = pickInt(rng, 1, 10);
        q = 2 * a - b;
      }
      const ans = String(q);
      const distractors = [String(b - 2 * a), String(2 * a + b), String(b)];
      const draft: ProblemDraft = {
        prompt: "Using tabular integration by parts, the integral " + tex("\\int\\left(" + a + "x^2+" + b + "x\\right)e^x\\,dx") + " has antiderivative " + tex("\\left(" + a + "x^2+px+q\\right)e^x+C") + ". What integer is the constant term " + tex("q") + "?",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Differentiate the polynomial twice and track the alternating tabular signs for " + tex("q") + ". The constant comes from the second derivative row with a minus sign.",
        steps: [
          "Choose " + tex("u=" + a + "x^2+" + b + "x") + " and " + tex("dv=e^x\\,dx") + ".",
          "Repeated differentiation lowers the powers, and the tabular signs alternate for each row, as shown by " + tex("q=2a-b") + ".",
          "Substituting the given coefficients gives " + tex("q=" + (2 * a) + "-" + b) + ".",
          "Simplify to " + tex("q=" + q) + "."
        ],
        formatConstraint: "evaluated-integer"
      };
      const mistakes: MistakePattern[] = [
        { id: "ibp-tabular-sign", answer: String(b - 2 * a), diagnosis: "The alternating sign on the second row of the tabular method was missed, giving the negative of the constant term." },
        { id: "ibp-constant-addition", answer: String(2 * a + b), diagnosis: "The subtraction between the coefficients was changed to addition, inflating the constant term." },
        { id: "ibp-copied-coefficient", answer: String(b), diagnosis: "The original linear coefficient was copied down unchanged without applying repeated differentiation." }
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const patternId = "transfer-ibp-d3";
      const a = pickInt(rng, 2, 8);
      let b = pickInt(rng, 3, 15);
      while (b === a) {
        b = pickInt(rng, 3, 15);
      }
      const c = b - a;
      const ans = String(c);
      const distractors = [String(b + a), String(b), String(b - 2 * a)];
      const draft: ProblemDraft = {
        prompt: "A student integrating " + tex("\\int\\left(" + a + "x+" + b + "\\right)e^x\\,dx") + " wrote " + tex("uv+\\int v\\,du") + " instead of " + tex("uv-\\int v\\,du") + ", obtaining " + tex("\\left(" + a + "x+(" + (b + a) + ")\\right)e^x+C") + ". What integer is the correct constant " + tex("c") + " in " + tex("\\left(" + a + "x+c\\right)e^x+C") + "?",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Reverse the sign error by applying " + tex("uv-\\int v\\,du") + " and subtracting the second term.",
        steps: [
          "Take " + tex("u=" + a + "x+" + b) + " and " + tex("dv=e^x\\,dx") + ", so " + tex("du=" + a + "\\,dx") + " and " + tex("v=e^x") + ".",
          "Use the correct formula " + tex("uv-\\int v\\,du") + " with a minus sign before the second integral.",
          "Substituting the given coefficients gives " + tex("c=" + b + "-" + a) + ".",
          "Simplify to " + tex("c=" + c) + "."
        ],
        formatConstraint: "evaluated-integer"
      };
      const mistakes: MistakePattern[] = [
        { id: "ibp-plus-sign", answer: String(b + a), diagnosis: "The plus sign before the second integral flipped its contribution, adding instead of subtracting." },
        { id: "ibp-dropped-term", answer: String(b), diagnosis: "The second integral was dropped entirely, leaving the original constant unchanged." }
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
