import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT5AbsvalSymmetrySpanGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const d = tools.randInt(rng, 2, 6);
    const h = tools.randInt(rng, d + 2, d + 8);
    const k = tools.randInt(rng, 2, 4);
    const m = tools.randInt(rng, 3, 11);
    const R = k * d + m;

    const setup =
      "Consider the absolute value equation " +
      tex(k + "\\left|x-" + h + "\\right|+" + m + "=" + R) +
      ". The coefficient outside the absolute value is " +
      tex(String(k)) +
      ", the center is " +
      tex("x=" + h) +
      ", and the constant term is " +
      tex(String(m)) +
      ".";

    return {
      setup,
      parts: [
        {
          label: "a",
          title: "Isolate the absolute value",
          prompt:
            "Isolate the absolute value in " +
            tex(k + "\\left|x-" + h + "\\right|+" + m + "=" + R) +
            " by subtracting " +
            tex(String(m)) +
            " from both sides and dividing by " +
            tex(String(k)) +
            ". What is the exact positive integer value of " +
            tex("\\left|x-" + h + "\\right|") +
            "?",
          answer: String(d),
          acceptableAnswers: [String(d)],
          formatConstraint: "evaluated-integer",
          hint:
            "Subtract " +
            tex(String(m)) +
            " from both sides first, then divide by " +
            tex(String(k)) +
            " so only " +
            tex("\\left|x-" + h + "\\right|") +
            " remains on the left.",
          steps: [
            "Subtract the constant from both sides: " +
              tex(k + "\\left|x-" + h + "\\right|+" + m + "=" + R),
            "Divide both sides by the coefficient to simplify the right side: " +
              tex(
                "\\left|x-" + h + "\\right|=\\frac{" + (R - m) + "}{" + k + "}",
              ),
            "The isolated absolute value equals the positive integer: " +
              tex("\\left|x-" + h + "\\right|=" + d),
          ],
          mistakePatterns: [
            {
              id: "forgot-divide-by-coefficient",
              answer: String(k * d),
              diagnosis:
                "Divided too late and left the coefficient multiplied into the isolated value instead of dividing by it.",
            },
            {
              id: "forgot-subtract-constant",
              answer: String(d + m),
              diagnosis:
                "Did not subtract the constant from both sides before isolating the absolute value.",
            },
          ],
          carryForwardNote:
            "Carried forward: the isolated absolute value is " +
            tex("\\left|x-" + h + "\\right|=" + d) +
            ", so part b splits around the center " +
            tex("x=" + h) +
            ".",
        },
        {
          label: "b",
          title: "Find the larger solution",
          prompt:
            "Using the isolated value from part a, solve " +
            tex("\\left|x-" + h + "\\right|=" + d) +
            " for " +
            tex("x") +
            " and enter the larger of the two solutions.",
          answer: String(h + d),
          acceptableAnswers: [String(h + d)],
          formatConstraint: "evaluated-integer",
          hint:
            "Split " +
            tex("\\left|x-" + h + "\\right|=" + d) +
            " into " +
            tex("x-" + h + "=" + d) +
            " and " +
            tex("x-" + h + "=" + (-d)) +
            ", then add " +
            tex(String(h)) +
            " to both sides and choose the larger result.",
          steps: [
            "Start from the isolated absolute value equation: " +
              tex("\\left|x-" + h + "\\right|=" + d),
            "Split into the two cases " +
              tex("x-" + h + "=" + d) +
              " and " +
              tex("x-" + h + "=" + (-d)) +
              ".",
            "Add the center to both sides for the larger case: " +
              tex("x=" + h + "+" + d),
            "The larger solution is: " + tex("x=" + (h + d)),
          ],
          mistakePatterns: [
            {
              id: "entered-smaller-solution",
              answer: String(h - d),
              diagnosis:
                "Chose the solution below the center instead of the solution above the center.",
            },
            {
              id: "forgot-add-center",
              answer: String(d),
              diagnosis:
                "Forgot to shift by the center value after splitting the absolute value.",
            },
          ],
          carryForwardNote:
            "Carried forward: the larger solution is " +
            tex("x=" + (h + d)) +
            " and the smaller solution is " +
            tex("x=" + (h - d)) +
            ", so part c measures the distance between them.",
        },
        {
          label: "c",
          title: "Find the span between both solutions",
          prompt:
            "The two solutions are " +
            tex("x=" + (h - d)) +
            " and " +
            tex("x=" + (h + d)) +
            ". Find the span between both solutions by subtracting the smaller solution from the larger solution.",
          answer: String(2 * d),
          acceptableAnswers: [String(2 * d)],
          formatConstraint: "evaluated-integer",
          hint:
            "Subtract the smaller solution from the larger solution; the center value cancels and the result is twice the isolated value, as shown by " +
            tex("(h+d)-(h-d)=2d") +
            ".",
          steps: [
            "The two solutions are " +
              tex("x=" + (h - d)) +
              " and " +
              tex("x=" + (h + d)) +
              ".",
            "Subtract the smaller solution from the larger solution: " +
              tex("(" + (h + d) + ")-(" + (h - d) + ")=" + (2 * d)),
            "The center cancels, leaving twice the isolated value: " +
              tex("(h+d)-(h-d)=2d"),
            "The span is: " + tex("2d=" + (2 * d)),
          ],
          mistakePatterns: [
            {
              id: "half-span-only",
              answer: String(d),
              diagnosis:
                "Stopped at the distance from the center to one solution instead of measuring between both solutions.",
            },
            {
              id: "added-solutions-instead-of-subtracting",
              answer: String(2 * h),
              diagnosis:
                "Added the two solutions together instead of subtracting the smaller solution from the larger solution.",
            },
          ],
          carryForwardNote:
            "Carried forward: the span between the two solutions is " +
            tex("2d=" + (2 * d)) +
            ", completing the chain from isolation to solutions to distance.",
        },
      ],
    };
  };
}
