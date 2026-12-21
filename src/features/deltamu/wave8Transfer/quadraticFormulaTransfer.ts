import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function distinctIntDistractors(
  ans: number,
  candidates: readonly number[],
): string[] {
  const used = new Set<number>([ans]);
  const out: string[] = [];
  const pool: number[] = [
    ...candidates,
    ans + 1,
    ans - 1,
    ans + 2,
    ans - 2,
    ans + 3,
    ans - 3,
    ans + 4,
    ans - 4,
    ans + 6,
    ans - 6,
    ans + 8,
    ans - 8,
    ans + 10,
    ans - 10,
  ];
  for (const w of pool) {
    if (!Number.isFinite(w)) continue;
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 6) break;
  }
  return out;
}

function quadString(a: number, b: number, c: number): string {
  let s: string;
  if (a === 1) {
    s = "x^2";
  } else if (a === -1) {
    s = "-x^2";
  } else {
    s = a + "x^2";
  }
  if (b !== 0) {
    const sign = b < 0 ? " - " : " + ";
    const abs = Math.abs(b);
    s += sign + (abs === 1 ? "x" : abs + "x");
  }
  if (c !== 0) {
    const sign = c < 0 ? " - " : " + ";
    s += sign + Math.abs(c);
  }
  return s;
}

export function createQuadraticFormulaTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel =
      difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const a = tools.randInt(rng, 2, 4);
      const m = tools.randInt(rng, 2, 5);
      const b = 2 * a * m;
      const k = a * m * m;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-factor-of-four",
          answer: String(4 * k),
          diagnosis:
            "Forgetting the factor of four in the discriminant makes the result four times too large.",
        },
        {
          id: "sign-flip-constant",
          answer: String(-k),
          diagnosis:
            "Flipping the sign of the constant term makes the discriminant grow instead of vanish.",
        },
        {
          id: "divide-by-half-denominator",
          answer: String(2 * k),
          diagnosis:
            "Dividing by only half of the full denominator doubles the result.",
        },
      ];
      return tools.attachMentor(
        "transfer-quadratic-formula-d1",
        {
          prompt:
            "Find the integer " +
            tex("k") +
            " so that " +
            tex(a + "x^2 + " + b + "x + k = 0") +
            " has exactly one real repeated root.",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            distinctIntDistractors(k, [4 * k, -k, 2 * k, k + 1, k - 1, a * m]),
          ),
          hint:
            "Set the discriminant " +
            tex("b^2 - 4ak = 0") +
            " and solve for " +
            tex("k") +
            ".",
          steps: [
            "A repeated root means the discriminant is zero, so " +
              tex("b^2 - 4ak = 0") +
              ".",
            "Solve for " +
              tex("k") +
              ": " +
              tex(
                "k = \\frac{b^2}{4a} = \\frac{" +
                  b * b +
                  "}{" +
                  4 * a +
                  "} = " +
                  k,
              ) +
              ".",
            "Check: " +
              tex(b * b + " - 4(" + a + ")(" + k + ") = 0") +
              ", so the roots coincide.",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const r1 = tools.randInt(rng, -5, -2);
      let r2 = tools.randInt(rng, 2, 6);
      if (r1 + r2 === 0) {
        r2 += 1;
      }
      const b = -(r1 + r2);
      const c = r1 * r2;
      const variant = tools.pick(
        rng,
        ["discriminant", "sum-squares"] as const,
      );

      if (variant === "discriminant") {
        const gap = r2 - r1;
        const dValue = gap * gap;
        const ans = String(dValue);
        const mistakes: MistakePattern[] = [
          {
            id: "plus-sign-discriminant",
            answer: String(b * b + 4 * c),
            diagnosis:
              "Using a plus sign before the final term in the discriminant flips the sign of the product contribution.",
          },
          {
            id: "sum-squared",
            answer: String((r1 + r2) * (r1 + r2)),
            diagnosis:
              "Squaring the sum of the roots instead of the gap between them uses the wrong combination.",
          },
          {
            id: "missing-square",
            answer: String(gap),
            diagnosis:
              "Forgetting to square the root gap leaves the discriminant as a length rather than a squared quantity.",
          },
        ];
        return tools.attachMentor(
          "transfer-quadratic-formula-d2",
          {
            prompt:
              "The equation " +
              tex(quadString(1, b, c) + " = 0") +
              " has distinct integer roots " +
              tex(String(r1)) +
              " and " +
              tex(String(r2)) +
              ". What is its discriminant?",
            answer: ans,
            acceptableAnswers: [ans],
            choices: tools.makeChoices(
              rng,
              ans,
              distinctIntDistractors(dValue, [
                b * b + 4 * c,
                (r1 + r2) * (r1 + r2),
                gap,
                b * b,
                4 * c,
                -dValue,
              ]),
            ),
            hint:
              "The discriminant equals " +
              tex("(r_2 - r_1)^2") +
              ", so find the gap first.",
            steps: [
              "By Vieta's formulas, the sum of the roots is " +
                tex("r_1 + r_2 = -b = " + -b) +
                " and the product is " +
                tex("r_1 r_2 = c = " + c) +
                ".",
              "The root gap is " +
                tex(r2 + " - (" + r1 + ") = " + gap) +
                ", so the discriminant is " +
                tex(gap + "^2 = " + dValue) +
                ".",
              "Direct check: " +
                tex("(" + b + ")^2 - 4(" + c + ") = " + dValue) +
                ".",
            ],
            formatConstraint: "evaluated-integer",
          },
          mistakes,
        );
      }

      const sumSquares = r1 * r1 + r2 * r2;
      const ans = String(sumSquares);
      const mistakes: MistakePattern[] = [
        {
          id: "sum-squared-instead",
          answer: String((r1 + r2) * (r1 + r2)),
          diagnosis:
            "Squaring the sum alone forgets to subtract twice the product of the roots.",
        },
        {
          id: "plus-product-term",
          answer: String(b * b + 2 * c),
          diagnosis:
            "Adding twice the product instead of subtracting it reverses the correction from the square of the sum.",
        },
        {
          id: "product-only",
          answer: String(c),
          diagnosis:
            "The product of the roots is not the sum of their squares; the square of the sum must be adjusted first.",
        },
      ];
      return tools.attachMentor(
        "transfer-quadratic-formula-d2",
        {
          prompt:
            "The equation " +
            tex(quadString(1, b, c) + " = 0") +
            " has integer roots. What is the sum of the squares of its two roots?",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            distinctIntDistractors(sumSquares, [
              (r1 + r2) * (r1 + r2),
              b * b + 2 * c,
              c,
              b * b,
              r1 * r1,
              r2 * r2,
            ]),
          ),
          hint:
            "Use Vieta's formulas for the sum and product of the roots, then use " +
            tex("r_1^2 + r_2^2 = (r_1 + r_2)^2 - 2r_1r_2") +
            ".",
          steps: [
            "By Vieta's formulas, the sum of the roots is " +
              tex("r_1 + r_2 = -b = " + -b) +
              " and the product is " +
              tex("r_1 r_2 = c = " + c) +
              ".",
            "The identity " +
              tex("r_1^2 + r_2^2 = (r_1 + r_2)^2 - 2r_1r_2") +
              " gives " +
              tex("(" + -b + ")^2 - 2(" + c + ") = " + sumSquares) +
              ".",
            "Direct check: " +
              tex("(" + r1 + ")^2 + (" + r2 + ")^2 = " + sumSquares) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const a3 = tools.randInt(rng, 2, 3);
    const r1 = tools.randInt(rng, -4, -2);
    let r2 = tools.randInt(rng, 2, 5);
    if (r2 === -r1) {
      r2 += 1;
    }
    const b3 = -a3 * (r1 + r2);
    const c3 = a3 * r1 * r2;
    const gap = r2 - r1;
    const discriminant = a3 * a3 * gap * gap;
    const sqrtDiscriminant = a3 * gap;
    const ans = String(r2);
    const mistakes: MistakePattern[] = [
      {
        id: "minus-branch-root",
        answer: String(r1),
        diagnosis:
          "Taking the minus branch of the quadratic formula gives the smaller root instead of the larger root.",
      },
      {
        id: "missing-factor-two-a",
        answer: String(-b3 + sqrtDiscriminant),
        diagnosis:
          "Omitting the denominator twice the leading coefficient leaves the numerator unscaled by the full leading-coefficient factor.",
      },
      {
        id: "sign-flip-b",
        answer: String(-r1),
        diagnosis:
          "Using plus b instead of minus b in the numerator changes the sign of the linear term contribution.",
      },
    ];
    return tools.attachMentor(
      "transfer-quadratic-formula-d3",
      {
        prompt:
          "Use the quadratic formula to find the larger real root of " +
          tex(quadString(a3, b3, c3) + " = 0") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          distinctIntDistractors(r2, [
            r1,
            -r1,
            -b3 + sqrtDiscriminant,
            r2 + 1,
            r2 - 1,
            -r2,
          ]),
        ),
        hint:
          "Compute the discriminant first, then take the plus branch of " +
          tex("x = \\frac{-b + \\sqrt{b^2 - 4ac}}{2a}") +
          ".",
        steps: [
          "The discriminant is " +
            tex(
              "b^2 - 4ac = " +
                b3 * b3 +
                " - 4(" +
                a3 +
                ")(" +
                c3 +
                ") = " +
                discriminant,
            ) +
            ", whose square root is " +
            tex(String(sqrtDiscriminant)) +
            ".",
          "The larger root uses the plus branch: " +
            tex(
              "x = \\frac{-(" +
                b3 +
                ") + " +
                sqrtDiscriminant +
                "}{2(" +
                a3 +
                ")} = " +
                r2,
            ) +
            ".",
          "Check: " +
            tex(quadString(a3, b3, c3).replace("x^2", "(" + r2 + ")^2").replace("x", "(" + r2 + ")") + " = 0") +
            ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
