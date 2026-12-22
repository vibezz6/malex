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

function buildDistractors(answerNum: number, primary: readonly number[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  seen.add(String(answerNum));
  for (const candidate of primary) {
    const text = String(candidate);
    if (!seen.has(text)) {
      seen.add(text);
      result.push(text);
    }
  }
  let offset = 1;
  while (result.length < 3) {
    const text = String(answerNum + offset);
    if (!seen.has(text)) {
      seen.add(text);
      result.push(text);
    }
    offset += 1;
  }
  return result;
}

export function createBridgeDomainAsymptotesToLimitsGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const d = randInt(rng, 2, 5);
      const k = randInt(rng, 2, 9);
      const a = k * d;
      let b = randInt(rng, 1, 9);
      while (b === k || b === a || b === k + 1) {
        b = randInt(rng, 1, 9);
      }
      const e = randInt(rng, 1, 9);
      const f = randInt(rng, 1, 9);
      let c = randInt(rng, 1, 9);
      while (c === k * f) {
        c = randInt(rng, 1, 9);
      }
      const ans = String(k);
      const distractors = buildDistractors(k, [a, b]);
      const prompt =
        "A rational function has horizontal asymptote behavior controlled by its leading terms. The function is " +
        tex("f(x)=\\frac{" + a + "x^{2}+" + b + "x+" + c + "}{" + d + "x^{2}+" + e + "x+" + f + "}") +
        ". Find the exact integer value of the limit as " +
        tex("x") +
        " grows without bound toward positive infinity.";
      const hint =
        "Divide the numerator and denominator by " +
        tex("x^{2}") +
        ", then let " +
        tex("x") +
        " grow without bound. The constant and linear terms vanish in the limit.";
      const steps: string[] = [
        "Divide the top and bottom by " + tex("x^{2}") + ".",
        "The limit becomes the ratio of the leading coefficients, " + tex("\\frac{" + a + "}{" + d + "}") + ", because the remaining terms tend toward zero.",
        "Simplifying that ratio gives " + tex(String(k)) + ".",
      ];
      const draft: ProblemDraft = {
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "bridge-dom-asymp-d1-leading-coefficient",
          answer: String(a),
          diagnosis: "The leading coefficients must be divided, not taken alone. Dividing by the highest power leaves the ratio of those coefficients.",
        },
        {
          id: "bridge-dom-asymp-d1-middle-coefficient",
          answer: String(b),
          diagnosis: "The middle coefficient does not control end behavior. Only the leading terms survive as the input grows without bound.",
        },
      ];
      return tools.attachMentor("bridge-dom-asymp-d1", draft, mistakes);
    } else if (level === 2) {
      const r = randInt(rng, 5, 14);
      const s = randInt(rng, 1, r - 2);
      const ansNum = r - s;
      const ans = String(ansNum);
      const distractors = buildDistractors(ansNum, [r, 0, r + s]);
      const prompt =
        "The function " +
        tex("f(x)=\\frac{x^{2}-" + (r + s) + "x+" + r * s + "}{x-" + r + "}") +
        " has a removable hole at " +
        tex("x=" + r) +
        ". Find the exact integer value of the limit as " +
        tex("x") +
        " approaches " +
        tex(String(r)) +
        ".";
      const hint =
        "Factor the numerator and cancel the shared factor " +
        tex("x-" + r) +
        " before evaluating. Then substitute the input value into the simplified expression.";
      const steps: string[] = [
        "Factor the numerator as " + tex("(x-" + r + ")(x-" + s + ")") + ".",
        "Cancel the shared factor " + tex("x-" + r) + ", leaving " + tex("x-" + s) + ".",
        "Substitute " + tex("x=" + r) + " to obtain " + tex(String(ansNum)) + ".",
      ];
      const draft: ProblemDraft = {
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "bridge-dom-asymp-d2-hole-coordinate",
          answer: String(r),
          diagnosis: "The hole position is an input value, not the limiting output. After cancelling the shared factor, substitute the input to get the output height.",
        },
        {
          id: "bridge-dom-asymp-d2-indeterminate",
          answer: "0",
          diagnosis: "Stopping at an indeterminate form misses the cancellation. Factor and cancel first, then evaluate the simplified expression.",
        },
        {
          id: "bridge-dom-asymp-d2-sum",
          answer: String(r + s),
          diagnosis: "Adding the roots is not the same as evaluating after cancellation. The cancelled factor leaves a single linear expression to evaluate.",
        },
      ];
      return tools.attachMentor("bridge-dom-asymp-d2", draft, mistakes);
    } else {
      let a = 2;
      let m = 2;
      let c = 3;
      let kValue = 0;
      do {
        a = randInt(rng, 2, 6);
        m = randInt(rng, 2, 5);
        c = randInt(rng, 3, 12);
        kValue = a * a + c - m * a;
      } while (a === m || kValue < 2);
      const ans = String(kValue);
      const distractors = buildDistractors(kValue, [c, a * a + c]);
      const prompt =
        "A piecewise function equals " +
        tex(m + "x+k") +
        " for " +
        tex("x<" + a) +
        " and " +
        tex("x^{2}+" + c) +
        " for " +
        tex("x\\ge" + a) +
        ". A student set the two constants equal instead of equating the values at the joining point. Find the true exact integer constant " +
        tex("k") +
        " that makes the function continuous at the join.";
      const hint =
        "Evaluate both pieces at the joining input " +
        tex("x=" + a) +
        " and set the results equal. Then solve for the unknown constant.";
      const steps: string[] = [
        "At the join, the left piece gives " + tex(m + "x+k") + " evaluated at " + tex("x=" + a) + ", namely " + tex(m * a + "+k") + ".",
        "The right piece gives " + tex("x^{2}+" + c) + " evaluated at " + tex("x=" + a) + ", namely " + tex(String(a * a + c)) + ".",
        "Setting the values equal gives " + tex("k=" + (a * a + c) + "-" + m * a) + ", so " + tex("k=" + kValue) + ".",
      ];
      const draft: ProblemDraft = {
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "bridge-dom-asymp-d3-equated-constants",
          answer: String(c),
          diagnosis: "Equating only the constants ignores the variable terms. The two pieces must agree at the joining input, so evaluate both sides there.",
        },
        {
          id: "bridge-dom-asymp-d3-right-only",
          answer: String(a * a + c),
          diagnosis: "Using only the right-hand piece forgets the left-hand value. Subtract the left piece evaluated at the joining point to isolate the constant.",
        },
      ];
      return tools.attachMentor("bridge-dom-asymp-d3", draft, mistakes);
    }
  };
}
