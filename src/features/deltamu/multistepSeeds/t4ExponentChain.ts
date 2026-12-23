import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createT4ExponentChainGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const pair = tools.pick(rng, [
      [1, 2],
      [2, 1],
      [1, 3],
      [3, 1],
      [2, 3],
    ] as const);
    const p = pair[0];
    const q = pair[1];
    const n = p + q;
    const k = n === 5 ? 2 : tools.pick(rng, [2, 3] as const);
    const c = tools.randInt(rng, 2, 5);
    let b = tools.randInt(rng, 2, 6);
    if (b === c) b = c === 6 ? 2 : c + 1;

    const powerTerm = c * k ** n;
    const linearTerm = b * k;
    const total = powerTerm + linearTerm;

    return {
      setup:
        "Consider the expression " +
        tex("A(x) = " + c + "(x^{" + p + "} \\cdot x^{" + q + "}) + " + b + "x") +
        ", evaluated at " +
        tex("x = " + k) +
        ".",
      parts: [
        {
          label: "a",
          title: "Combine the exponents",
          prompt:
            "Simplify the product " +
            tex("x^{" + p + "} \\cdot x^{" + q + "}") +
            " into a single power " +
            tex("x^n") +
            ". What is the exact integer exponent " +
            tex("n") +
            "?",
          answer: String(n),
          acceptableAnswers: [String(n), "n = " + n],
          formatConstraint: "evaluated-integer",
          hint: "When multiplying powers with the same base, add the exponents rather than multiplying them.",
          steps: [
            "Apply the product rule for exponents: " +
              tex("x^{" + p + "} \\cdot x^{" + q + "} = x^{" + p + " + " + q + "}") +
              ".",
            "Add the exponents: " + tex(p + " + " + q + " = " + n) + ".",
          ],
          mistakePatterns: [
            {
              id: "t4-exp-multiplied-exponents",
              answer: String(p * q),
              diagnosis:
                "Multiplying powers with the same base adds the exponents instead of multiplying them.",
            },
            {
              id: "t4-exp-subtracted-exponents",
              answer: String(Math.abs(p - q)),
              diagnosis:
                "Subtracting exponents applies to dividing powers, not multiplying powers with the same base.",
            },
          ],
          carryForwardNote:
            "Combined power " + tex("x^{" + n + "}") + " (exponent " + tex("n = " + n) + ")",
        },
        {
          label: "b",
          title: "Evaluate the power term",
          prompt:
            "Using your combined exponent from Part (a), evaluate " +
            tex(c + "x^{" + n + "}") +
            " at " +
            tex("x = " + k) +
            ".",
          answer: String(powerTerm),
          acceptableAnswers: [String(powerTerm)],
          formatConstraint: "evaluated-integer",
          hint: "Compute the power first using order of operations, then multiply by the leading coefficient.",
          steps: [
            "Substitute " + tex("x = " + k) + " into the power: " + tex(k + "^{" + n + "} = " + k ** n) + ".",
            "Multiply by the coefficient: " +
              tex(c + " \\cdot " + k ** n + " = " + powerTerm) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "t4-exp-multiplied-before-power",
              answer: String((c * k) ** n),
              diagnosis:
                "Raising the product to the exponent multiplies by the leading coefficient too early; evaluate the power before scaling.",
            },
            {
              id: "t4-exp-multiplied-base-by-exponent",
              answer: String(c * k * n),
              diagnosis:
                "Multiplying the base by the exponent treats repeated multiplication like ordinary multiplication; compute the full power first.",
            },
          ],
          carryForwardNote: "Power term " + tex(c + "(" + k + ")^{" + n + "} = " + powerTerm),
        },
        {
          label: "c",
          title: "Assemble the full expression",
          prompt:
            "Combine your Part (b) result with the remaining term " +
            tex(b + "x") +
            " at " +
            tex("x = " + k) +
            " to find " +
            tex("A(" + k + ")") +
            ".",
          answer: String(total),
          acceptableAnswers: [String(total)],
          formatConstraint: "evaluated-integer",
          hint: "Evaluate the linear term at the same input value before adding it to your Part (b) result.",
          steps: [
            "Evaluate the linear term: " + tex(b + " \\cdot " + k + " = " + linearTerm) + ".",
            "Add to your Part (b) power term: " +
              tex(powerTerm + " + " + linearTerm + " = " + total) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "t4-exp-forgot-substitute-linear",
              answer: String(powerTerm + b),
              diagnosis:
                "Adding the bare coefficient skips substituting the input value into the linear term.",
            },
            {
              id: "t4-exp-subtracted-linear",
              answer: String(powerTerm - linearTerm),
              diagnosis:
                "Check the operation sign between terms; the linear term is added to the power term.",
            },
          ],
          carryForwardNote: "Full value " + tex("A(" + k + ") = " + total),
        },
      ],
    };
  };
}
