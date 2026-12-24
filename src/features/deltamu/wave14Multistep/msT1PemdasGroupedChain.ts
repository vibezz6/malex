import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT1PemdasGroupedChainGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const a = tools.randInt(rng, 6, 18);
    const b = tools.randInt(rng, 2, 6);
    const c = tools.randInt(rng, 3, 9);
    let d = tools.randInt(rng, 2, 7);
    const e = tools.randInt(rng, 2, 9);

    if (c === d) {
      d = d + 1;
    }

    let groupedSum = c + d;
    while (groupedSum === c * d || groupedSum === Math.abs(c - d)) {
      d = d + 1;
      groupedSum = c + d;
    }

    const product = b * groupedSum;
    const finalValue = a + product - e;

    const setup =
      "Evaluate the expression " +
      tex(
        "E=" +
          String(a) +
          "+" +
          String(b) +
          "(" +
          String(c) +
          "+" +
          String(d) +
          ")-" +
          String(e)
      ) +
      " step by step using the order of operations. First evaluate inside the parentheses, then multiply, then combine the remaining terms from left to right.";

    const partA = {
      label: "a" as const,
      title: "Evaluate inside parentheses",
      prompt:
        "Evaluate the grouped sum inside the parentheses. Compute " +
        tex("G=" + String(c) + "+" + String(d)) +
        " and give the exact integer result.",
      answer: String(groupedSum),
      acceptableAnswers: [String(groupedSum)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Parentheses come first, so add the two values inside the grouping before any multiplication: " +
        tex(String(c) + "+" + String(d)),
      steps: [
        "Identify the grouped pair " +
          tex("(" + String(c) + "+" + String(d) + ")") +
          " in the original expression.",
        "Add the two grouped values: " +
          tex(String(c) + "+" + String(d) + "=" + String(groupedSum)) +
          ".",
        "Record this grouped total " +
          tex("G=" + String(groupedSum)) +
          " for use in the next part.",
      ],
      mistakePatterns: [
        {
          id: "multiplied-inside-parentheses",
          answer: String(c * d),
          diagnosis:
            "Multiplied the grouped values instead of adding them inside the parentheses.",
        },
        {
          id: "subtracted-inside-parentheses",
          answer: String(Math.abs(c - d)),
          diagnosis:
            "Subtracted the grouped values instead of adding them inside the parentheses.",
        },
      ],
      carryForwardNote:
        "Carry " +
        tex("G=" + String(groupedSum)) +
        " forward and multiply it by " +
        tex(String(b)) +
        " in the next part.",
    };

    const partB = {
      label: "b" as const,
      title: "Multiply the grouped factor",
      prompt:
        "Using the grouped total from the previous part, compute " +
        tex("P=" + String(b) + "*" + String(groupedSum)) +
        " and give the exact integer result.",
      answer: String(product),
      acceptableAnswers: [String(product)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Multiply the grouped total by the outside factor before combining with the other terms: " +
        tex(String(b) + "*" + String(groupedSum)),
      steps: [
        "Recall the grouped total " +
          tex("G=" + String(groupedSum)) +
          " from the previous part.",
        "Multiply by the outside factor: " +
          tex(String(b) + "*" + String(groupedSum) + "=" + String(product)) +
          ".",
        "Record this product " +
          tex("P=" + String(product)) +
          " for use in the next part.",
      ],
      mistakePatterns: [
        {
          id: "partial-distribution",
          answer: String(b * c + d),
          diagnosis:
            "Multiplied only the first grouped value and forgot the second grouped value.",
        },
        {
          id: "added-instead-of-multiplying",
          answer: String(b + groupedSum),
          diagnosis:
            "Added the outside factor to the grouped total instead of multiplying.",
        },
      ],
      carryForwardNote:
        "Carry " +
        tex("P=" + String(product)) +
        " forward and combine it with " +
        tex(String(a)) +
        " and " +
        tex(String(e)) +
        " in the next part.",
    };

    const partC = {
      label: "c" as const,
      title: "Assemble left to right",
      prompt:
        "Using the product from the previous part, compute " +
        tex("F=" + String(a) + "+" + String(product) + "-" + String(e)) +
        " and give the exact integer result.",
      answer: String(finalValue),
      acceptableAnswers: [String(finalValue)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Now combine the terms from left to right, adding the first term and then subtracting the final term: " +
        tex(String(a) + "+" + String(product) + "-" + String(e)),
      steps: [
        "Recall the product " +
          tex("P=" + String(product)) +
          " from the previous part.",
        "Add the first term: " +
          tex(String(a) + "+" + String(product) + "=" + String(a + product)) +
          ".",
        "Subtract the final term: " +
          tex(String(a + product) + "-" + String(e) + "=" + String(finalValue)) +
          ".",
      ],
      mistakePatterns: [
        {
          id: "added-before-multiplying",
          answer: String((a + b) * groupedSum - e),
          diagnosis:
            "Combined the first term with the outside factor before multiplying the grouped total.",
        },
        {
          id: "added-final-term",
          answer: String(a + product + e),
          diagnosis: "Added the final term instead of subtracting it at the end.",
        },
      ],
      carryForwardNote:
        "This completes the chain, giving the final value " +
        tex("F=" + String(finalValue)) +
        " for the original expression.",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
