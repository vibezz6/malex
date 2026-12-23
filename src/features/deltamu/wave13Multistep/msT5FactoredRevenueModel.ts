import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT5FactoredRevenueModelGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const d = tools.randInt(rng, 2, 4);
    const m = tools.randInt(rng, Math.max(4, d + 1), 9);
    const r1 = m - d;
    const r2 = m + d;
    const b = 2 * m;
    const c = m * m - d * d;
    const sumRoots = r1 + r2;
    const peakProfit = d * d;
    const expandedMath = "P(x)=-x^2+" + String(b) + "x-" + String(c);
    const factoredMath =
      "P(x)=-(x-" + String(r1) + ")(x-" + String(r2) + ")";

    return {
      setup:
        "A profit curve is modeled by " +
        tex(expandedMath) +
        ", where the input is " +
        tex("x") +
        " and the profit is " +
        tex("P(x)") +
        ". The negative leading coefficient shows the curve opens downward. Break-even points occur where the profit equals zero.",
      parts: [
        {
          label: "a",
          title: "Find the smaller break-even point for " + tex("P(x)=0"),
          prompt:
            "Solve " +
            tex("P(x)=0") +
            " for the model " +
            tex(expandedMath) +
            " by factoring out " +
            tex("-1") +
            " and enter the smaller break-even point.",
          answer: String(r1),
          acceptableAnswers: [String(r1)],
          formatConstraint: "evaluated-integer",
          hint:
            "Factor out " +
            tex("-1") +
            " first to get " +
            tex("-(x^2-" + String(b) + "x+" + String(c) + ")=0") +
            ", then factor the quadratic inside and use the zero-product property.",
          steps: [
            "Set the profit equal to zero: " +
              tex("P(x)=0") +
              " gives " +
              tex("-x^2+" + String(b) + "x-" + String(c) + "=0") +
              ".",
            "Factor out the leading negative sign: " +
              tex("-(x^2-" + String(b) + "x+" + String(c) + ")=0") +
              ".",
            "Factor the quadratic inside: " +
              tex("-(x-" + String(r1) + ")(x-" + String(r2) + ")=0") +
              ".",
            "Use the zero-product property and keep the smaller root: " +
              tex("x-" + String(r1) + "=0") +
              " gives " +
              tex("x=" + String(r1)) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "larger-root",
              answer: String(r2),
              diagnosis:
                "Entered the larger break-even root instead of the smaller break-even root.",
            },
            {
              id: "sign-flip",
              answer: String(-r1),
              diagnosis: "Flipped the sign of the smaller break-even root.",
            },
          ],
          carryForwardNote:
            "Verified smaller break-even point: " +
            tex("x=" + String(r1)) +
            ". Use both break-even points, " +
            tex("x=" + String(r1)) +
            " and " +
            tex("x=" + String(r2)) +
            ", in the next part to locate the peak by symmetry.",
        },
        {
          label: "b",
          title: "Find the peak input " + tex("x"),
          prompt:
            "The break-even points are " +
            tex("x=" + String(r1)) +
            " and " +
            tex("x=" + String(r2)) +
            ". Use symmetry halfway between them, " +
            tex("x=(" + String(r1) + "+" + String(r2) + ")/2") +
            ", and enter the peak input.",
          answer: String(m),
          acceptableAnswers: [String(m)],
          formatConstraint: "evaluated-integer",
          hint:
            "Average the two break-even points: add " +
            tex("x=" + String(r1)) +
            " and " +
            tex("x=" + String(r2)) +
            ", then halve the sum with " +
            tex("(r_1+r_2)/2") +
            ".",
          steps: [
            "Start with the two break-even points from the previous part: " +
              tex("x=" + String(r1)) +
              " and " +
              tex("x=" + String(r2)) +
              ".",
            "Add the roots: " +
              tex(String(r1) + "+" + String(r2) + "=" + String(sumRoots)) +
              ".",
            "Halve the sum to find the midpoint: " +
              tex(String(sumRoots) + "/2=" + String(m)) +
              ".",
            "The peak input is the midpoint: " + tex("x=" + String(m)) + ".",
          ],
          mistakePatterns: [
            {
              id: "sum-without-halving",
              answer: String(2 * m),
              diagnosis:
                "Added the break-even roots but forgot to halve their sum.",
            },
            {
              id: "right-root-only",
              answer: String(r2),
              diagnosis:
                "Used only the right break-even root instead of the midpoint of both roots.",
            },
          ],
          carryForwardNote:
            "Verified peak input: " +
            tex("x=" + String(m)) +
            ". Evaluate the profit model at this input in the next part.",
        },
        {
          label: "c",
          title: "Compute the peak profit at " + tex("x=" + String(m)),
          prompt:
            "Evaluate the profit at the peak input " +
            tex("x=" + String(m)) +
            " using the factored form " +
            tex(factoredMath) +
            " and enter the peak profit.",
          answer: String(peakProfit),
          acceptableAnswers: [String(peakProfit)],
          formatConstraint: "evaluated-integer",
          hint:
            "Substitute " +
            tex("x=" + String(m)) +
            " into " +
            tex(factoredMath) +
            ", simplify each factor, and multiply carefully with the leading negative sign.",
          steps: [
            "Write the model in factored form: " + tex(factoredMath) + ".",
            "Substitute the peak input: " +
              tex(
                "P(" +
                  String(m) +
                  ")=-(" +
                  String(m) +
                  "-" +
                  String(r1) +
                  ")(" +
                  String(m) +
                  "-" +
                  String(r2) +
                  ")"
              ) +
              ".",
            "Simplify each factor: " +
              tex("(" + String(m) + "-" + String(r1) + ")=" + String(d)) +
              " and " +
              tex("(" + String(m) + "-" + String(r2) + "=-" + String(d)) +
              ".",
            "Multiply with the leading negative sign: " +
              tex(
                "-(" +
                  String(d) +
                  ")(-" +
                  String(d) +
                  ")=" +
                  String(peakProfit)
              ) +
              ", so the peak profit is " +
              tex(String(peakProfit)) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "dropped-leading-negative",
              answer: String(-(d * d)),
              diagnosis:
                "Dropped the leading negative sign when expanding the factored form.",
            },
            {
              id: "forgot-to-square",
              answer: String(d),
              diagnosis:
                "Used the half-width itself instead of squaring it for the peak profit.",
            },
          ],
          carryForwardNote:
            "Verified peak profit: " +
            tex("P(" + String(m) + ")=" + String(peakProfit)) +
            ". This completes the break-even and peak analysis.",
        },
      ],
    };
  };
}
