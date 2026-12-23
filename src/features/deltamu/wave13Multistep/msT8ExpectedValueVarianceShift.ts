import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT8ExpectedValueVarianceShiftGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const m = tools.randInt(rng, 6, 14);
    const d = tools.randInt(rng, 2, 5);
    const a = tools.randInt(rng, 2, 4);
    const b = tools.randInt(rng, 3, 11);
    const low = m - d;
    const high = m + d;
    const varX = d * d;
    const ey = a * m + b;
    const vary = a * a * d * d;

    return {
      setup:
        "A random variable " +
        tex("X") +
        " takes the values " +
        tex(String(low)) +
        " and " +
        tex(String(high)) +
        " with equal probability " +
        tex("\\frac{1}{2}") +
        " each. These values are " +
        tex("m-d") +
        " and " +
        tex("m+d") +
        " for " +
        tex("m=" + m) +
        " and " +
        tex("d=" + d) +
        ". Define " +
        tex("Y=" + a + "X+" + b) +
        " with " +
        tex("a=" + a) +
        " and " +
        tex("b=" + b) +
        ". Use the mean and variance of " +
        tex("X") +
        " to find the mean and variance of " +
        tex("Y") +
        ".",
      parts: [
        {
          label: "a",
          title: "Find the expected value " + tex("E[X]"),
          prompt:
            "Find the expected value of " +
            tex("X") +
            ". The values are " +
            tex(String(low)) +
            " and " +
            tex(String(high)) +
            ", each with probability " +
            tex("\\frac{1}{2}") +
            ", so compute " +
            tex("E[X]") +
            ".",
          hint:
            "Average the two equally likely outcomes: add them and multiply by " +
            tex("\\frac{1}{2}") +
            ", which gives the midpoint " +
            tex("m") +
            ".",
          steps: [
            "List the equally likely outcomes " +
              tex(String(low)) +
              " and " +
              tex(String(high)) +
              " with probability " +
              tex("\\frac{1}{2}") +
              " each.",
            "Compute the weighted sum " +
              tex(
                "E[X]=" +
                  low +
                  "\\cdot\\frac{1}{2}+" +
                  high +
                  "\\cdot\\frac{1}{2}",
              ) +
              ".",
            "Simplify the weighted sum to " +
              tex("E[X]=" + m) +
              ".",
          ],
          answer: String(m),
          acceptableAnswers: [String(m)],
          formatConstraint: "evaluated-integer",
          mistakePatterns: [
            {
              id: "sum-without-weighting",
              answer: String(2 * m),
              diagnosis:
                "Added the two outcomes without weighting each by one-half, so the result is too large.",
            },
            {
              id: "half-spread-instead-of-mean",
              answer: String(d),
              diagnosis:
                "Reported the half-spread between the outcomes instead of their average value.",
            },
          ],
          carryForwardNote:
            "Carry forward " +
            tex("E[X]=" + m) +
            " to part b for the linear scaling calculation.",
        },
        {
          label: "b",
          title: "Find the transformed mean " + tex("E[Y]"),
          prompt:
            "Using " +
            tex("E[X]=" + m) +
            " from part a and linearity of expectation for " +
            tex("Y=" + a + "X+" + b) +
            ", find " +
            tex("E[Y]") +
            ".",
          hint:
            "Apply linearity of expectation to " +
            tex("Y=" + a + "X+" + b) +
            ": scale the known mean by " +
            tex("a") +
            " and then add the shift " +
            tex("b") +
            ".",
          steps: [
            "Use the result from part a, " +
              tex("E[X]=" + m) +
              ", with linearity of expectation.",
            "Apply the linear rule " +
              tex("E[Y]=aE[X]+b") +
              " and substitute " +
              tex("a=" + a) +
              " and " +
              tex("b=" + b) +
              ".",
            "Evaluate " +
              tex("a\\cdot" + m + "+" + b + "=" + ey) +
              " to get the transformed mean.",
          ],
          answer: String(ey),
          acceptableAnswers: [String(ey)],
          formatConstraint: "evaluated-integer",
          mistakePatterns: [
            {
              id: "dropped-additive-shift",
              answer: String(a * m),
              diagnosis:
                "Scaled the mean but omitted the additive shift, so the constant term was lost.",
            },
            {
              id: "forgot-to-scale-mean",
              answer: String(m + b),
              diagnosis:
                "Added the shift to the original mean but forgot to scale the mean by the multiplier.",
            },
          ],
          carryForwardNote:
            "Carry forward " +
            tex("E[Y]=" + ey) +
            " and use " +
            tex("\\operatorname{Var}(X)=" + varX) +
            " in part c for the variance scaling.",
        },
        {
          label: "c",
          title: "Find the transformed variance " + tex("\\operatorname{Var}(Y)"),
          prompt:
            "The original variance is " +
            tex("\\operatorname{Var}(X)=" + varX) +
            ". Using the scaling rule for " +
            tex("Y=" + a + "X+" + b) +
            ", find " +
            tex("\\operatorname{Var}(Y)") +
            ".",
          hint:
            "Variance scales by the square of the multiplier, while a constant shift does not change spread. Use " +
            tex("\\operatorname{Var}(X)=" + varX) +
            " with " +
            tex("a=" + a) +
            ".",
          steps: [
            "Recall the variance of the original variable from its half-spread " +
              tex("d=" + d) +
              ", giving " +
              tex("\\operatorname{Var}(X)=" + varX) +
              ".",
            "Apply the scaling rule " +
              tex("\\operatorname{Var}(aX+b)=a^{2}\\operatorname{Var}(X)") +
              " because the additive shift does not affect spread.",
            "Substitute " +
              tex("a=" + a) +
              " and " +
              tex("\\operatorname{Var}(X)=" + varX) +
              " and evaluate " +
              tex("a^{2}\\cdot" + varX + "=" + vary) +
              ".",
          ],
          answer: String(vary),
          acceptableAnswers: [String(vary)],
          formatConstraint: "evaluated-integer",
          mistakePatterns: [
            {
              id: "scaled-variance-linearly",
              answer: String(a * d * d),
              diagnosis:
                "Scaled the variance by the multiplier itself instead of by its square, understating the spread.",
            },
            {
              id: "added-shift-to-variance",
              answer: String(vary + b),
              diagnosis:
                "Added the shift constant to the variance, although a constant shift does not change spread.",
            },
          ],
          carryForwardNote:
            "Final result: " +
            tex("\\operatorname{Var}(Y)=" + vary) +
            " for the transformed variable " +
            tex("Y") +
            ".",
        },
      ],
    };
  };
}
