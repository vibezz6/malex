import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string { return "$" + math.trim() + "$"; }

export function createMsT1IntegerElevationShiftGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const startDepth = tools.randInt(rng, 8, 24);
    const rise = tools.randInt(rng, startDepth + 3, startDepth + 15);
    const noonTemp = -startDepth + rise;
    const drop = tools.randInt(rng, noonTemp + 2, noonTemp + 14);
    const duskTemp = noonTemp - drop;

    return {
      setup:
        "A mountain weather station starts at " +
        tex("-" + String(startDepth)) +
        " degrees Celsius at dawn, warms by " +
        tex(String(rise)) +
        " degrees by noon, and then drops by " +
        tex(String(drop)) +
        " degrees at dusk.",
      parts: [
        {
          label: "a",
          title: "Distance from zero at dawn",
          prompt:
            "Find how many degrees below zero the dawn reading " +
            tex("-" + String(startDepth)) +
            " is, using distance from zero.",
          answer: String(startDepth),
          acceptableAnswers: [String(startDepth)],
          formatConstraint: "evaluated-integer",
          hint:
            "Distance from zero is the absolute value, so remove the sign from " +
            tex("-" + String(startDepth)) +
            ".",
          steps: [
            "The dawn reading is " +
              tex("-" + String(startDepth)) +
              " degrees Celsius.",
            "Distance from zero is the absolute value " +
              tex("|" + "-" + String(startDepth) + "|") +
              ", which removes the negative sign.",
            "The distance from zero is " +
              tex(String(startDepth)) +
              " degrees.",
          ],
          mistakePatterns: [
            {
              id: "kept-negative-sign",
              answer: String(-startDepth),
              diagnosis:
                "Kept the negative sign instead of finding distance from zero.",
            },
            {
              id: "short-distance-count",
              answer: String(startDepth - 2),
              diagnosis:
                "Undercounted the distance by a small amount instead of using the absolute value.",
            },
          ],
          carryForwardNote:
            "Use the dawn reading " +
            tex("-" + String(startDepth)) +
            " as the starting value for the rise in the next part.",
        },
        {
          label: "b",
          title: "Find the noon temperature",
          prompt:
            "Starting at " +
            tex("-" + String(startDepth)) +
            " degrees and rising by " +
            tex(String(rise)) +
            " degrees, find the noon temperature.",
          answer: String(noonTemp),
          acceptableAnswers: [String(noonTemp)],
          formatConstraint: "evaluated-integer",
          hint:
            "Add the rise to the negative dawn value: " +
            tex("-" + String(startDepth) + " + " + String(rise)) +
            ". Keep the sign of the first term.",
          steps: [
            "Start from the dawn value " +
              tex("-" + String(startDepth)) +
              ".",
            "Add the rise: " +
              tex("-" + String(startDepth) + " + " + String(rise)) +
              ".",
            "Simplify the sum to " +
              tex(String(noonTemp)) +
              " degrees.",
          ],
          mistakePatterns: [
            {
              id: "added-magnitudes",
              answer: String(startDepth + rise),
              diagnosis:
                "Added the magnitudes and ignored the negative starting value.",
            },
            {
              id: "moved-downward",
              answer: String(-(startDepth + rise)),
              diagnosis:
                "Moved downward from the start instead of rising by the given amount.",
            },
          ],
          carryForwardNote:
            "Carry the noon temperature " +
            tex(String(noonTemp)) +
            " forward as the starting value for the drop in the next part.",
        },
        {
          label: "c",
          title: "Find the dusk temperature",
          prompt:
            "Starting from the noon temperature " +
            tex(String(noonTemp)) +
            " degrees and dropping by " +
            tex(String(drop)) +
            " degrees, find the dusk temperature.",
          answer: String(duskTemp),
          acceptableAnswers: [String(duskTemp)],
          formatConstraint: "evaluated-integer",
          hint:
            "Subtract the drop from the noon temperature: " +
            tex(String(noonTemp) + " - " + String(drop)) +
            ".",
          steps: [
            "Start from the noon value " +
              tex(String(noonTemp)) +
              ".",
            "Subtract the drop: " +
              tex(String(noonTemp) + " - " + String(drop)) +
              ".",
            "Simplify the difference to " +
              tex(String(duskTemp)) +
              " degrees.",
          ],
          mistakePatterns: [
            {
              id: "reversed-subtraction",
              answer: String(drop - noonTemp),
              diagnosis:
                "Subtracted in reverse order and missed the negative result.",
            },
            {
              id: "added-the-drop",
              answer: String(noonTemp + drop),
              diagnosis:
                "Added the drop instead of subtracting it from the noon temperature.",
            },
          ],
          carryForwardNote:
            "The dusk value " +
            tex(String(duskTemp)) +
            " completes the chain from dawn through noon to dusk.",
        },
      ],
    };
  };
}
