import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string { return "$" + math.trim() + "$"; }

export function createMsT9RemovableLimitContinuityGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const r = tools.randInt(rng, 5, 11);
    const s = tools.randInt(rng, 2, 4);
    const diff = r - s;
    const prod = r * s;
    const limitValue = r + s;
    const c = 2 * r - limitValue;

    return {
      setup:
        "Consider " +
        tex("\\frac{x^2 - " + String(diff) + "x - " + String(prod) + "}{x - " + String(r) + "}") +
        " for " +
        tex("x \\neq " + String(r)) +
        ", where the numerator factors with a hole at " +
        tex("x = " + String(r)) +
        ". A piecewise function " +
        tex("g(x)") +
        " equals " +
        tex("f(x)") +
        " for " +
        tex("x < " + String(r)) +
        " and equals " +
        tex("2x - c") +
        " for " +
        tex("x \\ge " + String(r)) +
        ".",
      parts: [
        {
          label: "a",
          title: "Cancel the hole factor",
          prompt:
            "Factor the numerator of " +
            tex("f(x) = \\frac{x^2 - " + String(diff) + "x - " + String(prod) + "}{x - " + String(r) + "}") +
            " and cancel the common factor " +
            tex("(x - " + String(r) + ")") +
            ". After simplification, " +
            tex("f(x) = x + s") +
            " for " +
            tex("x \\neq " + String(r)) +
            ". Find the exact integer value of " +
            tex("s") +
            ".",
          answer: String(s),
          acceptableAnswers: [String(s)],
          formatConstraint: "evaluated-integer",
          hint:
            "Factor the numerator as " +
            tex("(x - " + String(r) + ")(x + s)") +
            ", then cancel " +
            tex("(x - " + String(r) + ")") +
            " and read the added constant in " +
            tex("x + s") +
            ".",
          steps: [
            "Write the numerator as " +
              tex("(x - " + String(r) + ")(x + s)") +
              ", using the root at " +
              tex("x = " + String(r)) +
              " and the product condition.",
            "Cancel the common factor " +
              tex("(x - " + String(r) + ")") +
              " from the numerator and denominator, keeping " +
              tex("x \\neq " + String(r)) +
              ".",
            "The remaining factor is " +
              tex("x + " + String(s)) +
              ", so the added constant is " +
              tex(String(s)) +
              "."
          ],
          mistakePatterns: [
            {
              id: "sign-flip",
              answer: String(-s),
              diagnosis: "The sign of the added constant was flipped after factoring the numerator."
            },
            {
              id: "canceled-root",
              answer: String(r),
              diagnosis: "The canceled root was reported instead of the added constant in the simplified form."
            }
          ],
          carryForwardNote:
            "Carry forward the simplified form " +
            tex("f(x) = x + " + String(s)) +
            " for " +
            tex("x \\neq " + String(r)) +
            " into the limit evaluation."
        },
        {
          label: "b",
          title: "Evaluate the limit at the hole",
          prompt:
            "Using the simplified form from Part a, " +
            tex("f(x) = x + " + String(s)) +
            ", compute " +
            tex("\\lim_{x \\to " + String(r) + "} f(x)") +
            ". Give the exact integer limit value.",
          answer: String(limitValue),
          acceptableAnswers: [String(limitValue)],
          formatConstraint: "evaluated-integer",
          hint:
            "Substitute " +
            tex("x = " + String(r)) +
            " into the simplified form " +
            tex("x + " + String(s)) +
            ", since the canceled factor no longer blocks substitution.",
          steps: [
            "Start from the simplified form " +
              tex("f(x) = x + " + String(s)) +
              " obtained after canceling the hole factor.",
            "Evaluate at the hole by substituting " +
              tex("x = " + String(r)) +
              " into " +
              tex("x + " + String(s)) +
              ".",
            "The limit is " +
              tex(String(r) + " + " + String(s) + " = " + String(limitValue)) +
              "."
          ],
          mistakePatterns: [
            {
              id: "subtraction-instead-of-addition",
              answer: String(r - s),
              diagnosis: "Subtraction was used instead of addition when substituting into the simplified form."
            },
            {
              id: "indeterminate-stop",
              answer: "0",
              diagnosis: "Evaluation stopped at the original zero over zero form instead of using the simplified form."
            }
          ],
          carryForwardNote:
            "Carry forward the limit value " +
            tex(String(limitValue)) +
            " at " +
            tex("x = " + String(r)) +
            " into the continuity condition for the piecewise branch."
        },
        {
          label: "c",
          title: "Glue the piecewise branch for continuity",
          prompt:
            "The piecewise function " +
            tex("g(x)") +
            " equals " +
            tex("f(x)") +
            " when " +
            tex("x < " + String(r)) +
            " and equals " +
            tex("2x - c") +
            " when " +
            tex("x \\ge " + String(r)) +
            ". Find the exact integer value of " +
            tex("c") +
            " so that " +
            tex("g(x)") +
            " is continuous at " +
            tex("x = " + String(r)) +
            ".",
          answer: String(c),
          acceptableAnswers: [String(c)],
          formatConstraint: "evaluated-integer",
          hint:
            "Require the right branch at " +
            tex("x = " + String(r)) +
            " to equal the limit " +
            tex(String(limitValue)) +
            ": solve " +
            tex("2 \\cdot " + String(r) + " - c = " + String(limitValue)) +
            ".",
          steps: [
            "Continuity at the join requires " +
              tex("2 \\cdot " + String(r) + " - c = " + String(limitValue)) +
              ".",
            "Rearrange to isolate " +
              tex("c") +
              ": " +
              tex("c = 2 \\cdot " + String(r) + " - " + String(limitValue)) +
              ".",
            "Compute " +
              tex("c = " + String(2 * r) + " - " + String(limitValue) + " = " + String(c)) +
              "."
          ],
          mistakePatterns: [
            {
              id: "limit-as-constant",
              answer: String(limitValue),
              diagnosis: "The limit itself was used as the constant instead of solving the branch equation for the constant."
            },
            {
              id: "forgot-subtraction",
              answer: String(2 * r),
              diagnosis: "The limit value was not subtracted from the doubled input when solving for the constant."
            }
          ],
          carryForwardNote:
            "Verified: with " +
            tex("c = " + String(c)) +
            ", the right branch at " +
            tex("x = " + String(r)) +
            " equals the limit " +
            tex(String(limitValue)) +
            ", so " +
            tex("g(x)") +
            " is continuous at the join."
        }
      ]
    };
  };
}
