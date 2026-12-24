import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function gcdValue(x: number, y: number): number {
  let currentY = y;
  let remainder = x % y;
  while (remainder !== 0) {
    const next = currentY % remainder;
    currentY = remainder;
    remainder = next;
  }
  return currentY;
}

function fracMath(numerator: number, denominator: number): string {
  return "\\frac{" + numerator.toString() + "}{" + denominator.toString() + "}";
}

export function createMsT2FractionScaleDivideGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const tuples: Array<[number, number, number, number, number]> = [
      [2, 3, 3, 5, 2],
      [3, 4, 2, 5, 3],
      [2, 5, 5, 6, 2],
      [3, 5, 5, 8, 2],
      [4, 5, 3, 8, 2],
      [3, 4, 4, 7, 2],
      [2, 7, 7, 8, 3],
      [5, 6, 3, 10, 3],
    ];

    const picked = tools.pick(rng, tuples);
    const a = picked[0];
    const b = picked[1];
    const c = picked[2];
    const d = picked[3];
    const k = picked[4];

    let m = tools.pick(rng, [2, 5]);

    const P = tools.formatFrac(a * c, b * d);
    const Q = tools.formatFrac(a * c * k, b * d);

    const gcdP = gcdValue(a * c, b * d);
    const pNum = (a * c) / gcdP;
    const pDen = (b * d) / gcdP;

    const rawQNum = a * c * k;
    const rawQDen = b * d;
    const gcdQ = gcdValue(rawQNum, rawQDen);
    const qNum = rawQNum / gcdQ;
    const qDen = rawQDen / gcdQ;

    if (qNum + m === qNum * m) {
      m = 5;
    }

    const totalUnits = m * qDen;
    const N = qNum * m;

    const setup =
      "A recipe uses " +
      tex(fracMath(a, b)) +
      " of a mixture, of which " +
      tex(fracMath(c, d)) +
      " is active concentrate. The concentrate is measured in " +
      tex(fracMath(1, k)) +
      "-liter scoops and then scaled across " +
      tex(String(totalUnits)) +
      " batches. Work through each part in order and carry each result forward.";

    const partA: MultistepTaskDraft["parts"][number] = {
      label: "a",
      title: "Multiply the fractions",
      prompt:
        "Multiply " +
        tex(fracMath(a, b)) +
        " by " +
        tex(fracMath(c, d)) +
        " to find the fraction of the mixture that is active concentrate. Give your answer in lowest terms.",
      answer: P,
      acceptableAnswers: [P],
      formatConstraint: "simplified-fraction",
      hint:
        "Multiply the numerators together and multiply the denominators together, then reduce by the greatest common factor. Start with " +
        tex(fracMath(a, b) + "\\times" + fracMath(c, d)) +
        ".",
      steps: [
        "Write the product as " +
          tex(fracMath(a, b) + "\\times" + fracMath(c, d)) +
          ".",
        "Multiply across to get numerator " +
          tex(String(a * c)) +
          " and denominator " +
          tex(String(b * d)) +
          ", giving " +
          tex(fracMath(a * c, b * d)) +
          ".",
        "Reduce " +
          tex(fracMath(a * c, b * d)) +
          " by dividing by " +
          tex(String(gcdP)) +
          " to get " +
          tex(fracMath(pNum, pDen)) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "add-numerators-denominators",
          answer: tools.formatFrac(a + c, b + d),
          diagnosis:
            "Added the numerators and added the denominators instead of multiplying across.",
        },
        {
          id: "invert-second-fraction",
          answer: tools.formatFrac(a * d, b * c),
          diagnosis:
            "Turned the second fraction upside down as if dividing instead of multiplying.",
        },
      ],
      carryForwardNote:
        "Use your Part (a) result " +
        tex(fracMath(pNum, pDen)) +
        " as the starting value for the division in Part (b).",
    };

    const partB: MultistepTaskDraft["parts"][number] = {
      label: "b",
      title: "Divide by the unit fraction",
      prompt:
        "Divide your Part (a) result " +
        tex(fracMath(pNum, pDen)) +
        " by " +
        tex(fracMath(1, k)) +
        " to find the number of " +
        tex(fracMath(1, k)) +
        "-liter scoops. Give your answer in lowest terms.",
      answer: Q,
      acceptableAnswers: [Q],
      formatConstraint: "simplified-fraction",
      hint:
        "Dividing by a fraction means multiplying by its reciprocal. The reciprocal of " +
        tex(fracMath(1, k)) +
        " is " +
        tex(fracMath(k, 1)) +
        ", so multiply " +
        tex(fracMath(pNum, pDen)) +
        " by " +
        tex(fracMath(k, 1)) +
        ".",
      steps: [
        "Rewrite division as multiplication by the reciprocal: " +
          tex(
            fracMath(pNum, pDen) +
              "\\div" +
              fracMath(1, k) +
              "=" +
              fracMath(pNum, pDen) +
              "\\times" +
              fracMath(k, 1)
          ) +
          ".",
        "Multiply across to get " +
          tex(fracMath(pNum * k, pDen)) +
          ", which comes from the unreduced product " +
          tex(fracMath(rawQNum, rawQDen)) +
          " reduced by " +
          tex(String(gcdQ)) +
          ".",
        "Reduce to lowest terms to get " + tex(fracMath(qNum, qDen)) + ".",
      ],
      mistakePatterns: [
        {
          id: "multiply-by-unit-fraction",
          answer: tools.formatFrac(a * c, b * d * k),
          diagnosis:
            "Multiplied by the unit fraction instead of dividing by it and multiplying by its reciprocal.",
        },
        {
          id: "leave-fraction-unchanged",
          answer: P,
          diagnosis:
            "Left the fraction unchanged instead of dividing by the unit fraction.",
        },
      ],
      carryForwardNote:
        "Carry your Part (b) result " +
        tex(fracMath(qNum, qDen)) +
        " into Part (c), where you will scale it across " +
        tex(String(totalUnits)) +
        " batches.",
    };

    const partC: MultistepTaskDraft["parts"][number] = {
      label: "c",
      title: "Scale across full batches",
      prompt:
        "Multiply your Part (b) result " +
        tex(fracMath(qNum, qDen)) +
        " by " +
        tex(String(totalUnits)) +
        " batches to find the exact total. Give your answer as a whole number.",
      answer: String(N),
      acceptableAnswers: [String(N)],
      formatConstraint: "evaluated-integer",
      hint:
        "The denominator cancels because " +
        tex(String(totalUnits)) +
        " is a multiple of " +
        tex(String(qDen)) +
        ". Multiply the numerator by " +
        tex(String(m)) +
        ".",
      steps: [
        "Write the scaling as " +
          tex(fracMath(qNum, qDen) + "\\times" + String(totalUnits)) +
          ".",
        "Since " +
          tex(String(totalUnits)) +
          " equals " +
          tex(String(m)) +
          " times " +
          tex(String(qDen)) +
          ", the denominator cancels.",
        "The exact total is " +
          tex(String(qNum)) +
          " times " +
          tex(String(m)) +
          ", which is " +
          tex(String(N)) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "add-numerator-scale",
          answer: String(qNum + m),
          diagnosis:
            "Added the numerator and the scale factor instead of multiplying them.",
        },
        {
          id: "use-denominator-scale",
          answer: String(qDen * m),
          diagnosis:
            "Multiplied the denominator by the scale factor instead of the numerator.",
        },
      ],
      carryForwardNote:
        "Your final batch total " +
        tex(String(N)) +
        " comes from scaling " +
        tex(fracMath(qNum, qDen)) +
        " across " +
        tex(String(totalUnits)) +
        " batches, completing the chain.",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
