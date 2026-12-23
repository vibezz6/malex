import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT7DiscriminantRootSumGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const d = tools.randInt(rng, 2, 4);
    let h = tools.randInt(rng, 5, 10);
    while (h === 3 * d) {
      h = tools.randInt(rng, 5, 10);
    }

    const r1 = h - d;
    const r2 = h + d;
    const bMag = 2 * h;
    const c = h * h - d * d;
    const delta = 4 * d * d;
    const sqrtDelta = 2 * d;
    const addedDelta = bMag * bMag + 4 * c;
    const doubledLargerRoot = 2 * r2;
    const negatedSmallerRoot = -r1;
    const rootDifference = r2 - r1;

    const setup =
      "Consider the quadratic equation " +
      tex("x^2-" + String(bMag) + "x+" + String(c) + "=0") +
      " with leading coefficient " +
      tex("a=1") +
      ", coefficient " +
      tex("b=-" + String(bMag)) +
      ", and constant term " +
      tex("c=" + String(c)) +
      ". Work through the discriminant, the quadratic formula, and Vieta's sum in order, carrying each result forward.";

    const partA = {
      label: "a" as const,
      title: "Compute the discriminant",
      prompt:
        "Compute the discriminant " +
        tex("\\Delta=b^2-4ac") +
        " for the equation " +
        tex("x^2-" + String(bMag) + "x+" + String(c) + "=0") +
        ". Give the exact evaluated value of " +
        tex("\\Delta") +
        ".",
      answer: String(delta),
      acceptableAnswers: [String(delta)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Substitute " +
        tex("a=1") +
        ", " +
        tex("b=-" + String(bMag)) +
        ", and " +
        tex("c=" + String(c)) +
        " into " +
        tex("\\Delta=b^2-4ac") +
        ", and subtract the product term rather than adding it.",
      steps: [
        "Write " +
          tex("a=1") +
          ", " +
          tex("b=-" + String(bMag)) +
          ", and " +
          tex("c=" + String(c)) +
          " from the given equation.",
        "Substitute into " +
          tex("\\Delta=b^2-4ac") +
          " to get " +
          tex("\\Delta=(-" + String(bMag) + ")^2-4(1)(" + String(c) + ")") +
          ".",
        "Evaluate " +
          tex(
            "\\Delta=" +
              String(bMag * bMag) +
              "-" +
              String(4 * c) +
              "=" +
              String(delta),
          ) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "added-four-ac",
          answer: String(addedDelta),
          diagnosis:
            "Added the product term instead of subtracting it in the discriminant formula.",
        },
        {
          id: "took-square-root-prematurely",
          answer: String(sqrtDelta),
          diagnosis:
            "Took the square root of the discriminant prematurely instead of reporting the discriminant itself.",
        },
      ],
      carryForwardNote:
        "Carry forward the discriminant " +
        tex("\\Delta=" + String(delta)) +
        " with square root " +
        tex("\\sqrt{\\Delta}=" + String(sqrtDelta)) +
        " into the quadratic formula.",
    };

    const partB = {
      label: "b" as const,
      title: "Find the larger root",
      prompt:
        "Substitute your discriminant " +
        tex("\\Delta=" + String(delta)) +
        " into the quadratic formula " +
        tex("x=\\frac{-b\\pm\\sqrt{\\Delta}}{2a}") +
        " and find the larger root of " +
        tex("x^2-" + String(bMag) + "x+" + String(c) + "=0") +
        ".",
      answer: String(r2),
      acceptableAnswers: [String(r2)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Use the plus sign in the quadratic formula " +
        tex("x=\\frac{-b\\pm\\sqrt{\\Delta}}{2a}") +
        " with " +
        tex("\\Delta=" + String(delta)) +
        " and " +
        tex("\\sqrt{\\Delta}=" + String(sqrtDelta)) +
        ", then divide by " +
        tex("2") +
        ".",
      steps: [
        "Write the quadratic formula as " +
          tex("x=\\frac{-b\\pm\\sqrt{\\Delta}}{2a}") +
          " and substitute " +
          tex("a=1") +
          ", " +
          tex("b=-" + String(bMag)) +
          ", and " +
          tex("\\Delta=" + String(delta)) +
          ".",
        "Evaluate the square root to get " +
          tex("\\sqrt{\\Delta}=" + String(sqrtDelta)) +
          ", then choose the plus sign for the larger root, giving " +
          tex("x=\\frac{" + String(bMag) + "+" + String(sqrtDelta) + "}{2}") +
          ".",
        "Divide the numerator by " +
          tex("2") +
          " to obtain " +
          tex("x=" + String(r2)) +
          " for the larger root.",
      ],
      mistakePatterns: [
        {
          id: "forgot-to-divide-by-two-a",
          answer: String(doubledLargerRoot),
          diagnosis:
            "Forgot to divide by twice the leading coefficient after applying the quadratic formula.",
        },
        {
          id: "subtracted-radical",
          answer: String(r1),
          diagnosis:
            "Subtracted the radical instead of adding it to obtain the larger root.",
        },
      ],
      carryForwardNote:
        "Carry forward the larger root " +
        tex("r_2=" + String(r2)) +
        " and use the root sum " +
        tex("r_1+r_2=" + String(bMag)) +
        " to recover the smaller root.",
    };

    const partC = {
      label: "c" as const,
      title: "Recover the smaller root via Vieta's sum",
      prompt:
        "Given that the roots sum to " +
        tex("r_1+r_2=" + String(bMag)) +
        " and using your larger root from the previous part, recover the smaller root " +
        tex("r_1") +
        " by subtraction.",
      answer: String(r1),
      acceptableAnswers: [String(r1)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Use Vieta's sum " +
        tex("r_1+r_2=" + String(bMag)) +
        " and isolate " +
        tex("r_1") +
        " by subtracting the larger root " +
        tex("r_2=" + String(r2)) +
        ".",
      steps: [
        "Vieta's sum for this equation is " +
          tex("r_1+r_2=" + String(bMag)) +
          ", so subtract the larger root from the sum.",
        "Compute " +
          tex("r_1=" + String(bMag) + "-" + String(r2) + "=" + String(r1)) +
          " to recover the smaller root.",
      ],
      mistakePatterns: [
        {
          id: "sign-error",
          answer: String(negatedSmallerRoot),
          diagnosis:
            "Applied a sign error when solving for the smaller root from the sum.",
        },
        {
          id: "used-difference-instead-of-sum",
          answer: String(rootDifference),
          diagnosis:
            "Computed the difference between the roots instead of using the sum to recover the smaller root.",
        },
      ],
      carryForwardNote:
        "The root pair is now complete, with smaller root " +
        tex("r_1=" + String(r1)) +
        " and larger root " +
        tex("r_2=" + String(r2)) +
        " summing to " +
        tex(String(bMag)) +
        ".",
    };

    return {
      setup: setup,
      parts: [partA, partB, partC],
    };
  };
}
