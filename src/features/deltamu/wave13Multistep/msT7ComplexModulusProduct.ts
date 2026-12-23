import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT7ComplexModulusProductGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const triples: Array<[number, number, number]> = [
      [3, 4, 5],
      [5, 12, 13],
      [12, 5, 13],
      [6, 8, 10],
      [8, 6, 10],
      [8, 15, 17],
      [9, 12, 15],
    ];

    const chosen = tools.pick(rng, triples);
    const a = chosen[0];
    const b = chosen[1];
    const r = chosen[2];

    const prod = r * r;
    const reSq = a * a - b * b;
    const sum = a + b;
    const imagCoeff = 2 * a * b;

    const setup =
      "Let the complex number be " +
      tex("z=" + a + "+" + b + "i") +
      " and its complex conjugate be " +
      tex("\\bar{z}=" + a + "-" + b + "i") +
      ". The modulus is the positive square root of the product of the number and its conjugate, and the components form a Pythagorean triple with hypotenuse " +
      tex("r=" + r) +
      ".";

    const partA = {
      label: "a" as const,
      title: "Compute the conjugate product",
      prompt:
        "Multiply " +
        tex("z\\cdot\\bar{z}") +
        " and enter the resulting integer. Use " +
        tex("z=" + a + "+" + b + "i") +
        " and " +
        tex("\\bar{z}=" + a + "-" + b + "i") +
        ", recalling " +
        tex("i^2=-1") +
        ".",
      hint:
        "Multiply term by term and use " +
        tex("i^2=-1") +
        ". The imaginary terms cancel, leaving " +
        tex(a + "^2+" + b + "^2") +
        ", which equals " +
        tex(r + "^2") +
        ".",
      steps: [
        "Write the conjugate pair as " +
          tex("z=" + a + "+" + b + "i") +
          " and " +
          tex("\\bar{z}=" + a + "-" + b + "i") +
          ".",
        "Multiply and use " +
          tex("i^2=-1") +
          ": " +
          tex("z\\cdot\\bar{z}=" + a + "^2+" + b + "^2") +
          ".",
        "Add the squares to get " +
          tex(String(prod)) +
          ", which matches " +
          tex(r + "^2") +
          ".",
      ],
      answer: String(prod),
      acceptableAnswers: [String(prod)],
      formatConstraint: "evaluated-integer" as const,
      mistakePatterns: [
        {
          id: "conjugate-product-sign-error",
          answer: String(reSq),
          diagnosis:
            "Treated the square of i as positive instead of negative, so the sign of the second square flipped.",
        },
        {
          id: "conjugate-product-add-components",
          answer: String(sum),
          diagnosis:
            "Added the real and imaginary components instead of multiplying the conjugate pair.",
        },
      ],
      carryForwardNote:
        "Carry forward the conjugate product " +
        tex(String(prod)) +
        " from " +
        tex("z\\cdot\\bar{z}") +
        " into Part b for the modulus.",
    };

    const partB = {
      label: "b" as const,
      title: "Recover the modulus",
      prompt:
        "Using the product from Part a, find the exact modulus " +
        tex("|z|") +
        " for " +
        tex("z=" + a + "+" + b + "i") +
        ". Enter the positive integer value of " +
        tex("\\sqrt{z\\cdot\\bar{z}}") +
        ".",
      hint:
        "The modulus is the square root of the conjugate product, so take the positive square root of " +
        tex("\\sqrt{" + prod + "}") +
        " to obtain " +
        tex(String(r)) +
        ".",
      steps: [
        "Start from the conjugate product found earlier, " +
          tex(String(prod)) +
          ".",
        "Apply the modulus definition " +
          tex("|z|=\\sqrt{z\\cdot\\bar{z}}") +
          " to that product.",
        "Take the positive square root of " +
          tex(String(prod)) +
          " to get " +
          tex(String(r)) +
          ".",
      ],
      answer: String(r),
      acceptableAnswers: [String(r)],
      formatConstraint: "evaluated-integer" as const,
      mistakePatterns: [
        {
          id: "modulus-add-components",
          answer: String(sum),
          diagnosis:
            "Added the components instead of taking the Euclidean distance from the origin.",
        },
        {
          id: "modulus-forgot-root",
          answer: String(prod),
          diagnosis:
            "Entered the conjugate product itself and forgot to take the square root for the modulus.",
        },
      ],
      carryForwardNote:
        "Carry forward the modulus " +
        tex(String(r)) +
        " and the original number " +
        tex("z=" + a + "+" + b + "i") +
        " into Part c for squaring.",
    };

    const partC = {
      label: "c" as const,
      title: "Find the real part of z squared",
      prompt:
        "Expand " +
        tex("z^2") +
        " for " +
        tex("z=" + a + "+" + b + "i") +
        " using " +
        tex("z^2=(a^2-b^2)+(2ab)i") +
        " and enter only the real part as an exact integer.",
      hint:
        "Expand with the binomial square and replace " +
        tex("i^2") +
        " by " +
        tex("-1") +
        ". Collect the constant part as " +
        tex(a + "^2-" + b + "^2") +
        ".",
      steps: [
        "Write the square as " +
          tex("z^2=(" + a + "+" + b + "i)^2") +
          ".",
        "Expand and use " +
          tex("i^2=-1") +
          " to get " +
          tex(a + "^2-" + b + "^2") +
          " plus an imaginary term.",
        "The real part is the constant term " +
          tex(String(reSq)) +
          ".",
      ],
      answer: String(reSq),
      acceptableAnswers: [String(reSq)],
      formatConstraint: "evaluated-integer" as const,
      mistakePatterns: [
        {
          id: "square-real-sign-error",
          answer: String(prod),
          diagnosis:
            "Missed the sign flip when the square of i becomes negative, so the second square kept the wrong sign.",
        },
        {
          id: "square-imaginary-coefficient",
          answer: String(imagCoeff),
          diagnosis:
            "Entered the coefficient of the imaginary term instead of isolating the real part.",
        },
      ],
      carryForwardNote:
        "Final check: the real part " +
        tex(String(reSq)) +
        " comes from " +
        tex(a + "^2-" + b + "^2") +
        " after expanding " +
        tex("z^2") +
        ".",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
