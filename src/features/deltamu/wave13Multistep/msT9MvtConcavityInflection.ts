import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT9MvtConcavityInflectionGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const h = tools.randInt(rng, 2, 6);
    let m = tools.randInt(rng, 3, 12);
    while (m === h || m === 2 * h || m === 3 * h) {
      m = tools.randInt(rng, 3, 12);
    }
    const b = 3 * h;
    const c = 2 * h;

    const setup =
      "Consider the cubic function " +
      tex("g(x)=x^3-" + String(3 * h) + "x^2+" + String(m) + "x") +
      " on the closed interval " +
      tex("[0," + String(b) + "]") +
      " where " +
      tex("b=" + String(b)) +
      ". The endpoints, secant slope, derivative, and second derivative of this cubic will be used in sequence.";

    const partA = {
      label: "a" as const,
      title: "Compute the secant slope on " + tex("[0," + String(b) + "]"),
      prompt:
        "Evaluate " +
        tex("\\frac{g(b)-g(0)}{b-0}") +
        " for " +
        tex("g(x)=x^3-" + String(3 * h) + "x^2+" + String(m) + "x") +
        " on " +
        tex("[0," + String(b) + "]") +
        ". The endpoints give " +
        tex("g(0)=" + String(0)) +
        " and " +
        tex("g(b)=" + String(b * m)) +
        ", so divide the rise by the interval length and give the exact integer secant slope.",
      answer: String(m),
      acceptableAnswers: [String(m)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "First evaluate the cubic at the right endpoint using " +
        tex(
          "g(b)=" +
            String(b) +
            "^3-" +
            String(3 * h) +
            "(" +
            String(b) +
            ")^2+" +
            String(m) +
            "(" +
            String(b) +
            ")"
        ) +
        ", then subtract " +
        tex("g(0)=0") +
        " and divide by " +
        tex("b=" + String(b)) +
        ".",
      steps: [
        "Compute " +
          tex("g(0)=0") +
          " and " +
          tex("g(b)=" + String(b * m)) +
          " by substituting the endpoints into the cubic.",
        "Form the rise " +
          tex("g(b)-g(0)=" + String(b * m)) +
          " and divide by the interval length " +
          tex("b-0=" + String(b)) +
          ".",
        "Simplify the quotient to " + tex(String(m)) + " and record this integer as the secant slope.",
      ],
      mistakePatterns: [
        {
          id: "rise-without-division",
          answer: String(b * m),
          diagnosis: "Computed the rise without dividing by the interval length.",
        },
        {
          id: "added-endpoint-and-slope",
          answer: String(m + b),
          diagnosis: "Added the endpoint value instead of forming the quotient.",
        },
      ],
      carryForwardNote:
        "The secant slope on " +
        tex("[0," + String(b) + "]") +
        " is " +
        tex(String(m)) +
        ", so in the next part solve " +
        tex("g'(c)=" + String(m)) +
        " for an interior point.",
    };

    const partB = {
      label: "b" as const,
      title: "Find the interior mean value theorem point " + tex("c"),
      prompt:
        "The derivative is " +
        tex("g'(x)=3x^2-" + String(6 * h) + "x+" + String(m)) +
        ". Solve " +
        tex("g'(c)=" + String(m)) +
        " for the exact integer " +
        tex("c") +
        " strictly inside " +
        tex("(0," + String(b) + ")") +
        ". The secant slope from the previous part is " +
        tex(String(m)) +
        ".",
      answer: String(c),
      acceptableAnswers: [String(c)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Set " +
        tex("g'(c)=" + String(m)) +
        ", subtract the constant term, factor " +
        tex("3c(c-" + String(2 * h) + ")=" + String(0)) +
        ", and discard the endpoint root to keep the interior root.",
      steps: [
        "Write the derivative equation as " +
          tex("3c^2-" + String(6 * h) + "c+" + String(m) + "=" + String(m)) +
          ".",
        "Cancel the constant terms and factor to get " +
          tex("3c(c-" + String(2 * h) + ")=" + String(0)) +
          ", giving roots " +
          tex("c=0") +
          " and " +
          tex("c=" + String(2 * h)) +
          ".",
        "Discard the left endpoint and choose the interior root " +
          tex("c=" + String(2 * h)) +
          " inside " +
          tex("(0," + String(b) + ")") +
          ".",
      ],
      mistakePatterns: [
        {
          id: "halved-interior-root",
          answer: String(h),
          diagnosis: "Halved the interior root instead of taking the full nonzero root.",
        },
        {
          id: "reported-right-endpoint",
          answer: String(b),
          diagnosis: "Reported an endpoint instead of an interior point.",
        },
      ],
      carryForwardNote:
        "The interior point is " +
        tex("c=" + String(2 * h)) +
        ", which lies strictly inside " +
        tex("(0," + String(b) + ")") +
        ". Next, locate the inflection coordinate from " +
        tex("g''(x)=0") +
        ".",
    };

    const partC = {
      label: "c" as const,
      title: "Locate the inflection point " + tex("x"),
      prompt:
        "The second derivative is " +
        tex("g''(x)=6x-" + String(6 * h)) +
        ". Solve " +
        tex("g''(x)=0") +
        " for the exact integer inflection coordinate " +
        tex("x") +
        ". The interior mean value theorem point found previously is " +
        tex("c=" + String(2 * h)) +
        ", but the inflection coordinate is different.",
      answer: String(h),
      acceptableAnswers: [String(h)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Set " +
        tex("6x-" + String(6 * h) + "=0") +
        ", add the constant term to both sides, then divide by the coefficient of " +
        tex("x") +
        " to isolate the inflection coordinate.",
      steps: [
        "Set the second derivative equal to zero: " +
          tex("6x-" + String(6 * h) + "=0") +
          ".",
        "Add " +
          tex(String(6 * h)) +
          " to both sides to obtain " +
          tex("6x=" + String(6 * h)) +
          ".",
        "Divide by " +
          tex(String(6)) +
          " to get the inflection coordinate " +
          tex("x=" + String(h)) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "forgot-division-by-coefficient",
          answer: String(3 * h),
          diagnosis: "Forgot to divide by the leading coefficient when solving for the inflection coordinate.",
        },
        {
          id: "confused-mvt-point",
          answer: String(2 * h),
          diagnosis: "Confused the tangent point from the mean value theorem with the inflection point.",
        },
      ],
      carryForwardNote:
        "The inflection coordinate is " +
        tex("x=" + String(h)) +
        ", distinct from the interior point " +
        tex("c=" + String(2 * h)) +
        " and from the right endpoint " +
        tex("b=" + String(b)) +
        ".",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
