import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT1PlaceValueSumShiftGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const h1 = tools.randInt(rng, 2, 7);
    const t1 = tools.randInt(rng, 1, 8);
    const o1 = tools.randInt(rng, 1, 9);
    const h2 = tools.randInt(rng, 1, 4);
    const t2 = tools.randInt(rng, 1, 7);
    const o2 = tools.randInt(rng, 1, 8);
    const k = tools.randInt(rng, 2, 9);

    const A = h1 * 100 + t1 * 10 + o1;
    const B = h2 * 100 + t2 * 10 + o2;
    const D = k * 10;
    const P = h1 * 100;
    const S = A + B;
    const F = S - D;

    const setup =
      "Consider the two three-digit numbers " +
      tex(String(A)) +
      " and " +
      tex(String(B)) +
      ", along with an adjustment of " +
      tex(String(D)) +
      ". Work through place value, addition, and then the adjustment in order.";

    const partA = {
      label: "a" as const,
      title: "Extract the hundreds place value",
      prompt:
        "Find the exact place value of the hundreds digit in " +
        tex(String(A)) +
        ". The hundreds digit is " +
        tex(String(h1)) +
        ", so compute " +
        tex("P") +
        " as " +
        tex(String(h1) + "\\times100") +
        ".",
      answer: String(P),
      acceptableAnswers: [String(P)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Look at the first digit of " +
        tex(String(A)) +
        ". That digit is worth " +
        tex(String(h1) + "\\times100") +
        ", not just its face value.",
      steps: [
        "Identify the hundreds digit in " +
          tex(String(A)) +
          " as " +
          tex(String(h1)) +
          ".",
        "Multiply the digit by " +
          tex("100") +
          " to find its place value: " +
          tex(String(h1) + "\\times100") +
          " = " +
          tex(String(P)) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "face-value-only",
          answer: String(h1),
          diagnosis:
            "Gave the face digit only and ignored its place value in the number.",
        },
        {
          id: "tens-place-instead-of-hundreds",
          answer: String(h1 * 10),
          diagnosis:
            "Used the tens place value instead of the hundreds place value.",
        },
      ],
      carryForwardNote:
        "Carry the hundreds place-value idea forward: Part (b) adds the full numbers " +
        tex(String(A)) +
        " and " +
        tex(String(B)) +
        " by columns.",
    };

    const partB = {
      label: "b" as const,
      title: "Add the two numbers",
      prompt:
        "Add the two numbers " +
        tex(String(A)) +
        " and " +
        tex(String(B)) +
        " to compute their exact sum " +
        tex("S") +
        ", where " +
        tex("S=A+B") +
        ".",
      answer: String(S),
      acceptableAnswers: [String(S)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Add column by column from right to left for " +
        tex("A+B") +
        ", keeping track of any carry into the next column.",
      steps: [
        "Write the addition as " +
          tex(String(A) + "+" + String(B)) +
          " and align by place value.",
        "Add each column from ones to hundreds, carrying when a column total reaches ten or more.",
        "The exact sum is " +
          tex(String(A) + "+" + String(B)) +
          " = " +
          tex(String(S)) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "subtracted-instead-of-adding",
          answer: String(Math.abs(A - B)),
          diagnosis:
            "Subtracted the numbers instead of adding them together.",
        },
        {
          id: "missed-tens-carry",
          answer: String(S - 10),
          diagnosis: "Missed a carry when combining the tens column.",
        },
      ],
      carryForwardNote:
        "Carry your sum " +
        tex(String(S)) +
        " into Part (c), where you will subtract the adjustment " +
        tex(String(D)) +
        " from it.",
    };

    const partC = {
      label: "c" as const,
      title: "Apply the adjustment",
      prompt:
        "Using your sum " +
        tex("S") +
        " from Part (b), compute the adjusted result " +
        tex("F") +
        " by subtracting the adjustment " +
        tex(String(D)) +
        " from " +
        tex("S") +
        ", where " +
        tex("F=S-D") +
        ".",
      answer: String(F),
      acceptableAnswers: [String(F)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Subtract the full tens adjustment from your Part (b) sum using " +
        tex("S-D") +
        ", where the adjustment is " +
        tex(String(D)) +
        ".",
      steps: [
        "Start with the sum from Part (b): " +
          tex("S") +
          " = " +
          tex(String(S)) +
          ".",
        "Subtract the adjustment using " +
          tex(String(S) + "-" + String(D)) +
          " = " +
          tex(String(F)) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "added-offset-instead-of-subtracting",
          answer: String(S + D),
          diagnosis:
            "Added the offset instead of subtracting it from the sum.",
        },
        {
          id: "subtracted-digit-instead-of-tens-value",
          answer: String(S - k),
          diagnosis:
            "Subtracted only the digit of the offset and not its full tens value.",
        },
      ],
      carryForwardNote:
        "This adjusted result " +
        tex(String(F)) +
        " completes the chain, built from the place value in Part (a) and the sum " +
        tex(String(S)) +
        " from Part (b).",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
