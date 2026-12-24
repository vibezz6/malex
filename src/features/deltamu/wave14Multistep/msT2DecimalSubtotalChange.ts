import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function fmtDec(cents: number): string {
  return (cents / 100)
    .toFixed(2)
    .replace(/\.00$/, "")
    .replace(/(\.\d)0$/, "$1");
}

export function createMsT2DecimalSubtotalChangeGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const unitCents = tools.pick(rng, [125, 175, 225, 275, 325, 375, 425]);
    const qty = tools.pick(rng, [3, 5, 7]);
    const feeCents = tools.pick(rng, [150, 250, 350]);
    const subCents = unitCents * qty;
    const totCents = subCents + feeCents;
    const billDollars = Math.ceil(totCents / 1000) * 10 + 10;
    const billCents = billDollars * 100;
    const chgCents = billCents - totCents;

    const subAnswer = fmtDec(subCents);
    const totAnswer = fmtDec(totCents);
    const chgAnswer = fmtDec(chgCents);

    const addedMistakeCents = unitCents + qty * 100;
    const mistakeACents =
      addedMistakeCents === subCents
        ? unitCents + qty * 10
        : addedMistakeCents;

    const setup =
      "A notebook costs " +
      tex(fmtDec(unitCents)) +
      " dollars each. You buy " +
      tex(String(qty)) +
      " notebooks, pay a shipping fee of " +
      tex(fmtDec(feeCents)) +
      " dollars, and pay with " +
      tex(String(billDollars)) +
      " dollars in cash.";

    const partA = {
      label: "a" as const,
      title: "Compute the item subtotal",
      prompt:
        "Multiply " +
        tex(String(qty)) +
        " notebooks at " +
        tex(fmtDec(unitCents)) +
        " dollars each to find the exact item subtotal.",
      answer: subAnswer,
      acceptableAnswers: [subAnswer],
      formatConstraint: "evaluated-decimal" as const,
      hint:
        "Multiply the price by the count and keep two decimal places. " +
        tex(String(qty) + " \\times " + fmtDec(unitCents) + " = \\text{subtotal}"),
      steps: [
        "Write the unit price and the quantity. " +
          tex(fmtDec(unitCents) + " \\times " + String(qty)),
        "Multiply the numbers while tracking the decimal places. " +
          tex(String(qty) + " \\times " + fmtDec(unitCents)),
        "Place the decimal point to express the product in dollars. " +
          tex("sub = " + fmtDec(subCents)),
      ],
      mistakePatterns: [
        {
          id: "added-quantity-instead-of-multiplying",
          answer: fmtDec(mistakeACents),
          diagnosis:
            "Added the quantity to the unit price instead of multiplying the unit price by the quantity.",
        },
        {
          id: "misplaced-decimal-point",
          answer: fmtDec(subCents * 10),
          diagnosis:
            "Moved the decimal point one place too far when writing the product.",
        },
      ],
      carryForwardNote:
        "Use this subtotal in the next part. " +
        tex("sub = " + fmtDec(subCents)) +
        " and add the shipping fee.",
    };

    const partB = {
      label: "b" as const,
      title: "Add the flat shipping fee",
      prompt:
        "Add the flat shipping fee " +
        tex(fmtDec(feeCents)) +
        " dollars to your Part a subtotal " +
        tex(fmtDec(subCents)) +
        " to find the total cost.",
      answer: totAnswer,
      acceptableAnswers: [totAnswer],
      formatConstraint: "evaluated-decimal" as const,
      hint:
        "Keep the decimal places aligned when adding. " +
        tex(fmtDec(subCents) + " + " + fmtDec(feeCents) + " = \\text{total}"),
      steps: [
        "Start with the subtotal from Part a. " + tex("sub = " + fmtDec(subCents)),
        "Add the flat shipping fee once. " +
          tex(fmtDec(subCents) + " + " + fmtDec(feeCents)),
        "Write the total with the same decimal precision. " +
          tex("tot = " + fmtDec(totCents)),
      ],
      mistakePatterns: [
        {
          id: "subtracted-fee-instead-of-adding",
          answer: fmtDec(subCents - feeCents),
          diagnosis:
            "Subtracted the shipping fee instead of adding it to the subtotal.",
        },
        {
          id: "multiplied-fee-by-quantity",
          answer: fmtDec(subCents + feeCents * qty),
          diagnosis:
            "Multiplied the flat shipping fee by the quantity instead of adding it once.",
        },
      ],
      carryForwardNote:
        "Use this total in the next part. " +
        tex("tot = " + fmtDec(totCents)) +
        " and subtract it from the cash paid.",
    };

    const partC = {
      label: "c" as const,
      title: "Find the exact change",
      prompt:
        "Subtract your Part b total " +
        tex(fmtDec(totCents)) +
        " dollars from the cash paid " +
        tex(String(billDollars)) +
        " dollars to find the exact change.",
      answer: chgAnswer,
      acceptableAnswers: [chgAnswer],
      formatConstraint: "evaluated-decimal" as const,
      hint:
        "Subtract the total cost from the bill amount and keep the decimal places. " +
        tex(String(billDollars) + " - " + fmtDec(totCents) + " = \\text{change}"),
      steps: [
        "Start with the cash paid. " + tex(String(billDollars)),
        "Subtract the total cost from the cash paid. " +
          tex(String(billDollars) + " - " + fmtDec(totCents)),
        "Write the change with the same decimal precision. " +
          tex("chg = " + fmtDec(chgCents)),
      ],
      mistakePatterns: [
        {
          id: "forgot-shipping-fee",
          answer: fmtDec(billCents - subCents),
          diagnosis:
            "Forgot to include the shipping fee when finding the total before subtracting.",
        },
        {
          id: "added-instead-of-subtracting",
          answer: fmtDec(billCents + totCents),
          diagnosis:
            "Added the total cost to the cash paid instead of subtracting the total cost.",
        },
      ],
      carryForwardNote:
        "This change completes the purchase. " +
        tex("chg = " + fmtDec(chgCents)) +
        " is the exact amount to receive.",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
