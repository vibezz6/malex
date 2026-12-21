import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createBridgeAreaToDefiniteIntegralsGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "bridge-area-int-d1";
      const b = tools.pick(rng, [2, 4, 6, 8]);
      const m = tools.pick(rng, [1, 2, 3, 4]);
      const c = tools.pick(rng, [1, 2, 3, 4, 5, 6]);
      const startHeight = c;
      const endHeight = m * b + c;
      const ansNum = (b * (startHeight + endHeight)) / 2;
      const ans = String(ansNum);
      const rectangleArea = b * endHeight;
      const triangleArea = (m * b * b) / 2;
      const lowDistractor = ansNum - c;
      const distractors = [
        String(rectangleArea),
        String(triangleArea),
        String(lowDistractor)
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "forget-triangle-half",
          answer: String(rectangleArea),
          diagnosis: "Using the full rectangle height instead of averaging the two heights for a trapezoid."
        },
        {
          id: "forget-intercept-part",
          answer: String(triangleArea),
          diagnosis: "Counting only the triangular part and forgetting the rectangular part below the intercept."
        }
      ];
      const draft: ProblemDraft = {
        patternId,
        prompt: `Find ${tex("\\int_0^{" + b + "} (" + m + "x+" + c + ")\\,dx")} by viewing the region under ${tex("y=" + m + "x+" + c)} from ${tex("x=0")} to ${tex("x=" + b)} as a trapezoid.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Average the two endpoint heights and multiply by the width.",
        steps: [
          `${tex("y=" + m + "x+" + c)} has height ${tex(String(startHeight))} at the left end and height ${tex(String(endHeight))} at the right end.`,
          `The region is a trapezoid of width ${tex(String(b))} with heights ${tex(String(startHeight))} and ${tex(String(endHeight))}.`,
          `Its area is ${tex("\\frac{" + b + "\\cdot(" + startHeight + "+" + endHeight + ")}{2}")} = ${tex(String(ansNum))}.`,
          `Therefore ${tex("\\int_0^{" + b + "} (" + m + "x+" + c + ")\\,dx")} = ${tex(String(ansNum))}.`
        ],
        formatConstraint: "evaluated-integer",
        mistakePatterns: mistakes
      };
      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "bridge-area-int-d2";
      const m = tools.pick(rng, [2, 4, 6]);
      const b = tools.pick(rng, [4, 6, 8]);
      const rCandidates: number[] = [];
      for (let r = 1; r < b; r++) {
        if (2 * r !== b) {
          rCandidates.push(r);
        }
      }
      const r = tools.pick(rng, rCandidates);
      const halfM = m / 2;
      const posArea = halfM * (b - r) * (b - r);
      const negArea = halfM * r * r;
      const ansNum = posArea - negArea;
      const ans = String(ansNum);
      const sumArea = posArea + negArea;
      const distractors = [
        String(sumArea),
        String(posArea),
        String(-negArea)
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "add-both-areas",
          answer: String(sumArea),
          diagnosis: "Adding the area below the axis as positive instead of treating it as negative signed area."
        },
        {
          id: "ignore-negative-triangle",
          answer: String(posArea),
          diagnosis: "Counting only the area above the axis and ignoring the signed contribution below the axis."
        }
      ];
      const draft: ProblemDraft = {
        patternId,
        prompt: `Find the signed definite integral ${tex("\\int_0^{" + b + "} " + m + "(x-" + r + ")\\,dx")} for ${tex("f(x)=" + m + "(x-" + r + ")")} on the interval from ${tex("x=0")} to ${tex("x=" + b)}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Split the interval at the zero of the function and subtract the area below the axis.",
        steps: [
          `${tex("f(x)=" + m + "(x-" + r + ")")} equals zero at ${tex("x=" + r)} and is negative before that point.`,
          `The triangle on the left has signed area ${tex("-" + negArea)}.`,
          `The triangle on the right has area ${tex(String(posArea))}.`,
          `Add the signed areas: ${tex(posArea + "-(" + negArea + ")")} = ${tex(String(ansNum))}.`,
          `Therefore ${tex("\\int_0^{" + b + "} " + m + "(x-" + r + ")\\,dx")} = ${tex(String(ansNum))}.`
        ],
        formatConstraint: "evaluated-integer",
        mistakePatterns: mistakes
      };
      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const patternId = "bridge-area-int-d3";
      const n = tools.pick(rng, [3, 4, 5, 6, 7]);
      const a = tools.pick(rng, [2, 3, 4, 5]);
      const c = tools.pick(rng, [1, 2, 3, 4, 5]);
      const triangularPart = (a * n * (n + 1)) / 2;
      const constantPart = c * n;
      const ansNum = triangularPart + constantPart;
      const ans = String(ansNum);
      const leftDistractor = (a * (n - 1) * n) / 2 + c * n;
      const forgetConstantDistractor = triangularPart + c;
      const pool = [leftDistractor, forgetConstantDistractor, ansNum - 1, ansNum + n];
      const candidateDistractors: number[] = [];
      for (const candidate of pool) {
        if (candidate !== ansNum && !candidateDistractors.includes(candidate)) {
          candidateDistractors.push(candidate);
        }
      }
      const distractors = candidateDistractors.slice(0, 3).map(String);
      const mistakes: MistakePattern[] = [
        {
          id: "left-endpoints",
          answer: String(leftDistractor),
          diagnosis: "Using the left endpoint of each subinterval instead of the right endpoint."
        },
        {
          id: "forget-multiply-constant",
          answer: String(forgetConstantDistractor),
          diagnosis: "Adding the constant term only once instead of adding it for every subinterval."
        }
      ];
      const draft: ProblemDraft = {
        patternId,
        prompt: `Compute the right-endpoint Riemann sum for ${tex("f(x)=" + a + "x+" + c)} on the interval from ${tex("x=0")} to ${tex("x=" + n)} using ${tex(String(n))} subintervals of width ${tex("1")}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Use the right endpoint in each subinterval, then add the sample heights.",
        steps: [
          `The right endpoints are the integers from ${tex("1")} through ${tex(String(n))}.`,
          `At a right endpoint ${tex("x=k")}, the height is ${tex(a + "k+" + c)}.`,
          `The sum becomes ${tex("\\sum_{k=1}^{" + n + "} (" + a + "k+" + c + ")")} = ${tex(a + "\\cdot\\frac{" + n + "\\cdot" + (n + 1) + "}{2}+" + c + "\\cdot" + n)}.`,
          `The triangular part is ${tex(String(triangularPart))} and the constant part is ${tex(String(constantPart))}.`,
          `Adding them gives ${tex(String(ansNum))}.`
        ],
        formatConstraint: "evaluated-integer",
        mistakePatterns: mistakes
      };
      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
