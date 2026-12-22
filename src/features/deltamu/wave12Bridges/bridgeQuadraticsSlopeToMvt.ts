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

export function createBridgeQuadraticsSlopeToMvtGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const a = randInt(rng, 1, 4);
      const b = randInt(rng, 1, 6);
      const c = randInt(rng, 1, 7);
      const p = randInt(rng, 1, 4);
      const span = randInt(rng, 2, 5);
      const q = p + span;
      const fP = a * p * p + b * p + c;
      const fQ = a * q * q + b * q + c;
      const diff = fQ - fP;
      const ansNum = a * (p + q) + b;
      const ans = String(ansNum);
      const patternId = "bridge-mvt-d1";
      const distractors: string[] = [
        String(span * ansNum),
        String(2 * a * p + b),
        String(2 * a * q + b)
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-divide-by-width",
          answer: String(span * ansNum),
          diagnosis:
            "Subtracting endpoint values without dividing by the interval width gives a total change, not an average rate; the average uses " +
            tex("f(q)-f(p)") +
            " divided by the interval width."
        },
        {
          id: "left-endpoint-slope",
          answer: String(2 * a * p + b),
          diagnosis:
            "Using the derivative at the left endpoint alone gives an instant rate, not the average over the whole interval; the secant slope uses both endpoints, as shown by " +
            tex("f'(p)") +
            " being only one endpoint value."
        }
      ];
      const draft: ProblemDraft = {
        prompt:
          "For " +
          tex("f(x) = " + a + "x^2 + " + b + "x + " + c) +
          " on the interval " +
          tex("[" + p + ", " + q + "]") +
          ", find the average rate of change over the interval. The Mean Value Theorem guarantees an interior point where the derivative equals this average rate.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "First evaluate the function at both endpoints, subtract the values, then divide by the interval width. The result matches " +
          tex("a(p+q)+b") +
          " for a quadratic.",
        steps: [
          "Evaluate the function at each endpoint: " +
            tex("f(" + p + ") = " + fP) +
            " and " +
            tex("f(" + q + ") = " + fQ) +
            ".",
          "Subtract to find the total change: " +
            tex("f(" + q + ") - f(" + p + ") = " + diff) +
            ".",
          "Divide by the interval width: " +
            tex("(" + diff + ") / " + span + " = " + ansNum) +
            ".",
          "The average rate of change is " + tex(ans) + "."
        ],
        formatConstraint: "evaluated-integer"
      };
      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const a = randInt(rng, 2, 5);
      const h = randInt(rng, 2, 9);
      const d = randInt(rng, 1, 10);
      const ans = String(h);
      const patternId = "bridge-mvt-d2";
      const distractors: string[] = [String(0 - h), String(2 * a * h), String(2 * h)];
      const mistakes: MistakePattern[] = [
        {
          id: "sign-flip",
          answer: String(0 - h),
          diagnosis:
            "Flipping the sign places the vertex on the wrong side of the axis; set the derivative equal to zero and solve for " +
            tex("x") +
            " to recover the positive vertex location."
        },
        {
          id: "forgot-divide-by-coefficient",
          answer: String(2 * a * h),
          diagnosis:
            "Forgetting to divide by the coefficient of " +
            tex("x") +
            " leaves the product term unsolved; divide both sides by that coefficient before isolating " +
            tex("x") +
            "."
        }
      ];
      const draft: ProblemDraft = {
        prompt:
          "For " +
          tex("f(x) = " + a + "x^2 - " + (2 * a * h) + "x + " + d) +
          ", find the critical number where the derivative is zero. This number matches the vertex obtained by completing the square.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Differentiate, set the derivative equal to zero, and divide by the coefficient of " +
          tex("x") +
          ". The result should match the vertex from completing the square.",
        steps: [
          "Differentiate term by term: " +
            tex("f'(x) = " + (2 * a) + "x - " + (2 * a * h)) +
            ".",
          "Set the derivative equal to zero: " +
            tex((2 * a) + "x - " + (2 * a * h) + " = 0") +
            ".",
          "Divide both sides by " +
            tex(String(2 * a)) +
            " and solve: " +
            tex("x = " + h) +
            ".",
          "The critical number is " + tex(ans) + "."
        ],
        formatConstraint: "evaluated-integer"
      };
      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const h = randInt(rng, 2, 8);
      const k = randInt(rng, 2, 9);
      const d = randInt(rng, 1, 7);
      const ans = String(h);
      const patternId = "bridge-mvt-d3";
      const distractors: string[] = [String(3 * h), String(0 - h), String(2 * h)];
      const mistakes: MistakePattern[] = [
        {
          id: "dropped-factor-in-second-derivative",
          answer: String(3 * h),
          diagnosis:
            "Dropping a factor in the second derivative shifts the balance point; set the second derivative equal to zero and solve carefully for " +
            tex("x") +
            "."
        },
        {
          id: "negative-inflection-value",
          answer: String(0 - h),
          diagnosis:
            "Taking a negative value flips the inflection location to the wrong side; the balance point of the derivative parabola sits on the positive side when the leading coefficient is positive, so solve for " +
            tex("x") +
            " without changing its sign."
        }
      ];
      const draft: ProblemDraft = {
        prompt:
          "For " +
          tex("f(x) = x^3 - " + (3 * h) + "x^2 + " + k + "x + " + d) +
          ", a student differentiated twice, dropped a factor, and claimed the inflection point is at " +
          tex("x = " + (3 * h)) +
          ". What is the true inflection coordinate " +
          tex("x") +
          " where the second derivative is zero?",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Take the second derivative carefully, keeping every factor, then set it equal to zero and solve for " +
          tex("x") +
          ".",
        steps: [
          "Differentiate twice: " +
            tex("f'(x) = 3x^2 - " + (6 * h) + "x + " + k) +
            ".",
          "Differentiate again: " + tex("f''(x) = 6x - " + (6 * h)) + ".",
          "Set the second derivative equal to zero: " +
            tex("6x - " + (6 * h) + " = 0") +
            ".",
          "Divide by six and solve: " + tex("x = " + h) + "."
        ],
        formatConstraint: "evaluated-integer"
      };
      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
