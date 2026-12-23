import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string { return "$" + math.trim() + "$"; }

export function createMsT7ExpLogDoublingModelGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const pairs: [number, number][] = [
      [2, 3],
      [2, 4],
      [2, 5],
      [3, 2],
      [3, 3],
      [3, 4],
    ];
    const pair = tools.pick(rng, pairs);
    const b = pair[0];
    const t = pair[1];
    const A = tools.randInt(rng, 3, 9);
    const ratio = b ** t;
    const target = A * ratio;
    const nextVal = target * b;

    const setup =
      "A quantity grows according to " +
      tex("P(t)=A\\cdot b^t") +
      ", where " +
      tex("A=" + A) +
      " is the starting amount and " +
      tex("b=" + b) +
      " is the growth factor. At the unknown time " +
      tex("t") +
      ", the quantity reaches " +
      tex("P(t)=" + target) +
      ".";

    return {
      setup: setup,
      parts: [
        {
          label: "a",
          title: "Isolate the power term",
          prompt:
            "Divide both sides of " +
            tex(target + "=A\\cdot b^t") +
            " by " +
            tex("A=" + A) +
            " to isolate the power term. What exact integer value does " +
            tex("b^t") +
            " equal?",
          answer: String(ratio),
          acceptableAnswers: [String(ratio)],
          formatConstraint: "evaluated-integer",
          hint:
            "Divide both sides by the starting amount " +
            tex("A=" + A) +
            " so that the power term stands alone on one side.",
          steps: [
            "Begin with " + tex(target + "=A\\cdot" + b + "^{" + t + "}") + ".",
            "Divide both sides by " +
              tex("" + A) +
              " to isolate the power term: " +
              tex(b + "^{" + t + "}=" + ratio) +
              ".",
            "The exact integer value of " +
              tex("b^t") +
              " is " +
              tex("" + ratio) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "subtract-initial-amount",
              answer: String(target - A),
              diagnosis:
                "Subtracted the starting amount instead of dividing both sides by the starting amount.",
            },
            {
              id: "multiply-by-initial-amount",
              answer: String(target * A),
              diagnosis:
                "Multiplied by the starting amount instead of dividing both sides by the starting amount.",
            },
          ],
          carryForwardNote:
            "Carry forward " +
            tex("b^t=" + ratio) +
            " with base " +
            tex("b=" + b) +
            " into the next part for inversion.",
        },
        {
          label: "b",
          title: "Invert with a logarithm",
          prompt:
            "Solve " +
            tex(b + "^{" + t + "}=" + ratio) +
            " using " +
            tex("t=\\log_{" + b + "}(" + ratio + ")") +
            ". What exact integer value does " +
            tex("t") +
            " have?",
          answer: String(t),
          acceptableAnswers: [String(t)],
          formatConstraint: "evaluated-integer",
          hint:
            "Take the logarithm with base " +
            tex("b=" + b) +
            " to undo the exponent, using " +
            tex("t=\\log_{" + b + "}(" + ratio + ")") +
            ".",
          steps: [
            "Begin with " + tex(b + "^{" + t + "}=" + ratio) + ".",
            "Apply the logarithm with base " +
              tex("" + b) +
              ": " +
              tex("t=\\log_{" + b + "}(" + ratio + ")") +
              ".",
            "Since " +
              tex(b + "^{" + t + "}=" + ratio) +
              ", the exponent is " +
              tex("t=" + t) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "divide-by-base",
              answer: String(ratio / b),
              diagnosis:
                "Divided by the base instead of using a logarithm to undo the exponent.",
            },
            {
              id: "off-by-one-exponent",
              answer: String(t + 1),
              diagnosis:
                "Added one to the exponent instead of reading the exponent directly from the logarithm.",
            },
          ],
          carryForwardNote:
            "Carry forward " +
            tex("t=" + t) +
            " and " +
            tex("P(t)=" + target) +
            " into the next part for the forecast.",
        },
        {
          label: "c",
          title: "Forecast one step ahead",
          prompt:
            "Advance one step beyond time " +
            tex("t=" + t) +
            " from " +
            tex("P(t)=" + target) +
            ". With growth factor " +
            tex("b=" + b) +
            ", what exact integer value does " +
            tex("P(t+1)") +
            " equal?",
          answer: String(nextVal),
          acceptableAnswers: [String(nextVal)],
          formatConstraint: "evaluated-integer",
          hint:
            "Multiply the current value " +
            tex("P(t)=" + target) +
            " by the growth factor " +
            tex("b=" + b) +
            " for one more step.",
          steps: [
            "Begin with " +
              tex("P(t)=" + target) +
              " at time " +
              tex("t=" + t) +
              ".",
            "Multiply by the growth factor " +
              tex("b=" + b) +
              ": " +
              tex("P(t+1)=" + target + "\\cdot" + b) +
              ".",
            "The forecasted value is " + tex("P(t+1)=" + nextVal) + ".",
          ],
          mistakePatterns: [
            {
              id: "add-growth-factor",
              answer: String(target + b),
              diagnosis:
                "Added the growth factor instead of multiplying by the growth factor.",
            },
            {
              id: "add-initial-amount",
              answer: String(target + A),
              diagnosis:
                "Added the starting amount instead of scaling the current value by the base.",
            },
          ],
          carryForwardNote:
            "Final forecast: " +
            tex("P(t+1)=" + nextVal) +
            " follows from " +
            tex("b^t=" + ratio) +
            " and " +
            tex("t=" + t) +
            ".",
        },
      ],
    };
  };
}
