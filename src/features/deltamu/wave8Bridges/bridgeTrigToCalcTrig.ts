import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;
type MistakeCandidate = {
  id: string;
  value: number;
  diagnosis: string;
};

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intDistractors(ans: number, wrongs: readonly number[]): string[] {
  const used = new Set<number>([ans]);
  const out: string[] = [];
  const candidates: number[] = [
    ...wrongs,
    ans + 1,
    ans - 1,
    ans + 2,
    ans - 2,
    ans + 3,
    ans - 3,
    ans + 4,
    ans - 4,
    -ans,
    0,
  ];
  for (const w of candidates) {
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 6) break;
  }
  return out;
}

function buildMistakes(ans: number, candidates: readonly MistakeCandidate[]): MistakePattern[] {
  const used = new Set<number>([ans]);
  const out: MistakePattern[] = [];
  for (const candidate of candidates) {
    if (used.has(candidate.value)) continue;
    used.add(candidate.value);
    out.push({ id: candidate.id, answer: String(candidate.value), diagnosis: candidate.diagnosis });
    if (out.length >= 3) break;
  }
  if (out.length === 0) {
    out.push({
      id: "off-by-one",
      answer: String(ans + 1),
      diagnosis: "Recheck the simplification before taking the derivative or evaluating the endpoints.",
    });
  }
  return out;
}

export function createBridgeTrigToCalcTrigGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const levelOne = (rng: Rng): ProblemDraft => {
    const a = tools.randInt(rng, 2, 7);
    let b = tools.randInt(rng, 2, 7);
    while (b === a) {
      b = tools.randInt(rng, 2, 7);
    }
    const thetas = [
      { label: "0", cosValue: 1, sinValue: 0, cosText: "1", sinText: "0" },
      { label: "\\frac{\\pi}{2}", cosValue: 0, sinValue: 1, cosText: "0", sinText: "1" },
      { label: "\\pi", cosValue: -1, sinValue: 0, cosText: "-1", sinText: "0" },
    ] as const;
    const theta = tools.pick(rng, thetas);
    const ans = a * theta.cosValue - b * theta.sinValue;
    const plusValue = a * theta.cosValue + b * theta.sinValue;
    const flipValue = -a * theta.cosValue - b * theta.sinValue;
    const swapValue = b * theta.cosValue - a * theta.sinValue;
    const mistakes = buildMistakes(ans, [
      {
        id: "forgot-minus-on-cosine-derivative",
        value: plusValue,
        diagnosis: "The derivative of cosine carries a negative sign; adding instead flips the sine term.",
      },
      {
        id: "flipped-sine-derivative",
        value: flipValue,
        diagnosis: "The derivative of sine is cosine, not negative cosine.",
      },
      {
        id: "swapped-coefficients",
        value: swapValue,
        diagnosis: "Keep each coefficient with its original function before differentiating.",
      },
    ]);
    return tools.attachMentor(
      "bridge-trig-calc-d1",
      {
        prompt:
          "Let " +
          tex("f(x) = " + a + "\\sin(x) + " + b + "\\cos(x)") +
          ". Evaluate " +
          tex("f'(" + theta.label + ")") +
          " using the unit circle.",
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: tools.makeChoices(rng, String(ans), intDistractors(ans, [plusValue, flipValue, swapValue, -ans])),
        hint:
          "Differentiate sine to cosine and cosine to negative sine, then substitute the unit circle values at " +
          tex(theta.label) +
          ".",
        steps: [
          "Differentiate term by term to get " + tex("f'(x) = " + a + "\\cos(x) - " + b + "\\sin(x)") + ".",
          "At " +
            tex(theta.label) +
            ", use " +
            tex(
              "\\cos(" +
                theta.label +
                ") = " +
                theta.cosText +
                "\\quad \\text{and} \\quad \\sin(" +
                theta.label +
                ") = " +
                theta.sinText,
            ) +
            ".",
          "Substitute and simplify to get " + tex("f'(" + theta.label + ") = " + ans) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };

  const levelTwo = (rng: Rng): ProblemDraft => {
    const kind = tools.pick(rng, ["pythagorean", "double-angle"] as const);
    if (kind === "pythagorean") {
      const a = tools.randInt(rng, 2, 6);
      const b = tools.randInt(rng, 2, 7);
      const ans = b;
      const mistakes = buildMistakes(ans, [
        {
          id: "identity-treated-as-variable",
          value: a + b,
          diagnosis: "The Pythagorean identity makes the squared terms constant, so their derivative vanishes.",
        },
        {
          id: "constant-contributed",
          value: a,
          diagnosis: "A constant term has derivative zero; only the linear term contributes.",
        },
        {
          id: "negated-linear-coefficient",
          value: -b,
          diagnosis: "Differentiating a positive multiple of x keeps the sign of its coefficient.",
        },
        {
          id: "doubled-linear-coefficient",
          value: 2 * b,
          diagnosis: "The derivative of a linear term is its coefficient alone, not doubled.",
        },
      ]);
      return tools.attachMentor(
        "bridge-trig-calc-d2",
        {
          prompt:
            "Let " +
            tex("f(x) = " + a + "(\\sin^{2}(x) + \\cos^{2}(x)) + " + b + "x") +
            ". Simplify with the Pythagorean identity, then find " +
            tex("f'(0)") +
            ".",
          answer: String(ans),
          acceptableAnswers: [String(ans)],
          choices: tools.makeChoices(rng, String(ans), intDistractors(ans, [a + b, a, -b, 2 * b])),
          hint: "Simplify the squared sine and cosine terms before differentiating.",
          steps: [
            "Simplify the squared terms to get " + tex("f(x) = " + a + " + " + b + "x") + ".",
            "Differentiate to get " + tex("f'(x) = " + b) + ".",
            "Evaluate at zero to get " + tex("f'(0) = " + b) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }
    const half = tools.randInt(rng, 2, 6);
    const k = 2 * half;
    const ans = k;
    const mistakes = buildMistakes(ans, [
      {
        id: "dropped-chain-factor",
        value: half,
        diagnosis: "The chain rule contributes a factor from the doubled angle; dropping it halves the derivative.",
      },
      {
        id: "doubled-chain-factor",
        value: 2 * k,
        diagnosis: "The inner factor is already accounted for when rewriting with the double angle.",
      },
      {
        id: "negated-cosine-at-zero",
        value: -k,
        diagnosis: "Cosine at zero is positive, so the evaluated derivative keeps its sign.",
      },
    ]);
    return tools.attachMentor(
      "bridge-trig-calc-d2",
      {
        prompt:
          "Let " +
          tex("f(x) = " + k + "\\sin(x)\\cos(x)") +
          ". Rewrite with the double-angle identity, then find " +
          tex("f'(0)") +
          ".",
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: tools.makeChoices(rng, String(ans), intDistractors(ans, [half, 2 * k, -k])),
        hint: "Use sine times cosine equals one half of sine of the doubled angle, then apply the chain rule.",
        steps: [
          "Rewrite with the double-angle identity to get " + tex("f(x) = " + half + "\\sin(2x)") + ".",
          "Differentiate with the chain rule to get " +
            tex("f'(x) = " + half + "\\cdot 2\\cos(2x) = " + k + "\\cos(2x)") +
            ".",
          "Evaluate at zero to get " + tex("f'(0) = " + k + "\\cos(0) = " + k) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };

  const levelThree = (rng: Rng): ProblemDraft => {
    const kind = tools.pick(rng, ["half-pi", "pi", "pi-third"] as const);
    if (kind === "half-pi") {
      const a = tools.randInt(rng, 2, 6);
      const b = tools.randInt(rng, 2, 6);
      const ans = a + b;
      const mistakes = buildMistakes(ans, [
        {
          id: "flipped-sine-antiderivative",
          value: -a + b,
          diagnosis: "The antiderivative of sine carries a negative sign; reversing it flips that contribution.",
        },
        {
          id: "negated-cosine-antiderivative",
          value: a - b,
          diagnosis: "The antiderivative of cosine is sine; do not negate its contribution.",
        },
        {
          id: "missed-lower-endpoint",
          value: b,
          diagnosis: "Subtract the antiderivative at the lower endpoint; the cosine value there is one.",
        },
        {
          id: "negated-total",
          value: -(a + b),
          diagnosis: "Check endpoint subtraction order: upper value minus lower value.",
        },
      ]);
      return tools.attachMentor(
        "bridge-trig-calc-d3",
        {
          prompt:
            "Evaluate " +
            tex("\\int_0^{\\frac{\\pi}{2}} (" + a + "\\sin(x) + " + b + "\\cos(x)) \\, dx") +
            ".",
          answer: String(ans),
          acceptableAnswers: [String(ans)],
          choices: tools.makeChoices(rng, String(ans), intDistractors(ans, [-a + b, a - b, b, a, -(a + b)])),
          hint:
            "Use negative cosine as the antiderivative of sine and sine as the antiderivative of cosine, then evaluate at both endpoints.",
          steps: [
            "An antiderivative is " + tex("F(x) = -" + a + "\\cos(x) + " + b + "\\sin(x)") + ".",
            "At the upper endpoint, " + tex("F(\\frac{\\pi}{2}) = " + b) + ".",
            "At the lower endpoint, " + tex("F(0) = -" + a) + ", so " + tex("F(\\frac{\\pi}{2}) - F(0) = " + b + " - (-" + a + ") = " + ans) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }
    if (kind === "pi") {
      const a = tools.randInt(rng, 2, 6);
      const ans = 2 * a;
      const mistakes = buildMistakes(ans, [
        {
          id: "flipped-sine-antiderivative",
          value: -2 * a,
          diagnosis: "The antiderivative of sine carries a negative sign; reversing it flips that contribution.",
        },
        {
          id: "missed-lower-endpoint",
          value: a,
          diagnosis: "Subtract the antiderivative at the lower endpoint, where cosine equals one.",
        },
        {
          id: "single-endpoint-only",
          value: -a,
          diagnosis: "Evaluate the antiderivative at both endpoints and subtract the lower value.",
        },
        {
          id: "doubled-antiderivative",
          value: 4 * a,
          diagnosis: "The endpoint difference is two times the coefficient, not four times.",
        },
      ]);
      return tools.attachMentor(
        "bridge-trig-calc-d3",
        {
          prompt:
            "Evaluate " +
            tex("\\int_0^{\\pi} " + a + "\\sin(x) \\, dx") +
            ".",
          answer: String(ans),
          acceptableAnswers: [String(ans)],
          choices: tools.makeChoices(rng, String(ans), intDistractors(ans, [-2 * a, a, -a, 4 * a])),
          hint:
            "Use negative cosine as the antiderivative of sine, then evaluate at pi and at zero.",
          steps: [
            "An antiderivative is " + tex("F(x) = -" + a + "\\cos(x)") + ".",
            "At the upper endpoint, " + tex("F(\\pi) = -" + a + "\\cos(\\pi) = " + a) + ".",
            "At the lower endpoint, " + tex("F(0) = -" + a + "\\cos(0) = -" + a) + ", so " + tex("F(\\pi) - F(0) = " + a + " - (-" + a + ") = " + ans) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }
    const half = tools.randInt(rng, 2, 6);
    const coeff = 3 * half;
    const ans = 2 * half;
    const mistakes = buildMistakes(ans, [
      {
        id: "flipped-sine-antiderivative",
        value: -ans,
        diagnosis: "The antiderivative of sine carries a negative sign; reversing it flips the endpoint difference.",
      },
      {
        id: "dropped-chain-factor",
        value: 6 * half,
        diagnosis: "Dividing by the inner derivative scales the antiderivative down by a third; forgetting that factor triples the integral.",
      },
      {
        id: "missed-lower-endpoint",
        value: half,
        diagnosis: "Subtract the antiderivative at the lower endpoint; cosine at zero is one.",
      },
      {
        id: "wrong-upper-cosine",
        value: 0,
        diagnosis: "At the upper endpoint the argument is pi, and cosine of pi is negative one.",
      },
    ]);
    return tools.attachMentor(
      "bridge-trig-calc-d3",
      {
        prompt:
          "Evaluate " +
          tex("\\int_0^{\\frac{\\pi}{3}} " + coeff + "\\sin(3x) \\, dx") +
          ".",
        answer: String(ans),
        acceptableAnswers: [String(ans)],
        choices: tools.makeChoices(rng, String(ans), intDistractors(ans, [-ans, 6 * half, half, 0, 4 * half])),
        hint:
          "Use the chain rule to find an antiderivative involving cosine of three x, then evaluate at both endpoints.",
        steps: [
          "An antiderivative is " + tex("F(x) = -" + half + "\\cos(3x)") + ".",
          "At the upper endpoint, " + tex("F(\\frac{\\pi}{3}) = -" + half + "\\cos(\\pi) = " + half) + ".",
          "At the lower endpoint, " + tex("F(0) = -" + half + "\\cos(0) = -" + half) + ", so " + tex("F(\\frac{\\pi}{3}) - F(0) = " + half + " - (-" + half + ") = " + ans) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };

  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) return levelOne(rng);
    if (level === 2) return levelTwo(rng);
    return levelThree(rng);
  };
}
