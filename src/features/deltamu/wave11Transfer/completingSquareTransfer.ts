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

function signedPart(value: number): string {
  return value >= 0 ? `+${value}` : `-${-value}`;
}

function distinctDistractors(answer: number, candidates: readonly number[]): string[] {
  const seen = new Set<string>([String(answer)]);
  const result: string[] = [];
  for (const candidate of candidates) {
    if (result.length >= 3) {
      break;
    }
    const text = String(candidate);
    if (!seen.has(text)) {
      seen.add(text);
      result.push(text);
    }
  }
  let offset = 1;
  while (result.length < 3) {
    const upward = String(answer + offset);
    if (!seen.has(upward)) {
      seen.add(upward);
      result.push(upward);
    }
    if (result.length >= 3) {
      break;
    }
    const downward = String(answer - offset);
    if (!seen.has(downward)) {
      seen.add(downward);
      result.push(downward);
    }
    offset += 1;
  }
  return result;
}

export function createCompletingSquareTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "transfer-comp-sq-d1";
      const b = randInt(rng, 3, 8);
      let c = randInt(rng, 1, 30);
      while (c === b * b) {
        c = randInt(rng, 1, 30);
      }
      const k = c - b * b;
      const ans = String(k);

      const mistakes: MistakePattern[] = [
        {
          id: "transfer-comp-sq-d1-add-square",
          answer: String(c + b * b),
          diagnosis:
            "The square amount was added instead of being subtracted when the outside constant was balanced.",
        },
        {
          id: "transfer-comp-sq-d1-unsquared-coefficient",
          answer: String(c - 2 * b),
          diagnosis:
            "The coefficient was doubled instead of being squared before balancing the constant.",
        },
      ];

      const distractors = distinctDistractors(k, [c + b * b, c - 2 * b, b * b - c, c - b]);
      const choices = tools.makeChoices(rng, ans, distractors);

      const prompt = `Rewrite ${tex(`x^2+${2 * b}x+${c}`)} as ${tex(`(x+${b})^2+k`)} and give the exact integer value of ${tex("k")}.`;
      const hint = `Square half of the coefficient of ${tex("x")} and balance the square against the given constant.`;
      const steps = [
        `The coefficient of ${tex("x")} is ${tex(String(2 * b))}, so half of it is ${tex(String(b))}.`,
        `Add ${tex(String(b * b))} and subtract ${tex(String(b * b))} to form ${tex(`(x+${b})^2`)}.`,
        `This gives ${tex(`(x+${b})^2${signedPart(k)}`)}, so ${tex("k")} equals ${tex(String(k))}.`,
      ];

      const draft = {
        patternId,
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint,
        steps,
        formatConstraint: "evaluated-integer" as const,
        mistakePatterns: mistakes,
      };

      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "transfer-comp-sq-d2";
      const a = randInt(rng, 2, 5);
      const h = randInt(rng, 2, 6);
      const cValue = a * h * h;
      const ans = String(cValue);

      const mistakes: MistakePattern[] = [
        {
          id: "transfer-comp-sq-d2-forgot-leading-coefficient",
          answer: String(h * h),
          diagnosis:
            "The inner square was taken but the leading coefficient was not applied outside the square.",
        },
        {
          id: "transfer-comp-sq-d2-squared-leading-coefficient",
          answer: String(a * h * a * h),
          diagnosis:
            "The leading coefficient was squared together with the inner term instead of being factored outside once.",
        },
      ];

      const distractors = distinctDistractors(cValue, [h * h, a * a * h * h, a * h, 2 * a * h]);
      const choices = tools.makeChoices(rng, ans, distractors);

      const prompt = `Find the exact integer ${tex("c")} so that ${tex(`${a}x^2+${2 * a * h}x+c`)} equals ${tex(`${a}(x+${h})^2`)}.`;
      const hint = `Expand ${tex(`${a}(x+${h})^2`)} and match the constant term, scaling by the leading coefficient.`;
      const steps = [
        `Expanding the square gives ${tex(`${a}x^2+${2 * a * h}x+${a * h * h}`)}.`,
        `Match the constant term with ${tex("c")}.`,
        `Therefore ${tex("c")} equals ${tex(String(cValue))}.`,
      ];

      const draft = {
        patternId,
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint,
        steps,
        formatConstraint: "evaluated-integer" as const,
        mistakePatterns: mistakes,
      };

      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const patternId = "transfer-comp-sq-d3";
      const a = randInt(rng, 2, 5);
      const h = randInt(rng, 2, 5);
      const d = randInt(rng, 1, 20);
      const k = d - a * h * h;
      const ans = String(k);

      const mistakes: MistakePattern[] = [
        {
          id: "transfer-comp-sq-d3-only-inner-square",
          answer: String(d - h * h),
          diagnosis:
            "Only the inner square was balanced instead of the full amount scaled by the leading coefficient.",
        },
        {
          id: "transfer-comp-sq-d3-added-balanced-amount",
          answer: String(d + a * h * h),
          diagnosis:
            "The balanced amount was added instead of being subtracted from the given constant.",
        },
      ];

      const distractors = distinctDistractors(k, [d - h * h, d + a * h * h, d + h * h, d - a * h]);
      const choices = tools.makeChoices(rng, ans, distractors);

      const prompt = `A student rewrote ${tex(`${a}x^2-${2 * a * h}x+${d}`)} as ${tex(`${a}(x-${h})^2+k`)} but balanced only the inner square. Find the true exact integer value of ${tex("k")}.`;
      const hint = `Expand ${tex(`${a}(x-${h})^2`)} and compare its constant term with the given constant, scaling by the leading coefficient.`;
      const steps = [
        `Expanding gives ${tex(`${a}x^2-${2 * a * h}x+${a * h * h}`)}.`,
        `The balanced constant is ${tex(String(d))} minus ${tex(String(a * h * h))}.`,
        `Therefore ${tex("k")} equals ${tex(String(k))}.`,
      ];

      const draft = {
        patternId,
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint,
        steps,
        formatConstraint: "evaluated-integer" as const,
        mistakePatterns: mistakes,
      };

      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
