import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string { return "$" + math.trim() + "$"; }

export function createMsT3DiscountTaxCheckoutGenerator(tools: CalcExpansionTools): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const pairs: Array<[number, number]> = [
      [20, 10],
      [25, 20],
      [30, 10],
      [40, 10],
      [10, 20],
      [20, 5],
      [40, 5],
    ];
    const selected = tools.pick(rng, pairs);
    const d = selected[0];
    const t = selected[1];
    const m = tools.randInt(rng, 2, 6);
    const P = m * 100;
    const D = m * d;
    const S = P - D;
    const taxAmount = (S * t) / 100;
    const F = S + taxAmount;
    const naiveCombined = P - (((d - t) * P) / 100);
    const taxSubtracted = S - (S * t) / 100;

    const setup =
      "A microscope has an original price of " + tex("P = " + P) + " dollars. It goes on sale for " + tex(d + "\\%") + " off, and then " + tex(t + "\\%") + " sales tax is applied to the sale price. Work through the discount, the sale price, and the final price in order.";

    const partA: MultistepTaskDraft["parts"][number] = {
      label: "a",
      title: "Find the dollar discount",
      prompt:
        "Find the dollar discount from the percent off. The original price is " + tex("P = " + P) + " dollars and the discount rate is " + tex(d + "\\%") + ". Compute " + tex("D = \\frac{" + d + "}{100} \\times P") + " and give the discount in dollars.",
      answer: String(D),
      acceptableAnswers: [String(D)],
      formatConstraint: "evaluated-integer",
      hint:
        "Turn the percent into a fraction over one hundred and multiply by the original price to find the amount removed: " + tex("D = \\frac{" + d + "}{100} \\times " + P) + ".",
      steps: [
        "Write the discount rate as a fraction over one hundred: " + tex(d + "\\% = \\frac{" + d + "}{100}"),
        "Multiply that fraction by the original price: " + tex("D = \\frac{" + d + "}{100} \\times " + P),
        "Evaluate the product to get the discount in dollars: " + tex("D = " + D),
      ],
      mistakePatterns: [
        {
          id: "sale-price-instead-of-discount",
          answer: String(S),
          diagnosis: "Gave the sale price after the discount instead of the dollar amount removed by the percent off.",
        },
        {
          id: "percent-rate-as-dollars",
          answer: String(d),
          diagnosis: "Treated the percent rate directly as a dollar amount instead of taking that fraction of the original price.",
        },
      ],
      carryForwardNote:
        "Carry this discount forward to Part b, where you subtract it from the original price " + tex("P = " + P) + " to get the sale price.",
    };

    const partB: MultistepTaskDraft["parts"][number] = {
      label: "b",
      title: "Find the sale price",
      prompt:
        "Use the discount from Part a to find the sale price. Start with the original price " + tex("P = " + P) + " and subtract the discount to compute " + tex("S = P - D") + " in dollars.",
      answer: String(S),
      acceptableAnswers: [String(S)],
      formatConstraint: "evaluated-integer",
      hint:
        "The sale price is what remains after the discount is removed, so subtract the discount found in Part a from the original price: " + tex("S = P - D") + ".",
      steps: [
        "Start with the original price: " + tex("P = " + P),
        "Subtract the discount from Part a: " + tex("S = P - D = " + P + " - " + D),
        "Evaluate the difference to get the sale price in dollars: " + tex("S = " + S),
      ],
      mistakePatterns: [
        {
          id: "added-discount-instead-of-subtracting",
          answer: String(P + D),
          diagnosis: "Added the discount to the original price instead of subtracting it to lower the price.",
        },
        {
          id: "percent-rate-subtracted-from-price",
          answer: String(P - d),
          diagnosis: "Subtracted the percent rate directly from the price instead of subtracting the dollar discount.",
        },
      ],
      carryForwardNote:
        "Carry this sale price forward to Part c, where sales tax is applied to " + tex("S") + " rather than to the original price.",
    };

    const partC: MultistepTaskDraft["parts"][number] = {
      label: "c",
      title: "Apply sales tax to the sale price",
      prompt:
        "Apply sales tax to the sale price from Part b. The tax rate is " + tex(t + "\\%") + ", so compute " + tex("F = S + \\frac{" + t + "}{100} \\times S") + " and give the final price in dollars.",
      answer: String(F),
      acceptableAnswers: [String(F)],
      formatConstraint: "evaluated-integer",
      hint:
        "Tax is charged on the sale price only, so find the tax amount on " + tex("S") + " and then add it to the sale price: " + tex("F = S + \\frac{" + t + "}{100} \\times S") + ".",
      steps: [
        "Convert the tax rate to a fraction over one hundred: " + tex(t + "\\% = \\frac{" + t + "}{100}"),
        "Multiply that fraction by the sale price to find the tax amount: " + tex("T = \\frac{" + t + "}{100} \\times " + S),
        "Add the tax amount to the sale price: " + tex("F = S + T = " + S + " + " + taxAmount),
        "Evaluate the sum to get the final price in dollars: " + tex("F = " + F),
      ],
      mistakePatterns: [
        {
          id: "combined-discount-and-tax-rates",
          answer: String(naiveCombined),
          diagnosis: "Combined the discount and tax rates into one net rate instead of applying tax only to the reduced sale price.",
        },
        {
          id: "subtracted-tax-instead-of-adding",
          answer: String(taxSubtracted),
          diagnosis: "Subtracted the sales tax from the sale price instead of adding tax to reach the final price.",
        },
      ],
      carryForwardNote:
        "This final price starts from the sale price in Part b and adds tax computed on that reduced amount: " + tex("F = S + \\frac{" + t + "}{100} \\times S") + ".",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
