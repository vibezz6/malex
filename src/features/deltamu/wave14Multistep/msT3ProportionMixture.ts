import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT3ProportionMixtureGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const ratios: [number, number][] = [
      [2, 3],
      [3, 4],
      [2, 5],
      [3, 5],
      [4, 5],
      [3, 7],
    ];
    const ratio = tools.pick(rng, ratios);
    const a = ratio[0];
    const b = ratio[1];
    let k = tools.randInt(rng, 4, 11);
    while (k === a || k === b) {
      k = k + 1;
    }
    const A = k * a;
    const B = k * b;
    const T = A + B;

    const setup =
      "A studio mixes cobalt pigment and white base in the exact ratio " +
      tex(a + ":" + b) +
      " by volume. A large batch uses " +
      tex(String(A)) +
      " liters of cobalt pigment. Use the ratio and the known cobalt volume to work through the parts in order.";

    const partA = {
      label: "a" as const,
      title: "Find the scale factor",
      prompt:
        "The cobalt volume grew from the ratio part " +
        tex(String(a)) +
        " to " +
        tex(String(A)) +
        " liters. Find the scale factor " +
        tex("k") +
        " such that " +
        tex("A = k \\cdot a") +
        ".",
      answer: String(k),
      acceptableAnswers: [String(k)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Divide the large batch cobalt volume by the ratio part for cobalt to get the multiplicative scale factor. Compute " +
        tex("k = A \\div a") +
        " using the values from the setup.",
      steps: [
        "Write the scale relationship as " + tex("A = k \\cdot a") + ".",
        "Substitute the known cobalt volumes to get " +
          tex(String(A) + " = k \\cdot " + String(a)) +
          ".",
        "Divide both sides by " + tex(String(a)) + " to isolate " + tex("k") + ".",
        "Simplify to get " + tex("k = " + String(k)) + ".",
      ],
      mistakePatterns: [
        {
          id: "subtract-instead-of-scale",
          answer: String(A - a),
          diagnosis:
            "Subtracted the ratio part from the large batch volume instead of dividing to find the multiplicative scale factor.",
        },
        {
          id: "multiply-instead-of-divide",
          answer: String(A * a),
          diagnosis:
            "Multiplied the large batch volume by the ratio part instead of dividing by it.",
        },
      ],
      carryForwardNote:
        "Carry this scale factor forward: every ratio part is multiplied by " +
        tex("k = " + String(k)) +
        " to reach the large batch volumes in the next part.",
    };

    const partB = {
      label: "b" as const,
      title: "Solve the proportion for white base",
      prompt:
        "Using the proportion " +
        tex("\\frac{" + a + "}{" + b + "} = \\frac{" + A + "}{B}") +
        " and the scale factor from Part a, find the white base volume " +
        tex("B") +
        " in liters.",
      answer: String(B),
      acceptableAnswers: [String(B)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Multiply the white base ratio part by the scale factor from the previous part instead of adding the scale factor to it. Compute " +
        tex("B = k \\cdot " + String(b)) +
        " with the carried forward scale factor.",
      steps: [
        "Use the scale factor relationship " + tex("B = k \\cdot " + String(b)) + ".",
        "Substitute the scale factor and the white base ratio part to get " +
          tex("B = " + String(k) + " \\cdot " + String(b)) +
          ".",
        "Multiply to evaluate the white base volume " + tex("B") + ".",
        "Simplify to get " + tex("B = " + String(B)) + ".",
      ],
      mistakePatterns: [
        {
          id: "add-difference-instead-of-scaling",
          answer: String(b + (A - a)),
          diagnosis:
            "Added the difference between the cobalt volumes instead of multiplying the ratio part by the scale factor.",
        },
        {
          id: "add-scale-factor-instead-of-scaling",
          answer: String(k + b),
          diagnosis:
            "Added the scale factor to the ratio part instead of multiplying the ratio part by the scale factor.",
        },
      ],
      carryForwardNote:
        "Carry this white base volume forward: add it to the cobalt volume " +
        tex("A = " + String(A)) +
        " and " +
        tex("B = " + String(B)) +
        " to find the total mixture volume in the next part.",
    };

    const partC = {
      label: "c" as const,
      title: "Find the total mixture volume",
      prompt:
        "Combine the cobalt volume " +
        tex("A = " + String(A)) +
        " liters with the white base volume " +
        tex("B = " + String(B)) +
        " liters from Part b to find the total mixture volume " +
        tex("T") +
        " in liters.",
      answer: String(T),
      acceptableAnswers: [String(T)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Add the two large batch volumes together, not the unscaled ratio parts. Compute " +
        tex("T = A + B") +
        " using the volumes already found.",
      steps: [
        "Write the total as the sum of the two large batch volumes " + tex("T = A + B") + ".",
        "Substitute the cobalt and white base volumes to get " +
          tex("T = " + String(A) + " + " + String(B)) +
          ".",
        "Add the volumes to evaluate the total mixture volume " + tex("T") + ".",
        "Simplify to get " + tex("T = " + String(T)) + ".",
      ],
      mistakePatterns: [
        {
          id: "sum-unscaled-ratio-parts",
          answer: String(a + b),
          diagnosis:
            "Summed the unscaled ratio parts instead of adding the large batch volumes.",
        },
        {
          id: "subtract-volumes-instead-of-adding",
          answer: String(Math.abs(B - A)),
          diagnosis:
            "Subtracted the two large batch volumes instead of adding them to find the total.",
        },
      ],
      carryForwardNote:
        "This total completes the chain: it combines the scaled cobalt volume " +
        tex("A = " + String(A)) +
        " and white base volume " +
        tex("B = " + String(B)) +
        " into " +
        tex("T = " + String(T)) +
        ".",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
