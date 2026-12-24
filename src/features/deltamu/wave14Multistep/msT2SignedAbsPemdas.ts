import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT2SignedAbsPemdasGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const a = tools.randInt(rng, 2, 6);
    const b = tools.randInt(rng, 3, 7);
    const c = tools.randInt(rng, 2, 6);
    const d = tools.randInt(rng, c + 4, c + 12);
    const e = tools.randInt(rng, 3, 9);

    const P = -a * b;
    const G = d - c;
    const F = P + G + e;

    const setup =
      "Evaluate the signed expression " +
      tex(`(-${a})(${b})+\\left|${c}-${d}\\right|-(-${e})`) +
      " one piece at a time. First compute the signed product, then evaluate the absolute value, then combine the pieces while handling the subtraction of a negative.";

    const partA: MultistepTaskDraft["parts"][number] = {
      label: "a",
      title: "Compute the signed product",
      prompt:
        "Compute the signed product " +
        tex(`(-${a})(${b})`) +
        ". A negative times a positive gives a negative product, so keep the sign on the result.",
      answer: String(P),
      acceptableAnswers: [String(P)],
      formatConstraint: "evaluated-integer",
      hint:
        "Multiply the magnitudes " +
        tex(`${a}\\cdot${b}`) +
        " first, then attach a negative sign because exactly one factor is negative.",
      steps: [
        "Identify the factors as " +
          tex(`-${a}`) +
          " and " +
          tex(`${b}`) +
          ".",
        "Multiply their magnitudes to get " +
          tex(`${a}\\cdot${b}=${a * b}`) +
          ".",
        "Attach the negative sign because one factor is negative, giving " +
          tex(`(-${a})(${b})=${P}`) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "dropped-negative-sign",
          answer: String(a * b),
          diagnosis:
            "Dropped the negative sign, so a negative times a positive was treated as positive.",
        },
        {
          id: "added-instead-of-multiplying",
          answer: String(b - a),
          diagnosis:
            "Added the factors instead of multiplying them, ignoring the product operation.",
        },
      ],
      carryForwardNote:
        "Carry this signed product " +
        tex(`${P}`) +
        " forward to the final combination in part c.",
    };

    const partB: MultistepTaskDraft["parts"][number] = {
      label: "b",
      title: "Evaluate the absolute value",
      prompt:
        "Evaluate the absolute value " +
        tex(`\\left|${c}-${d}\\right|`) +
        ". First subtract inside the bars, then take the distance from zero.",
      answer: String(G),
      acceptableAnswers: [String(G)],
      formatConstraint: "evaluated-integer",
      hint:
        "Compute the inside value " +
        tex(`${c}-${d}`) +
        ", then drop its sign to get a nonnegative result.",
      steps: [
        "Subtract inside the bars: " +
          tex(`${c}-${d}=${c - d}`) +
          ".",
        "Absolute value means distance from zero, so take " +
          tex(`\\left|${c - d}\\right|`) +
          " as a positive distance.",
        "Thus " +
          tex(`\\left|${c}-${d}\\right|=${G}`) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "kept-negative-sign",
          answer: String(c - d),
          diagnosis:
            "Kept the negative sign after taking absolute value, but distance from zero is never negative.",
        },
        {
          id: "added-inside-bars",
          answer: String(c + d),
          diagnosis:
            "Added the numbers inside the bars instead of subtracting them before taking absolute value.",
        },
      ],
      carryForwardNote:
        "Carry this absolute value " +
        tex(`${G}`) +
        " forward to the final combination in part c.",
    };

    const partC: MultistepTaskDraft["parts"][number] = {
      label: "c",
      title: "Combine with subtracting a negative",
      prompt:
        "Using the signed product " +
        tex(`${P}`) +
        " and the absolute value " +
        tex(`${G}`) +
        ", evaluate " +
        tex(`(-${a})(${b})+\\left|${c}-${d}\\right|-(-${e})`) +
        " by combining them as " +
        tex(`${P}+${G}-(-${e})`) +
        " and simplifying to a single integer.",
      answer: String(F),
      acceptableAnswers: [String(F)],
      formatConstraint: "evaluated-integer",
      hint:
        "Subtracting a negative is the same as adding, so replace the final subtraction with addition of " +
        tex(`${e}`) +
        ".",
      steps: [
        "Start with the carried pieces: " +
          tex(`${P}+${G}-(-${e})`) +
          ".",
        "Turn the subtraction of a negative into addition: " +
          tex(`${P}+${G}+${e}`) +
          ".",
        "Add the signed pieces in order to get " +
          tex(`${P}+${G}+${e}=${F}`) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "subtracted-final-value",
          answer: String(P + G - e),
          diagnosis:
            "Subtracted the final value instead of turning subtraction of a negative into addition.",
        },
        {
          id: "used-positive-product",
          answer: String(a * b + G + e),
          diagnosis:
            "Used a positive product instead of the negative signed product from the first part.",
        },
      ],
      carryForwardNote:
        "This final integer " +
        tex(`${F}`) +
        " is the value of the whole signed expression.",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
