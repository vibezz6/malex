import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT9OptimizationFencedBoxGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const xOpt = tools.randInt(rng, 5, 14);
    const L = 4 * xOpt;
    const yOpt = 2 * xOpt;
    const aMax = xOpt * yOpt;

    const setup =
      "A rectangular garden is fenced along three sides with " +
      tex(String(L)) +
      " meters of fencing. The two sides parallel to a straight river have length " +
      tex("x") +
      ", and the side opposite the river has length " +
      tex("y") +
      ". The river wall forms the fourth side, so the fencing constraint is " +
      tex("2x+y=" + String(L)) +
      ".";

    const partA = {
      label: "a" as const,
      title: "Find the optimal width x",
      prompt:
        "Express the area " +
        tex("A(x)") +
        " in terms of " +
        tex("x") +
        " using the constraint " +
        tex("2x+y=" + String(L)) +
        ". Then differentiate and solve " +
        tex("A'(x)=0") +
        " to find the optimal width " +
        tex("x") +
        ".",
      answer: String(xOpt),
      acceptableAnswers: [String(xOpt)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Expand " +
        tex("A(x)=x(L-2x)") +
        ", differentiate term by term, then set " +
        tex("A'(x)=0") +
        ".",
      steps: [
        "The length satisfies " +
          tex("y=L-2x") +
          ", so the area is " +
          tex("A(x)=x(L-2x)") +
          ".",
        "Expand and differentiate to get " +
          tex("A'(x)=L-4x") +
          ".",
        "Set " +
          tex("A'(x)=0") +
          " and solve " +
          tex("L-4x=0") +
          " to give " +
          tex("x=" + String(xOpt)) +
          ".",
        "The negative second derivative " +
          tex("A''(x)=-4") +
          " confirms a maximum at that width.",
      ],
      mistakePatterns: [
        {
          id: "a-missing-power-rule-factor",
          answer: String(2 * xOpt),
          diagnosis:
            "Forgot the factor from the power rule when differentiating the quadratic term, shifting the balance point.",
        },
        {
          id: "a-total-fencing",
          answer: String(L),
          diagnosis:
            "Returned the total fencing length instead of solving for the single width.",
        },
      ],
      carryForwardNote:
        "Carried forward: optimal width " +
        tex("x=" + String(xOpt)) +
        " for total fencing " +
        tex("L=" + String(L)) +
        ". Use this width in Part b.",
    };

    const partB = {
      label: "b" as const,
      title: "Find the optimal length y",
      prompt:
        "Substitute your optimal width from Part a into " +
        tex("y=L-2x") +
        " to find the optimal length " +
        tex("y") +
        ".",
      answer: String(yOpt),
      acceptableAnswers: [String(yOpt)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Substitute the optimal width from Part a into " +
        tex("y=L-2x") +
        " and simplify.",
      steps: [
        "Start from the fencing constraint " +
          tex("y=L-2x") +
          ".",
        "Insert the optimal width " +
          tex("x=" + String(xOpt)) +
          " and total fencing " +
          tex("L=" + String(L)) +
          " into " +
          tex("y=L-2x") +
          ".",
        "Simplify to obtain " +
          tex("y=" + String(yOpt)) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "b-square-assumption",
          answer: String(xOpt),
          diagnosis:
            "Assumed the optimal enclosure is a square and set the length equal to the width.",
        },
        {
          id: "b-single-width-subtraction",
          answer: String(L - xOpt),
          diagnosis:
            "Subtracted only one width from the total fencing instead of subtracting both widths.",
        },
      ],
      carryForwardNote:
        "Carried forward: optimal dimensions " +
        tex("x=" + String(xOpt)) +
        " and " +
        tex("y=" + String(yOpt)) +
        ". Use both in Part c.",
    };

    const partC = {
      label: "c" as const,
      title: "Compute the maximum area",
      prompt:
        "Multiply your optimal width and optimal length to compute the maximum area " +
        tex("A_{\\max}") +
        ".",
      answer: String(aMax),
      acceptableAnswers: [String(aMax)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Multiply the optimal width " +
        tex("x=" + String(xOpt)) +
        " and optimal length " +
        tex("y=" + String(yOpt)) +
        " to get " +
        tex("A_{\\max}") +
        ".",
      steps: [
        "Multiply the optimal width and length: " +
          tex("A_{\\max}=x\\cdot y") +
          ".",
        "Substitute " +
          tex("x=" + String(xOpt)) +
          " and " +
          tex("y=" + String(yOpt)) +
          ".",
        "Compute " +
          tex(
            "A_{\\max}=" +
              String(xOpt) +
              "\\cdot" +
              String(yOpt) +
              "=" +
              String(aMax),
          ) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "c-square-area",
          answer: String(xOpt * xOpt),
          diagnosis:
            "Squared the width as if the enclosure were a square instead of multiplying by the length.",
        },
        {
          id: "c-perimeter-instead-of-area",
          answer: String(2 * (xOpt + yOpt)),
          diagnosis:
            "Computed a perimeter measure instead of multiplying the optimal dimensions to get area.",
        },
      ],
      carryForwardNote:
        "Final result: maximum area " +
        tex("A_{\\max}=" + String(aMax)) +
        " from optimal width " +
        tex("x=" + String(xOpt)) +
        " and length " +
        tex("y=" + String(yOpt)) +
        ".",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
