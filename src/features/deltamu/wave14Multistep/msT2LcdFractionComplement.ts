import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function fracTex(numerator: number, denominator: number): string {
  return tex("\\frac{" + String(numerator) + "}{" + String(denominator) + "}");
}

function gcdNum(x: number, y: number): number {
  let a = Math.abs(x);
  let b = Math.abs(y);
  while (b !== 0) {
    const remainder = a % b;
    a = b;
    b = remainder;
  }
  return a === 0 ? 1 : a;
}

function lcmNum(x: number, y: number): number {
  return (x / gcdNum(x, y)) * y;
}

const TUPLES: [number, number, number, number][] = [
  [1, 4, 1, 6],
  [1, 3, 1, 4],
  [1, 4, 2, 5],
  [1, 6, 3, 8],
  [1, 3, 1, 5],
  [1, 4, 1, 3],
  [2, 5, 1, 4],
  [1, 6, 1, 4],
  [1, 5, 1, 2],
  [1, 8, 1, 3],
];

export function createMsT2LcdFractionComplementGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const [a, d1, b, d2] = tools.pick(rng, TUPLES);

    const L = lcmNum(d1, d2);
    const scaledA = a * (L / d1);
    const scaledB = b * (L / d2);
    const numSum = scaledA + scaledB;
    const remNum = L - numSum;

    const S = tools.formatFrac(numSum, L);
    const C = tools.formatFrac(remNum, L);

    const sGcd = gcdNum(numSum, L);
    const sNum = numSum / sGcd;
    const sDen = L / sGcd;

    const cGcd = gcdNum(remNum, L);
    const cNum = remNum / cGcd;
    const cDen = L / cGcd;

    const diffNum = Math.abs(scaledA - scaledB);
    let secondMistakeC = tools.formatFrac(diffNum, L);
    let secondDiagnosisC =
      "Subtracted the two parts from each other instead of subtracting their sum from one whole.";
    if (secondMistakeC === C || secondMistakeC === S) {
      secondMistakeC = tools.formatFrac(scaledA, L);
      secondDiagnosisC =
        "Reported only the morning fraction instead of the fraction that remains.";
    }

    const setup =
      "A builder uses " +
      fracTex(a, d1) +
      " of a tank in the morning and " +
      fracTex(b, d2) +
      " of the tank in the afternoon. The two fractions have different denominators, so a common denominator is needed before they can be added.";

    const partA = {
      label: "a" as const,
      title: "Find the least common denominator",
      prompt:
        "Find the least common denominator for " +
        fracTex(a, d1) +
        " and " +
        fracTex(b, d2) +
        ".",
      answer: String(L),
      acceptableAnswers: [String(L)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "List multiples of " +
        tex(String(d1)) +
        " and multiples of " +
        tex(String(d2)) +
        ", then choose the smallest multiple shared by both lists.",
      steps: [
        "List the multiples of " +
          tex(String(d1)) +
          " and the multiples of " +
          tex(String(d2)) +
          ".",
        "Look for the first multiple that appears in both lists, which is " +
          tex(String(L)) +
          ".",
        "The least common denominator is " + tex(String(L)) + ".",
      ],
      mistakePatterns: [
        {
          id: "added-denominators",
          answer: String(d1 + d2),
          diagnosis:
            "Added the denominators instead of finding a common multiple.",
        },
        {
          id: "larger-denominator",
          answer: String(Math.max(d1, d2)),
          diagnosis:
            "Chose the larger denominator without checking whether it is a multiple of the other denominator.",
        },
      ],
      carryForwardNote:
        "Use the common denominator " +
        tex(String(L)) +
        " in the next part to rewrite each fraction with the same denominator.",
    };

    const partB = {
      label: "b" as const,
      title: "Add the fractions in lowest terms",
      prompt:
        "Add " +
        fracTex(a, d1) +
        " and " +
        fracTex(b, d2) +
        " using the common denominator from part a, and write the sum in lowest terms.",
      answer: S,
      acceptableAnswers: [S],
      formatConstraint: "simplified-fraction" as const,
      hint:
        "Rewrite each fraction over " +
        tex(String(L)) +
        " by scaling its numerator, then add the numerators and simplify the result.",
      steps: [
        "Rewrite the first fraction as " +
          fracTex(scaledA, L) +
          " and the second fraction as " +
          fracTex(scaledB, L) +
          ".",
        "Add the numerators to get " + fracTex(numSum, L) + ".",
        "Simplify " + fracTex(numSum, L) + " to " + fracTex(sNum, sDen) + ".",
      ],
      mistakePatterns: [
        {
          id: "added-straight-across",
          answer: tools.formatFrac(a + b, d1 + d2),
          diagnosis:
            "Added numerators and denominators separately instead of rewriting over a common denominator.",
        },
        {
          id: "unscaled-numerators",
          answer: tools.formatFrac(a + b, L),
          diagnosis:
            "Used the common denominator but forgot to scale each numerator.",
        },
      ],
      carryForwardNote:
        "Carry the simplified sum " +
        fracTex(sNum, sDen) +
        " into the next part, where it will be subtracted from one whole tank.",
    };

    const partC = {
      label: "c" as const,
      title: "Find the remaining fraction of the tank",
      prompt:
        "The builder used " +
        fracTex(sNum, sDen) +
        " of the tank in total. Subtract this amount from one whole tank to find the remaining fraction of the tank in lowest terms.",
      answer: C,
      acceptableAnswers: [C],
      formatConstraint: "simplified-fraction" as const,
      hint:
        "Write one as " +
        fracTex(L, L) +
        ", subtract the numerator of the sum from " +
        tex(String(L)) +
        ", and simplify the difference.",
      steps: [
        "Write one whole as " + fracTex(L, L) + ".",
        "Subtract the sum numerator " +
          tex(String(numSum)) +
          " from " +
          tex(String(L)) +
          " to get " +
          fracTex(remNum, L) +
          ".",
        "Simplify " + fracTex(remNum, L) + " to " + fracTex(cNum, cDen) + ".",
      ],
      mistakePatterns: [
        {
          id: "reported-used-fraction",
          answer: S,
          diagnosis:
            "Reported the fraction used instead of the fraction that remains.",
        },
        {
          id: "subtracted-fractions",
          answer: secondMistakeC,
          diagnosis: secondDiagnosisC,
        },
      ],
      carryForwardNote:
        "The remaining fraction " +
        fracTex(cNum, cDen) +
        " completes the chain, since the used part and the remaining part together make one whole tank.",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
