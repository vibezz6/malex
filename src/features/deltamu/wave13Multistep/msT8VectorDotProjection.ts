import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT8VectorDotProjectionGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const triples: [number, number, number][] = [
      [3, 4, 5],
      [4, 3, 5],
      [5, 12, 13],
      [12, 5, 13],
      [6, 8, 10],
      [8, 6, 10],
      [8, 15, 17],
      [9, 12, 15],
    ];
    const [vx, vy, norm] = tools.pick(rng, triples);
    const x0 = tools.randInt(rng, 1, 6);
    const y0 = tools.randInt(rng, 1, 6);
    const x1 = x0 + vx;
    const y1 = y0 + vy;
    const wx = tools.randInt(rng, 2, 5);
    let wy = tools.randInt(rng, 1, 4);
    while (wx === wy) {
      wy = tools.randInt(rng, 1, 4);
    }
    const dot = vx * wx + vy * wy;
    const pLabel = "P(" + x0 + "," + y0 + ")";
    const qLabel = "Q(" + x1 + "," + y1 + ")";
    const vComponents = "\\vec{v}=\\langle" + vx + "," + vy + "\\rangle";
    const wComponents = "\\vec{w}=\\langle" + wx + "," + wy + "\\rangle";
    const normFormula = "\\|\\vec{v}\\|=\\sqrt{v_x^2+v_y^2}";

    return {
      setup:
        "The displacement vector " +
        tex("\\vec{v}") +
        " runs from " +
        tex(pLabel) +
        " to " +
        tex(qLabel) +
        ", and " +
        tex(wComponents) +
        ". The component form of " +
        tex("\\vec{v}") +
        " is " +
        tex(vComponents) +
        ".",
      parts: [
        {
          label: "a",
          title: "Find the horizontal component of v",
          prompt:
            "Find the horizontal component " +
            tex("v_x") +
            " of " +
            tex("\\vec{v}") +
            " by subtracting the horizontal coordinate of " +
            tex(pLabel) +
            " from the horizontal coordinate of " +
            tex(qLabel) +
            " using " +
            tex("v_x=x_1-x_0") +
            ".",
          answer: String(vx),
          acceptableAnswers: [String(vx)],
          formatConstraint: "evaluated-integer",
          hint:
            "Subtract the starting horizontal coordinate from the ending horizontal coordinate using " +
            tex("v_x=x_1-x_0") +
            ".",
          steps: [
            "Use the horizontal displacement formula " + tex("v_x=x_1-x_0") + ".",
            "Substitute " + tex("x_1=" + x1) + " and " + tex("x_0=" + x0) + " into the formula.",
            "Evaluate the difference to obtain " + tex("v_x=" + vx) + ".",
          ],
          mistakePatterns: [
            {
              id: "added-coordinates",
              answer: String(x1 + x0),
              diagnosis:
                "Added the starting and ending horizontal coordinates instead of subtracting the starting coordinate from the ending coordinate.",
            },
            {
              id: "reversed-subtraction",
              answer: String(-vx),
              diagnosis: "Subtracted in the reverse order, reversing the sign of the displacement.",
            },
          ],
          carryForwardNote:
            "Carry forward " +
            tex("v_x=" + vx) +
            " and " +
            tex("v_y=" + vy) +
            " for the dot product.",
        },
        {
          label: "b",
          title: "Compute the dot product",
          prompt:
            "Compute the dot product " +
            tex("\\vec{v}\\cdot\\vec{w}") +
            " using " +
            tex(vComponents) +
            " and " +
            tex(wComponents) +
            ".",
          answer: String(dot),
          acceptableAnswers: [String(dot)],
          formatConstraint: "evaluated-integer",
          hint:
            "Multiply matching horizontal components, multiply matching vertical components, then add the products for " +
            tex("\\vec{v}\\cdot\\vec{w}") +
            ".",
          steps: [
            "Write the vectors in component form as " + tex(vComponents) + " and " + tex(wComponents) + ".",
            "Multiply matching components and add the products: " +
              tex(String(vx) + "\\cdot" + String(wx) + "+" + String(vy) + "\\cdot" + String(wy)) +
              ".",
            "Add the products to obtain " + tex("\\vec{v}\\cdot\\vec{w}=" + dot) + ".",
          ],
          mistakePatterns: [
            {
              id: "crossed-components",
              answer: String(vx * wy + vy * wx),
              diagnosis:
                "Multiplied crossed components instead of multiplying matching horizontal and vertical components.",
            },
            {
              id: "subtracted-products",
              answer: String(vx * wx - vy * wy),
              diagnosis: "Subtracted the component products instead of adding them for the dot product.",
            },
          ],
          carryForwardNote:
            "Carry forward " +
            tex("v_x=" + vx) +
            ", " +
            tex("v_y=" + vy) +
            ", and the dot product " +
            tex("\\vec{v}\\cdot\\vec{w}=" + dot) +
            " for the magnitude.",
        },
        {
          label: "c",
          title: "Find the magnitude of v",
          prompt:
            "Find the magnitude " +
            tex("\\|\\vec{v}\\|") +
            " of " +
            tex(vComponents) +
            " using the Pythagorean formula " +
            tex(normFormula) +
            ".",
          answer: String(norm),
          acceptableAnswers: [String(norm)],
          formatConstraint: "evaluated-integer",
          hint:
            "Square each component, add the squares, and take the positive square root using " +
            tex(normFormula) +
            ".",
          steps: [
            "Use the Pythagorean norm formula " + tex(normFormula) + ".",
            "Substitute " +
              tex("v_x=" + vx) +
              " and " +
              tex("v_y=" + vy) +
              " to obtain " +
              tex("\\sqrt{" + vx + "^2+" + vy + "^2}") +
              ".",
            "Simplify the radicand and take the positive square root to obtain " +
              tex("\\|\\vec{v}\\|=" + norm) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "added-components",
              answer: String(vx + vy),
              diagnosis: "Added the components directly instead of squaring, adding, and taking the square root.",
            },
            {
              id: "squared-magnitude",
              answer: String(norm * norm),
              diagnosis: "Squared the magnitude instead of taking the square root of the sum of squares.",
            },
          ],
          carryForwardNote:
            "The final magnitude is " +
            tex("\\|\\vec{v}\\|=" + norm) +
            ", with the earlier dot product " +
            tex("\\vec{v}\\cdot\\vec{w}=" + dot) +
            " already recorded.",
        },
      ],
    };
  };
}
