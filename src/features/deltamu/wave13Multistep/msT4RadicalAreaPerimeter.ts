import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT4RadicalAreaPerimeterGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const s = tools.randInt(rng, 5, 12);
    const k = tools.randInt(rng, 2, 4);
    const A = s * s;
    const P = 4 * s;
    const newSide = k * s;
    const A_new = k * k * A;

    return {
      setup:
        "A square garden plot has an exact area of " +
        tex(String(A)) +
        " square meters, so its side length is the square root " +
        tex("\\sqrt{" + String(A) + "}") +
        ". A planned expansion scales every side length by a factor of " +
        tex(String(k)) +
        ".",
      parts: [
        {
          label: "a",
          title: "Recover the side length",
          prompt:
            "Find the exact side length, in meters, of a square with area " +
            tex(String(A)) +
            " square meters. Give the evaluated square root " +
            tex("\\sqrt{" + String(A) + "}") +
            " as an integer.",
          answer: String(s),
          acceptableAnswers: [String(s)],
          formatConstraint: "evaluated-integer",
          hint:
            "Recall that area equals side squared, so reverse the squaring operation with a square root of " +
            tex(String(A)) +
            ".",
          steps: [
            "Write the side length as the square root of the area: " +
              tex("\\sqrt{" + String(A) + "}") +
              ".",
            "Evaluate the square root to obtain the exact integer side length " +
              tex(String(s)) +
              ".",
            "Check by squaring: " +
              tex(String(s) + "\\times" + String(s) + "=" + String(A)) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "halved-area",
              answer: String(Math.floor(A / 2)),
              diagnosis:
                "Halved the area instead of reversing squaring with a square root.",
            },
            {
              id: "divided-area-by-four",
              answer: String(Math.floor(A / 4)),
              diagnosis:
                "Divided the area by four instead of reversing squaring with a square root.",
            },
          ],
          carryForwardNote:
            "Carry forward the side length " +
            tex(String(s)) +
            " meters to the next part.",
        },
        {
          label: "b",
          title: "Compute the original perimeter",
          prompt:
            "Using the side length " +
            tex(String(s)) +
            " meters found in part a, compute the perimeter of the original square in meters.",
          answer: String(P),
          acceptableAnswers: [String(P)],
          formatConstraint: "evaluated-integer",
          hint:
            "A square has four equal sides, so add the side length " +
            tex(String(s)) +
            " four times or multiply it by four.",
          steps: [
            "Use the carried side length " +
              tex(String(s)) +
              " meters from part a.",
            "Multiply the side length by four sides: " +
              tex("4\\times" + String(s) + "=" + String(P)) +
              ".",
            "The perimeter is " + tex(String(P)) + " meters.",
          ],
          mistakePatterns: [
            {
              id: "two-sides-only",
              answer: String(2 * s),
              diagnosis:
                "Counted only part of the sides instead of using all four sides of the square.",
            },
            {
              id: "repeated-area",
              answer: String(A),
              diagnosis:
                "Repeated the area instead of computing the perimeter from the side length.",
            },
          ],
          carryForwardNote:
            "Carry forward the original perimeter " +
            tex(String(P)) +
            " meters and the side length " +
            tex(String(s)) +
            " meters to the next part.",
        },
        {
          label: "c",
          title: "Compute the expanded area",
          prompt:
            "Each side is scaled by a factor of " +
            tex(String(k)) +
            ", so the new side length is " +
            tex(String(k) + "\\times" + String(s)) +
            " meters. Compute the expanded area in square meters.",
          answer: String(A_new),
          acceptableAnswers: [String(A_new)],
          formatConstraint: "evaluated-integer",
          hint:
            "Area scales by the square of the linear scale factor, so use " +
            tex(String(k) + "^2") +
            " times the original area " +
            tex(String(A)) +
            ".",
          steps: [
            "Scale the side length by " +
              tex(String(k)) +
              ": " +
              tex(String(k) + "\\times" + String(s) + "=" + String(newSide)) +
              " meters.",
            "Square the scale factor for area scaling: " +
              tex(String(k) + "^2=" + String(k * k)) +
              ".",
            "Multiply the original area by the squared scale factor: " +
              tex(String(k * k) + "\\times" + String(A) + "=" + String(A_new)) +
              " square meters.",
          ],
          mistakePatterns: [
            {
              id: "linear-area-scaling",
              answer: String(k * A),
              diagnosis:
                "Scaled the area linearly instead of squaring the linear scale factor.",
            },
            {
              id: "reported-new-side",
              answer: String(k * s),
              diagnosis:
                "Reported the new side length instead of computing the expanded area.",
            },
          ],
          carryForwardNote:
            "The expanded area is " +
            tex(String(A_new)) +
            " square meters, completing the chain from the recovered side length.",
        },
      ],
    };
  };
}
