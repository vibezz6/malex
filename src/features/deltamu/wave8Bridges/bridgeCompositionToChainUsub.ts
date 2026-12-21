import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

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
    ans + 5,
    ans - 5,
    ans + 6,
    ans - 6,
    ans + 7,
    ans - 7,
  ];
  for (const w of candidates) {
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 5) break;
  }
  return out;
}

export function createBridgeCompositionToChainUsubGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel =
      difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const a = tools.randInt(rng, 2, 4);
      const b = tools.randInt(rng, 1, 3);
      const x0 = tools.randInt(rng, 1, 3);
      const inner = a * x0 + b;
      const ansNum = 2 * a * inner;
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = [
        {
          id: "omitted-inner-factor",
          answer: String(2 * inner),
          diagnosis:
            "Omitting the inner derivative factor leaves the outer derivative without the slope of the inside expression.",
        },
        {
          id: "inner-derivative-only",
          answer: String(a),
          diagnosis:
            "Using only the inner derivative forgets the outer power rule factor.",
        },
      ];
      return tools.attachMentor(
        "bridge-comp-chain-d1",
        {
          prompt:
            "Let " +
            tex("h(x) = (" + a + "x + " + b + ")^2") +
            ". Identify the inner and outer functions, then find " +
            tex("h'(" + x0 + ")") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansNum, [2 * inner, 2 * a, a * inner, a, inner]),
          ),
          hint:
            "Split " +
            tex("h(x)") +
            " into an outer power and an inner linear expression, then multiply by the inner derivative.",
          steps: [
            "Identify the inner function " +
              tex("g(x) = " + a + "x + " + b) +
              " and the outer function " +
              tex("f(u) = u^2") +
              ".",
            "Apply the chain rule: " +
              tex("h'(x) = 2(" + a + "x + " + b + ")(" + a + ")") +
              ".",
            "Evaluate at " +
              tex("x = " + x0) +
              ": " +
              tex(
                "h'(" +
                  x0 +
                  ") = 2(" +
                  a * x0 +
                  " + " +
                  b +
                  ")(" +
                  a +
                  ") = " +
                  ansNum,
              ) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const x0 = tools.randInt(rng, 2, 3);
      const u0 = tools.randInt(rng, 4, 6);
      const m = tools.randInt(rng, 2, 4);
      const n = tools.randInt(rng, 2, 5);
      const p = n + tools.randInt(rng, 1, 2);
      const ansNum = n * m;
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = [
        {
          id: "outer-derivative-at-original-input",
          answer: String(p * m),
          diagnosis:
            "Evaluating the outer derivative at the original input uses the wrong value instead of the inner output.",
        },
        {
          id: "forgot-inner-derivative",
          answer: String(n),
          diagnosis:
            "Omitting the inner derivative stops the chain rule halfway through the composition.",
        },
      ];
      return tools.attachMentor(
        "bridge-comp-chain-d2",
        {
          prompt:
            "Suppose " +
            tex("g(" + x0 + ") = " + u0) +
            ", " +
            tex("g'(" + x0 + ") = " + m) +
            ", " +
            tex("f'(" + u0 + ") = " + n) +
            ", and " +
            tex("f'(" + x0 + ") = " + p) +
            ". Find " +
            tex("(f \\circ g)'(" + x0 + ")") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansNum, [p * m, n, m, n + m, n - m, m + 1]),
          ),
          hint:
            "Use the outer derivative at the inner function's output value, then multiply by the inner derivative.",
          steps: [
            "The chain rule evaluates the outer derivative at " +
              tex("g(" + x0 + ") = " + u0) +
              ", so " +
              tex("f'(g(" + x0 + ")) = " + n) +
              ".",
            "Multiply that value by the inner derivative " +
              tex("g'(" + x0 + ") = " + m) +
              ".",
            "This gives " +
              tex("(f \\circ g)'(" + x0 + ") = " + n + "(" + m + ") = " + ansNum) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const a = tools.randInt(rng, 2, 4);
    const b = tools.randInt(rng, 1, 3);
    const c = tools.randInt(rng, 1, 3);
    const upper = a * b + c;
    const ansNum = upper * upper - c * c;
    const ans = String(ansNum);
    const coeff = 2 * a;
    const mistakes: MistakePattern[] = [
      {
        id: "forgot-lower-limit",
        answer: String(upper * upper),
        diagnosis:
          "Forgetting the lower limit leaves the starting value unsubtracted from the antiderivative.",
      },
      {
        id: "forgot-scaling",
        answer: String(a * ansNum),
        diagnosis:
          "Forgetting the scaling when changing variables leaves an extra factor from the inner slope.",
      },
    ];
    return tools.attachMentor(
      "bridge-comp-chain-d3",
      {
        prompt:
          "Evaluate " +
          tex("\\int_0^{" + b + "} " + coeff + "(" + a + "x + " + c + ") dx") +
          " using u-substitution.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          intDistractors(ansNum, [upper * upper, a * ansNum, upper, c * c, upper + c]),
        ),
        hint:
          "Let the inside of the parentheses be u, convert the differential, and then evaluate between the two new limits.",
        steps: [
          "Let " +
            tex("u = " + a + "x + " + c) +
            ", so " +
            tex("du = " + a + " dx") +
            " and the limits become " +
            tex("u = " + c) +
            " and " +
            tex("u = " + upper) +
            ".",
          "Substitute and divide by the inner slope to get " +
            tex("\\int_{" + c + "}^{" + upper + "} 2u du") +
            ".",
          "Evaluate the antiderivative and subtract the lower limit: " +
            tex(upper + "^2 - " + c + "^2 = " + ansNum) +
            ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
