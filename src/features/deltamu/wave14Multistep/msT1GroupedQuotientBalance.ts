import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT1GroupedQuotientBalanceGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const t = tools.randInt(rng, 2, 7);
    let u = tools.randInt(rng, 2, 8);
    if (t === u) {
      u = (u % 8) + 2;
    }
    const d = tools.randInt(rng, 2, 5);
    const q = tools.randInt(rng, 2, 4);
    const k = d * q;
    const S = t * 10 + u;
    const N = k * S;
    const Q = N / d;
    const r = tools.randInt(rng, 5, Math.min(25, Q - 5));
    const F = Q - r;

    const setup =
      "Combine " +
      tex(String(t)) +
      " tens and " +
      tex(String(u)) +
      " ones to form a base number, scale it by " +
      tex(String(k)) +
      ", split the total evenly into " +
      tex(String(d)) +
      " crates, and set aside " +
      tex(String(r)) +
      " units as a reserve. Use the result from each part in the next part.";

    const partA = {
      label: "a" as const,
      title: "Build the base number from place values",
      prompt:
        "Build the base number from place values by evaluating " +
        tex(String(t) + "\\times 10 + " + String(u)) +
        " and give the resulting integer.",
      answer: String(S),
      acceptableAnswers: [String(S)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Scale the tens digit by ten before adding the ones digit, as in " +
        tex(String(t) + "\\times 10 + " + String(u)) +
        ".",
      steps: [
        "First, find the tens contribution by computing " +
          tex(String(t) + "\\times 10 = " + String(t * 10)) +
          ".",
        "Next, add the ones contribution to obtain the base number " +
          tex("S = " + String(t * 10) + " + " + String(u) + " = " + String(S)) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "a-add-digits",
          answer: String(t + u),
          diagnosis: "Adds the digits together without scaling the tens digit.",
        },
        {
          id: "a-swap-digits",
          answer: String(u * 10 + t),
          diagnosis: "Swaps the tens and ones digits, reversing their place values.",
        },
      ],
      carryForwardNote:
        "Carry the base number " + tex(String(S)) + " forward to part b, where it will be scaled.",
    };

    const partB = {
      label: "b" as const,
      title: "Scale to the total inventory",
      prompt:
        "Scale the base number by evaluating " +
        tex(String(k) + "\\times " + String(S)) +
        " and give the total inventory.",
      answer: String(N),
      acceptableAnswers: [String(N)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Multiply the entire base number, not just part of it, as in " +
        tex(String(k) + "\\times " + String(S)) +
        ".",
      steps: [
        "Start with the base number carried forward as " + tex("S = " + String(S)) + ".",
        "Multiply the base number by the scale factor to obtain " +
          tex("N = " + String(k) + "\\times " + String(S) + " = " + String(N)) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "b-add-instead-of-multiply",
          answer: String(k + S),
          diagnosis: "Adds the scale factor to the base number instead of multiplying.",
        },
        {
          id: "b-forgot-ones-scaling",
          answer: String(k * t * 10 + u),
          diagnosis: "Scales the tens part but leaves the ones part unscaled.",
        },
      ],
      carryForwardNote:
        "Carry the total " +
        tex(String(N)) +
        " forward to part c, where it will be divided and then reduced by the reserve.",
    };

    const partC = {
      label: "c" as const,
      title: "Split evenly and subtract reserve",
      prompt:
        "Divide the total evenly and subtract the reserve by evaluating " +
        tex("\\frac{" + String(N) + "}{" + String(d) + "} - " + String(r)) +
        " and give the final remaining amount.",
      answer: String(F),
      acceptableAnswers: [String(F)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Divide before subtracting, as in " +
        tex("(" + String(N) + "\\div " + String(d) + ") - " + String(r)) +
        ".",
      steps: [
        "First, split the total evenly by computing " +
          tex("\\frac{" + String(N) + "}{" + String(d) + "} = " + String(Q)) +
          ".",
        "Next, subtract the reserve from that quotient to obtain " +
          tex("F = " + String(Q) + " - " + String(r) + " = " + String(F)) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "c-add-reserve",
          answer: String(Q + r),
          diagnosis: "Adds the reserve instead of subtracting it from the quotient.",
        },
        {
          id: "c-forgot-division",
          answer: String(N - r),
          diagnosis: "Subtracts the reserve from the total before dividing evenly.",
        },
      ],
      carryForwardNote:
        "Keep this final remaining amount " +
        tex(String(F)) +
        " as the completed result for the whole chain.",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
