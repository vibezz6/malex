import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createT9TangentExtremaGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const a = tools.randInt(rng, 2, 4);
    const h = tools.randInt(rng, 2, 6);
    const s = tools.randInt(rng, 2, 4);
    const c = tools.randInt(rng, 3, 12);
    const bMag = 2 * a * h;
    const x0 = h + s;
    const slope = 2 * a * s;
    const fx0 = a * x0 * x0 - bMag * x0 + c;
    const tanEstimate = fx0 + slope;
    const exactNext = fx0 + slope + a;

    return {
      setup:
        "Consider the curve " +
        tex("f(x) = " + a + "x^2 - " + bMag + "x + " + c) +
        " analyzed near " +
        tex("x = " + x0) +
        ".",
      parts: [
        {
          label: "a",
          title: "Compute the tangent slope",
          prompt:
            "Differentiate " +
            tex("f(x)") +
            " and evaluate the tangent slope " +
            tex("f'(" + x0 + ")") +
            ".",
          answer: String(slope),
          acceptableAnswers: [String(slope)],
          formatConstraint: "evaluated-integer",
          hint: "Apply the power rule to each term of " + tex("f(x)") + ", then substitute " + tex("x = " + x0) + ".",
          steps: [
            "Differentiate term by term: " +
              tex("f'(x) = " + 2 * a + "x - " + bMag) +
              ".",
            "Evaluate at " +
              tex("x = " + x0) +
              ": " +
              tex("f'(" + x0 + ") = " + 2 * a * x0 + " - " + bMag + " = " + slope) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "t9-tan-dropped-power-factor",
              answer: String(a * s),
              diagnosis:
                "Remember to multiply the leading coefficient by the exponent when applying the power rule.",
            },
            {
              id: "t9-tan-dropped-linear-derivative",
              answer: String(2 * a * x0),
              diagnosis:
                "Differentiate every term in the polynomial, including the negative linear term.",
            },
          ],
          carryForwardNote: "Tangent slope " + tex("f'(" + x0 + ") = " + slope),
        },
        {
          label: "b",
          title: "Find the critical point",
          prompt:
            "Solve " +
            tex("f'(x) = 0") +
            " to find the exact integer " +
            tex("x") +
            "-coordinate of the critical point.",
          answer: String(h),
          acceptableAnswers: [String(h), "x = " + h],
          formatConstraint: "evaluated-integer",
          hint: "Set your derivative expression from Part (a) equal to zero and solve for " + tex("x") + ".",
          steps: [
            "Set the derivative to zero: " + tex(2 * a + "x - " + bMag + " = 0") + ".",
            "Add " +
              tex(String(bMag)) +
              " and divide by " +
              tex(String(2 * a)) +
              ": " +
              tex("x = " + h) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "t9-tan-crit-sign-flip",
              answer: String(-h),
              diagnosis:
                "Moving the subtracted constant across the equals sign makes it positive before dividing.",
            },
            {
              id: "t9-tan-crit-forgot-divide",
              answer: String(bMag),
              diagnosis:
                "Divide by the coefficient of the variable in the derivative to isolate the critical point.",
            },
          ],
          carryForwardNote: "Critical point " + tex("x = " + h),
        },
        {
          label: "c",
          title: "Project along the tangent line",
          prompt:
            "Given " +
            tex("f(" + x0 + ") = " + fx0) +
            ", use the tangent line at " +
            tex("x = " + x0) +
            " with your Part (a) slope to estimate " +
            tex("L(" + (x0 + 1) + ")") +
            ".",
          answer: String(tanEstimate),
          acceptableAnswers: [String(tanEstimate)],
          formatConstraint: "evaluated-integer",
          hint:
            "Use tangent linearization " +
            tex("L(x) = f(x_0) + f'(x_0)(x - x_0)") +
            " with a unit horizontal step.",
          steps: [
            "Write the linearization step: " +
              tex("L(" + (x0 + 1) + ") = f(" + x0 + ") + f'(" + x0 + ")(" + (x0 + 1) + " - " + x0 + ")") +
              ".",
            "Substitute " +
              tex("f(" + x0 + ") = " + fx0) +
              " and " +
              tex("f'(" + x0 + ") = " + slope) +
              ": " +
              tex(fx0 + " + " + slope + " = " + tanEstimate) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "t9-tan-forgot-slope-step",
              answer: String(fx0),
              diagnosis:
                "Linear approximation starts at the base value and adds the tangent slope times the horizontal step.",
            },
            {
              id: "t9-tan-computed-exact-curve",
              answer: String(exactNext),
              diagnosis:
                "That evaluates the exact quadratic curve rather than stepping along the straight tangent line.",
            },
            {
              id: "t9-tan-subtracted-slope",
              answer: String(fx0 - slope),
              diagnosis:
                "Moving forward to a larger input with a positive tangent slope adds the slope step rather than subtracting it.",
            },
          ],
          carryForwardNote: "Tangent estimate " + tex("L(" + (x0 + 1) + ") = " + tanEstimate),
        },
      ],
    };
  };
}
