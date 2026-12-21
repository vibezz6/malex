import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function createBridgeLogsToImplicitLogDiffGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "bridge-logs-imp-d1";
      const a = randInt(rng, 3, 5);
      const b = randInt(rng, 2, 5);
      const answerNum = a + b;
      const ans = String(answerNum);
      const product = a * b;

      const pool = [String(product), String(a), String(b), String(answerNum + 1), String(answerNum - 1)];
      const distractors: string[] = [];
      for (const candidate of pool) {
        if (candidate !== ans && !distractors.includes(candidate)) {
          distractors.push(candidate);
        }
        if (distractors.length === 3) {
          break;
        }
      }
      const choices = tools.makeChoices(rng, ans, distractors);

      const draft = {
        prompt:
          "Expand " +
          tex("g(x)=\\ln\\left(e^{ax}(x+1)^b\\right)") +
          " with " +
          tex("a=" + a) +
          " and " +
          tex("b=" + b) +
          " using log rules, differentiate, and evaluate " +
          tex("g'(0)") +
          ". Give the exact integer value.",
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint:
          "First use " +
          tex("\\ln\\left(e^{ax}(x+1)^b\\right)=ax+b\\ln(x+1)") +
          " then differentiate term by term and substitute " +
          tex("x=0") +
          ".",
        steps: [
          "Expand with log rules: " + tex("g(x)=ax+b\\ln(x+1)") + ".",
          "Differentiate: " + tex("g'(x)=a+\\frac{b}{x+1}") + ".",
          "Evaluate at " + tex("x=0") + ": " + tex("g'(0)=a+b=" + answerNum) + ".",
        ],
        formatConstraint: "evaluated-integer" as const,
      };

      const mistakes: MistakePattern[] = [
        {
          id: "product-instead-of-sum",
          answer: String(product),
          diagnosis: "Multiplied the coefficients instead of adding the separate derivative contributions.",
        },
        {
          id: "dropped-log-term",
          answer: String(a),
          diagnosis: "Dropped the contribution from the logarithm term after expanding.",
        },
      ];

      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "bridge-logs-imp-d2";
      const aCoef = randInt(rng, 2, 3);
      const mRatio = randInt(rng, 2, 3);
      const y0 = randInt(rng, 1, 3);
      const x0 = mRatio * y0;
      const cValue = aCoef * x0 * x0 + y0 * y0;
      const slope = -aCoef * mRatio;
      const intercept = y0 - slope * x0;
      const ans = String(intercept);
      const wrongAdd = y0 + slope * x0;
      const wrongSwap = x0 - slope * y0;

      const distractors = [String(wrongAdd), String(wrongSwap), String(intercept + 1)];
      const choices = tools.makeChoices(rng, ans, distractors);

      const draft = {
        prompt:
          "For " +
          tex("ax^2+y^2=C") +
          " with " +
          tex("a=" + aCoef) +
          ", " +
          tex("C=" + cValue) +
          ", and the point " +
          tex("(" + x0 + "," + y0 + ")") +
          ", differentiate implicitly to find " +
          tex("\\frac{dy}{dx}") +
          " at that point, then find the y-intercept of the tangent line. Give the exact integer value.",
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint:
          "Differentiate " +
          tex("ax^2+y^2=C") +
          " implicitly with respect to " +
          tex("x") +
          ", solve for " +
          tex("\\frac{dy}{dx}") +
          ", then use " +
          tex("y-y_0=m(x-x_0)") +
          " and set " +
          tex("x=0") +
          ".",
        steps: [
          "Implicit differentiation gives " + tex("2ax+2y\\frac{dy}{dx}=0") + ".",
          "At the point, " +
            tex("\\frac{dy}{dx}=-" + aCoef * mRatio) +
            " because " +
            tex("x_0=" + x0) +
            " and " +
            tex("y_0=" + y0) +
            ".",
          "The tangent line intercept is " + tex("b=y_0-\\frac{dy}{dx}x_0=" + intercept) + ".",
        ],
        formatConstraint: "evaluated-integer" as const,
      };

      const mistakes: MistakePattern[] = [
        {
          id: "added-slope-product",
          answer: String(wrongAdd),
          diagnosis: "Added the slope product to the y-coordinate instead of subtracting it when finding the intercept.",
        },
        {
          id: "swapped-coordinates",
          answer: String(wrongSwap),
          diagnosis: "Swapped the coordinates when applying the tangent line equation.",
        },
      ];

      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const patternId = "bridge-logs-imp-d3";
      const k = randInt(rng, 2, 5);
      const aPow = randInt(rng, 2, 5);
      const bExp = randInt(rng, 3, 5);
      const answerNum = k * (aPow + bExp);
      const ans = String(answerNum);
      const sumOnly = aPow + bExp;
      const productWrong = k * aPow * bExp;

      const distractors = [String(sumOnly), String(productWrong), String(answerNum + 1)];
      const choices = tools.makeChoices(rng, ans, distractors);

      const draft = {
        prompt:
          "Use logarithmic differentiation for " +
          tex("f(x)=k(x+1)^a e^{bx}") +
          " with " +
          tex("k=" + k) +
          ", " +
          tex("a=" + aPow) +
          ", and " +
          tex("b=" + bExp) +
          " to find " +
          tex("f'(0)") +
          ". Give the exact integer value.",
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint:
          "Take " +
          tex("\\ln f(x)=\\ln k+a\\ln(x+1)+bx") +
          ", differentiate, multiply back by " +
          tex("f(x)") +
          ", and use " +
          tex("f(0)=k") +
          ".",
        steps: [
          "Logarithmic differentiation gives " + tex("\\frac{f'(x)}{f(x)}=\\frac{a}{x+1}+b") + ".",
          "Multiply by " +
            tex("f(x)") +
            " and evaluate at " +
            tex("x=0") +
            " using " +
            tex("f(0)=k") +
            ": " +
            tex("f'(0)=k(a+b)=" + answerNum) +
            ".",
        ],
        formatConstraint: "evaluated-integer" as const,
      };

      const mistakes: MistakePattern[] = [
        {
          id: "forgot-multiply-back",
          answer: String(sumOnly),
          diagnosis: "Forgot to multiply back by the original function value after logarithmic differentiation.",
        },
        {
          id: "multiplied-all-coefficients",
          answer: String(productWrong),
          diagnosis: "Multiplied all coefficients together instead of adding the separate derivative contributions.",
        },
      ];

      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
