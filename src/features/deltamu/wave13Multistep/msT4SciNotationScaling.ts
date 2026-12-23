import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT4SciNotationScalingGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const pairs: Array<[number, number]> = [
      [2, 3],
      [2, 4],
      [3, 2],
      [3, 3],
      [4, 2]
    ];
    const pair = tools.pick(rng, pairs);
    const a = pair[0];
    const b = pair[1];
    const m = a * b;

    const p = tools.randInt(rng, 3, 7);
    let q = tools.randInt(rng, 2, 6);
    while (p + q === p * q) {
      q = tools.randInt(rng, 2, 6);
    }
    const E = p + q;

    let r = tools.randInt(rng, 1, E - 2);
    while (2 * r === E) {
      r = tools.randInt(rng, 1, E - 2);
    }
    const F = E - r;

    const setup =
      "Consider the product " +
      tex(
        "P = (" +
          String(a) +
          " \\times 10^{" +
          String(p) +
          "})(" +
          String(b) +
          " \\times 10^{" +
          String(q) +
          "})"
      ) +
      " written in scientific notation as " +
      tex("m \\times 10^{E}") +
      ", where the leading digit comes from multiplying the leading digits and the exponent comes from adding the exponents. The product is later divided by " +
      tex("10^{" + String(r) + "}") +
      ".";

    const partA = {
      label: "a" as const,
      title: "Multiply the mantissas",
      prompt:
        "Multiply the leading digits " +
        tex(String(a) + " \\times " + String(b)) +
        " from the two factors to find the leading digit " +
        tex("m") +
        " of the product in scientific notation. Give " +
        tex("m") +
        " as an integer.",
      answer: String(m),
      acceptableAnswers: [String(m)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Multiply the leading digits " +
        tex(String(a) + " \\times " + String(b)) +
        " rather than adding them, and keep the result as the new leading digit.",
      steps: [
        "Write the two leading digits as a product: " +
          tex(String(a) + " \\times " + String(b) + " = m"),
        "Multiply the leading digits directly: " +
          tex(String(a) + " \\times " + String(b) + " = " + String(m)),
        "Keep the result as a single leading digit: " + tex("m = " + String(m))
      ],
      mistakePatterns: [
        {
          id: "added-mantissas",
          answer: String(a + b),
          diagnosis:
            "Added the leading digits instead of multiplying them to form the new leading digit."
        },
        {
          id: "off-by-one",
          answer: String(m + 1),
          diagnosis:
            "Gave a value one greater than the correct product of the leading digits."
        }
      ],
      carryForwardNote:
        "Carry forward the leading digit " +
        tex("m = " + String(m)) +
        " to combine with the power of ten in the next part."
    };

    const partB = {
      label: "b" as const,
      title: "Find the combined power of ten",
      prompt:
        "Add the exponents " +
        tex(String(p) + " + " + String(q)) +
        " from the two factors to find the combined exponent " +
        tex("E") +
        " for the product in scientific notation. Give " +
        tex("E") +
        " as an integer.",
      answer: String(E),
      acceptableAnswers: [String(E)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Add the exponents " +
        tex(String(p) + " + " + String(q)) +
        " because multiplying powers of ten adds exponents.",
      steps: [
        "When powers of the same base are multiplied, add their exponents: " +
          tex(
            "10^{" +
              String(p) +
              "} \\times 10^{" +
              String(q) +
              "} = 10^{" +
              String(p) +
              "+" +
              String(q) +
              "}"
          ),
        "Add the exponents: " +
          tex(String(p) + " + " + String(q) + " = " + String(E)),
        "Attach the new exponent to the leading digit from the previous part: " +
          tex(String(m) + " \\times 10^{" + String(E) + "}")
      ],
      mistakePatterns: [
        {
          id: "multiplied-exponents",
          answer: String(p * q),
          diagnosis:
            "Multiplied the exponents instead of adding them when combining powers of ten."
        },
        {
          id: "used-exponent-difference",
          answer: String(Math.abs(p - q)),
          diagnosis: "Used the difference of the exponents instead of their sum."
        }
      ],
      carryForwardNote:
        "Carry forward the product " +
        tex(String(m) + " \\times 10^{" + String(E) + "}") +
        " and divide it by the given power of ten in the next part."
    };

    const partC = {
      label: "c" as const,
      title: "Divide by the baseline scale",
      prompt:
        "Divide the product " +
        tex(String(m) + " \\times 10^{" + String(E) + "}") +
        " by " +
        tex("10^{" + String(r) + "}") +
        " and find the final exponent " +
        tex("F") +
        " in " +
        tex(String(m) + " \\times 10^{F}") +
        ". Give " +
        tex("F") +
        " as an integer.",
      answer: String(F),
      acceptableAnswers: [String(F)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Subtract the exponent of the divisor, " +
        tex(String(r)) +
        ", from the combined exponent, " +
        tex(String(E)) +
        ", because division of powers of ten subtracts exponents.",
      steps: [
        "Dividing powers of the same base subtracts their exponents: " +
          tex(
            "10^{" +
              String(E) +
              "} \\div 10^{" +
              String(r) +
              "} = 10^{" +
              String(E) +
              "-" +
              String(r) +
              "}"
          ),
        "Subtract the divisor exponent: " +
          tex(String(E) + " - " + String(r) + " = " + String(F)),
        "Keep the leading digit unchanged and attach the final exponent: " +
          tex(String(m) + " \\times 10^{" + String(F) + "}")
      ],
      mistakePatterns: [
        {
          id: "added-divisor-exponent",
          answer: String(E + r),
          diagnosis:
            "Added the divisor exponent instead of subtracting it when dividing powers of ten."
        },
        {
          id: "used-divisor-exponent-alone",
          answer: String(r),
          diagnosis:
            "Used the divisor exponent alone instead of subtracting it from the combined exponent."
        }
      ],
      carryForwardNote:
        "The final value in scientific notation is " +
        tex(String(m) + " \\times 10^{" + String(F) + "}") +
        ", with leading digit " +
        tex(String(m)) +
        " and exponent " +
        tex(String(F)) +
        "."
    };

    return {
      setup,
      parts: [partA, partB, partC]
    };
  };
}
