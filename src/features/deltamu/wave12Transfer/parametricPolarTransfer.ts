import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intIn(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function threeDistractors(candidates: number[], correct: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const candidate of candidates) {
    if (candidate === correct || candidate <= 0) {
      continue;
    }
    const value = String(candidate);
    if (seen.has(value)) {
      continue;
    }
    seen.add(value);
    out.push(value);
    if (out.length === 3) {
      return out;
    }
  }
  let extra = correct + 10;
  while (out.length < 3) {
    const value = String(extra);
    if (!seen.has(value) && extra !== correct) {
      seen.add(value);
      out.push(value);
    }
    extra += 1;
  }
  return out;
}

export function createParametricPolarTransferGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const a = intIn(rng, 2, 5);
      const m = intIn(rng, 2, 7);
      const b = m * a;
      const x0 = intIn(rng, 1, 8);
      const y0 = intIn(rng, 1, 8);
      const ans = String(m);
      const distractors = threeDistractors([b, m + 1, y0, x0, a, m + 2, b - 1, m - 1], m);

      const mistakes: MistakePattern[] = [
        {
          id: "param-polar-d1-returns-vertical-rate",
          answer: String(b),
          diagnosis:
            "Reporting the vertical rate alone skips dividing by the horizontal rate to form the slope " +
            tex("dy/dx") +
            ".",
        },
        {
          id: "param-polar-d1-off-by-one",
          answer: String(m + 1),
          diagnosis:
            "Adding a unit to the quotient confuses a rate ratio with a shifted value; the ratio itself is the slope " +
            tex("dy/dx") +
            ".",
        },
      ];

      const draft: ProblemDraft = {
        prompt:
          "A particle moves with " +
          tex("x(t)=" + a + "t+" + x0) +
          " and " +
          tex("y(t)=" + b + "t+" + y0) +
          ". The traced path is a straight line. Find the exact integer slope of that line.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Differentiate both parametric equations, then form the ratio of the two rates, as in " +
          tex("dy/dx") +
          " = " +
          tex("(dy/dt)/(dx/dt)") +
          ".",
        steps: [
          "Differentiate to get " + tex("dx/dt=" + a) + " and " + tex("dy/dt=" + b) + ".",
          "Form the ratio " + tex("dy/dx") + " = " + tex(b + "/" + a) + ".",
          "Simplify the ratio to obtain the slope " + tex(String(m)) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };

      return tools.attachMentor("transfer-param-polar-d1", draft, mistakes);
    } else if (level === 2) {
      const triple = tools.pick(
        rng,
        [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [12, 16, 20], [7, 24, 25]] as const
      );
      const absX: number = triple[0];
      const absY: number = triple[1];
      const r: number = triple[2];
      const signX = rng() < 0.5 ? -1 : 1;
      const signY = rng() < 0.5 ? -1 : 1;
      const x = signX * absX;
      const y = signY * absY;
      const ans = String(r);
      const distractors = threeDistractors(
        [absX + absY, r * r, absX, absY, r + 1, r - 1, absX + 1, absY + 1],
        r
      );

      const mistakes: MistakePattern[] = [
        {
          id: "param-polar-d2-manhattan-sum",
          answer: String(absX + absY),
          diagnosis:
            "Adding the absolute coordinates measures a taxicab-style total, not the straight-line radius; combine squares and take the root for " +
            tex("r") +
            ".",
        },
        {
          id: "param-polar-d2-forgot-square-root",
          answer: String(r * r),
          diagnosis:
            "Leaving the squared total unrooted reports a squared radius, not the radius itself; take the square root to recover " +
            tex("r") +
            ".",
        },
      ];

      const draft: ProblemDraft = {
        prompt:
          "A point has Cartesian coordinates " +
          tex("(" + x + "," + y + ")") +
          ". Its polar radius " +
          tex("r") +
          " satisfies " +
          tex("r=\\sqrt{x^2+y^2}") +
          ". Find the exact positive integer polar radius.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Square each coordinate, add the squares, then take the positive square root for " + tex("r") + ".",
        steps: [
          "Square the coordinates to get " + tex("(" + x + ")^2") + " and " + tex("(" + y + ")^2") + ".",
          "Add the squares to get " + tex(String(absX * absX + absY * absY)) + ".",
          "Take the positive square root to obtain " + tex("r=" + r) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };

      return tools.attachMentor("transfer-param-polar-d2", draft, mistakes);
    } else {
      const a = intIn(rng, 2, 5);
      const k = intIn(rng, 2, 5);
      const t0 = intIn(rng, 2, 6);
      const c = intIn(rng, 1, 9);
      const trueSlope = 2 * k * t0;
      const ans = String(trueSlope);
      const distractors = threeDistractors(
        [2 * k * a * t0, k * t0, a, t0, c, trueSlope + 1, trueSlope + 2, 2 * k],
        trueSlope
      );

      const mistakes: MistakePattern[] = [
        {
          id: "param-polar-d3-forgot-divide-by-dxdt",
          answer: String(2 * k * a * t0),
          diagnosis:
            "The derivative with respect to time is not the slope with respect to horizontal position; divide by the horizontal rate, as in " +
            tex("dy/dx") +
            ".",
        },
        {
          id: "param-polar-d3-dropped-power-factor",
          answer: String(k * t0),
          diagnosis:
            "Dropping the power-rule factor of two understates the vertical rate before dividing by the horizontal rate for " +
            tex("dy/dx") +
            ".",
        },
      ];

      const draft: ProblemDraft = {
        prompt:
          "A curve is given by " +
          tex("x(t)=" + a + "t") +
          " and " +
          tex("y(t)=" + k * a + "t^2+" + c) +
          " at " +
          tex("t=" + t0) +
          ". A student found " +
          tex("dy/dt=" + 2 * k * a * t0) +
          " but forgot to divide by " +
          tex("dx/dt=" + a) +
          ". Find the true exact integer slope " +
          tex("dy/dx") +
          " at that instant.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Divide the time derivative by the horizontal rate, as in " +
          tex("(dy/dt)/(dx/dt)") +
          ", before evaluating at the given instant.",
        steps: [
          "The horizontal rate is " + tex("dx/dt=" + a) + ".",
          "Divide " + tex("dy/dt=" + 2 * k * a * t0) + " by " + tex("dx/dt=" + a) + " to form " + tex("dy/dx") + ".",
          "Simplify to " + tex(String(trueSlope)) + " at the given instant.",
        ],
        formatConstraint: "evaluated-integer",
      };

      return tools.attachMentor("transfer-param-polar-d3", draft, mistakes);
    }
  };
}
