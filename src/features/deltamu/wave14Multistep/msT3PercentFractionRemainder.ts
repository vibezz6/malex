import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT3PercentFractionRemainderGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const p = tools.pick(rng, [15, 20, 25, 30, 40, 60, 75, 80]);
    const m = tools.randInt(rng, 3, 12);
    const N = m * 20;
    const part = (p * N) / 100;
    const rem = N - part;
    const fracStr = tools.formatFrac(p, 100);

    const setup =
      "A battery starts with " +
      tex(String(N)) +
      " watt-hours of stored energy, and " +
      tex(String(p) + "\\%") +
      " of that energy is used during the morning cycle.";

    const partA = {
      label: "a" as const,
      title: "Write the percent as a simplified fraction",
      prompt:
        "Write " +
        tex(String(p) + "\\%") +
        " as a simplified fraction in lowest terms.",
      answer: fracStr,
      acceptableAnswers: [fracStr],
      formatConstraint: "simplified-fraction" as const,
      hint:
        "Percent means per hundred, so start with " +
        tex(String(p) + "\\%=" + "\\frac{" + String(p) + "}{100}") +
        " and reduce by the greatest common factor.",
      steps: [
        "Start with the percent as a fraction out of one hundred: " +
          tex("\\frac{" + String(p) + "}{100}"),
        "Divide the numerator and denominator by their greatest common factor to reduce the fraction: " +
          tex("\\frac{" + String(p) + "}{100}"),
        "The simplified fraction in lowest terms is " + tex(fracStr),
      ],
      mistakePatterns: [
        {
          id: "divided-by-ten",
          answer: tools.formatFrac(p, 10),
          diagnosis:
            "Divided by ten instead of by one hundred when writing the percent as a fraction.",
        },
        {
          id: "remaining-percent",
          answer: tools.formatFrac(100 - p, 100),
          diagnosis:
            "Wrote the remaining percent instead of the given percent.",
        },
      ],
      carryForwardNote:
        "Keep the simplified fraction " +
        tex(fracStr) +
        " for the next part, where it will be used to find the amount of energy used.",
    };

    const partB = {
      label: "b" as const,
      title: "Find the energy used",
      prompt:
        "Using Part (a), find how much energy is used during the morning cycle. What is " +
        tex(String(p) + "\\%") +
        " of " +
        tex(String(N)) +
        " watt-hours?",
      answer: String(part),
      acceptableAnswers: [String(part)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Multiply the fraction from Part (a) by the total, or compute " +
        tex(String(p) + "\\%") +
        " of " +
        tex(String(N)) +
        " by multiplying first and then dividing by one hundred.",
      steps: [
        "Use the percent as a fraction out of one hundred: " +
          tex("\\frac{" + String(p) + "}{100}"),
        "Multiply by the total amount: " +
          tex("\\frac{" + String(p) + "}{100}\\times" + String(N)),
        "The amount used is " + tex(String(part)) + " watt-hours.",
      ],
      mistakePatterns: [
        {
          id: "subtracted-percent-number",
          answer: String(N - p),
          diagnosis:
            "Subtracted the percent number directly from the total instead of taking a percent of the total.",
        },
        {
          id: "forgot-division-by-hundred",
          answer: String(part * 10),
          diagnosis:
            "Forgot to divide by one hundred cleanly when finding the percent of the total.",
        },
      ],
      carryForwardNote:
        "Use the amount used, " +
        tex(String(part)) +
        " watt-hours, in the next part to find what remains.",
    };

    const partC = {
      label: "c" as const,
      title: "Find the remaining energy",
      prompt:
        "Subtract the amount used from Part (b) from the starting total of " +
        tex(String(N)) +
        " watt-hours. How much energy remains?",
      answer: String(rem),
      acceptableAnswers: [String(rem)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Start from the total and remove only the amount used: " +
        tex(String(N) + "-" + String(part)),
      steps: [
        "Start with the total amount: " + tex(String(N)),
        "Subtract the amount used from Part (b): " +
          tex(String(N) + "-" + String(part)),
        "The remaining amount is " + tex(String(rem)) + " watt-hours.",
      ],
      mistakePatterns: [
        {
          id: "reported-used-amount",
          answer: String(part),
          diagnosis:
            "Reported the amount used instead of the amount that remains.",
        },
        {
          id: "added-instead-of-subtracted",
          answer: String(N + part),
          diagnosis:
            "Added the amount used to the total instead of subtracting it.",
        },
      ],
      carryForwardNote:
        "The remaining energy is " +
        tex(String(rem)) +
        " watt-hours, which completes the percent, part, and remainder chain.",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
