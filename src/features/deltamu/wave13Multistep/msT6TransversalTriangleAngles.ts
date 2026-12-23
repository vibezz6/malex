import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT6TransversalTriangleAnglesGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return function (rng: MultistepRng): MultistepTaskDraft {
    const x = tools.randInt(rng, 20, 30);
    const c = tools.pick(rng, [6, 8, 10, 12, 14, 16, 18]);
    const d = 180 - 5 * x - c;
    const angleA = 2 * x + c;

    function isValidAngleB(candidate: number): boolean {
      const candidateC = 180 - angleA - candidate;
      return (
        candidate !== angleA &&
        candidateC >= 35 &&
        candidateC !== angleA &&
        candidateC !== candidate &&
        candidateC !== 90 - angleA &&
        candidateC !== 90
      );
    }

    let angleB = 38;
    let found = false;
    for (let attempt = 0; attempt < 200 && !found; attempt++) {
      const candidate = tools.randInt(rng, 38, 62);
      if (isValidAngleB(candidate)) {
        angleB = candidate;
        found = true;
      }
    }
    if (!found) {
      for (let candidate = 38; candidate <= 62; candidate++) {
        if (isValidAngleB(candidate)) {
          angleB = candidate;
          break;
        }
      }
    }

    const angleC = 180 - angleA - angleB;
    const sumCD = c + d;
    const sumAB = angleA + angleB;

    const setup =
      "Two parallel lines are cut by a transversal, forming consecutive interior angles measuring " +
      tex("(2x + " + c + ")^\\circ") +
      " and " +
      tex("(3x + " + d + ")^\\circ") +
      ". In an adjacent triangle, one interior angle equals " +
      tex("(2x + " + c + ")^\\circ") +
      " and a second interior angle measures " +
      tex(String(angleB) + "^\\circ") +
      ".";

    const partA = {
      label: "a" as const,
      title: "Solve for x",
      prompt:
        "Use the fact that consecutive interior angles are supplementary to solve for " +
        tex("x") +
        ". The two angles measure " +
        tex("(2x + " + c + ")^\\circ") +
        " and " +
        tex("(3x + " + d + ")^\\circ") +
        ", and their measures sum to " +
        tex("180^\\circ") +
        ".",
      answer: String(x),
      acceptableAnswers: [String(x)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Consecutive interior angles are supplementary. Add the two expressions, combine the variable terms, and solve for " +
        tex("x") +
        ".",
      steps: [
        "Consecutive interior angles cut by a transversal of parallel lines are supplementary, so their measures add to " +
          tex("180^\\circ") +
          ".",
        "Add the two angle expressions: " +
          tex("(2x + " + c + ") + (3x + " + d + ") = 180") +
          ".",
        "Combine like terms to get " + tex("5x + " + sumCD + " = 180") + ".",
        "Subtract " +
          tex(String(sumCD)) +
          " from both sides, then divide by " +
          tex("5") +
          " to find " +
          tex("x") +
          ".",
      ],
      mistakePatterns: [
        {
          id: "forgot-to-divide",
          answer: String(180 - c - d),
          diagnosis:
            "Combined the expressions but forgot to divide by the combined coefficient of the variable.",
        },
        {
          id: "doubled-variable",
          answer: String(2 * x),
          diagnosis:
            "Used twice the value of the variable instead of solving for the variable itself.",
        },
      ],
      carryForwardNote:
        "Carried forward: " + tex("x = " + x) + " for use in Part b.",
    };

    const partB = {
      label: "b" as const,
      title: "Find the first triangle angle",
      prompt:
        "Using your value of " +
        tex("x") +
        " from Part a, find the first triangle angle by evaluating " +
        tex("(2x + " + c + ")^\\circ") +
        " in degrees.",
      answer: String(angleA),
      acceptableAnswers: [String(angleA)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Replace " +
        tex("x") +
        " with your value from Part a and evaluate " +
        tex("2x + " + c) +
        ".",
      steps: [
        "Substitute " + tex("x = " + x) + " into " + tex("2x + " + c) + ".",
        "Evaluate " + tex("2(" + x + ") + " + c) + " = " + tex(String(angleA)) + ".",
        "The first triangle angle measures " + tex(String(angleA) + "^\\circ") + ".",
      ],
      mistakePatterns: [
        {
          id: "forgot-constant",
          answer: String(2 * x),
          diagnosis:
            "Forgot to add the constant term after doubling the variable value.",
        },
        {
          id: "supplementary-instead",
          answer: String(180 - angleA),
          diagnosis:
            "Found the supplementary angle instead of evaluating the given expression.",
        },
      ],
      carryForwardNote:
        "Carried forward: the first triangle angle is " +
        tex(String(angleA) + "^\\circ") +
        ", with the second angle " +
        tex(String(angleB) + "^\\circ") +
        ", for use in Part c.",
    };

    const partC = {
      label: "c" as const,
      title: "Find the third triangle angle",
      prompt:
        "The triangle has interior angles of " +
        tex(String(angleA) + "^\\circ") +
        " and " +
        tex(String(angleB) + "^\\circ") +
        ". Find the third interior angle in degrees.",
      answer: String(angleC),
      acceptableAnswers: [String(angleC)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Triangle interior angles sum to " +
        tex("180^\\circ") +
        ". Subtract the two known angle measures from " +
        tex("180") +
        ".",
      steps: [
        "The interior angles of a triangle sum to " + tex("180^\\circ") + ".",
        "Add the two known angles: " +
          tex(String(angleA) + " + " + String(angleB)) +
          " = " +
          tex(String(sumAB)) +
          ".",
        "Subtract that sum from " +
          tex("180") +
          " to get " +
          tex(String(angleC) + "^\\circ") +
          " for the third angle.",
      ],
      mistakePatterns: [
        {
          id: "added-known-angles",
          answer: String(sumAB),
          diagnosis:
            "Added the two known angles instead of subtracting their sum from a straight angle.",
        },
        {
          id: "subtracted-from-right-angle",
          answer: String(90 - angleA),
          diagnosis:
            "Subtracted from a right angle instead of subtracting from a straight angle.",
        },
      ],
      carryForwardNote:
        "Final result: the third triangle angle is " +
        tex(String(angleC) + "^\\circ") +
        ", completing the triangle angle sum.",
    };

    return { setup, parts: [partA, partB, partC] };
  };
}
