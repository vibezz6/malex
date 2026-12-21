import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createImplicitLogDiffTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "transfer-implicit-log-d1";
      let m: number = tools.pick(rng, [1, 2, 3, 4, 5] as const);
      const y0: number = tools.pick(rng, [2, 3, 4] as const);
      const a: number = tools.pick(rng, [1, 2, 3] as const);
      if (a === 1 && m === 1) {
        m = 2;
      }
      const x0 = m * y0;
      const product = a * m;
      const ansInt = -product;
      const ans = String(ansInt);
      const cValue = a * x0 * x0 + y0 * y0;
      const equation = `${a}x^{2}+y^{2}=${cValue}`;
      const prompt = `Find ${tex("\\frac{dy}{dx}")} for ${tex(equation)} at the point ${tex(`(${x0},${y0})`)}. Give the exact slope.`;
      const hint = `Differentiate implicitly with respect to ${tex("x")}, then isolate ${tex("\\frac{dy}{dx}")} and substitute the given point.`;
      const steps = [
        `Differentiate both sides with respect to ${tex("x")}.`,
        `${tex(`${2 * a}x+2y\\frac{dy}{dx}=0`)}`,
        `Solve for ${tex("\\frac{dy}{dx}")} and substitute ${tex(`x=${x0}`)} and ${tex(`y=${y0}`)}.`,
        `The slope at the point is ${tex(ans)}.`,
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "implicit-sign-drop",
          answer: String(product),
          diagnosis: "Dropping the negative sign reverses the slope even though the magnitudes match.",
        },
        {
          id: "implicit-ratio-inversion",
          answer: `-${1}/${product}`,
          diagnosis: "Inverting the ratio swaps the roles of the variables instead of isolating the derivative correctly.",
        },
        {
          id: "implicit-cancellation-error",
          answer: String(ansInt + 1),
          diagnosis: "The matching factors of two on both sides cancel, so treating one side differently distorts the ratio.",
        },
      ];
      const draft: ProblemDraft = {
        patternId,
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, [
          String(product),
          `-${1}/${product}`,
          String(ansInt + 1),
        ]),
        hint,
        steps,
        formatConstraint: "evaluated-integer",
      };
      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "transfer-implicit-log-d2";
      const x0: number = tools.pick(rng, [2, 3, 4, 5] as const);
      const q: number = tools.pick(rng, [2, 3, 4, 5, 6] as const);
      let k: number = tools.pick(rng, [1, 2, 3, 4, 5] as const);
      let y0 = q * x0 - k;
      if (y0 <= 0 || k === q * x0 || k === (q - 1) * x0) {
        k = 1;
        y0 = q * x0 - k;
      }
      const ansInt = -q;
      const ans = String(ansInt);
      const cValue = x0 * y0 + k * x0;
      const equation = k === 1 ? `xy+x=${cValue}` : `xy+${k}x=${cValue}`;
      const prompt = `Find ${tex("\\frac{dy}{dx}")} for ${tex(equation)} at the point ${tex(`(${x0},${y0})`)}. Give the exact slope.`;
      const hint = `Use the product rule on the first term, differentiate the remaining term, then isolate ${tex("\\frac{dy}{dx}")}.`;
      const steps = [
        `Differentiate implicitly with respect to ${tex("x")}.`,
        `${tex(`y+x\\frac{dy}{dx}+${k}=0`)}`,
        `Solve for ${tex("\\frac{dy}{dx}")} and substitute ${tex(`x=${x0}`)} and ${tex(`y=${y0}`)}.`,
        `The slope at the point is ${tex(ans)}.`,
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "implicit-sign-flip",
          answer: String(q),
          diagnosis: "Flipping the final sign reverses the slope even though the isolated ratio has the right magnitude.",
        },
        {
          id: "implicit-missing-product-term",
          answer: `-${k}/${x0}`,
          diagnosis: "Forgetting the product rule term loses a contribution from the product, so the isolated derivative is too small in magnitude.",
        },
        {
          id: "implicit-extra-constant",
          answer: String(ansInt + 1),
          diagnosis: "Keeping an extra constant contribution after isolating the derivative shifts the slope by a small amount instead of cancelling cleanly.",
        },
      ];
      const draft: ProblemDraft = {
        patternId,
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, [
          String(q),
          `-${k}/${x0}`,
          String(ansInt + 1),
        ]),
        hint,
        steps,
        formatConstraint: "evaluated-integer",
      };
      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const patternId = "transfer-implicit-log-d3";
      const a: number = tools.pick(rng, [2, 3, 4, 5, 6, 7] as const);
      let b: number = tools.pick(rng, [2, 3, 4, 5, 6, 7] as const);
      if (a === b) {
        b = b === 7 ? 6 : b + 1;
      }
      if (a * b === a + b) {
        b = b === 7 ? 6 : b + 1;
      }
      const ansInt = a + b;
      const ans = String(ansInt);
      const functionExpr = `f(x)=(x+1)^{${a}}e^{${b}x}`;
      const prompt = `Let ${tex(functionExpr)}. Find ${tex("f'(0)")} using logarithmic differentiation and give the exact integer value.`;
      const hint = `Take the natural logarithm first, differentiate both sides, then use the fact that the function value at the origin is one.`;
      const steps = [
        `Take the natural logarithm: ${tex(`\\ln f(x)=${a}\\ln(x+1)+${b}x`)}`,
        `Differentiate implicitly: ${tex(`\\frac{f'(x)}{f(x)}=${a}\\frac{1}{x+1}+${b}`)}`,
        `At ${tex("x=0")}, ${tex("f(0)=1")} and ${tex(`\\frac{f'(0)}{f(0)}=${a}+${b}`)}.`,
        `Therefore ${tex(`f'(0)=${ans}`)}.`,
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "log-product-instead-of-sum",
          answer: String(a * b),
          diagnosis: "Multiplying the exponents instead of adding their contributions confuses the sum of separate logarithmic derivatives.",
        },
        {
          id: "log-missing-exponential",
          answer: String(a),
          diagnosis: "Forgetting the exponential factor loses its constant contribution to the logarithmic derivative.",
        },
        {
          id: "log-missing-power",
          answer: String(b),
          diagnosis: "Forgetting the power factor loses its contribution at the evaluation point, leaving only the other term.",
        },
      ];
      const draft: ProblemDraft = {
        patternId,
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, [String(a * b), String(a), String(b)]),
        hint,
        steps,
        formatConstraint: "evaluated-integer",
      };
      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
