import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createT8TrigCompositionGenerator(
  tools: CalcExpansionTools,
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const a = tools.randInt(rng, 2, 5);
    const b = tools.randInt(rng, 2, 9);
    const k = tools.randInt(rng, 2, 6);
    const m = tools.randInt(rng, 1, 7);
    const t = tools.randInt(rng, 3, 9);

    const h0 = k + m;
    const composed = a * h0 + b;
    const yTarget = a * t + b;

    return {
      setup:
        "Let " +
        tex("g(x) = " + a + "x + " + b) +
        " and " +
        tex("h(x) = " + k + "\\cos(x) + " + m) +
        ".",
      parts: [
        {
          label: "a",
          title: "Evaluate the trig function at zero",
          prompt:
            "Use the unit circle to compute the exact integer value " +
            tex("h(0)") +
            ".",
          answer: String(h0),
          acceptableAnswers: [String(h0)],
          formatConstraint: "evaluated-integer",
          hint: "Recall the horizontal coordinate on the unit circle at angle zero.",
          steps: [
            "On the unit circle, " + tex("\\cos(0) = 1") + ".",
            "Substitute into " +
              tex("h(0) = " + k + "(1) + " + m + " = " + h0) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "t8-comp-cos-zero-as-zero",
              answer: String(m),
              diagnosis:
                "At angle zero the cosine equals one rather than zero, so the amplitude term stays active.",
            },
            {
              id: "t8-comp-dropped-vertical-shift",
              answer: String(k),
              diagnosis:
                "Do not forget to add the vertical shift after multiplying the amplitude by cosine.",
            },
          ],
          carryForwardNote: "Inner output " + tex("h(0) = " + h0),
        },
        {
          label: "b",
          title: "Compose g with h(0)",
          prompt:
            "Feed your Part (a) value into " +
            tex("g(x)") +
            " to compute the composite value " +
            tex("g(h(0))") +
            ".",
          answer: String(composed),
          acceptableAnswers: [String(composed)],
          formatConstraint: "evaluated-integer",
          hint: "Replace " + tex("x") + " in " + tex("g(x)") + " with your entire Part (a) result.",
          steps: [
            "Substitute " +
              tex("h(0) = " + h0) +
              " into " +
              tex("g(x)") +
              ": " +
              tex("g(" + h0 + ") = " + a + "(" + h0 + ") + " + b) +
              ".",
            "Multiply and add: " +
              tex(a * h0 + " + " + b + " = " + composed) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "t8-comp-failed-distribute-scale",
              answer: String(a * k + m + b),
              diagnosis:
                "The outer multiplier scales the entire inner output, not just the first term inside it.",
            },
            {
              id: "t8-comp-dropped-shift-in-comp",
              answer: String(a * k + b),
              diagnosis:
                "Carry the complete Part (a) output, including its vertical shift, into the outer function.",
            },
          ],
          carryForwardNote: "Composite value " + tex("g(h(0)) = " + composed),
        },
        {
          label: "c",
          title: "Invert the linear function",
          prompt:
            "Find the exact integer inverse value " +
            tex("g^{-1}(" + yTarget + ")") +
            ".",
          answer: String(t),
          acceptableAnswers: [String(t)],
          formatConstraint: "evaluated-integer",
          hint: "Solve " + tex("g(x) = " + yTarget) + " by undoing addition first and multiplication second.",
          steps: [
            "Set " + tex(a + "x + " + b + " = " + yTarget) + ".",
            "Subtract " +
              tex(String(b)) +
              " from both sides: " +
              tex(a + "x = " + a * t) +
              ".",
            "Divide by " + tex(String(a)) + ": " + tex("g^{-1}(" + yTarget + ") = " + t) + ".",
          ],
          mistakePatterns: [
            {
              id: "t8-comp-inverse-forgot-divide",
              answer: String(a * t),
              diagnosis:
                "After subtracting the constant shift, divide by the slope coefficient to finish inverting the map.",
            },
            {
              id: "t8-comp-applied-forward-instead-of-inverse",
              answer: String(a * yTarget + b),
              diagnosis:
                "The inverse notation asks for the input that produces the given output, not the forward image of that number.",
            },
          ],
          carryForwardNote: "Inverse value " + tex("g^{-1}(" + yTarget + ") = " + t),
        },
      ],
    };
  };
}
