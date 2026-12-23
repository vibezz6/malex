import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createT5LinearInterceptsGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const m = tools.randInt(rng, 2, 5);
    const r = tools.randInt(rng, 2, 6);
    const b = m * r;
    const x1 = tools.randInt(rng, 1, 4);
    const dx = tools.randInt(rng, 2, 4);
    const x2 = x1 + dx;
    const y1 = m * x1 + b;
    const y2 = m * x2 + b;
    const dy = y2 - y1;
    const xIntercept = -r;

    return {
      setup:
        "A straight line " +
        tex("y = mx + b") +
        " passes through the points " +
        tex("(" + x1 + ", " + y1 + ")") +
        " and " +
        tex("(" + x2 + ", " + y2 + ")") +
        ".",
      parts: [
        {
          label: "a",
          title: "Find the slope",
          prompt:
            "Compute the exact integer slope " +
            tex("m") +
            " of the line through " +
            tex("(" + x1 + ", " + y1 + ")") +
            " and " +
            tex("(" + x2 + ", " + y2 + ")") +
            ".",
          answer: String(m),
          acceptableAnswers: [String(m), "m = " + m],
          formatConstraint: "evaluated-integer",
          hint: "Divide the vertical change by the horizontal change between the two points.",
          steps: [
            "Compute rise over run: " +
              tex("m = \\frac{" + y2 + " - " + y1 + "}{" + x2 + " - " + x1 + "} = \\frac{" + dy + "}{" + dx + "}") +
              ".",
            "Simplify the fraction to get " + tex("m = " + m) + ".",
          ],
          mistakePatterns: [
            {
              id: "t5-line-forgot-divide-dx",
              answer: String(dy),
              diagnosis:
                "The vertical change alone is not the slope; divide the rise by the horizontal run.",
            },
            {
              id: "t5-line-sign-flip-slope",
              answer: String(-m),
              diagnosis:
                "Subtract both coordinates in the same point order so the slope sign stays consistent.",
            },
          ],
          carryForwardNote: "Slope " + tex("m = " + m),
        },
        {
          label: "b",
          title: "Find the y-intercept",
          prompt:
            "Using your slope " +
            tex("m") +
            " and the point " +
            tex("(" + x1 + ", " + y1 + ")") +
            ", find the " +
            tex("y") +
            "-intercept " +
            tex("b") +
            ".",
          answer: String(b),
          acceptableAnswers: [String(b), "b = " + b],
          formatConstraint: "evaluated-integer",
          hint: "Substitute the slope and one point into " + tex("y = mx + b") + " and isolate " + tex("b") + ".",
          steps: [
            "Substitute " +
              tex("m = " + m) +
              " and " +
              tex("(" + x1 + ", " + y1 + ")") +
              ": " +
              tex(y1 + " = " + m + "(" + x1 + ") + b") +
              ".",
            "Subtract " +
              tex(String(m * x1)) +
              " from both sides: " +
              tex("b = " + y1 + " - " + m * x1 + " = " + b) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "t5-line-added-mx-instead-of-subtract",
              answer: String(y1 + m * x1),
              diagnosis:
                "To isolate the intercept, subtract the slope-times-input product instead of adding it.",
            },
            {
              id: "t5-line-used-y1-as-intercept",
              answer: String(y1),
              diagnosis:
                "A point's vertical coordinate equals the intercept only when the horizontal coordinate is zero.",
            },
          ],
          carryForwardNote: "Line equation " + tex("y = " + m + "x + " + b),
        },
        {
          label: "c",
          title: "Solve for the x-intercept",
          prompt:
            "Using your line equation from Parts (a) and (b), find the exact integer " +
            tex("x") +
            "-value where the line crosses " +
            tex("y = 0") +
            ".",
          answer: String(xIntercept),
          acceptableAnswers: [String(xIntercept), "x = " + xIntercept],
          formatConstraint: "evaluated-integer",
          hint: "Set " + tex("y = 0") + " in your line equation, subtract the intercept, and divide by the slope.",
          steps: [
            "Set " + tex("y = 0") + ": " + tex(m + "x + " + b + " = 0") + ".",
            "Subtract " + tex(String(b)) + ": " + tex(m + "x = -" + b) + ".",
            "Divide by " + tex(String(m)) + ": " + tex("x = " + xIntercept) + ".",
          ],
          mistakePatterns: [
            {
              id: "t5-line-xint-sign-flip",
              answer: String(r),
              diagnosis:
                "Moving a positive constant across the equals sign changes its sign before dividing by the slope.",
            },
            {
              id: "t5-line-xint-forgot-divide-slope",
              answer: String(-b),
              diagnosis:
                "After isolating the linear term, divide by the slope coefficient to solve for the intercept.",
            },
          ],
          carryForwardNote: "Horizontal intercept " + tex("x = " + xIntercept),
        },
      ],
    };
  };
}
