import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string { return "$" + math.trim() + "$"; }

function distinctDistractors(candidates: number[], correct: number): string[] {
  const seen = new Set<string>();
  seen.add(String(correct));
  const result: string[] = [];
  for (const candidate of candidates) {
    if (result.length === 3) {
      break;
    }
    const text = String(candidate);
    if (!seen.has(text)) {
      seen.add(text);
      result.push(text);
    }
  }
  let next = correct + 1;
  while (result.length < 3) {
    const text = String(next);
    if (!seen.has(text)) {
      seen.add(text);
      result.push(text);
    }
    next += 1;
  }
  return result;
}

export function createInfiniteSeriesTransferGenerator(tools: CalcExpansionTools): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const r = tools.pick(rng, [3, 4, 5] as const);
      const m = tools.pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10] as const);
      const a = m * (r - 1);
      const ansNum = m * r;
      const ans = String(ansNum);
      const distractors = distinctDistractors([m, a, ansNum + 1], ansNum);
      const patternId = "transfer-series-d1";
      const draft: ProblemDraft = {
        prompt: "Evaluate the geometric sum " + tex("\\sum_{n=0}^{\\infty} " + String(a) + "(\\frac{1}{" + String(r) + "})^{n}") + " and give the exact integer total.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "For a series beginning at the opening index, multiply the leading term by " + tex("\\frac{r}{r-1}") + " to find the total.",
        steps: [
          "Identify " + tex("a=" + String(a)) + " and " + tex("r=" + String(r)) + " from the sum.",
          "Use the opening-index geometric formula " + tex("S=a\\cdot\\frac{r}{r-1}") + ".",
          "Substitute the values to get " + tex("S=" + String(ansNum)) + ", the exact integer total."
        ],
        formatConstraint: "evaluated-integer"
      };
      const mistakes: MistakePattern[] = [
        {
          id: "series-start-at-one",
          answer: String(m),
          diagnosis: "Starting the index at the next value drops the leading term and shrinks the total."
        },
        {
          id: "series-first-term-only",
          answer: String(a),
          diagnosis: "Returning only the leading term ignores every later term in the infinite sum."
        }
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const r = tools.pick(rng, [3, 4, 5] as const);
      const m = tools.pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const);
      const a = m * (r - 1);
      const ansNum = m;
      const ans = String(ansNum);
      const distractors = distinctDistractors([m * r, a, ansNum + 1], ansNum);
      const patternId = "transfer-series-d2";
      const draft: ProblemDraft = {
        prompt: "Evaluate the geometric sum " + tex("\\sum_{n=1}^{\\infty} " + String(a) + "(\\frac{1}{" + String(r) + "})^{n}") + " and give the exact integer total.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "When the index starts one step later, the first term is scaled by " + tex("\\frac{1}{r}") + ", so use " + tex("S=\\frac{a}{r-1}") + ".",
        steps: [
          "Identify " + tex("a=" + String(a)) + " and " + tex("r=" + String(r)) + " from the sum.",
          "Use the shifted-index formula " + tex("S=\\frac{a}{r-1}") + " because the first term is scaled.",
          "Substitute the values to get " + tex("S=" + String(ansNum)) + ", the exact integer total."
        ],
        formatConstraint: "evaluated-integer"
      };
      const mistakes: MistakePattern[] = [
        {
          id: "series-zero-formula",
          answer: String(m * r),
          diagnosis: "Using the formula for a series starting at the opening index inflates the first term."
        },
        {
          id: "series-first-term-only",
          answer: String(a),
          diagnosis: "Returning only the coefficient ignores the tail of the infinite sum."
        }
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const start = tools.pick(rng, [2, 3, 4, 5] as const);
      const m = tools.pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10] as const);
      const k = start * m;
      const ansNum = m;
      const ans = String(ansNum);
      const distractors = distinctDistractors([k, ansNum + 1, ansNum - 1], ansNum);
      const patternId = "transfer-series-d3";
      const draft: ProblemDraft = {
        prompt: "Evaluate the telescoping sum " + tex("\\sum_{n=" + String(start) + "}^{\\infty} \\frac{" + String(k) + "}{n(n+1)}") + " and give the exact integer total. Do not assume the opening index; use the actual starting index shown.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Telescoping leaves a tail equal to " + tex("\\frac{" + String(k) + "}{" + String(start) + "}") + " for the actual starting index.",
        steps: [
          "Identify " + tex("k=" + String(k)) + " and the starting value " + tex("n=" + String(start)) + " from the sum.",
          "Partial fractions telescope to a tail of " + tex("\\frac{k}{" + String(start) + "}") + ".",
          "Substitute the values to get " + tex("S=" + String(ansNum)) + ", the exact integer total."
        ],
        formatConstraint: "evaluated-integer"
      };
      const mistakes: MistakePattern[] = [
        {
          id: "telescoping-start-at-one",
          answer: String(k),
          diagnosis: "Assuming the series begins at the opening index makes the surviving tail equal the whole coefficient."
        },
        {
          id: "telescoping-off-by-one",
          answer: String(ansNum + 1),
          diagnosis: "Counting one extra surviving term shifts the tail by a single unit."
        }
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
