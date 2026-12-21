import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(body: string): string {
  return "$" + body.trim() + "$";
}

function factorTerm(root: number): string {
  if (root === 0) {
    return "x";
  }
  if (root > 0) {
    return "(x-" + root + ")";
  }
  return "(x+" + Math.abs(root) + ")";
}

function signedPart(coefficient: number, variable: string): string {
  if (coefficient === 0) {
    return "";
  }
  const sign = coefficient > 0 ? "+" : "-";
  const magnitude = Math.abs(coefficient);
  if (variable !== "" && magnitude === 1) {
    return sign + variable;
  }
  return sign + magnitude + variable;
}

function subTerm(left: number, right: number): string {
  if (right >= 0) {
    return left + "-" + right;
  }
  return left + "+" + Math.abs(right);
}

function intDistractors(value: number, candidates: readonly number[]): string[] {
  const seen = new Set<string>();
  seen.add(String(value));
  const result: string[] = [];
  for (const candidate of candidates) {
    if (!Number.isFinite(candidate)) {
      continue;
    }
    const text = String(candidate);
    if (!seen.has(text)) {
      seen.add(text);
      result.push(text);
    }
    if (result.length >= 3) {
      return result;
    }
  }
  let offset = 3;
  while (result.length < 3) {
    for (const candidate of [value + offset, value - offset]) {
      const text = String(candidate);
      if (!seen.has(text)) {
        seen.add(text);
        result.push(text);
      }
      if (result.length >= 3) {
        break;
      }
    }
    offset += 1;
  }
  return result;
}

export function createDerivativeApplicationsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const a = tools.randInt(rng, 2, 4);
      const mid = tools.randInt(rng, -3, 3);
      const halfGap = tools.randInt(rng, 1, 4);
      const r1 = mid - halfGap;
      const r2 = mid + halfGap;
      const askMax = tools.pick(rng, ["max", "min"] as const) === "max";
      const ansNum = askMax ? r1 : r2;
      const other = askMax ? r2 : r1;
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = [
        {
          id: "swapped-extremum-type",
          answer: String(other),
          diagnosis:
            "The other critical point has the opposite sign change, so it gives the other type of extremum.",
        },
        {
          id: "used-midpoint",
          answer: String(mid),
          diagnosis:
            "The midpoint of the critical points is not a critical point itself; the extremum occurs at one of the roots.",
        },
      ];
      return tools.attachMentor(
        "transfer-deriv-apps-d1",
        {
          prompt:
            "The derivative is given by " +
            tex("f'(x)=" + a + factorTerm(r1) + factorTerm(r2)) +
            ". Find the exact x-coordinate of the local " +
            (askMax ? "maximum" : "minimum") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansNum, [other, mid, -ansNum, ansNum + 2, ansNum - 2]),
          ),
          hint:
            "Find where the derivative is zero, then use the sign change of the derivative at each critical point to identify the requested extremum.",
          steps: [
            "The critical points are " + tex("x=" + r1) + " and " + tex("x=" + r2) + ".",
            "The sign of " + tex("f'(x)") + " changes from positive to negative at " + tex("x=" + r1) + " and from negative to positive at " + tex("x=" + r2) + ".",
            askMax
              ? "A positive-to-negative sign change gives a local maximum, so the x-coordinate is " + tex("x=" + r1) + "."
              : "A negative-to-positive sign change gives a local minimum, so the x-coordinate is " + tex("x=" + r2) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const h = tools.pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6] as const);
      const b = tools.pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 5] as const);
      const constTerm = tools.pick(rng, [-3, -2, -1, 1, 2, 3, 4] as const);
      const fExpr =
        "x^3" + signedPart(-3 * h, "x^2") + signedPart(b, "x") + signedPart(constTerm, "");
      const firstDeriv = "3x^2" + signedPart(-6 * h, "x") + signedPart(b, "");
      const secondDeriv = "6x" + signedPart(-6 * h, "");
      const ans = String(h);
      const mistakes: MistakePattern[] = [
        {
          id: "sign-flip",
          answer: String(-h),
          diagnosis:
            "Moving the constant term across the equals sign flips its sign; the inflection point keeps the sign shown by the coefficient in the second derivative.",
        },
        {
          id: "tripled-coefficient",
          answer: String(3 * h),
          diagnosis:
            "The coefficient in front of x in the first derivative is not the inflection point; differentiate a second time before solving.",
        },
      ];
      return tools.attachMentor(
        "transfer-deriv-apps-d2",
        {
          prompt:
            "Consider " + tex("f(x)=" + fExpr) + ". Find the exact x-coordinate of the inflection point.",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(h, [-h, 3 * h, -3 * h, h + 2, h - 2])),
          hint:
            "Differentiate twice, set the second derivative equal to zero, and solve for x. An inflection point also requires the second derivative to change sign there.",
          steps: [
            "The first derivative is " + tex("f'(x)=" + firstDeriv) + ".",
            "The second derivative is " + tex("f''(x)=" + secondDeriv) + ".",
            "Set " + tex("f''(x)=0") + ", so " + tex(secondDeriv + "=0") + ", and solve to get " + tex("x=" + h) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const c = tools.pick(rng, [-4, -3, -2, -1, 1, 3, 5] as const);
    const halfGap = tools.randInt(rng, 1, 4);
    const p = c - halfGap;
    const q = c + halfGap;
    const a = tools.randInt(rng, 2, 4);
    let b = tools.pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 5] as const);
    const constTerm = tools.pick(rng, [-3, -2, -1, 1, 2, 3, 4] as const);
    let avgRate = 2 * a * c + b;
    const gap = q - p;
    while (avgRate === c || avgRate === gap) {
      b += 1;
      avgRate = 2 * a * c + b;
    }
    const fExpr = a + "x^2" + signedPart(b, "x") + signedPart(constTerm, "");
    const fp = a * p * p + b * p + constTerm;
    const fq = a * q * q + b * q + constTerm;
    const ans = String(c);
    const mistakes: MistakePattern[] = [
      {
        id: "used-average-rate",
        answer: String(avgRate),
        diagnosis:
          "The average rate of change is the value of the derivative at c, not the location c itself.",
      },
      {
        id: "used-interval-length",
        answer: String(gap),
        diagnosis:
          "The length of the interval is not the point where the derivative equals the average rate; find the midpoint location.",
      },
    ];
    return tools.attachMentor(
      "transfer-deriv-apps-d3",
      {
        prompt:
          "Let " +
          tex("f(x)=" + fExpr) +
          " on the interval " +
          tex("[" + p + "," + q + "]") +
          ". Find the exact value of c guaranteed by the Mean Value Theorem, where " +
          tex("f'(c)=(f(" + q + ")-f(" + p + "))/(" + subTerm(q, p) + ")") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, intDistractors(c, [avgRate, gap, -c, c + 2, c - 2])),
        hint:
          "For a quadratic, the Mean Value Theorem point is the midpoint of the interval. Verify it by comparing " +
          tex("f'(c)") +
          " with the average rate of change.",
        steps: [
          "Evaluate the endpoints: " + tex("f(" + p + ")=" + fp) + " and " + tex("f(" + q + ")=" + fq) + ".",
          "The average rate of change is " +
            tex("(" + subTerm(fq, fp) + ")/(" + subTerm(q, p) + ")=" + avgRate) +
            ".",
          "Since " +
            tex("f'(x)=" + 2 * a + "x" + signedPart(b, "")) +
            ", setting this equal to the average rate gives " +
            tex("c=" + c) +
            ", the midpoint of the interval.",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
