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

export function createBridgeGeometryQuadraticsToAreaVolumesGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const k: number = randInt(rng, 2, 6);
      const ansNum: number = 4 * k * k * k;
      const ans: string = String(ansNum);
      const distractorOne: string = String(12 * k * k * k);
      const distractorTwo: string = String(2 * k);
      const distractorThree: string = String(4 * k * k);
      const distractors: string[] = [distractorOne, distractorTwo, distractorThree];
      const prompt: string =
        "A line " +
        tex("y=" + String(6 * k) + "x") +
        " and a parabola " +
        tex("y=3x^2") +
        " meet at " +
        tex("x=0") +
        " and " +
        tex("x=" + String(2 * k)) +
        ". Find the exact integer area enclosed between the two curves.";
      const hint: string =
        "Factor to find the bounds, subtract the lower curve from the upper curve, and integrate. The area is " +
        tex("\\int_0^{" + String(2 * k) + "}(" + String(6 * k) + "x-3x^2)dx") +
        ".";
      const steps: string[] = [
        "Factor the intersection equation to get the bounds " + tex("x=0") + " and " + tex("x=" + String(2 * k)) + ".",
        "Write the area as the integral of the line minus the parabola over those bounds, using " + tex("\\int") + ".",
        "Evaluate the antiderivative at the endpoints and subtract to obtain " + tex(String(ansNum)) + "."
      ];
      const draft: ProblemDraft = {
        prompt: prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: hint,
        steps: steps,
        formatConstraint: "evaluated-integer"
      };
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-subtract-parabola",
          answer: distractorOne,
          diagnosis: "Forgot to subtract the parabola contribution before integrating, keeping only the line contribution."
        },
        {
          id: "returned-intersection-bound",
          answer: distractorTwo,
          diagnosis: "Returned the upper intersection bound instead of evaluating the enclosed area."
        },
        {
          id: "wrong-power-after-integration",
          answer: distractorThree,
          diagnosis: "Used a lower power for the variable than the cubic result requires after integration."
        }
      ];
      return tools.attachMentor("bridge-area-vol-d1", draft, mistakes);
    } else if (level === 2) {
      const m: number = randInt(rng, 1, 4);
      const h: number = m === 1 ? tools.pick(rng, [6, 9] as const) : tools.pick(rng, [3, 6, 9] as const);
      const mSquared: number = m * m;
      const hCubed: number = h * h * h;
      const ansNum: number = (mSquared * hCubed) / 3;
      const ans: string = String(ansNum);
      const distractorOne: string = String(mSquared * hCubed);
      const distractorTwo: string = String(m * h * h);
      const distractorThree: string = String(2 * ansNum);
      const distractors: string[] = [distractorOne, distractorTwo, distractorThree];
      const prompt: string =
        "Revolving the line " +
        tex("y=" + String(m) + "x") +
        " on the interval from " +
        tex("x=0") +
        " to " +
        tex("x=" + String(h)) +
        " around the x-axis forms a cone by the disk method. Its volume is " +
        tex("V=K\\pi") +
        ". Find the exact integer value of " +
        tex("K") +
        ".";
      const hint: string =
        "The disk radius is given by the line, so square it and integrate from the lower bound to the upper bound. The volume is " +
        tex("V=\\pi\\int_0^{" + String(h) + "}" + String(mSquared) + "x^2dx") +
        ".";
      const steps: string[] = [
        "Use the line as the disk radius, giving a squared radius of " + tex(String(mSquared) + "x^2") + ".",
        "Integrate the squared radius from " + tex("x=0") + " to " + tex("x=" + String(h)) + ".",
        "Divide by the factor from integrating and factor out " + tex("\\pi") + " to obtain " + tex("K=" + String(ansNum)) + "."
      ];
      const draft: ProblemDraft = {
        prompt: prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: hint,
        steps: steps,
        formatConstraint: "evaluated-integer"
      };
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-divide-by-three",
          answer: distractorOne,
          diagnosis: "Forgot to divide by the factor produced by integrating the squared linear radius, treating the cone like a cylinder."
        },
        {
          id: "slope-height-product",
          answer: distractorTwo,
          diagnosis: "Used a product of slope and squared height instead of integrating the disk area."
        },
        {
          id: "doubled-cone-volume",
          answer: distractorThree,
          diagnosis: "Doubled the integrated disk volume instead of keeping the exact cone factor."
        }
      ];
      return tools.attachMentor("bridge-area-vol-d2", draft, mistakes);
    } else {
      const r: number = randInt(rng, 2, 5);
      const outer: number = randInt(rng, r + 2, r + 5);
      const start: number = randInt(rng, 1, 4);
      const width: number = randInt(rng, 2, 6);
      const rSquared: number = r * r;
      const outerSquared: number = outer * outer;
      const diff: number = outer - r;
      const ansNum: number = width * (outerSquared - rSquared);
      const ans: string = String(ansNum);
      const distractorOne: string = String(width * diff * diff);
      const distractorTwo: string = String(width * outerSquared);
      const distractorThree: string = String(2 * ansNum);
      const distractors: string[] = [distractorOne, distractorTwo, distractorThree];
      const prompt: string =
        "Revolving the region between " +
        tex("y=" + String(r)) +
        " and " +
        tex("y=" + String(outer)) +
        " for x from " +
        tex(String(start)) +
        " to " +
        tex(String(start + width)) +
        " around the x-axis uses washers. The outer radius is " +
        tex("R") +
        " and the inner radius is " +
        tex("r") +
        ". Its volume is " +
        tex("V=K\\pi") +
        ". Find the exact integer value of " +
        tex("K") +
        ".";
      const hint: string =
        "Subtract the squared inner radius from the squared outer radius, then multiply by the width of the interval. Compute " +
        tex("R^2-r^2") +
        " first.";
      const steps: string[] = [
        "Identify the outer radius as " + tex("R=" + String(outer)) + " and the inner radius as " + tex("r=" + String(r)) + ".",
        "Use the washer area difference " + tex(String(outerSquared) + "-" + String(rSquared)) + " and multiply by the width " + tex(String(width)) + ".",
        "Evaluate the product to obtain " + tex("K=" + String(ansNum)) + "."
      ];
      const draft: ProblemDraft = {
        prompt: prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: hint,
        steps: steps,
        formatConstraint: "evaluated-integer"
      };
      const mistakes: MistakePattern[] = [
        {
          id: "squared-difference",
          answer: distractorOne,
          diagnosis: "Squared the difference of the outer and inner radii instead of subtracting their squares."
        },
        {
          id: "outer-only",
          answer: distractorTwo,
          diagnosis: "Kept only the outer disk contribution and forgot to subtract the inner disk."
        },
        {
          id: "doubled-washer-volume",
          answer: distractorThree,
          diagnosis: "Doubled the washer volume instead of keeping the exact difference of squares."
        }
      ];
      return tools.attachMentor("bridge-area-vol-d3", draft, mistakes);
    }
  };
}
