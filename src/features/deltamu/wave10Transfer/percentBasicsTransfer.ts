import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function integerDistractors(answer: number, candidates: readonly number[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  const consider = (candidate: number): void => {
    if (result.length >= 3) {
      return;
    }
    if (!Number.isInteger(candidate) || candidate <= 0) {
      return;
    }
    const text = String(candidate);
    if (candidate === answer || seen.has(text)) {
      return;
    }
    seen.add(text);
    result.push(text);
  };
  for (const candidate of candidates) {
    consider(candidate);
  }
  let offset = 10;
  while (result.length < 3) {
    consider(answer + offset);
    offset += 10;
  }
  return result;
}

type MistakeCandidate = {
  id: string;
  value: number;
  diagnosis: string;
};

function buildMistakes(
  answerNum: number,
  candidates: readonly MistakeCandidate[]
): MistakePattern[] {
  const seenValues = new Set<number>();
  const mistakes: MistakePattern[] = [];
  for (const candidate of candidates) {
    if (mistakes.length >= 2) {
      break;
    }
    if (
      !Number.isInteger(candidate.value) ||
      candidate.value <= 0 ||
      candidate.value === answerNum ||
      seenValues.has(candidate.value)
    ) {
      continue;
    }
    seenValues.add(candidate.value);
    mistakes.push({
      id: candidate.id,
      answer: String(candidate.value),
      diagnosis: candidate.diagnosis,
    });
  }
  let offset = 10;
  while (mistakes.length < 2) {
    const value = answerNum + offset;
    if (!seenValues.has(value)) {
      seenValues.add(value);
      mistakes.push({
        id: "nearby-value-" + String(offset),
        answer: String(value),
        diagnosis:
          "A nearby value does not satisfy the percent relationship in the problem; recompute using the fraction form of the percent.",
      });
    }
    offset += 10;
  }
  return mistakes;
}

export function createPercentBasicsTransferGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const p = tools.pick(rng, [10, 20, 25, 40, 50, 75, 80] as const);
      const W = tools.pick(rng, [20, 40, 60, 80, 100, 120, 140, 160, 180, 200] as const);
      const part = (p * W) / 100;
      const ansNum = W;
      const ans = String(W);
      const mistakes = buildMistakes(ansNum, [
        {
          id: "part-as-whole",
          value: part,
          diagnosis:
            "Treating the given part as the whole ignores the percent relationship between the part and the unknown number.",
        },
        {
          id: "complement-as-whole",
          value: W - part,
          diagnosis:
            "Using the complement of the given part does not recover the whole; the whole is found by dividing by the fraction form of the percent.",
        },
        {
          id: "percent-of-part",
          value: (part * p) / 100,
          diagnosis:
            "Taking a percent of the given part moves in the wrong direction; the unknown whole is found by dividing by the fraction form of the percent.",
        },
        {
          id: "doubled-part",
          value: part * 2,
          diagnosis:
            "Doubling the given part assumes the percent is one half, which is not true for every percent in this problem.",
        },
      ]);
      const distractors = integerDistractors(ansNum, [
        ...mistakes.map((m) => Number(m.answer)),
        W - part,
        part * 2,
        W + part,
        W + 20,
        part + 10,
        W - 20,
        W + 40,
        W + 10,
        W + 30,
        W + 50,
      ]);
      const draft: ProblemDraft = {
        patternId: "transfer-percent-basics-d1",
        prompt:
          "If " +
          tex(p + "\\%") +
          " of an unknown number is " +
          tex(String(part)) +
          ", what is the unknown number?",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Divide the given part by the fraction form of the percent, rather than taking a percent of the part itself.",
        steps: [
          "Write " + tex(p + "\\%") + " as the fraction " + tex(p + "/100") + ".",
          "Set up " + tex(part + " = (" + p + "/100) \\times W") + " and solve for " + tex("W") + ".",
          "Dividing by the fraction gives the whole " + tex(String(W)) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };
      tools.attachMentor("transfer-percent-basics-d1", draft, mistakes);
      draft.mistakePatterns = mistakes;
      return draft;
    } else if (level === 2) {
      const p1 = tools.pick(rng, [10, 20, 25, 40, 50, 60, 80] as const);
      const p2 = tools.pick(rng, [10, 20, 25, 40, 50, 60, 80] as const);
      const validK: number[] = [2, 3, 4, 5, 6, 7, 8].filter(
        (k) => (p1 * p2 * k) % 100 === 0
      );
      const k = tools.pick(rng, validK);
      const W = 100 * k;
      const ansNum = (p1 * p2 * W) / 10000;
      const ans = String(ansNum);
      const adding = (p1 + p2) * k;
      const firstOnly = p1 * k;
      const secondOnly = p2 * k;
      const mistakes = buildMistakes(ansNum, [
        {
          id: "adding-percents",
          value: adding,
          diagnosis:
            "Adding the percents combines successive percents incorrectly; percents applied in sequence multiply as fractions.",
        },
        {
          id: "first-percent-only",
          value: firstOnly,
          diagnosis:
            "Applying only the first percent stops before the second percent acts on the reduced amount.",
        },
        {
          id: "second-percent-only",
          value: secondOnly,
          diagnosis:
            "Applying only the second percent skips the first percent, which changes the amount the second percent acts on.",
        },
      ]);
      const distractors = integerDistractors(ansNum, [
        ...mistakes.map((m) => Number(m.answer)),
        adding,
        firstOnly,
        secondOnly,
        ansNum + 10,
        ansNum + 20,
        ansNum + 30,
        ansNum + 40,
        ansNum + 50,
        W,
      ]);
      const draft: ProblemDraft = {
        patternId: "transfer-percent-basics-d2",
        prompt:
          "Find " +
          tex(p1 + "\\%") +
          " of " +
          tex(p2 + "\\%") +
          " of " +
          tex(String(W)) +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Apply the percents one after the other by multiplying their fraction forms, rather than adding the percent values.",
        steps: [
          "Write the percents as fractions " + tex(p1 + "/100") + " and " + tex(p2 + "/100") + ".",
          "Multiply both fractions by the whole: " + tex(p1 + "/100 \\times " + p2 + "/100 \\times " + String(W)) + ".",
          "The simplified result is " + tex(String(ansNum)) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };
      tools.attachMentor("transfer-percent-basics-d2", draft, mistakes);
      draft.mistakePatterns = mistakes;
      return draft;
    } else {
      const p = tools.pick(rng, [10, 20, 25, 30, 40, 60, 70, 75, 80, 90] as const);
      const W = tools.pick(rng, [20, 40, 60, 80, 100, 120, 140, 160, 180, 200] as const);
      const red = (p * W) / 100;
      const blue = ((100 - p) * W) / 100;
      const ansNum = blue;
      const ans = String(blue);
      const patternId = "transfer-percent-basics-d" + String(level);
      const mistakes = buildMistakes(ansNum, [
        {
          id: "red-share-instead-of-blue",
          value: red,
          diagnosis:
            "Computing the red share answers for the wrong color; the blue count uses the complement percent.",
        },
        {
          id: "whole-group-as-answer",
          value: W,
          diagnosis:
            "Reporting the whole group counts every item instead of only the items that are not red.",
        },
        {
          id: "percent-value-as-count",
          value: 100 - p,
          diagnosis:
            "Using the complement percent itself as a count ignores the size of the whole group.",
        },
      ]);
      const distractors = integerDistractors(ansNum, [
        ...mistakes.map((m) => Number(m.answer)),
        red,
        W,
        blue + 10,
        blue + 20,
        red + 10,
        blue + 30,
        blue + 40,
        blue + 50,
        W + 20,
      ]);
      const draft: ProblemDraft = {
        patternId,
        prompt:
          "A group has " +
          tex(String(W)) +
          " items. " +
          tex(p + "\\%") +
          " are red and the rest are blue. How many items are blue?",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Use the complement percent for blue, since blue items are the ones that are not red.",
        steps: [
          "The blue percent is " + tex("100 - " + p + " = " + String(100 - p)) + ".",
          "Compute " + tex(String(100 - p) + "\\%") + " of " + tex(String(W)) + ": " + tex(String(100 - p) + "/100 \\times " + String(W)) + ".",
          "The blue count is " + tex(String(blue)) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };
      tools.attachMentor(patternId, draft, mistakes);
      draft.mistakePatterns = mistakes;
      return draft;
    }
  };
}
