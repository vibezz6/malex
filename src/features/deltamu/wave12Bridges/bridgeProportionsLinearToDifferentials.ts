import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createBridgeProportionsLinearToDifferentialsGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    const buildDistractors = (ansValue: string, candidates: number[]): string[] => {
      const result: string[] = [];
      for (const candidate of candidates) {
        const text = String(candidate);
        if (text !== ansValue && !result.includes(text) && result.length < 3) {
          result.push(text);
        }
      }
      return result;
    };

    const buildMistakes = (ansValue: string, candidates: MistakePattern[]): MistakePattern[] => {
      const result: MistakePattern[] = [];
      for (const candidate of candidates) {
        if (
          candidate.answer !== ansValue &&
          !result.some((existing) => existing.answer === candidate.answer) &&
          result.length < 3
        ) {
          result.push(candidate);
        }
      }
      return result;
    };

    if (level === 1) {
      const k: number = tools.pick(rng, [1, 2, 3, 4] as const);
      const a: number = tools.pick(rng, [2, 3, 4, 5, 6, 7] as const);
      const dx: number = tools.pick(rng, [2, 3, 4, 5] as const);
      const ansNum: number = 2 * k * a * dx;
      const ans: string = String(ansNum);
      const distractors: string[] = buildDistractors(ans, [
        k * a * dx,
        2 * k * a,
        k * dx * dx,
        ansNum + dx,
        ansNum + 1,
        ansNum + 2,
        ansNum + 3,
        ansNum + 4
      ]);
      const mistakes: MistakePattern[] = buildMistakes(ans, [
        {
          id: "bridge-diff-d1-drop-power-factor",
          answer: String(k * a * dx),
          diagnosis: "Dropped the power rule factor when differentiating " + tex("f(x)") + " so the slope was halved."
        },
        {
          id: "bridge-diff-d1-square-dx",
          answer: String(k * dx * dx),
          diagnosis: "Confused the differential " + tex("dy") + " with a squared change in the step size."
        },
        {
          id: "bridge-diff-d1-forget-dx",
          answer: String(2 * k * a),
          diagnosis: "Stopped after finding the derivative and forgot to scale by the step " + tex("dx") + "."
        },
        {
          id: "bridge-diff-d1-off-by-one",
          answer: String(ansNum + 1),
          diagnosis: "Shifted the exact differential by a small amount instead of using exact slope scaling for " + tex("dy") + "."
        },
        {
          id: "bridge-diff-d1-off-by-two",
          answer: String(ansNum + 2),
          diagnosis: "Shifted the exact differential by a small amount instead of using exact slope scaling for " + tex("dx") + "."
        }
      ]);
      const patternId = "bridge-diff-d1";
      const draft: ProblemDraft = {
        prompt:
          "For " +
          tex("f(x)=" + k + "x^{2}") +
          ", find the differential " +
          tex("dy") +
          " at " +
          tex("x=" + a) +
          " when " +
          tex("dx=" + dx) +
          ". Use " +
          tex("dy=f'(a)dx") +
          " and enter the exact integer value.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "First find the derivative " +
          tex("f'(x)=" + 2 * k + "x") +
          ", then evaluate it at " +
          tex("x=" + a) +
          " and multiply by " +
          tex("dx=" + dx) +
          ".",
        steps: [
          "Find the derivative: " + tex("f'(x)=" + 2 * k + "x") + ".",
          "Evaluate at the given point: " + tex("f'(" + a + ")=" + 2 * k * a) + ".",
          "Multiply by the step: " + tex("dy=" + 2 * k * a + "\\cdot" + dx + "=" + ansNum) + "."
        ],
        formatConstraint: "evaluated-integer"
      };
      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const p: number = tools.pick(rng, [2, 3, 4, 5, 6, 7, 8, 9] as const);
      const ansNum: number = 2 * p;
      const ans: string = String(ansNum);
      const distractors: string[] = buildDistractors(ans, [
        p,
        p * p,
        p + 1,
        3 * p,
        ansNum + 1,
        ansNum + 2,
        ansNum + 3,
        ansNum + 4
      ]);
      const mistakes: MistakePattern[] = buildMistakes(ans, [
        {
          id: "bridge-diff-d2-no-doubling",
          answer: String(p),
          diagnosis: "Returned the percent change in side length without doubling it for the area " + tex("A") + "."
        },
        {
          id: "bridge-diff-d2-squaring-percent",
          answer: String(p * p),
          diagnosis: "Squared the percent change instead of doubling it for " + tex("dA") + ", as the differential relation requires."
        },
        {
          id: "bridge-diff-d2-tripling",
          answer: String(3 * p),
          diagnosis: "Multiplied the percent change by three instead of doubling it for a squared area."
        },
        {
          id: "bridge-diff-d2-off-by-one",
          answer: String(ansNum + 1),
          diagnosis: "Shifted the exact doubled percent by a small amount instead of using the differential relation for " + tex("dA") + "."
        },
        {
          id: "bridge-diff-d2-off-by-two",
          answer: String(ansNum + 2),
          diagnosis: "Shifted the exact doubled percent by a small amount instead of using the differential relation for " + tex("dA") + "."
        }
      ]);
      const patternId = "bridge-diff-d2";
      const draft: ProblemDraft = {
        prompt:
          "A square has area " +
          tex("A=s^{2}") +
          ". If the side length " +
          tex("s") +
          " increases by " +
          p +
          " percent, use the differential relation " +
          tex("dA/A=2(ds/s)") +
          " to find the approximate percent increase in area. Enter the integer number only.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "For a squared quantity, the relative change is doubled. Double the percent change in " +
          tex("s") +
          " to get the approximate percent change in " +
          tex("A") +
          ".",
        steps: [
          "Write the differential relation: " + tex("dA/A=2(ds/s)") + ".",
          "The side length increases by " + p + " percent, so the relative change is " + tex("ds/s=" + p + "/100") + ".",
          "Double the percent change: " + tex("2\\cdot" + p + "=" + ansNum) + "."
        ],
        formatConstraint: "evaluated-integer"
      };
      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const a: number = tools.pick(rng, [2, 3, 4] as const);
      const k: number = tools.pick(rng, [1, 2, 3] as const);
      const dx: number = tools.pick(rng, [1, 2] as const);
      const ansNum: number = 3 * k * a * a * dx;
      const ans: string = String(ansNum);
      const distractors: string[] = buildDistractors(ans, [
        k * a * a * dx,
        2 * k * a * a * dx,
        3 * k * a * dx,
        3 * k * a * a,
        ansNum + 1,
        ansNum + 2,
        ansNum + 3,
        ansNum + 4
      ]);
      const mistakes: MistakePattern[] = buildMistakes(ans, [
        {
          id: "bridge-diff-d3-drop-power-factor",
          answer: String(k * a * a * dx),
          diagnosis: "Dropped the power rule factor when differentiating " + tex("f(x)") + " so the slope was too small."
        },
        {
          id: "bridge-diff-d3-use-two",
          answer: String(2 * k * a * a * dx),
          diagnosis: "Used the quadratic power factor instead of the cubic power factor for " + tex("dy") + "."
        },
        {
          id: "bridge-diff-d3-forget-square",
          answer: String(3 * k * a * dx),
          diagnosis: "Forgot to square the evaluation point after applying the power rule for " + tex("f'(x)") + "."
        },
        {
          id: "bridge-diff-d3-forget-dx",
          answer: String(3 * k * a * a),
          diagnosis: "Stopped after finding the derivative and forgot to scale by the step " + tex("dx") + "."
        },
        {
          id: "bridge-diff-d3-off-by-one",
          answer: String(ansNum + 1),
          diagnosis: "Shifted the exact differential by a small amount instead of using exact slope scaling for " + tex("dy") + "."
        }
      ]);
      const patternId = "bridge-diff-d3";
      const draft: ProblemDraft = {
        prompt:
          "For " +
          tex("f(x)=" + k + "x^{3}") +
          ", find the differential " +
          tex("dy") +
          " at " +
          tex("x=" + a) +
          " when " +
          tex("dx=" + dx) +
          ". Use " +
          tex("dy=f'(a)dx") +
          " and enter the exact integer value.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "First find the derivative " +
          tex("f'(x)=" + 3 * k + "x^{2}") +
          ", then evaluate it at " +
          tex("x=" + a) +
          " and multiply by " +
          tex("dx=" + dx) +
          ".",
        steps: [
          "Find the derivative: " + tex("f'(x)=" + 3 * k + "x^{2}") + ".",
          "Evaluate at the given point: " + tex("f'(" + a + ")=" + 3 * k * a * a) + ".",
          "Multiply by the step: " + tex("dy=" + 3 * k * a * a + "\\cdot" + dx + "=" + ansNum) + "."
        ],
        formatConstraint: "evaluated-integer"
      };
      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
