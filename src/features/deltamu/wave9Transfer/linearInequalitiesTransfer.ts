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
  for (const w of [...wrongs, ans + 1, ans - 1, ans + 2, ans - 2, ans + 3, ans - 3, -ans]) {
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 6) break;
  }
  return out;
}

function linearExpr(a: number, b: number): string {
  if (b >= 0) {
    return String(a) + "x + " + String(b);
  }
  return String(a) + "x - " + String(-b);
}

function negLinearExpr(a: number, b: number): string {
  if (b >= 0) {
    return "-" + String(a) + "x + " + String(b);
  }
  return "-" + String(a) + "x - " + String(-b);
}

export function createLinearInequalitiesTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const a = tools.randInt(rng, 2, 5);
      const m = tools.randInt(rng, -3, 8);
      const b = tools.randInt(rng, 4, 16);
      const c = b - a * m;
      const variant = tools.pick(rng, ["strict-greatest", "inclusive-least"] as const);
      if (variant === "strict-greatest") {
        const ans = String(m - 1);
        const mistakes: MistakePattern[] = [
          {
            id: "forgot-sign-flip",
            answer: String(m + 1),
            diagnosis: "Dividing by a negative reverses the inequality direction.",
          },
          {
            id: "included-strict-boundary",
            answer: String(m),
            diagnosis: "A strict inequality excludes the boundary integer itself.",
          },
        ];
        return tools.attachMentor(
          "transfer-inequalities-d1",
          {
            prompt:
              "Find the greatest integer " +
              tex("x") +
              " satisfying " +
              tex(negLinearExpr(a, b) + " > " + String(c)) +
              ".",
            answer: ans,
            acceptableAnswers: [ans],
            choices: tools.makeChoices(rng, ans, intDistractors(m - 1, [m, m + 1, m - 2, -m])),
            hint:
              "Isolate the term in " +
              tex("x") +
              ", divide by the negative coefficient, and reverse the direction.",
            steps: [
              "Subtract " +
                tex(String(b)) +
                " from both sides to get " +
                tex("-" + String(a) + "x > " + String(c - b)) +
                ".",
              "Divide by " +
                tex("-" + String(a)) +
                " and reverse the direction to get " +
                tex("x < " + String(m)) +
                ".",
              "The greatest integer strictly below " +
                tex(String(m)) +
                " is " +
                tex(String(m - 1)) +
                ".",
            ],
            formatConstraint: "evaluated-integer",
          },
          mistakes,
        );
      }
      const ans = String(m);
      const mistakes: MistakePattern[] = [
        {
          id: "excluded-inclusive-boundary",
          answer: String(m - 1),
          diagnosis: "An inclusive inequality includes the boundary integer itself.",
        },
        {
          id: "shifted-boundary-by-one",
          answer: String(m + 1),
          diagnosis: "The inclusive boundary remains included after the direction reverses.",
        },
      ];
      return tools.attachMentor(
        "transfer-inequalities-d1",
        {
          prompt:
            "Find the least integer " +
            tex("x") +
            " satisfying " +
            tex(negLinearExpr(a, b) + " \\le " + String(c)) +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(m, [m - 1, m + 1, m + 2, -m])),
          hint:
            "Isolate the term in " +
            tex("x") +
            ", divide by the negative coefficient, and reverse the direction.",
          steps: [
            "Subtract " +
              tex(String(b)) +
              " from both sides to get " +
              tex("-" + String(a) + "x \\le " + String(c - b)) +
              ".",
            "Divide by " +
              tex("-" + String(a)) +
              " and reverse the direction to get " +
              tex("x \\ge " + String(m)) +
              ".",
            "The least integer at or above " +
              tex(String(m)) +
              " is " +
              tex(String(m)) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    } else if (level === 2) {
      const a = tools.randInt(rng, 2, 5);
      const xMin = tools.randInt(rng, -4, 3);
      const width = tools.randInt(rng, 3, 9);
      const xMax = xMin + width;
      const b = tools.randInt(rng, 2, 8);
      const left = a * xMin + b;
      const right = a * xMax + b;
      const count = width + 1;
      const ans = String(count);
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-endpoint-plus-one",
          answer: String(width),
          diagnosis: "Counting both endpoints adds one more than the width of the interval.",
        },
        {
          id: "forgot-divide-by-coefficient",
          answer: String(a * width + 1),
          diagnosis: "Divide the interval width by the coefficient before counting integers.",
        },
      ];
      return tools.attachMentor(
        "transfer-inequalities-d2",
        {
          prompt:
            "How many integers " +
            tex("x") +
            " satisfy " +
            tex(String(left) + " \\le " + linearExpr(a, b) + " \\le " + String(right)) +
            "?",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(count, [width, a * width + 1, count + 1, count - 1])),
          hint:
            "Move the constant, divide by the coefficient, then count integers in " +
            tex("x") +
            " between the endpoints.",
          steps: [
            "Subtract " +
              tex(String(b)) +
              " and divide by " +
              tex(String(a)) +
              " to isolate " +
              tex("x") +
              " between " +
              tex(String(xMin)) +
              " and " +
              tex(String(xMax)) +
              ".",
            "Every integer from " +
              tex(String(xMin)) +
              " through " +
              tex(String(xMax)) +
              " works.",
            "Counting both endpoints gives " +
              tex(String(count)) +
              " integers.",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    } else {
      const a = tools.randInt(rng, 2, 6);
      const m = tools.pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8] as const);
      const c = tools.randInt(rng, 2, 12);
      const k = c + a * m;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "reversed-product-sign",
          answer: String(c - a * m),
          diagnosis: "Solve for the parameter by adding the product of the coefficient and the boundary.",
        },
        {
          id: "boundary-shifted-by-coefficient",
          answer: String(k - a),
          diagnosis: "Dividing by a negative reverses the direction, so the boundary stays at the given value.",
        },
      ];
      return tools.attachMentor(
        "transfer-inequalities-d3",
        {
          prompt:
            "Find the exact integer " +
            tex("k") +
            " so that " +
            tex("-" + String(a) + "x + k \\ge " + String(c)) +
            " has solution set " +
            tex("x \\le " + String(m)) +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(k, [c - a * m, k - a, k + 1, k + a])),
          hint:
            "Set the equality case at the boundary and solve for " +
            tex("k") +
            ".",
          steps: [
            "At the boundary, equality holds: " +
              tex("-" + String(a) + " \\cdot (" + String(m) + ") + k = " + String(c)) +
              ".",
            "Add " +
              tex(String(a) + " \\cdot (" + String(m) + ")") +
              " to both sides to isolate " +
              tex("k") +
              ": " +
              tex("k = " + String(c) + " + " + String(a) + " \\cdot (" + String(m) + ")") +
              ".",
            "Evaluating gives " +
              tex("k = " + String(k)) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }
  };
}
