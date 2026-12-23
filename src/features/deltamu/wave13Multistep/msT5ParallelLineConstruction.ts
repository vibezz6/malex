import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT5ParallelLineConstructionGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const m = tools.randInt(rng, 2, 5);
    const k = tools.randInt(rng, 2, 4);
    const A = m * k;
    const B = k;
    const C = tools.randInt(rng, 6, 18);
    const x1 = tools.randInt(rng, 2, 5);
    const b2 = tools.randInt(rng, 3, 12);
    const y1 = m * x1 + b2;
    const step = tools.randInt(rng, 2, 4);
    const x2 = x1 + step;
    const y2 = m * x2 + b2;

    const setup =
      "Line " +
      tex("L_1") +
      " has equation " +
      tex(A + "x-" + B + "y=" + C) +
      ". A parallel line " +
      tex("L_2") +
      " passes through the point " +
      tex("(" + x1 + "," + y1 + ")") +
      ". Parallel lines share the same slope, and " +
      tex("L_2") +
      " can be written in slope-intercept form.";

    const partA = {
      label: "a" as const,
      title: "Extract the parallel slope",
      prompt:
        "Rewrite " +
        tex("L_1") +
        " in slope-intercept form and give the exact integer slope shared by " +
        tex("L_2") +
        ". The equation of " +
        tex("L_1") +
        " is " +
        tex(A + "x-" + B + "y=" + C) +
        ".",
      answer: String(m),
      acceptableAnswers: [String(m)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Move the horizontal term to the right, then divide through by the coefficient of " +
        tex("y") +
        " to isolate " +
        tex("y") +
        ". The resulting coefficient of " +
        tex("x") +
        " is the slope.",
      steps: [
        "Begin with " + tex(A + "x-" + B + "y=" + C) + ".",
        "Move the horizontal term " + tex(A + "x") + " across the equality sign.",
        "Divide by the coefficient of " + tex("y") + " and simplify the fraction " + tex(A + "/" + B) + ".",
        "The simplified slope is " + tex(String(m)) + ".",
      ],
      mistakePatterns: [
        {
          id: "dropped-minus-sign",
          answer: String(-m),
          diagnosis: "Dropped the minus sign when isolating the vertical variable.",
        },
        {
          id: "forgot-to-divide-by-vertical-coefficient",
          answer: String(A),
          diagnosis: "Forgot to divide the horizontal coefficient by the vertical coefficient.",
        },
      ],
      carryForwardNote:
        "The shared slope is " +
        tex(String(m)) +
        ", so " +
        tex("L_2") +
        " has equation " +
        tex("y=" + m + "x+b") +
        " for some intercept to find next.",
    };

    const partB = {
      label: "b" as const,
      title: "Find the y-intercept of L2",
      prompt:
        "Using slope " +
        tex(String(m)) +
        " and the point " +
        tex("(" + x1 + "," + y1 + ")") +
        ", find the y-intercept " +
        tex("b") +
        " of " +
        tex("L_2") +
        " in the form " +
        tex("y=" + m + "x+b") +
        ".",
      answer: String(b2),
      acceptableAnswers: [String(b2)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Substitute the slope and the point into " +
        tex("y=mx+b") +
        ", then subtract " +
        tex(m + "\\cdot" + x1) +
        " from " +
        tex(String(y1)) +
        " to solve for " +
        tex("b") +
        ".",
      steps: [
        "Use the form " + tex("y=" + m + "x+b") + ".",
        "Substitute " + tex("(" + x1 + "," + y1 + ")") + " and slope " + tex(String(m)) + ".",
        "Solve for " + tex("b") + " by subtracting " + tex(m + "\\cdot" + x1) + " from " + tex(String(y1)) + ".",
        "The intercept is " + tex(String(b2)) + ".",
      ],
      mistakePatterns: [
        {
          id: "added-instead-of-subtracting",
          answer: String(y1 + m * x1),
          diagnosis: "Added the slope times the horizontal coordinate instead of subtracting it.",
        },
        {
          id: "used-point-vertical-coordinate",
          answer: String(y1),
          diagnosis: "Used the vertical coordinate of the given point directly as the intercept.",
        },
      ],
      carryForwardNote:
        "With slope " +
        tex(String(m)) +
        " and intercept " +
        tex(String(b2)) +
        ", the equation of " +
        tex("L_2") +
        " is " +
        tex("y=" + m + "x+" + b2) +
        ".",
    };

    const partC = {
      label: "c" as const,
      title: "Predict y on L2",
      prompt:
        "Using the equation " +
        tex("y=" + m + "x+" + b2) +
        " for " +
        tex("L_2") +
        ", evaluate " +
        tex("y") +
        " when " +
        tex("x=" + x2) +
        ".",
      answer: String(y2),
      acceptableAnswers: [String(y2)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Replace " +
        tex("x") +
        " with " +
        tex(String(x2)) +
        " in " +
        tex("y=" + m + "x+" + b2) +
        ", then multiply by the slope and add the intercept.",
      steps: [
        "Start with " + tex("y=" + m + "x+" + b2) + ".",
        "Substitute " + tex("x=" + x2) + ".",
        "Compute " + tex(m + "\\cdot" + x2) + " and then add the intercept " + tex(String(b2)) + ".",
        "The resulting value is " + tex(String(y2)) + ".",
      ],
      mistakePatterns: [
        {
          id: "dropped-intercept",
          answer: String(m * x2),
          diagnosis: "Dropped the intercept when evaluating the equation.",
        },
        {
          id: "subtracted-instead-of-adding",
          answer: String(m * x2 - b2),
          diagnosis: "Subtracted the intercept instead of adding it.",
        },
      ],
      carryForwardNote:
        "At " +
        tex("x=" + x2) +
        ", the value on " +
        tex("L_2") +
        " is " +
        tex("y=" + y2) +
        ", completing the forecast from the original standard form.",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
