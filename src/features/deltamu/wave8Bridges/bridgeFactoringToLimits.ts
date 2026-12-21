import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intDistractors(ans: number, wrongs: number[]): string[] {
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
  ];
  for (const w of candidates) {
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 6) break;
  }
  return out;
}

function formatFactor(r: number): string {
  if (r > 0) return "(x - " + r + ")";
  if (r < 0) return "(x + " + Math.abs(r) + ")";
  return "x";
}

function formatLinearFactor(p: number, q: number): string {
  if (q > 0) return "(" + p + "x + " + q + ")";
  if (q < 0) return "(" + p + "x - " + Math.abs(q) + ")";
  return "(" + p + "x)";
}

function formatQuadraticPoly(b: number, c: number): string {
  let result = "x^2";
  if (b === 1) {
    result += " + x";
  } else if (b === -1) {
    result += " - x";
  } else if (b > 0) {
    result += " + " + b + "x";
  } else if (b < 0) {
    result += " - " + Math.abs(b) + "x";
  }
  if (c > 0) {
    result += " + " + c;
  } else if (c < 0) {
    result += " - " + Math.abs(c);
  }
  return result;
}

function formatGeneralPoly(a: number, b: number, c: number): string {
  let result = a === 1 ? "x^2" : a + "x^2";
  if (b === 1) {
    result += " + x";
  } else if (b === -1) {
    result += " - x";
  } else if (b > 0) {
    result += " + " + b + "x";
  } else if (b < 0) {
    result += " - " + Math.abs(b) + "x";
  }
  if (c > 0) {
    result += " + " + c;
  } else if (c < 0) {
    result += " - " + Math.abs(c);
  }
  return result;
}

export function createBridgeFactoringToLimitsGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const a = tools.randInt(rng, 2, 6);
      const k = tools.randInt(rng, 2, 4);
      const ansNum = 2 * k * a;
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = [
        {
          id: "indeterminate-plug-in",
          answer: "0",
          diagnosis: "Plugging in directly gives an indeterminate form, so factor and cancel before substituting.",
        },
        {
          id: "missing-factor-of-two",
          answer: String(k * a),
          diagnosis: "After cancelling, the surviving factor is a sum of the two terms, not just the first term.",
        },
        {
          id: "sign-slip-in-factor",
          answer: String(-ansNum),
          diagnosis: "The difference of squares factors with a plus between the terms after cancellation.",
        },
      ];
      return tools.attachMentor(
        "bridge-factor-limit-d1",
        {
          prompt:
            "Evaluate " +
            tex("\\lim_{x \\to " + a + "} \\frac{" + k + "(x^2 - " + a * a + ")}{x - " + a + "}") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansNum, [0, k * a, -ansNum, 2 * a, 2 * k, k * (a + 1), 2 * k * (a - 1), ansNum + k, ansNum - k]),
          ),
          hint: "Factor the difference of squares first, cancel the repeated factor, then substitute the limiting value.",
          steps: [
            "Factor the numerator as a difference of squares: " + tex(k + "(x - " + a + ")(x + " + a + ")") + ".",
            "Cancel the common factor " + tex("x - " + a) + ", which is valid because the value approaches but does not equal " + tex(String(a)) + ".",
            "Substitute " + tex("x = " + a) + " into the remaining factor to get " + tex(k + "(" + a + " + " + a + ") = " + ansNum) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const r1 = tools.randInt(rng, 2, 6);
      let r2 = tools.randInt(rng, -4, 6);
      while (r2 === r1 || r2 === 0 || r2 === -r1) {
        r2 += 1;
        if (r2 > 6) r2 = -4;
      }
      const b = -(r1 + r2);
      const c = r1 * r2;
      const poly = formatQuadraticPoly(b, c);
      const ansNum = r1 - r2;
      const ans = String(ansNum);
      let evalExpr: string;
      if (r2 >= 0) {
        evalExpr = r1 + " - " + r2 + " = " + ansNum;
      } else {
        evalExpr = r1 + " + " + Math.abs(r2) + " = " + ansNum;
      }
      const mistakes: MistakePattern[] = [
        {
          id: "indeterminate-plug-in",
          answer: "0",
          diagnosis: "Plugging in directly gives an indeterminate form, so factor the numerator first.",
        },
        {
          id: "sign-slip-on-surviving-factor",
          answer: String(r1 + r2),
          diagnosis: "The surviving factor is a difference, so subtract the second root instead of adding it.",
        },
        {
          id: "reversed-surviving-factor",
          answer: String(r2 - r1),
          diagnosis: "Keep the order of the surviving factor as written when substituting the limiting value.",
        },
      ];
      return tools.attachMentor(
        "bridge-factor-limit-d2",
        {
          prompt:
            "Evaluate " + tex("\\lim_{x \\to " + r1 + "} \\frac{" + poly + "}{x - " + r1 + "}") + ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansNum, [0, r1 + r2, r2 - r1, r1 * r2, r1, r2, Math.abs(ansNum), ansNum + r1, ansNum - r1]),
          ),
          hint: "Factor the quadratic using its roots, cancel the repeated factor, then substitute the limiting value.",
          steps: [
            "Factor the numerator as " + tex(formatFactor(r1) + formatFactor(r2)) + ".",
            "Cancel the common factor " + tex(formatFactor(r1)) + ", which is valid because the value approaches but does not equal " + tex(String(r1)) + ".",
            "Substitute " + tex("x = " + r1) + " into the surviving factor to get " + tex(evalExpr) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const p = tools.randInt(rng, 2, 4);
    const r1 = tools.randInt(rng, 2, 5);
    const q = tools.randInt(rng, 1, 5);
    const b = q - p * r1;
    const c = -r1 * q;
    const poly = formatGeneralPoly(p, b, c);
    const ansNum = p * r1 + q;
    const ans = String(ansNum);
    let evalExpr: string;
    if (q > 0) {
      evalExpr = p + "\\cdot " + r1 + " + " + q + " = " + ansNum;
    } else if (q < 0) {
      evalExpr = p + "\\cdot " + r1 + " - " + Math.abs(q) + " = " + ansNum;
    } else {
      evalExpr = p + "\\cdot " + r1 + " = " + ansNum;
    }
    const mistakes: MistakePattern[] = [
      {
        id: "evaluated-cancelled-factor",
        answer: "0",
        diagnosis: "Evaluating the cancelled factor gives zero, but continuity uses the surviving factor after cancellation.",
      },
      {
        id: "dropped-leading-coefficient",
        answer: String(r1 + q),
        diagnosis: "The leading coefficient multiplies the variable term and must be kept when evaluating the surviving factor.",
      },
    ];
    return tools.attachMentor(
      "bridge-factor-limit-d3",
      {
        prompt:
          "Find the value " +
          tex("L") +
          " that makes " +
          tex("f(x) = \\frac{" + poly + "}{x - " + r1 + "}") +
          " continuous at " +
          tex("x = " + r1) +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          intDistractors(ansNum, [0, r1 + q, p * r1, q, p + q, ansNum - p, ansNum - q, r1 * q, p + r1]),
        ),
        hint: "Factor out the denominator factor from the numerator, cancel it, then evaluate the remaining factor at the given point.",
        steps: [
          "Factor the numerator as " + tex(formatFactor(r1) + formatLinearFactor(p, q)) + ".",
          "Cancel the common factor " + tex(formatFactor(r1)) + ", leaving the second factor for values other than " + tex("x = " + r1) + ".",
          "Evaluate the surviving factor at " + tex("x = " + r1) + ": " + tex(evalExpr) + ".",
          "Set " + tex("f(" + r1 + ") = " + ansNum) + " so the hole is filled and the function is continuous.",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
