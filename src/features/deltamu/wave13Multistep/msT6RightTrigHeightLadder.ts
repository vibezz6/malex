import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT6RightTrigHeightLadderGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const triples: Array<[number, number, number]> = [
      [3, 4, 5],
      [4, 3, 5],
      [5, 12, 13],
      [12, 5, 13],
      [8, 15, 17],
      [15, 8, 17],
    ];
    const triple = tools.pick(rng, triples);
    const adj = triple[0];
    const opp = triple[1];
    const hyp = triple[2];
    const k = tools.randInt(rng, 2, 5);
    const scaledAdj = k * adj;
    const scaledOpp = k * opp;

    const setup =
      "In right triangle " +
      tex("ABC") +
      ", the acute angle " +
      tex("\\theta") +
      " has an adjacent leg of length " +
      tex(String(adj)) +
      " and a hypotenuse of length " +
      tex(String(hyp)) +
      ". A larger similar right triangle shares the angle " +
      tex("\\theta") +
      " and has an adjacent leg of length " +
      tex(String(scaledAdj)) +
      ".";

    const partA = {
      label: "a" as const,
      title: "Find the opposite leg",
      prompt:
        "Use the Pythagorean theorem " +
        tex("opp^2+adj^2=hyp^2") +
        " for the right triangle with adjacent leg " +
        tex(String(adj)) +
        " and hypotenuse " +
        tex(String(hyp)) +
        " to find the exact opposite leg.",
      answer: String(opp),
      acceptableAnswers: [String(opp)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Square the hypotenuse and the adjacent leg, subtract, then take the square root: " +
        tex("opp=\\sqrt{" + String(hyp) + "^2-" + String(adj) + "^2}") +
        ".",
      steps: [
        "Write the Pythagorean relationship for the opposite leg: " +
          tex("opp^2+" + String(adj) + "^2=" + String(hyp) + "^2") +
          ".",
        "Isolate and simplify under the square root: " +
          tex("opp=\\sqrt{" + String(hyp * hyp) + "-" + String(adj * adj) + "}") +
          ".",
        "Evaluate the square root to obtain the opposite leg: " +
          tex("opp=" + String(opp)) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "a-subtract-without-squaring",
          answer: String(hyp - adj),
          diagnosis: "Subtracted the side lengths without squaring them first.",
        },
        {
          id: "a-forgot-square-root",
          answer: String(hyp * hyp - adj * adj),
          diagnosis:
            "Squared and subtracted but forgot to take the square root of the result.",
        },
      ],
      carryForwardNote:
        "The opposite leg is " +
        tex(String(opp)) +
        " when the adjacent leg is " +
        tex(String(adj)) +
        ", so use this pair for the tangent ratio in the next part.",
    };

    const partB = {
      label: "b" as const,
      title: "Form the exact tangent ratio",
      prompt:
        "Form " +
        tex("\\tan(\\theta)") +
        " from the opposite leg " +
        tex(String(opp)) +
        " and the adjacent leg " +
        tex(String(adj)) +
        " as a simplified fraction.",
      answer: String(opp) + "/" + String(adj),
      acceptableAnswers: [String(opp) + "/" + String(adj)],
      formatConstraint: "simplified-fraction" as const,
      hint:
        "Tangent pairs the opposite leg with the adjacent leg: " +
        tex("\\tan(\\theta)=\\frac{" + String(opp) + "}{" + String(adj) + "}") +
        ".",
      steps: [
        "Identify the legs for angle " +
          tex("\\theta") +
          ": opposite " +
          tex(String(opp)) +
          " and adjacent " +
          tex(String(adj)) +
          ".",
        "Place the opposite leg over the adjacent leg: " +
          tex("\\tan(\\theta)=\\frac{" + String(opp) + "}{" + String(adj) + "}") +
          ".",
        "The fraction is already in lowest terms, so the exact tangent ratio is " +
          tex(String(opp) + "/" + String(adj)) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "b-inverted-tangent",
          answer: String(adj) + "/" + String(opp),
          diagnosis:
            "Placed the adjacent leg over the opposite leg, reversing the tangent ratio.",
        },
        {
          id: "b-used-sine-ratio",
          answer: String(opp) + "/" + String(hyp),
          diagnosis:
            "Used the hypotenuse instead of the adjacent leg, forming sine instead of tangent.",
        },
      ],
      carryForwardNote:
        "The tangent ratio is " +
        tex(String(opp) + "/" + String(adj)) +
        ", so the larger triangle keeps the same ratio with adjacent leg " +
        tex(String(scaledAdj)) +
        ".",
    };

    const partC = {
      label: "c" as const,
      title: "Project the larger opposite leg",
      prompt:
        "In the larger similar triangle, the adjacent leg is " +
        tex(String(scaledAdj)) +
        " and " +
        tex("\\tan(\\theta)") +
        " is " +
        tex(String(opp) + "/" + String(adj)) +
        ". Find the exact opposite leg.",
      answer: String(scaledOpp),
      acceptableAnswers: [String(scaledOpp)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Multiply the tangent ratio by the larger adjacent leg: " +
        tex("\\frac{" + String(opp) + "}{" + String(adj) + "}\\cdot" + String(scaledAdj)) +
        ".",
      steps: [
        "Use the tangent ratio from the previous part: " +
          tex("\\tan(\\theta)=" + String(opp) + "/" + String(adj)) +
          ".",
        "Multiply by the larger adjacent leg: " +
          tex(
            "scaledOpp=\\frac{" +
              String(opp) +
              "}{" +
              String(adj) +
              "}\\cdot" +
              String(scaledAdj) +
              "=" +
              String(k) +
              "\\cdot" +
              String(opp),
          ) +
          ".",
        "Evaluate to obtain the larger opposite leg: " +
          tex("scaledOpp=" + String(scaledOpp)) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "c-scaled-hypotenuse",
          answer: String(k * hyp),
          diagnosis: "Scaled the hypotenuse instead of scaling the opposite leg.",
        },
        {
          id: "c-added-difference",
          answer: String(opp + (scaledAdj - adj)),
          diagnosis:
            "Added the increase in the adjacent leg instead of scaling the opposite leg by the same factor.",
        },
      ],
      carryForwardNote:
        "The larger opposite leg is " +
        tex(String(scaledOpp)) +
        " for an adjacent leg of " +
        tex(String(scaledAdj)) +
        ", completing the scaled projection.",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
