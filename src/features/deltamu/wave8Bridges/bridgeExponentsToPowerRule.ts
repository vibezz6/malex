import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function distinctIntDistractors(ans: number, candidates: readonly number[]): string[] {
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
    ans + 5,
    ans - 5,
    -ans,
    -ans + 1,
    -ans - 1,
  ];
  for (const value of pool) {
    if (used.has(value)) continue;
    used.add(value);
    out.push(String(value));
    if (out.length >= 5) break;
  }
  return out;
}

export function createBridgeExponentsToPowerRuleGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const n = tools.randInt(rng, 1, 2);
      const x0 = tools.randInt(rng, 1, 2);
      const q = tools.randInt(rng, 1, 3);
      const denomPower = Math.pow(x0, n + 1);
      const a = q * denomPower;
      const ansVal = -q * n;
      const ans = String(ansVal);

      const mistakes: MistakePattern[] = [
        {
          id: "dropped-negative-sign",
          answer: String(-ansVal),
          diagnosis: "Dropping the negative sign that comes from a negative exponent.",
        },
        {
          id: "differentiated-denominator",
          answer: tools.formatFrac(a, n * Math.pow(x0, n - 1)),
          diagnosis:
            "Differentiating the denominator directly instead of rewriting as a negative power first.",
        },
      ];
      if (x0 > 1) {
        mistakes.push({
          id: "exponent-not-decreased",
          answer: String(-q * n * x0),
          diagnosis: "Keeping the exponent too high after applying the power rule.",
        });
      }

      return tools.attachMentor(
        "bridge-exp-power-d1",
        {
          prompt:
            "Rewrite " +
            tex("f(x) = \\frac{" + a + "}{x^{" + n + "}}") +
            " using a negative exponent, then find " +
            tex("f'(" + x0 + ")") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            distinctIntDistractors(ansVal, [-ansVal, -q, -q * n * x0, a, ansVal + n]),
          ),
          hint:
            "First rewrite the quotient as " +
            tex(a + "x^{-" + n + "}") +
            ", then apply the power rule and substitute " +
            tex("x = " + x0) +
            ".",
          steps: [
            "Rewrite as " + tex(a + "x^{-" + n + "}") + " by using the reciprocal exponent law.",
            "Differentiate to get " + tex("f'(x) = " + -a * n + "x^{-" + (n + 1) + "}") + ".",
            "Substitute " + tex("x = " + x0) + " to get " + tex("f'(" + x0 + ") = " + ansVal) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const m = tools.randInt(rng, 1, 3);
      const k = tools.randInt(rng, 1, 4);
      const b = tools.randInt(rng, 1, 3);
      const x0 = m * m;
      const a = 2 * k * m;
      const ansVal = k + b;
      const ans = String(ansVal);

      const mistakes: MistakePattern[] = [
        {
          id: "forgot-half-factor",
          answer: String(2 * k + b),
          diagnosis: "Forgetting the factor of one half when differentiating a square root.",
        },
        {
          id: "omitted-linear-term",
          answer: String(k),
          diagnosis: "Omitting the linear term from the derivative.",
        },
      ];
      if (m > 1) {
        mistakes.push({
          id: "used-value-instead-of-root",
          answer: tools.formatFrac(b * m + k, m),
          diagnosis: "Using the given value itself instead of its square root when substituting.",
        });
      }

      return tools.attachMentor(
        "bridge-exp-power-d2",
        {
          prompt:
            "Rewrite " +
            tex("\\sqrt{x}") +
            " as a fractional power in " +
            tex("f(x) = " + a + "\\sqrt{x} + " + b + "x") +
            ", then find " +
            tex("f'(" + x0 + ")") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            distinctIntDistractors(ansVal, [2 * k + b, k, b, 2 * b + k, ansVal + m]),
          ),
          hint:
            "Rewrite " +
            tex("\\sqrt{x} = x^{1/2}") +
            ", apply the power rule, then substitute " +
            tex("x = " + x0) +
            " and use " +
            tex("\\sqrt{" + x0 + "} = " + m) +
            ".",
          steps: [
            "Rewrite as " + tex("f(x) = " + a + "x^{1/2} + " + b + "x") + ".",
            "Differentiate to get " + tex("f'(x) = " + a / 2 + "x^{-1/2} + " + b) + ".",
            "Substitute " +
              tex("x = " + x0) +
              ", so " +
              tex("x^{-1/2} = 1/" + m) +
              ", giving " +
              tex("f'(" + x0 + ") = " + ansVal) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const x0 = tools.randInt(rng, 1, 2);
    const a = tools.randInt(rng, 1, 3);
    const b = tools.randInt(rng, 1, 3);
    const q = tools.randInt(rng, 1, 3);
    const c = q * x0 * x0;
    const ansVal = 2 * a * x0 + b - q;
    const ans = String(ansVal);

    const mistakes: MistakePattern[] = [
      {
        id: "quotient-rule-division",
        answer: String(3 * a * x0 * x0 + 2 * b * x0),
        diagnosis:
          "Taking the derivative of the numerator divided by the derivative of the denominator instead of splitting first.",
      },
      {
        id: "dropped-reciprocal-sign",
        answer: String(2 * a * x0 + b + q),
        diagnosis: "Dropping the negative sign from the reciprocal term.",
      },
    ];
    if (x0 === 2) {
      mistakes.push({
        id: "reciprocal-exponent-wrong",
        answer: String(2 * a * x0 + b - q * x0),
        diagnosis: "Decreasing the exponent of the reciprocal term incorrectly.",
      });
    }

    return tools.attachMentor(
      "bridge-exp-power-d3",
      {
        prompt:
          "Split " +
          tex("f(x) = \\frac{" + a + "x^3 + " + b + "x^2 + " + c + "}{x}") +
          " by subtracting powers, then find " +
          tex("f'(" + x0 + ")") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          distinctIntDistractors(ansVal, [
            3 * a * x0 * x0 + 2 * b * x0,
            2 * a * x0 + b + q,
            2 * a * x0 + b - q * x0,
            2 * a * x0 + b,
            a * x0 + b - q,
          ]),
        ),
        hint:
          "Divide each numerator term by " +
          tex("x") +
          " to lower each power by one, then apply the power rule.",
        steps: [
          "Rewrite as " + tex("f(x) = " + a + "x^2 + " + b + "x + " + c + "x^{-1}") + ".",
          "Differentiate to get " + tex("f'(x) = " + 2 * a + "x + " + b + " - " + c + "x^{-2}") + ".",
          "Substitute " + tex("x = " + x0) + " to get " + tex("f'(" + x0 + ") = " + ansVal) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
