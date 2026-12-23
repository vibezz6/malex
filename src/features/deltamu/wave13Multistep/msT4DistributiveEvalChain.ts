import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string { return "$" + math.trim() + "$"; }

export function createMsT4DistributiveEvalChainGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const a = tools.randInt(rng, 2, 5);
    let b = tools.randInt(rng, 2, 6);
    let c = tools.randInt(rng, 2, 5);
    const d = tools.randInt(rng, 2, 7);
    const x0 = tools.randInt(rng, 2, 6);

    if (a === 2 && b === 2) {
      b = 3;
    }
    if (a === 2 && c === 2) {
      c = 3;
    }

    const K = a * b + d;
    const C = a * c;
    const val = K * x0 + C;

    const expressionMath =
      String(a) + "(" + String(b) + "x+" + String(c) + ")+" + String(d) + "x";

    const setup =
      "Simplify the expression "
      + tex("E(x)=" + expressionMath)
      + " and evaluate it at "
      + tex("x=" + String(x0))
      + ".";

    return {
      setup,
      parts: [
        {
          label: "a",
          title: "Find the simplified x-coefficient",
          prompt:
            "Expand "
            + tex(expressionMath)
            + " by distributing, then combine like terms. The simplified form is "
            + tex("Kx+C")
            + ". What value is the coefficient "
            + tex("K")
            + " of "
            + tex("x")
            + "?",
          answer: String(K),
          acceptableAnswers: [String(K)],
          formatConstraint: "evaluated-integer",
          hint:
            "Distribute "
            + tex(String(a))
            + " to both terms inside the parentheses, then add the "
            + tex("x")
            + " coefficients "
            + tex(String(a * b))
            + " and "
            + tex(String(d))
            + ".",
          steps: [
            "Distribute "
              + tex(String(a))
              + " across the parentheses to get "
              + tex(String(a * b) + "x+" + String(a * c))
              + " plus "
              + tex(String(d) + "x")
              + ".",
            "Combine the "
              + tex("x")
              + " terms: "
              + tex(String(a * b) + "x+" + String(d) + "x=" + String(K) + "x")
              + ".",
            "So the simplified coefficient is "
              + tex("K=" + String(K))
              + ".",
          ],
          mistakePatterns: [
            {
              id: "forgot-distribute-variable",
              answer: String(b + d),
              diagnosis: "Distributed the outer factor only to the constant, leaving the inner variable coefficient unchanged.",
            },
            {
              id: "added-factors",
              answer: String(a + b + d),
              diagnosis: "Added the outer factor and the inner coefficient instead of multiplying them when distributing.",
            },
          ],
          carryForwardNote:
            "Carry forward the coefficient "
            + tex("K=" + String(K))
            + " to use when evaluating the simplified expression.",
        },
        {
          label: "b",
          title: "Find the constant term",
          prompt:
            "Using the expansion from part a, what is the constant term "
            + tex("C")
            + " in the simplified form "
            + tex("Kx+C")
            + "? Remember to distribute "
            + tex(String(a))
            + " to the constant inside the parentheses.",
          answer: String(C),
          acceptableAnswers: [String(C)],
          formatConstraint: "evaluated-integer",
          hint:
            "Distribute "
            + tex(String(a))
            + " to the constant "
            + tex(String(c))
            + " inside the parentheses by multiplying, not by adding.",
          steps: [
            "Distribute "
              + tex(String(a))
              + " to the constant inside the parentheses: "
              + tex(String(a) + "\\cdot" + String(c) + "=" + String(C))
              + ".",
            "The variable terms are handled separately, so the constant term stays as "
              + tex("C=" + String(C))
              + ".",
            "The constant term is "
              + tex(String(C))
              + ".",
          ],
          mistakePatterns: [
            {
              id: "forgot-distribute-constant",
              answer: String(c),
              diagnosis: "Left the constant inside the parentheses undistributed by the outer factor.",
            },
            {
              id: "added-instead-of-multiplying",
              answer: String(a + c),
              diagnosis: "Added the outer factor to the constant instead of multiplying the factor by the constant.",
            },
          ],
          carryForwardNote:
            "Carry forward both "
            + tex("K=" + String(K))
            + " and "
            + tex("C=" + String(C))
            + " to evaluate at "
            + tex("x=" + String(x0))
            + ".",
        },
        {
          label: "c",
          title: "Evaluate the simplified expression",
          prompt:
            "Now evaluate the simplified expression "
            + tex("Kx+C")
            + " at "
            + tex("x=" + String(x0))
            + " using "
            + tex("K=" + String(K))
            + " and "
            + tex("C=" + String(C))
            + ". What is "
            + tex("E(" + String(x0) + ")")
            + "?",
          answer: String(val),
          acceptableAnswers: [String(val)],
          formatConstraint: "evaluated-integer",
          hint:
            "Substitute "
            + tex("K=" + String(K))
            + ", "
            + tex("C=" + String(C))
            + ", and "
            + tex("x=" + String(x0))
            + " into "
            + tex("Kx+C")
            + ", then multiply before adding.",
          steps: [
            "Substitute "
              + tex("K=" + String(K))
              + ", "
              + tex("C=" + String(C))
              + ", and "
              + tex("x=" + String(x0))
              + " into "
              + tex("Kx+C")
              + ".",
            "Multiply first: "
              + tex(String(K) + "\\cdot" + String(x0) + "=" + String(K * x0))
              + ", then add "
              + tex(String(C))
              + ".",
            "The value is "
              + tex(String(K * x0) + "+" + String(C) + "=" + String(val))
              + ".",
          ],
          mistakePatterns: [
            {
              id: "used-undistributed-constant",
              answer: String(K * x0 + c),
              diagnosis: "Used the undistributed constant from inside the parentheses instead of the simplified constant term.",
            },
            {
              id: "multiplied-constant-by-x",
              answer: String((K + C) * x0),
              diagnosis: "Multiplied the constant term by the input value as well as the variable coefficient.",
            },
          ],
          carryForwardNote:
            "The final value "
            + tex("E(" + String(x0) + ")=" + String(val))
            + " completes the chain using "
            + tex("K=" + String(K))
            + " and "
            + tex("C=" + String(C))
            + ".",
        },
      ],
    };
  };
}
