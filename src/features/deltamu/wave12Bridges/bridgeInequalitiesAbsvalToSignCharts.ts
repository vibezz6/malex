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

function signedFactor(root: number): string {
  if (root >= 0) {
    return "x-" + String(root);
  }
  return "x+" + String(-root);
}

function distinctDistractors(candidates: number[], answerValue: number): string[] {
  const seen = new Set<number>();
  const result: string[] = [];
  for (const candidate of candidates) {
    if (candidate === answerValue) {
      continue;
    }
    if (seen.has(candidate)) {
      continue;
    }
    seen.add(candidate);
    result.push(String(candidate));
    if (result.length === 3) {
      break;
    }
  }
  return result;
}

export function createBridgeInequalitiesAbsvalToSignChartsGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const patternId = "bridge-sign-charts-d1";
      let r1 = randInt(rng, -3, 5);
      if (r1 === 0) {
        r1 = 2;
      }
      const width = randInt(rng, 3, 10);
      const r2 = r1 + width;
      const ans = String(width);
      const distractors = distinctDistractors(
        [r1 + r2, r2, width + 1, width - 1, width + 2, r1, r2 + 1, r2 - 1],
        width
      );
      const prompt =
        "A derivative is factored as " +
        tex("f'(x)=" + signedFactor(r1) + "(" + signedFactor(r2) + ")") +
        ". Its roots are " +
        tex("x=" + r1) +
        " and " +
        tex("x=" + r2) +
        ". The derivative is negative between the roots, so the function is strictly decreasing on the interval between them. Find the exact integer length of that decreasing interval.";
      const hint =
        "Find where the derivative changes sign, then subtract the smaller root from the larger root to measure the interval.";
      const steps = [
        "Locate the roots by setting each factor equal to zero: " + tex("x=" + r1) + " and " + tex("x=" + r2) + ".",
        "Between the roots the product is negative, so the function decreases on the interval between them.",
        "Subtract the smaller root from the larger root. The length is " + tex(String(width)) + "."
      ];
      const draft: ProblemDraft = {
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer"
      };
      const mistakes: MistakePattern[] = [
        {
          id: "bridge-sign-charts-d1-sum",
          answer: String(r1 + r2),
          diagnosis:
            "Adding the endpoints gives a sum, not the length of the interval. Subtract the smaller endpoint from the larger endpoint to measure the interval."
        },
        {
          id: "bridge-sign-charts-d1-endpoint",
          answer: String(r2),
          diagnosis:
            "An endpoint names a boundary of the interval, but the question asks for its length. Subtract the endpoints to find how far apart they are."
        }
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "bridge-sign-charts-d2";
      const a = randInt(rng, 2, 5);
      const r1 = randInt(rng, 1, 6);
      const step = randInt(rng, 2, 7);
      const r2 = r1 + step;
      const ans = String(r2);
      const distractors = distinctDistractors(
        [r1, step, r1 + r2, r2 + 1, r2 - 1, a, step + 1, step + 2],
        r2
      );
      const prompt =
        "A derivative is factored as " +
        tex("f'(x)=" + "-" + String(a) + signedFactor(r1) + "(" + signedFactor(r2) + ")") +
        ". Its roots are " +
        tex("x=" + r1) +
        " and " +
        tex("x=" + r2) +
        ". The leading negative sign flips the usual sign chart, so the derivative changes from positive to negative at the larger root. Find the exact integer " +
        tex("x") +
        "-coordinate of the local maximum.";
      const hint =
        "Remember that a leading negative sign reverses every sign in the chart. Look for a change from positive to negative.";
      const steps = [
        "Locate the roots by setting each factor equal to zero: " + tex("x=" + r1) + " and " + tex("x=" + r2) + ".",
        "Without the leading negative sign, the derivative would rise at the larger root. The negative sign reverses the chart.",
        "The sign changes from positive to negative at the larger root, so the local maximum is at " + tex("x=" + r2) + "."
      ];
      const draft: ProblemDraft = {
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer"
      };
      const mistakes: MistakePattern[] = [
        {
          id: "bridge-sign-charts-d2-smaller-root",
          answer: String(r1),
          diagnosis:
            "The leading negative sign flips the sign chart. The derivative changes from positive to negative at the larger root, so that root gives the local maximum."
        },
        {
          id: "bridge-sign-charts-d2-gap",
          answer: String(step),
          diagnosis:
            "The gap between the roots is a distance, not a location on the number line. The local maximum occurs at the larger root itself."
        }
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const patternId = "bridge-sign-charts-d3";
      const p = randInt(rng, 1, 8);
      let q = randInt(rng, 2, 11);
      if (p === q) {
        q = q + 1;
      }
      const ans = String(q);
      const distractors = distinctDistractors(
        [p, p + q, q + 1, q - 1, p + 1, q + 2, p + 2],
        q
      );
      const prompt =
        "A derivative is factored as " +
        tex("f'(x)=(" + signedFactor(p) + ")^2(" + signedFactor(q) + ")") +
        ". Its roots are " +
        tex("x=" + p) +
        " and " +
        tex("x=" + q) +
        ". A student claimed both roots give local extrema. Find the exact integer " +
        tex("x") +
        "-coordinate of the unique local extremum.";
      const hint =
        "Ask whether the derivative changes sign at each root. An even power keeps the same sign on both sides.";
      const steps = [
        "Locate the roots by setting each factor equal to zero: " + tex("x=" + p) + " and " + tex("x=" + q) + ".",
        "The squared factor is never negative, so it does not change sign at its root.",
        "Only the root with an odd exponent changes sign, so the unique extremum is at " + tex("x=" + q) + "."
      ];
      const draft: ProblemDraft = {
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer"
      };
      const mistakes: MistakePattern[] = [
        {
          id: "bridge-sign-charts-d3-even-root",
          answer: String(p),
          diagnosis:
            "An even power never changes sign, so the derivative does not cross at that root. Only a root with odd multiplicity can create a local extremum."
        },
        {
          id: "bridge-sign-charts-d3-sum-roots",
          answer: String(p + q),
          diagnosis:
            "Adding the roots creates a new value that is not a root of the derivative. The unique extremum is at the root with odd multiplicity."
        }
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
