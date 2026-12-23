import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT6CircleSectorAnnulusGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return function (rng: MultistepRng): MultistepTaskDraft {
    const r = tools.randInt(rng, 3, 8);
    const w = tools.randInt(rng, 2, 5);
    const R = r + w;
    const Ccoeff = 2 * r;
    const K = R * R - r * r;

    const setup =
      "Two concentric circles form a flat ring of uniform width " +
      tex("w=" + w) +
      ". The inner circle has circumference " +
      tex("C=" + Ccoeff + "\\pi") +
      ", and the outer circle lies one uniform width beyond the inner circle.";

    return {
      setup: setup,
      parts: [
        {
          label: "a",
          title: "Recover the inner radius",
          prompt:
            "The inner circumference is " +
            tex("C=" + Ccoeff + "\\pi") +
            ". A circle satisfies " +
            tex("C=2r\\pi") +
            ", so recover the exact integer inner radius " +
            tex("r") +
            ".",
          answer: String(r),
          acceptableAnswers: [String(r)],
          formatConstraint: "evaluated-integer",
          hint:
            "Divide the coefficient of " +
            tex("\\pi") +
            " by " +
            tex("2") +
            " to isolate the radius.",
          steps: [
            "Start with the circumference relation " +
              tex("C=2r\\pi") +
              " for the inner circle.",
            "Substitute the given circumference " +
              tex("C=" + Ccoeff + "\\pi") +
              " into the relation.",
            "Divide by " +
              tex("2") +
              " and cancel " +
              tex("\\pi") +
              ", giving " +
              tex("r=" + r) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "diameter-instead-of-radius",
              answer: String(2 * r),
              diagnosis: "Reported the diameter instead of the radius.",
            },
            {
              id: "squared-radius",
              answer: String(r * r),
              diagnosis:
                "Squared the radius instead of recovering it from the circumference.",
            },
          ],
          carryForwardNote:
            "Carry forward the inner radius " +
            tex("r=" + r) +
            " and ring width " +
            tex("w=" + w) +
            " to find the outer radius next.",
        },
        {
          label: "b",
          title: "Find the outer radius",
          prompt:
            "Using the inner radius " +
            tex("r=" + r) +
            " and ring width " +
            tex("w=" + w) +
            ", find the exact integer outer radius " +
            tex("R") +
            ".",
          answer: String(R),
          acceptableAnswers: [String(R)],
          formatConstraint: "evaluated-integer",
          hint:
            "Add the width " +
            tex("w=" + w) +
            " once to the inner radius " +
            tex("r=" + r) +
            ".",
          steps: [
            "Start with the inner radius " + tex("r=" + r) + ".",
            "Add one ring width " + tex("w=" + w) + " to reach the outer circle.",
            "Compute " + tex("R=r+w") + ", giving " + tex("R=" + R) + ".",
          ],
          mistakePatterns: [
            {
              id: "width-added-twice",
              answer: String(r + 2 * w),
              diagnosis: "Added the ring width twice instead of once.",
            },
            {
              id: "diameter-plus-width",
              answer: String(2 * r + w),
              diagnosis:
                "Used the diameter plus the width instead of the radius plus the width.",
            },
          ],
          carryForwardNote:
            "Carry forward the outer radius " +
            tex("R=" + R) +
            " and inner radius " +
            tex("r=" + r) +
            " to find the ring area coefficient next.",
        },
        {
          label: "c",
          title: "Find the ring area coefficient",
          prompt:
            "The area between the circles can be written as " +
            tex("A=K\\pi") +
            ". Using " +
            tex("R=" + R) +
            " and " +
            tex("r=" + r) +
            ", find the exact integer coefficient " +
            tex("K") +
            ".",
          answer: String(K),
          acceptableAnswers: [String(K)],
          formatConstraint: "evaluated-integer",
          hint:
            "Subtract the inner disk area from the outer disk area, then remove the common factor " +
            tex("\\pi") +
            ".",
          steps: [
            "Write the outer disk area as " +
              tex("A_{outer}=R^2\\pi") +
              " and the inner disk area as " +
              tex("A_{inner}=r^2\\pi") +
              ".",
            "Subtract to form the ring area " +
              tex("A=(R^2-r^2)\\pi") +
              ".",
            "Substitute " +
              tex("R=" + R) +
              " and " +
              tex("r=" + r) +
              " and simplify to " +
              tex("K=" + K) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "squared-difference",
              answer: String((R - r) * (R - r)),
              diagnosis:
                "Squared the difference of the radii instead of subtracting the squared radii.",
            },
            {
              id: "outer-area-only",
              answer: String(R * R),
              diagnosis:
                "Used only the outer disk area and forgot to subtract the inner disk area.",
            },
          ],
          carryForwardNote:
            "The verified ring result uses coefficient " +
            tex("K=" + K) +
            " with outer radius " +
            tex("R=" + R) +
            " and inner radius " +
            tex("r=" + r) +
            ".",
        },
      ],
    };
  };
}
