import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string { return "$" + math.trim() + "$"; }

export function createMsT7ArithmeticSeriesTargetGenerator(tools: CalcExpansionTools): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const a1 = tools.randInt(rng, 2, 10);
    const d = tools.randInt(rng, 2, 6);
    const k = tools.randInt(rng, 4, 6);
    const n = tools.pick(rng, [8, 10, 12]);

    const ak = a1 + (k - 1) * d;
    const an = a1 + (n - 1) * d;
    const Sn = (n / 2) * (a1 + an);

    const setup =
      "An arithmetic sequence has first term " +
      tex("a_1 = " + a1) +
      " and term " +
      tex("a_{" + k + "} = " + ak) +
      ". The sequence continues with a constant common difference.";

    const partA = {
      label: "a" as const,
      title: "Find the common difference",
      prompt:
        "Find the common difference " +
        tex("d") +
        " of the sequence. Use the first term " +
        tex("a_1 = " + a1) +
        " and the term " +
        tex("a_{" + k + "} = " + ak) +
        ".",
      answer: String(d),
      acceptableAnswers: [String(d)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Divide the change between the terms by the number of intervals between them, then use " +
        tex("d = \\frac{a_k - a_1}{k - 1}") +
        ".",
      steps: [
        "Use the term formula " + tex("a_k = a_1 + (k - 1)d") + " for the given term.",
        "Substitute " + tex("a_1 = " + a1) + " and " + tex("a_{" + k + "} = " + ak) + " into the formula.",
        "Solve for " + tex("d") + " by dividing by " + tex(String(k - 1)) + ": " + tex("d = \\frac{" + ak + " - " + a1 + "}{" + (k - 1) + "} = " + d) + ".",
      ],
      mistakePatterns: [
        {
          id: "forgot-division",
          answer: String(ak - a1),
          diagnosis: "Forgot to divide the total change by the number of steps between the terms.",
        },
        {
          id: "off-by-one-step-count",
          answer: String(d + 1),
          diagnosis: "Used an off-by-one step count when counting the intervals.",
        },
      ],
      carryForwardNote:
        "Carry forward " +
        tex("d = " + d) +
        " and " +
        tex("a_1 = " + a1) +
        " to use when finding the later term.",
    };

    const partB = {
      label: "b" as const,
      title: "Find the n-th term",
      prompt:
        "Using your common difference " +
        tex("d = " + d) +
        ", find the term " +
        tex("a_{" + n + "}") +
        " when " +
        tex("a_1 = " + a1) +
        ".",
      answer: String(an),
      acceptableAnswers: [String(an)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Start with " +
        tex("a_n = a_1 + (n - 1)d") +
        " and count one less than " +
        tex("n = " + n) +
        " steps from the first term.",
      steps: [
        "Use the general term formula " + tex("a_n = a_1 + (n - 1)d") + ".",
        "Substitute " + tex("a_1 = " + a1) + ", " + tex("n = " + n) + ", and " + tex("d = " + d) + ".",
        "Compute " + tex("a_{" + n + "} = " + a1 + " + " + (n - 1) + " \\cdot " + d + " = " + an) + ".",
      ],
      mistakePatterns: [
        {
          id: "used-full-count",
          answer: String(a1 + n * d),
          diagnosis: "Used the full count instead of one fewer step from the first term.",
        },
        {
          id: "dropped-first-term",
          answer: String((n - 1) * d),
          diagnosis: "Forgot to add the first term to the step total.",
        },
      ],
      carryForwardNote:
        "Carry forward " +
        tex("a_{" + n + "} = " + an) +
        " together with " +
        tex("a_1 = " + a1) +
        " and " +
        tex("n = " + n) +
        " for the partial sum.",
    };

    const partC = {
      label: "c" as const,
      title: "Compute the partial sum S_n",
      prompt:
        "Using " +
        tex("a_1 = " + a1) +
        " and your term " +
        tex("a_{" + n + "} = " + an) +
        " from the previous part, compute the partial sum " +
        tex("S_{" + n + "}") +
        ".",
      answer: String(Sn),
      acceptableAnswers: [String(Sn)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Use the partial sum formula " +
        tex("S_n = \\frac{n(a_1 + a_n)}{2}") +
        " and average the first and last terms before multiplying by " +
        tex("n") +
        ".",
      steps: [
        "Use the partial sum formula " + tex("S_n = \\frac{n(a_1 + a_n)}{2}") + ".",
        "Substitute " + tex("n = " + n) + ", " + tex("a_1 = " + a1) + ", and " + tex("a_{" + n + "} = " + an) + ".",
        "Add the end terms and halve the product: " + tex("S_{" + n + "} = \\frac{" + n + "(" + a1 + " + " + an + ")}{2} = " + Sn) + ".",
      ],
      mistakePatterns: [
        {
          id: "forgot-halving",
          answer: String(n * (a1 + an)),
          diagnosis: "Forgot to divide by two after adding the first and last terms.",
        },
        {
          id: "multiplied-last-term-only",
          answer: String(n * an),
          diagnosis: "Multiplied the last term by the count instead of averaging the first and last terms.",
        },
      ],
      carryForwardNote:
        "Final result: " +
        tex("S_{" + n + "} = " + Sn) +
        " for the sequence with " +
        tex("a_1 = " + a1) +
        " and " +
        tex("d = " + d) +
        ".",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
