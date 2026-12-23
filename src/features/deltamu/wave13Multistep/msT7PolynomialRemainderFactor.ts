import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT7PolynomialRemainderFactorGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const r1 = tools.randInt(rng, 2, 5);
    const gap = tools.randInt(rng, 2, 5);
    const r2 = r1 + gap;
    const b = r1 + r2;
    const k = r1 * r2;
    const x0 = r2 + 3;
    const rem = (x0 - r1) * (x0 - r2);
    const setup =
      "Consider the quadratic polynomial " +
      tex("P(x)=x^2-" + b + "x+k") +
      ", where " +
      tex("k") +
      " is an unknown constant and " +
      tex("(x-" + r1 + ")") +
      " is an exact factor of " +
      tex("P(x)") +
      ". Recover the unknown parameter, determine the second root, and then evaluate a remainder using the complete polynomial.";
    return {
      setup,
      parts: [
        {
          label: "a",
          title: "Recover k via the Factor Theorem",
          prompt:
            "Since " +
            tex("(x-" + r1 + ")") +
            " is an exact factor, the Factor Theorem gives " +
            tex("P(" + r1 + ")=0") +
            ". Substitute " +
            tex("x=" + r1) +
            " into " +
            tex("P(x)=x^2-" + b + "x+k") +
            " and solve for the exact integer value of " +
            tex("k") +
            ".",
          answer: String(k),
          acceptableAnswers: [String(k)],
          formatConstraint: "evaluated-integer",
          hint:
            "Write " +
            tex("P(" + r1 + ")=" + r1 + "^2-" + b + "\\cdot" + r1 + "+k") +
            ", set the result equal to " +
            tex("0") +
            ", and isolate " +
            tex("k") +
            " by moving the other terms to the opposite side.",
          steps: [
            "Apply the Factor Theorem to " +
              tex("P(" + r1 + ")=0") +
              " because " +
              tex("(x-" + r1 + ")") +
              " is a factor.",
            "Substitute " +
              tex("x=" + r1) +
              " to get " +
              tex(r1 + "^2-" + b + "\\cdot" + r1 + "+k=0") +
              ".",
            "Isolate " +
              tex("k") +
              " by moving the squared term and the linear term across the equality, giving " +
              tex("k=" + b + "\\cdot" + r1 + "-" + r1 + "^2") +
              ".",
            "Evaluate the arithmetic to obtain " + tex("k=" + k) + "."
          ],
          mistakePatterns: [
            {
              id: "sign-error",
              answer: String(-k),
              diagnosis:
                "Sign error when moving the constant term across the equality"
            },
            {
              id: "added-square-term",
              answer: String(b * r1 + r1 * r1),
              diagnosis:
                "Added the squared term instead of subtracting it when isolating the constant"
            }
          ],
          carryForwardNote:
            "Carried forward: " +
            tex("k=" + k) +
            ", so the complete polynomial is " +
            tex("P(x)=x^2-" + b + "x+" + k) +
            " with factor " +
            tex("(x-" + r1 + ")") +
            "."
        },
        {
          label: "b",
          title: "Find the other root",
          prompt:
            "Divide the complete polynomial " +
            tex("P(x)=x^2-" + b + "x+" + k) +
            " by " +
            tex("(x-" + r1 + ")") +
            " to identify the quotient and the second exact integer root of " +
            tex("P(x)") +
            ".",
          answer: String(r2),
          acceptableAnswers: [String(r2)],
          formatConstraint: "evaluated-integer",
          hint:
            "Divide " +
            tex("x^2-" + b + "x+" + k) +
            " by " +
            tex("(x-" + r1 + ")") +
            " to obtain a linear quotient, then set the new factor equal to zero. The sum of the roots equals " +
            tex(String(b)) +
            ".",
          steps: [
            "Divide " +
              tex("P(x)") +
              " by " +
              tex("(x-" + r1 + ")") +
              " to obtain a linear quotient.",
            "The quotient is " +
              tex("x-" + r2) +
              ", so the remaining factor is " +
              tex("(x-" + r2 + ")") +
              ".",
            "Set the new factor equal to zero to get " +
              tex("x=" + r2) +
              ", which is the second root."
          ],
          mistakePatterns: [
            {
              id: "repeated-first-root",
              answer: String(r1),
              diagnosis:
                "Repeated the first root instead of finding the distinct second root"
            },
            {
              id: "sign-flip",
              answer: String(-r2),
              diagnosis:
                "Sign flip when reading the root from the quotient factor"
            }
          ],
          carryForwardNote:
            "Carried forward: the roots are " +
            tex(String(r1)) +
            " and " +
            tex(String(r2)) +
            ", so " +
            tex("P(x)=(x-" + r1 + ")(x-" + r2 + ")") +
            " and " +
            tex("k=" + k) +
            " is confirmed."
        },
        {
          label: "c",
          title: "Apply the Remainder Theorem",
          prompt:
            "Using the complete polynomial " +
            tex("P(x)=x^2-" + b + "x+" + k) +
            ", find the remainder when " +
            tex("P(x)") +
            " is divided by " +
            tex("(x-" + x0 + ")") +
            ". By the Remainder Theorem, this remainder equals " +
            tex("P(" + x0 + ")") +
            ".",
          answer: String(rem),
          acceptableAnswers: [String(rem)],
          formatConstraint: "evaluated-integer",
          hint:
            "Evaluate " +
            tex("P(" + x0 + ")") +
            " by substituting " +
            tex("x=" + x0) +
            " into " +
            tex("P(x)=(x-" + r1 + ")(x-" + r2 + ")") +
            " and multiplying the two factors.",
          steps: [
            "Apply the Remainder Theorem: the remainder upon division by " +
              tex("(x-" + x0 + ")") +
              " equals " +
              tex("P(" + x0 + ")") +
              ".",
            "Use the factored form " +
              tex("P(x)=(x-" + r1 + ")(x-" + r2 + ")") +
              " and substitute " +
              tex("x=" + x0) +
              ".",
            "Compute " +
              tex("(" + x0 + "-" + r1 + ")\\cdot(" + x0 + "-" + r2 + ")") +
              " and evaluate the product to obtain " +
              tex(String(rem)) +
              "."
          ],
          mistakePatterns: [
            {
              id: "reported-divisor-root",
              answer: String(x0),
              diagnosis:
                "Reported the divisor root instead of evaluating the polynomial at that value"
            },
            {
              id: "negated-input",
              answer: String((x0 + r1) * (x0 + r2)),
              diagnosis:
                "Evaluated the polynomial at the negated input instead of the given input"
            }
          ],
          carryForwardNote:
            "Final result: the remainder on division by " +
            tex("(x-" + x0 + ")") +
            " is " +
            tex(String(rem)) +
            ", obtained from " +
            tex("P(" + x0 + ")") +
            " with roots " +
            tex(String(r1)) +
            " and " +
            tex(String(r2)) +
            "."
        }
      ]
    };
  };
}
