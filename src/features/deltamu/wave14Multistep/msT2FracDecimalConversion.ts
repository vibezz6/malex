import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function fmtMilli(milli: number): string {
  const whole = Math.floor(milli / 1000);
  let fraction = String(milli % 1000).padStart(3, "0");
  while (fraction.endsWith("0")) {
    fraction = fraction.slice(0, -1);
  }
  if (fraction.length === 0) {
    return String(whole) + ".0";
  }
  return String(whole) + "." + fraction;
}

export function createMsT2FracDecimalConversionGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const tuples: Array<[number, number, string, number]> = [
      [1, 4, "0.25", 2],
      [3, 4, "0.75", 2],
      [1, 8, "0.125", 3],
      [3, 8, "0.375", 1],
      [5, 8, "0.625", 1],
      [7, 8, "0.875", 3],
      [2, 5, "0.4", 1],
      [3, 5, "0.6", 1],
      [4, 5, "0.8", 2],
      [3, 20, "0.15", 5],
    ];

    const tuple = tools.pick(rng, tuples);
    const a = tuple[0];
    const d = tuple[1];
    const decStr = tuple[2];
    const addNum = tuple[3];

    const scaleFactors: number[] = [3, 5, 7];
    const k = tools.pick(rng, scaleFactors);

    const fractionTex = (numerator: number, denominator: number): string =>
      tex("\\frac{" + String(numerator) + "}{" + String(denominator) + "}");

    const milli = (a * 1000) / d;
    const scaledMilli = milli * k;
    const scaledStr = fmtMilli(scaledMilli);
    const sumFrac = tools.formatFrac(a + addNum, d);

    const setup =
      "Begin with the fraction " +
      fractionTex(a, d) +
      ". Convert it to an exact decimal, scale that decimal by " +
      tex(String(k)) +
      ", and combine the original fraction with " +
      fractionTex(addNum, d) +
      " over the same denominator.";

    return {
      setup,
      parts: [
        {
          label: "a",
          title: "Convert the fraction to an exact decimal",
          prompt: "Convert " + fractionTex(a, d) + " to an exact decimal.",
          answer: decStr,
          acceptableAnswers: [decStr],
          formatConstraint: "evaluated-decimal",
          hint:
            "Divide the numerator by the denominator and keep dividing until the remainder reaches zero. Compute " +
            tex(String(a) + "\\div" + String(d)) +
            " exactly.",
          steps: [
            "Write the fraction as a division: " +
              tex(String(a) + "\\div" + String(d)) +
              ".",
            "Divide " +
              tex(String(a)) +
              " by " +
              tex(String(d)) +
              " to get " +
              tex(decStr) +
              ".",
            "Confirm the decimal equals " + fractionTex(a, d) + " before moving on.",
          ],
          mistakePatterns: [
            {
              id: "dot-numerator-denominator",
              answer: String(a) + "." + String(d),
              diagnosis:
                "Joined the numerator and denominator with a point instead of dividing to obtain the decimal.",
            },
            {
              id: "shifted-decimal-point",
              answer: fmtMilli(milli * 10),
              diagnosis:
                "Moved the decimal point one place too far, inflating the value by a factor of ten.",
            },
          ],
          carryForwardNote:
            "Carry the decimal " +
            tex(decStr) +
            " into Part (b) for scaling, and retain the fraction " +
            fractionTex(a, d) +
            " for Part (c).",
        },
        {
          label: "b",
          title: "Scale the decimal by " + String(k),
          prompt:
            "Multiply the Part (a) decimal " +
            tex(decStr) +
            " by " +
            tex(String(k)) +
            " and give the exact decimal product.",
          answer: scaledStr,
          acceptableAnswers: [scaledStr],
          formatConstraint: "evaluated-decimal",
          hint:
            "Multiply the decimal by the scale factor exactly, preserving place value. Compute " +
            tex(decStr + "\\times" + String(k)) +
            " without rounding.",
          steps: [
            "Start with the Part (a) decimal " + tex(decStr) + ".",
            "Multiply by " +
              tex(String(k)) +
              " to form " +
              tex(decStr + "\\times" + String(k)) +
              ".",
            "Evaluate the product as an exact decimal: " + tex(scaledStr) + ".",
          ],
          mistakePatterns: [
            {
              id: "added-scale-factor",
              answer: fmtMilli(milli + k * 1000),
              diagnosis:
                "Added the scale factor instead of multiplying the decimal by it.",
            },
            {
              id: "off-by-one-factor",
              answer: fmtMilli(milli * (k + 1)),
              diagnosis:
                "Used a factor one step too large when scaling the decimal.",
            },
          ],
          carryForwardNote:
            "Carry the scaled decimal " +
            tex(scaledStr) +
            " as the Part (b) result, then return to " +
            fractionTex(a, d) +
            " and " +
            fractionTex(addNum, d) +
            " for Part (c).",
        },
        {
          label: "c",
          title: "Add the companion fraction in lowest terms",
          prompt:
            "Add " +
            fractionTex(a, d) +
            " and " +
            fractionTex(addNum, d) +
            " and write the sum in lowest terms.",
          answer: sumFrac,
          acceptableAnswers: [sumFrac],
          formatConstraint: "simplified-fraction",
          hint:
            "The denominators are already equal, so add only the numerators and reduce " +
            fractionTex(a + addNum, d) +
            " to lowest terms.",
          steps: [
            "Add the numerators over the common denominator: " +
              tex(String(a) + "+" + String(addNum)) +
              " over " +
              tex(String(d)) +
              ".",
            "Form the unreduced sum " + fractionTex(a + addNum, d) + ".",
            "Reduce to lowest terms to obtain " + tex(sumFrac) + ".",
          ],
          mistakePatterns: [
            {
              id: "added-denominators",
              answer: tools.formatFrac(a + addNum, 2 * d),
              diagnosis:
                "Added the denominators along with the numerators instead of keeping the common denominator.",
            },
            {
              id: "multiplied-fractions",
              answer: tools.formatFrac(a * addNum, d * d),
              diagnosis:
                "Multiplied the numerators and denominators instead of adding fractions over a common denominator.",
            },
          ],
          carryForwardNote:
            "The reduced sum " +
            tex(sumFrac) +
            " completes the chain from the decimal conversion in Part (a), the scaling in Part (b), and the fraction addition in Part (c).",
        },
      ],
    };
  };
}
