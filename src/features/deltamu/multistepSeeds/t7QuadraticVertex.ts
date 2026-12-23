import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createT7QuadraticVertexGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const h = tools.randInt(rng, 4, 9);
    const d = tools.randInt(rng, 1, 3);
    const r1 = h - d;
    const r2 = h + d;
    const bMag = 2 * h;
    const c = h * h - d * d;
    const minVal = -(d * d);

    return {
      setup:
        "Consider the quadratic function " +
        tex("f(x) = x^2 - " + bMag + "x + " + c) +
        ".",
      parts: [
        {
          label: "a",
          title: "Find the larger real root",
          prompt:
            "Solve " +
            tex("f(x) = 0") +
            " by factoring or the quadratic formula, and enter the larger root.",
          answer: String(r2),
          acceptableAnswers: [String(r2), "x = " + r2],
          formatConstraint: "evaluated-integer",
          hint:
            "Look for two positive integers whose sum is " +
            tex(String(bMag)) +
            " and whose product is " +
            tex(String(c)) +
            ".",
          steps: [
            "Factor the quadratic: " +
              tex("f(x) = (x - " + r1 + ")(x - " + r2 + ")") +
              ".",
            "The roots are " +
              tex("x = " + r1) +
              " and " +
              tex("x = " + r2) +
              ", so the larger root is " +
              tex(String(r2)) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "t7-quad-smaller-root",
              answer: String(r1),
              diagnosis:
                "That is the smaller root of the quadratic; compare both roots and enter the greater value.",
            },
            {
              id: "t7-quad-root-sign-flip",
              answer: String(-r2),
              diagnosis:
                "Setting each subtracted factor equal to zero flips the sign from negative inside the parentheses to a positive root.",
            },
          ],
          carryForwardNote:
            "Roots " + tex("x = " + r1) + " and " + tex("x = " + r2),
        },
        {
          label: "b",
          title: "Locate the vertex x-coordinate",
          prompt:
            "Using the symmetry of the parabola (or completing the square), find the " +
            tex("x") +
            "-coordinate of the vertex.",
          answer: String(h),
          acceptableAnswers: [String(h), "x = " + h],
          formatConstraint: "evaluated-integer",
          hint: "The vertex lies halfway between the two roots, or equivalently at " + tex("x = -b/(2a)") + ".",
          steps: [
            "Average the two roots from Part (a): " +
              tex("x_v = \\frac{" + r1 + " + " + r2 + "}{2} = \\frac{" + bMag + "}{2}") +
              ".",
            "Simplify to get " + tex("x_v = " + h) + ".",
          ],
          mistakePatterns: [
            {
              id: "t7-quad-forgot-divide-two",
              answer: String(bMag),
              diagnosis:
                "The sum of the roots equals twice the axis of symmetry; divide by two to find the midpoint.",
            },
            {
              id: "t7-quad-vertex-sign-flip",
              answer: String(-h),
              diagnosis:
                "Watch the minus sign in the vertex formula; a negative linear coefficient shifts the vertex to a positive horizontal coordinate.",
            },
          ],
          carryForwardNote: "Axis of symmetry " + tex("x = " + h),
        },
        {
          label: "c",
          title: "Evaluate the minimum value",
          prompt:
            "Substitute your vertex coordinate from Part (b) into " +
            tex("f(x)") +
            " to find the exact minimum value of the function.",
          answer: String(minVal),
          acceptableAnswers: [String(minVal)],
          formatConstraint: "evaluated-integer",
          hint: "Evaluate " + tex("f(x_v)") + " using either the expanded formula or the factored form.",
          steps: [
            "Use the factored form at " +
              tex("x = " + h) +
              ": " +
              tex("f(" + h + ") = (" + h + " - " + r1 + ")(" + h + " - " + r2 + ") = (" + d + ")(-" + d + ")") +
              ".",
            "Multiply to get the minimum value " + tex(String(minVal)) + ".",
          ],
          mistakePatterns: [
            {
              id: "t7-quad-min-sign-flip",
              answer: String(d * d),
              diagnosis:
                "Between the two roots, an upward-opening parabola dips below the horizontal axis, so the minimum value is negative.",
            },
            {
              id: "t7-quad-used-y-intercept",
              answer: String(c),
              diagnosis:
                "The constant term gives the vertical intercept at zero rather than the lowest point at the vertex.",
            },
          ],
          carryForwardNote: "Vertex " + tex("(" + h + ", " + minVal + ")"),
        },
      ],
    };
  };
}
