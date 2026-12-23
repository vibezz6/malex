import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createT6CoordinateTriangleGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const triple = tools.pick(rng, [
      [3, 4, 5],
      [4, 3, 5],
      [6, 8, 10],
      [8, 6, 10],
      [5, 12, 13],
      [12, 5, 13],
      [8, 15, 17],
      [9, 12, 15],
    ] as const);
    const w = triple[0];
    const h = triple[1];
    const d = triple[2];
    const x0 = tools.randInt(rng, 1, 7);
    const y0 = tools.randInt(rng, 1, 7);
    const x1 = x0 + w;
    const y1 = y0 + h;
    const perimeter = w + h + d;
    const area = (w * h) / 2;

    return {
      setup:
        "A right triangle in the coordinate plane has vertices " +
        tex("A(" + x0 + ", " + y0 + ")") +
        ", " +
        tex("B(" + x1 + ", " + y0 + ")") +
        ", and " +
        tex("C(" + x1 + ", " + y1 + ")") +
        ", with its right angle at " +
        tex("B") +
        ".",
      parts: [
        {
          label: "a",
          title: "Find the hypotenuse length",
          prompt:
            "Find the exact distance " +
            tex("AC") +
            " between " +
            tex("A(" + x0 + ", " + y0 + ")") +
            " and " +
            tex("C(" + x1 + ", " + y1 + ")") +
            ".",
          answer: String(d),
          acceptableAnswers: [String(d)],
          formatConstraint: "evaluated-integer",
          hint: "Find the horizontal leg and vertical leg lengths first, then apply the Pythagorean theorem.",
          steps: [
            "The horizontal leg is " +
              tex("AB = " + x1 + " - " + x0 + " = " + w) +
              " and the vertical leg is " +
              tex("BC = " + y1 + " - " + y0 + " = " + h) +
              ".",
            "Apply the Pythagorean theorem: " +
              tex("AC = \\sqrt{" + w + "^2 + " + h + "^2} = \\sqrt{" + d * d + "} = " + d) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "t6-tri-manhattan-sum",
              answer: String(w + h),
              diagnosis:
                "Adding the two leg lengths gives the path around the corner, not the straight-line hypotenuse; square each leg, add, and take the square root.",
            },
            {
              id: "t6-tri-forgot-sqrt",
              answer: String(d * d),
              diagnosis:
                "Remember to take the square root of the sum of squared legs to recover the length.",
            },
          ],
          carryForwardNote:
            "Legs " + tex("AB = " + w) + ", " + tex("BC = " + h) + ", hypotenuse " + tex("AC = " + d),
        },
        {
          label: "b",
          title: "Find the perimeter",
          prompt:
            "Using your hypotenuse from Part (a) and the two legs, find the perimeter of triangle " +
            tex("ABC") +
            ".",
          answer: String(perimeter),
          acceptableAnswers: [String(perimeter)],
          formatConstraint: "evaluated-integer",
          hint: "Add all three side lengths of the triangle together.",
          steps: [
            "Sum the horizontal leg, vertical leg, and hypotenuse: " +
              tex("P = " + w + " + " + h + " + " + d) +
              ".",
            "Combine to get " + tex("P = " + perimeter) + ".",
          ],
          mistakePatterns: [
            {
              id: "t6-tri-omitted-hypotenuse",
              answer: String(w + h),
              diagnosis:
                "A triangle perimeter includes all three sides; include the hypotenuse along with both legs.",
            },
            {
              id: "t6-tri-rectangle-perimeter",
              answer: String(2 * (w + h)),
              diagnosis:
                "Doubling the sum of base and height computes a rectangle's perimeter rather than a triangle's three sides.",
            },
          ],
          carryForwardNote: "Perimeter " + tex("P = " + perimeter),
        },
        {
          label: "c",
          title: "Find the triangle area",
          prompt:
            "Compute the exact area of right triangle " + tex("ABC") + ".",
          answer: String(area),
          acceptableAnswers: [String(area)],
          formatConstraint: "evaluated-integer",
          hint: "Multiply the two perpendicular legs and divide by two.",
          steps: [
            "Use the perpendicular legs as base and height: " +
              tex("\\text{Area} = \\frac{1}{2} \\cdot " + w + " \\cdot " + h) +
              ".",
            "Simplify to obtain " + tex("\\text{Area} = " + area) + ".",
          ],
          mistakePatterns: [
            {
              id: "t6-tri-forgot-half",
              answer: String(w * h),
              diagnosis:
                "Multiplying base by height gives the enclosing rectangle's area; halve the product for a triangle.",
            },
            {
              id: "t6-tri-used-hypotenuse-as-height",
              answer: String(w * d),
              diagnosis:
                "Area requires the perpendicular legs rather than the slanted hypotenuse, plus the triangle half-factor.",
            },
          ],
          carryForwardNote: "Area " + tex("\\text{Area} = " + area),
        },
      ],
    };
  };
}
