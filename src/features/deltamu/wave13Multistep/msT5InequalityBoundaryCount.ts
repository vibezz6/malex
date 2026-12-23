import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT5InequalityBoundaryCountGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const a = tools.randInt(rng, 2, 5);
    const U = tools.randInt(rng, 5, 12);
    const r = tools.randInt(rng, 3, 14);
    const c = a * U + r;
    const K = r - c;

    const partA = {
      label: "a" as const,
      title: "Isolate the variable term",
      prompt:
        "Subtract " +
        tex(String(c)) +
        " from both sides of " +
        tex(c + " - " + a + "x \\geq " + r) +
        " and find the exact integer value of " +
        tex("K") +
        " in " +
        tex("-" + a + "x \\geq K") +
        " where " +
        tex("K = r - c") +
        ".",
      answer: String(K),
      acceptableAnswers: [String(K)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Subtract the same constant from the left side and the right side, then simplify " +
        tex("r - c") +
        " using " +
        tex(String(r)) +
        " and " +
        tex(String(c)) +
        ". Keep the negative sign on the variable term.",
      steps: [
        "Start with " + tex(c + " - " + a + "x \\geq " + r) + ".",
        "Subtract " + tex(String(c)) + " from both sides to obtain " + tex("-" + a + "x \\geq r - " + c) + ".",
        "Compute " + tex("r - c = " + r + " - " + c + " = " + K) + " and keep the coefficient of " + tex("x") + " unchanged.",
      ],
      mistakePatterns: [
        {
          id: "added-c-instead-of-subtracting",
          answer: String(r + c),
          diagnosis: "Added the constant to the right side instead of subtracting it from both sides.",
        },
        {
          id: "dropped-negative-sign",
          answer: String(a * U),
          diagnosis: "Dropped the negative sign when simplifying the coefficient and the bound.",
        },
      ],
      carryForwardNote:
        "Part (a) gives " +
        tex("-" + a + "x \\geq " + K) +
        " with " +
        tex("K = " + K) +
        ", so Part (b) divides by " +
        tex("-" + a) +
        " and reverses the inequality.",
    };

    const partB = {
      label: "b" as const,
      title: "Find the upper bound for x",
      prompt:
        "Divide both sides of " +
        tex("-" + a + "x \\geq " + K) +
        " by " +
        tex("-" + a) +
        " and reverse the inequality sign. Find the greatest integer " +
        tex("U") +
        " that satisfies " +
        tex("x \\le U") +
        ".",
      answer: String(U),
      acceptableAnswers: [String(U)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Dividing by a negative number reverses the inequality. Divide " +
        tex(String(K)) +
        " by " +
        tex("-" + a) +
        " and keep the endpoint inclusive, because the original sign was inclusive.",
      steps: [
        "Start with " + tex("-" + a + "x \\geq " + K) + ".",
        "Divide both sides by " + tex("-" + a) + " and reverse the inequality to get " + tex("x \\le " + U) + ".",
        "The greatest integer satisfying " + tex("x \\le " + U) + " is " + tex(String(U)) + ", with the endpoint included.",
      ],
      mistakePatterns: [
        {
          id: "missed-sign-reversal",
          answer: String(-U),
          diagnosis: "Missed the sign reversal required when dividing by a negative value.",
        },
        {
          id: "treated-inclusive-as-strict",
          answer: String(U - 1),
          diagnosis: "Treated the inclusive endpoint as strict, so the greatest allowed value was lowered by one.",
        },
      ],
      carryForwardNote:
        "Part (b) gives the inclusive upper bound " +
        tex("x \\le " + U) +
        ", so Part (c) counts integer values of " +
        tex("x") +
        " from two up to " +
        tex(String(U)) +
        ".",
    };

    const partC = {
      label: "c" as const,
      title: "Count integer solutions from two up to U",
      prompt:
        "How many integers " +
        tex("x") +
        " satisfy " +
        tex("2 \\le x \\le " + U) +
        "? Count every integer from the lower endpoint through the upper bound, including both endpoints.",
      answer: String(U - 1),
      acceptableAnswers: [String(U - 1)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Count with upper bound minus lower endpoint plus one: " +
        tex("U - 2 + 1") +
        ". Substitute " +
        tex(String(U)) +
        " for " +
        tex("U") +
        " and simplify.",
      steps: [
        "Use the inclusive range " + tex("2 \\le x \\le " + U) + ".",
        "Count with upper bound minus lower endpoint plus one: " + tex("U - 2 + 1") + ".",
        "Substitute to get " + tex(U + " - 2 + 1 = " + (U - 1)) + " integers.",
      ],
      mistakePatterns: [
        {
          id: "forgot-inclusive-endpoint",
          answer: String(U - 2),
          diagnosis: "Forgot to add one for the inclusive endpoint when counting.",
        },
        {
          id: "counted-from-wrong-lower-endpoint",
          answer: String(U),
          diagnosis: "Counted starting from the wrong lower endpoint instead of the stated lower endpoint.",
        },
      ],
      carryForwardNote:
        "Part (c) uses the upper bound " +
        tex(String(U)) +
        " from Part (b) and the inclusive count " +
        tex("U - 1 = " + (U - 1)) +
        ", completing the chain.",
    };

    const parts: [typeof partA, typeof partB, typeof partC] = [partA, partB, partC];

    const draft = {
      setup:
        "Consider the linear inequality " +
        tex(c + " - " + a + "x \\geq " + r) +
        " where " +
        tex("x") +
        " is an integer and the inequality sign is inclusive. Solve the inequality in stages, carrying each verified result forward to the next part.",
      parts,
    };

    return draft;
  };
}
