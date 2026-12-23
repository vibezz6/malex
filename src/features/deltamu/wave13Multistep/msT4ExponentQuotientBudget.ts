import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string { return "$" + math.trim() + "$"; }

export function createMsT4ExponentQuotientBudgetGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const p = tools.randInt(rng, 2, 3);
    const q = tools.randInt(rng, 3, 4);
    let e = tools.randInt(rng, 2, 4);
    const b = tools.pick(rng, [2, 3]);
    const c = tools.randInt(rng, 3, 15);

    if (b === 2 && e === 2) {
      e = 3;
    }

    const N = p * q;
    const d = N - e;
    const powerValue = b ** e;
    const V = powerValue + c;

    const expressionMath =
      "((" + String(b) + "^{" + String(p) + "})^{" + String(q) + "})/" +
      String(b) + "^{" + String(d) + "}+" + String(c);
    const nestedMath =
      "(" + String(b) + "^{" + String(p) + "})^{" + String(q) + "}";
    const simplifiedNumeratorMath = String(b) + "^{" + String(N) + "}";
    const quotientMath =
      String(b) + "^{" + String(N) + "}/" + String(b) + "^{" + String(d) + "}";
    const reducedPowerMath = String(b) + "^{" + String(e) + "}";
    const finalExpressionMath =
      String(b) + "^{" + String(e) + "}+" + String(c);

    const setup =
      "Simplify and evaluate the expression " + tex(expressionMath) +
      " by handling the nested power first, then the quotient, then the final addition. Carry each reduced exponent forward to the next part.";

    const partA = {
      label: "a" as const,
      title: "Simplify the numerator exponent",
      prompt:
        "Rewrite the nested power " + tex(nestedMath) +
        " as a single power of " + tex(String(b)) +
        ". What is the exact exponent?",
      answer: String(N),
      acceptableAnswers: [String(N)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "For a power of a power, multiply the exponents together: " +
        tex(String(p) + "\\times" + String(q) + "=" + String(N)) + ".",
      steps: [
        "Identify the inner exponent " + tex(String(p)) +
          " and the outer exponent " + tex(String(q)) +
          " on base " + tex(String(b)) + ".",
        "Multiply the exponents using the power-of-a-power rule: " +
          tex(String(p) + "\\times" + String(q) + "=" + String(N)) + ".",
        "Rewrite the nested power as " + tex(simplifiedNumeratorMath) +
          " and keep the exponent " + tex(String(N)) + " for the quotient step."
      ],
      mistakePatterns: [
        {
          id: "added-nested-exponents",
          answer: String(p + q),
          diagnosis: "Added the nested exponents instead of multiplying them."
        },
        {
          id: "exponentiated-exponent",
          answer: String(p ** q),
          diagnosis: "Raised the inner exponent to the outer exponent instead of multiplying the exponents."
        }
      ],
      carryForwardNote:
        "Carry forward the exponent " + tex(String(N)) +
        ": the numerator is now " + tex(simplifiedNumeratorMath) +
        ", ready for the quotient step."
    };

    const partB = {
      label: "b" as const,
      title: "Apply the quotient rule",
      prompt:
        "Simplify the quotient " + tex(quotientMath) +
        " using the quotient rule. What is the reduced exponent?",
      answer: String(e),
      acceptableAnswers: [String(e)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "When dividing powers with the same base, subtract the exponents: " +
        tex(quotientMath + "=" + reducedPowerMath) + ".",
      steps: [
        "Confirm the quotient " + tex(quotientMath) +
          " uses the same base with exponents " + tex(String(N)) +
          " and " + tex(String(d)) + ".",
        "Subtract the exponents for division: " +
          tex(String(N) + "-" + String(d) + "=" + String(e)) + ".",
        "Rewrite the quotient as " + tex(reducedPowerMath) +
          " and keep the exponent " + tex(String(e)) + " for evaluation."
      ],
      mistakePatterns: [
        {
          id: "added-quotient-exponents",
          answer: String(N + d),
          diagnosis: "Added the exponents when dividing instead of subtracting them."
        },
        {
          id: "off-by-one-quotient",
          answer: String(e + 1),
          diagnosis: "Made an off-by-one error while subtracting the exponents for the quotient."
        }
      ],
      carryForwardNote:
        "Carry forward the reduced exponent " + tex(String(e)) +
        ": the quotient is now " + tex(reducedPowerMath) +
        ", ready for the final evaluation."
    };

    const partC = {
      label: "c" as const,
      title: "Evaluate the full value",
      prompt:
        "Using the reduced exponent " + tex(String(e)) +
        ", evaluate " + tex(finalExpressionMath) +
        ". What is the final value?",
      answer: String(V),
      acceptableAnswers: [String(V)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "First evaluate the power " + tex(reducedPowerMath) +
        ", then add the offset " + tex(String(c)) + ".",
      steps: [
        "Evaluate the reduced power: " +
          tex(reducedPowerMath + "=" + String(powerValue)) + ".",
        "Add the offset " + tex(String(c)) + " to the power value.",
        "Combine the results to obtain the final value " + tex(String(V)) + "."
      ],
      mistakePatterns: [
        {
          id: "multiplied-base-by-exponent",
          answer: String(b * e + c),
          diagnosis: "Multiplied the base by the exponent instead of raising the base to that power."
        },
        {
          id: "forgot-offset",
          answer: String(powerValue),
          diagnosis: "Forgot to add the final offset after evaluating the power."
        }
      ],
      carryForwardNote:
        "Final result: the full expression simplifies to " + tex(String(V)) +
        " after the nested power, the quotient, and the final addition."
    };

    return {
      setup,
      parts: [partA, partB, partC]
    };
  };
}
