import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string { return "$" + math.trim() + "$"; }

export function createMsT6SimilarTrianglesIndirectGenerator(tools: CalcExpansionTools): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const k = tools.randInt(rng, 2, 5);
    const b1 = tools.randInt(rng, 3, 7);
    let h1 = tools.pick(rng, [4, 6, 8, 10]);
    while (h1 === b1) {
      h1 = tools.pick(rng, [4, 6, 8, 10]);
    }
    const b2 = k * b1;
    const h2 = k * h1;
    const A1 = (b1 * h1) / 2;
    const A2 = k * k * A1;

    return {
      setup:
        "Triangle " + tex("T_1") + " has base " + tex(String(b1)) + " and height " + tex(String(h1)) + ", and similar triangle " + tex("T_2") + " has the corresponding base " + tex(String(b2)) + ". Use the similarity ratio to find the scale factor, the corresponding height of " + tex("T_2") + ", and the area of " + tex("T_2") + ".",
      parts: [
        {
          label: "a",
          title: "Find the linear scale factor",
          prompt:
            "Find the linear scale factor " + tex("k") + " from " + tex("T_1") + " to " + tex("T_2") + " by comparing the corresponding bases " + tex("b_1") + " and " + tex("b_2") + ". Compute " + tex("k=b_2/b_1") + " using the given bases.",
          answer: String(k),
          acceptableAnswers: [String(k)],
          formatConstraint: "evaluated-integer",
          hint:
            "Divide the base of " + tex("T_2") + " by the base of " + tex("T_1") + ", rather than subtracting the lengths. The ratio is " + tex("b_2/b_1") + ".",
          steps: [
            "Identify the corresponding bases " + tex("b_1") + " and " + tex("b_2") + " for " + tex("T_1") + " and " + tex("T_2") + ", respectively.",
            "The base of " + tex("T_1") + " is " + tex(String(b1)) + " and the base of " + tex("T_2") + " is " + tex(String(b2)) + ".",
            "Form the ratio " + tex("k=b_2/b_1") + " and evaluate " + tex(String(b2) + "/" + String(b1)) + " to get " + tex("k=" + String(k)) + ".",
          ],
          mistakePatterns: [
            {
              id: "subtract-bases",
              answer: String(b2 - b1),
              diagnosis: "Subtracted the corresponding bases instead of dividing them to form the ratio.",
            },
            {
              id: "squared-scale-factor",
              answer: String(k * k),
              diagnosis: "Squared the scale factor instead of reporting the linear ratio itself.",
            },
          ],
          carryForwardNote:
            "Carried forward: the linear scale factor is " + tex("k=" + String(k)) + ", so every length in " + tex("T_2") + " is " + tex(String(k)) + " times the corresponding length in " + tex("T_1") + ".",
        },
        {
          label: "b",
          title: "Find the corresponding height",
          prompt:
            "Use the scale factor " + tex("k") + " from part a to find the corresponding height " + tex("h_2") + " of " + tex("T_2") + ". The height of " + tex("T_1") + " is " + tex(String(h1)) + ", so compute " + tex("h_2=kh_1") + ".",
          answer: String(h2),
          acceptableAnswers: [String(h2)],
          formatConstraint: "evaluated-integer",
          hint:
            "Multiply the height of " + tex("T_1") + " by the scale factor, rather than adding a difference to it. Compute " + tex("h_2=kh_1") + ".",
          steps: [
            "Start with " + tex("h_1=" + String(h1)) + " for " + tex("T_1") + " and the carried scale factor " + tex("k=" + String(k)) + ".",
            "Use the scaling relation " + tex("h_2=kh_1") + " for corresponding heights in similar triangles.",
            "Evaluate " + tex(String(k) + "\\times{" + String(h1) + "}") + " to obtain " + tex("h_2=" + String(h2)) + ".",
          ],
          mistakePatterns: [
            {
              id: "add-base-difference",
              answer: String(h1 + (b2 - b1)),
              diagnosis: "Added the difference of the bases to the height instead of scaling the height by the ratio.",
            },
            {
              id: "add-scale-factor",
              answer: String(h1 + k),
              diagnosis: "Added the scale factor to the height instead of multiplying the height by the scale factor.",
            },
          ],
          carryForwardNote:
            "Carried forward: " + tex("T_2") + " has base " + tex("b_2=" + String(b2)) + " and height " + tex("h_2=" + String(h2)) + ", with scale factor " + tex("k=" + String(k)) + ", for the area calculation.",
        },
        {
          label: "c",
          title: "Find the area of T2",
          prompt:
            "Find the exact area " + tex("A_2") + " of " + tex("T_2") + ". Use the area scaling law " + tex("A_2=k^2A_1") + " with " + tex("k=" + String(k)) + ", where " + tex("A_1") + " is found from " + tex("\\frac{b_1h_1}{2}") + ".",
          answer: String(A2),
          acceptableAnswers: [String(A2)],
          formatConstraint: "evaluated-integer",
          hint:
            "First compute " + tex("A_1") + " using the triangle area formula, then scale that area by " + tex("k^2") + ", not by " + tex("k") + " alone.",
          steps: [
            "Compute the area of " + tex("T_1") + " as " + tex("A_1=\\frac{" + String(b1) + "\\times{" + String(h1) + "}}{2}") + ", which equals " + tex(String(A1)) + ".",
            "Square the scale factor to form the area factor " + tex("k^2=" + String(k * k)) + ".",
            "Apply " + tex("A_2=k^2A_1") + " to obtain " + tex("A_2=" + String(A2)) + ".",
          ],
          mistakePatterns: [
            {
              id: "scale-area-linearly",
              answer: String(k * A1),
              diagnosis: "Scaled the area by the linear factor instead of by its square.",
            },
            {
              id: "omit-one-half-factor",
              answer: String(b2 * h2),
              diagnosis: "Used the product of base and height without halving for a triangle.",
            },
          ],
          carryForwardNote:
            "Final result: the area of " + tex("T_2") + " is " + tex("A_2=" + String(A2)) + ", obtained by multiplying the area of " + tex("T_1") + " by " + tex("k^2") + ".",
        },
      ],
    };
  };
}
