import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intDistractors(ans: number, candidates: number[]): string[] {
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
    ans + 6,
    ans - 6,
  ];
  for (const w of pool) {
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 5) break;
  }
  return out;
}

function polyTex(a: number, b: number, c: number): string {
  let s = "";
  if (a === 1) {
    s = "x^2";
  } else if (a === -1) {
    s = "-x^2";
  } else {
    s = String(a) + "x^2";
  }
  if (b !== 0) {
    const sign = b > 0 ? " + " : " - ";
    const absB = Math.abs(b);
    s += sign + (absB === 1 ? "x" : String(absB) + "x");
  }
  if (c !== 0) {
    const sign = c > 0 ? " + " : " - ";
    s += sign + String(Math.abs(c));
  }
  return s;
}

function derivTex(a: number, b: number): string {
  let s = String(2 * a) + "x";
  if (b > 0) {
    s += " + " + String(b);
  } else if (b < 0) {
    s += " - " + String(Math.abs(b));
  }
  return s;
}

function lineTex(m: number, d: number): string {
  let s = "y = ";
  if (m === 0) {
    s += "0";
  } else if (m === 1) {
    s += "x";
  } else if (m === -1) {
    s += "-x";
  } else {
    s += String(m) + "x";
  }
  if (d !== 0) {
    s += (d > 0 ? " + " : " - ") + String(Math.abs(d));
  }
  return s;
}

export function createBridgeLinearToTangentApproxGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const a = tools.randInt(rng, 1, 3);
      let b = tools.randInt(rng, -3, 4);
      const c = tools.randInt(rng, -6, 6);
      const x0 = tools.pick(rng, [-3, -2, -1, 1, 2, 3] as const);
      let m = 2 * a * x0 + b;
      if (m === 0) {
        b += 1;
        m = 2 * a * x0 + b;
      }
      const y0 = a * x0 * x0 + b * x0 + c;
      const ansValue = y0 - m * x0;
      const ans = String(ansValue);
      const mistakes: MistakePattern[] = [
        {
          id: "returned-curve-intercept",
          answer: String(c),
          diagnosis: "Returning the curve intercept instead of the tangent line intercept gives the wrong value.",
        },
        {
          id: "sign-slip-intercept",
          answer: String(y0 + m * x0),
          diagnosis: "Adding the slope product instead of subtracting it flips the sign in the intercept formula.",
        },
      ];
      return tools.attachMentor(
        "bridge-linear-tangent-d1",
        {
          prompt:
            "Let " +
            tex("f(x) = " + polyTex(a, b, c)) +
            ". Find the y-intercept of the tangent line to the graph of " +
            tex("f") +
            " at " +
            tex("x = " + x0) +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(ansValue, [c, y0 + m * x0, y0, m, x0])),
          hint:
            "First find the slope from the derivative at the given point, then use point-slope form and set " +
            tex("x = 0") +
            " to get the intercept.",
          steps: [
            "Differentiate to get " + tex("f'(x) = " + derivTex(a, b)) + ".",
            "At " + tex("x = " + x0) + ", the slope is " + tex("m = " + m) + " and the point on the curve is " + tex("(" + x0 + ", " + y0 + ")") + ".",
            "The y-intercept is " + tex("(" + y0 + ") - (" + m + ")(" + x0 + ") = " + ansValue) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const a = tools.randInt(rng, 1, 3);
      let b = tools.randInt(rng, -3, 4);
      const c = tools.randInt(rng, -5, 6);
      const x0 = tools.pick(rng, [-3, -2, -1, 1, 2] as const);
      const h = tools.pick(rng, [-2, -1, 1, 2] as const);
      let m = 2 * a * x0 + b;
      if (m === 0) {
        b += 1;
        m = 2 * a * x0 + b;
      }
      const y0 = a * x0 * x0 + b * x0 + c;
      const x1 = x0 + h;
      const approx = y0 + m * h;
      const exact = a * x1 * x1 + b * x1 + c;
      const ans = String(approx);
      const mistakes: MistakePattern[] = [
        {
          id: "used-exact-curve-value",
          answer: String(exact),
          diagnosis: "Using the exact curve value instead of the linear approximation misses the tangent line estimate.",
        },
        {
          id: "forgot-subtract-base-point",
          answer: String(y0 + m * x1),
          diagnosis: "Forgetting to subtract the base point in the linear approximation shifts the evaluation.",
        },
      ];
      return tools.attachMentor(
        "bridge-linear-tangent-d2",
        {
          prompt:
            "Let " +
            tex("f(x) = " + polyTex(a, b, c)) +
            ". Use the tangent line at " +
            tex("x = " + x0) +
            " to approximate " +
            tex("f(" + x1 + ")") +
            ". Give the linear approximation " +
            tex("L(" + x1 + ")") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(approx, [exact, y0 + m * x1, y0, m, x1])),
          hint: "Build the tangent line from the point and slope at the base point, then evaluate it at the new input.",
          steps: [
            "Differentiate to get " + tex("f'(x) = " + derivTex(a, b)) + ".",
            "At " + tex("x = " + x0) + ", the slope is " + tex("m = " + m) + " and the point on the curve is " + tex("(" + x0 + ", " + y0 + ")") + ".",
            "The tangent line through that point is " + tex("L(x) = " + y0 + " + (" + m + ")(x - (" + x0 + "))") + ".",
            "Evaluate at " + tex("x = " + x1) + ": " + tex("L(" + x1 + ") = " + y0 + " + (" + m + ")(" + h + ") = " + approx) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const a = tools.randInt(rng, 1, 3);
    let b = tools.randInt(rng, -3, 3);
    const c = tools.randInt(rng, -5, 5);
    const xStar = tools.pick(rng, [-3, -2, -1, 1, 2, 3] as const);
    let m = 2 * a * xStar + b;
    if (m === 0) {
      b += 1;
      m = 2 * a * xStar + b;
    }
    let xWrong = xStar + 1;
    for (const candidate of [-3, -2, -1, 0, 1, 2, 3] as const) {
      if (candidate !== xStar && candidate !== 2 * xStar) {
        xWrong = candidate;
        break;
      }
    }
    const d = 2 * a * xWrong + b;
    const ans = String(xStar);
    const mistakes: MistakePattern[] = [
      {
        id: "used-intercept-instead-of-slope",
        answer: String(xWrong),
        diagnosis: "Using the intercept of the given line instead of its slope gives a different tangent point.",
      },
      {
        id: "forgot-factor-of-two",
        answer: String(2 * xStar),
        diagnosis: "Forgetting the factor of two when differentiating the squared term leads to a wrong slope equation.",
      },
    ];
    return tools.attachMentor(
      "bridge-linear-tangent-d3",
      {
        prompt:
          "Let " +
          tex("f(x) = " + polyTex(a, b, c)) +
          ". Find the x-coordinate where the tangent line to " +
          tex("f") +
          " is parallel to " +
          tex(lineTex(m, d)) +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, intDistractors(xStar, [xWrong, 2 * xStar, -xStar, xStar + 1, xStar - 1, d, m])),
        hint: "Parallel lines share the same slope, so set the derivative equal to the given slope and solve for the input.",
        steps: [
          "Differentiate to get " + tex("f'(x) = " + derivTex(a, b)) + ".",
          "The given line has slope " + tex("m = " + m) + ", so set " + tex("f'(x) = " + m) + ".",
          "Solve for " + tex("x") + " to obtain " + tex("x = " + xStar) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
