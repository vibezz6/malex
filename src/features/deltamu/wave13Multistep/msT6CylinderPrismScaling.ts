import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT6CylinderPrismScalingGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return function (rng: MultistepRng): MultistepTaskDraft {
    const r = tools.randInt(rng, 3, 7);
    let h = tools.randInt(rng, 3, 9);
    while (h === r) {
      h = tools.randInt(rng, 3, 9);
    }
    const k = tools.randInt(rng, 2, 3);

    const B = r * r;
    const V = B * h;
    const V_new = k * k * k * V;

    const setup =
      "A right circular cylinder has radius " +
      tex("r=" + String(r)) +
      " and height " +
      tex("h=" + String(h)) +
      ". Every linear dimension, both the radius and the height, will then be multiplied by a scale factor " +
      tex("k=" + String(k)) +
      ".";

    const partA = {
      label: "a" as const,
      title: "Find the base area coefficient",
      prompt:
        "The circular base has area " +
        tex("B\\pi") +
        ", where " +
        tex("B=r^2") +
        ". Find the exact integer " +
        tex("B") +
        " for radius " +
        tex("r=" + String(r)) +
        ".",
      answer: String(B),
      acceptableAnswers: [String(B)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Square the radius rather than using the circumference factor. Compute " +
        tex("r^2=" + String(r) + "^2") +
        " and simplify.",
      steps: [
        "The base coefficient comes from squaring the radius: " +
          tex("B=r^2") +
          ".",
        "Substitute " +
          tex("r=" + String(r)) +
          ": " +
          tex("B=" + String(r) + "^2") +
          ".",
        "Evaluate the square to get " + tex("B=" + String(B)) + ".",
      ],
      mistakePatterns: [
        {
          id: "circumference-factor",
          answer: String(2 * r),
          diagnosis:
            "Used the circumference factor instead of squaring the radius.",
        },
        {
          id: "radius-only",
          answer: String(r),
          diagnosis: "Used the radius alone instead of finding its square.",
        },
      ],
      carryForwardNote:
        "Carry forward the base coefficient " +
        tex("B=" + String(B)) +
        " for use with height " +
        tex("h=" + String(h)) +
        " in the next part.",
    };

    const partB = {
      label: "b" as const,
      title: "Find the cylinder volume coefficient",
      prompt:
        "Using your base area " +
        tex("B\\pi") +
        " with " +
        tex("B=" + String(B)) +
        " and height " +
        tex("h=" + String(h)) +
        ", the cylinder volume is " +
        tex("V\\pi") +
        ", where " +
        tex("V=r^2h") +
        ". Find the exact integer " +
        tex("V") +
        ".",
      answer: String(V),
      acceptableAnswers: [String(V)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Multiply the base coefficient by the height. Compute " +
        tex("V=Bh") +
        " with " +
        tex("B=" + String(B)) +
        " and " +
        tex("h=" + String(h)) +
        ".",
      steps: [
        "Cylinder volume equals base area times height: " +
          tex("V=Bh") +
          ".",
        "Substitute " +
          tex("B=" + String(B)) +
          " and " +
          tex("h=" + String(h)) +
          ": " +
          tex("V=" + String(B) + "\\cdot" + String(h)) +
          ".",
        "Evaluate the product to get " + tex("V=" + String(V)) + ".",
      ],
      mistakePatterns: [
        {
          id: "lateral-surface-coefficient",
          answer: String(2 * r * h),
          diagnosis:
            "Computed the lateral surface coefficient instead of the volume coefficient.",
        },
        {
          id: "forgot-to-square-radius",
          answer: String(r * h),
          diagnosis:
            "Forgot to square the radius before multiplying by height.",
        },
      ],
      carryForwardNote:
        "Carry forward the volume coefficient " +
        tex("V=" + String(V)) +
        " for the cube-law scaling by " +
        tex("k=" + String(k)) +
        " in the next part.",
    };

    const partC = {
      label: "c" as const,
      title: "Apply 3D cube-law scaling",
      prompt:
        "When both radius and height are multiplied by " +
        tex("k=" + String(k)) +
        ", the new volume is " +
        tex("V_{new}\\pi") +
        ", where " +
        tex("V_{new}=k^3V") +
        ". Find the exact integer " +
        tex("V_{new}") +
        " using " +
        tex("V=" + String(V)) +
        ".",
      answer: String(V_new),
      acceptableAnswers: [String(V_new)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Three linear dimensions scale the volume, so use the cube of the scale factor. Compute " +
        tex("V_{new}=k^3V") +
        " with " +
        tex("k=" + String(k)) +
        " and " +
        tex("V=" + String(V)) +
        ".",
      steps: [
        "Scaling all linear dimensions by " +
          tex("k") +
          " scales volume by " +
          tex("k^3") +
          ".",
        "Substitute " +
          tex("k=" + String(k)) +
          " and " +
          tex("V=" + String(V)) +
          ": " +
          tex("V_{new}=" + String(k) + "^3\\cdot" + String(V)) +
          ".",
        "Evaluate the cube and product to get " +
          tex("V_{new}=" + String(V_new)) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "linear-scaling",
          answer: String(k * V),
          diagnosis:
            "Scaled the volume linearly instead of applying cube-law scaling.",
        },
        {
          id: "area-scaling",
          answer: String(k * k * V),
          diagnosis:
            "Applied area scaling instead of volume cube-law scaling.",
        },
      ],
      carryForwardNote:
        "Final result: the scaled volume coefficient is " +
        tex("V_{new}=" + String(V_new)) +
        " after scaling by " +
        tex("k=" + String(k)) +
        ".",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
