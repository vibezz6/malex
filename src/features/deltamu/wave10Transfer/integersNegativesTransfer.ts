import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function rangeInclusive(min: number, max: number): number[] {
  const values: number[] = [];
  for (let value = min; value <= max; value += 1) {
    values.push(value);
  }
  return values;
}

function uniqueDistractors(answer: number, candidates: number[]): string[] {
  const seen = new Set<string>([String(answer)]);
  const result: string[] = [];
  for (const candidate of candidates) {
    const value = String(candidate);
    if (seen.has(value)) {
      continue;
    }
    seen.add(value);
    result.push(value);
    if (result.length === 3) {
      return result;
    }
  }
  let offset = 1;
  while (result.length < 3) {
    for (const delta of [offset, -offset]) {
      if (result.length >= 3) {
        break;
      }
      const value = String(answer + delta);
      if (!seen.has(value)) {
        seen.add(value);
        result.push(value);
      }
    }
    offset += 1;
  }
  return result;
}

function selectMistakes(
  answer: string,
  raw: MistakePattern[],
  fallbacks: MistakePattern[],
): MistakePattern[] {
  const seen = new Set<string>([answer]);
  const result: MistakePattern[] = [];
  for (const mistake of [...raw, ...fallbacks]) {
    if (seen.has(mistake.answer)) {
      continue;
    }
    seen.add(mistake.answer);
    result.push(mistake);
    if (result.length === 2) {
      return result;
    }
  }
  return result;
}

function ensureMistakePatterns(
  draft: ProblemDraft,
  answer: string,
  distractors: string[],
): void {
  const existing: MistakePattern[] = [];
  const seen = new Set<string>([answer]);
  for (const mistake of draft.mistakePatterns ?? []) {
    if (
      typeof mistake.id !== "string" ||
      mistake.id.trim().length === 0 ||
      typeof mistake.answer !== "string" ||
      mistake.answer.trim().length === 0 ||
      typeof mistake.diagnosis !== "string" ||
      mistake.diagnosis.trim().length === 0 ||
      seen.has(mistake.answer)
    ) {
      continue;
    }
    seen.add(mistake.answer);
    existing.push(mistake);
  }
  if (existing.length >= 1) {
    draft.mistakePatterns = existing;
    return;
  }

  const fallback: MistakePattern[] = [];
  const used = new Set<string>([answer]);
  for (const distractor of distractors) {
    if (used.has(distractor)) {
      continue;
    }
    used.add(distractor);
    fallback.push({
      id: `common-sign-slip-${fallback.length + 1}`,
      answer: distractor,
      diagnosis:
        "This answer results from a common sign or operation slip when working with negative integers.",
    });
    if (fallback.length === 2) {
      break;
    }
  }
  let offset = 1;
  while (fallback.length < 2) {
    for (const delta of [offset, -offset]) {
      if (fallback.length >= 2) {
        break;
      }
      const candidate = String(Number(answer) + delta);
      if (used.has(candidate)) {
        continue;
      }
      used.add(candidate);
      fallback.push({
        id: `common-sign-slip-${fallback.length + 1}`,
        answer: candidate,
        diagnosis:
          "This answer results from a common sign or operation slip when working with negative integers.",
      });
    }
    offset += 1;
  }
  draft.mistakePatterns = fallback;
}

export function createIntegersNegativesTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "transfer-integers-negatives-d1";
      const a = tools.pick(rng, rangeInclusive(3, 18));
      const b = tools.pick(rng, rangeInclusive(3, 18));
      const ansNum = a + b;
      const ans = String(ansNum);
      const distractors = uniqueDistractors(ansNum, [
        Math.abs(b - a),
        -(a + b),
        a - b,
        b - a,
        ansNum + 1,
        ansNum - 1,
      ]);

      const draft: ProblemDraft = {
        patternId,
        prompt: `A point at ${tex(`-${a}`)} and a point at ${tex(`${b}`)} lie on the same number line. Find the exact positive distance between them.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `Measure from ${tex(`-${a}`)} up to zero, then from zero to ${tex(`${b}`)}, and add those two lengths.`,
        steps: [
          `The distance from ${tex(`-${a}`)} to zero is ${tex(`${a}`)}.`,
          `The distance from zero to ${tex(`${b}`)} is ${tex(`${b}`)}.`,
          `Add across zero: ${tex(`${a} + ${b} = ${a + b}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes = selectMistakes(
        ans,
        [
          {
            id: "subtracting-across-zero",
            answer: String(Math.abs(b - a)),
            diagnosis:
              "Distance across zero adds the absolute values instead of subtracting the signed values.",
          },
          {
            id: "negative-distance",
            answer: String(-(a + b)),
            diagnosis:
              "Distance on the number line is always a positive length, never negative.",
          },
        ],
        [
          {
            id: "using-one-endpoint-only",
            answer: String(b),
            diagnosis:
              "Both endpoints contribute to the gap across zero, so one endpoint alone cannot give the distance.",
          },
          {
            id: "adding-an-extra-unit",
            answer: String(a + b + 1),
            diagnosis:
              "A distance is the exact gap between the points, so adding an extra unit overshoots the gap.",
          },
        ],
      );

      tools.attachMentor(patternId, draft, mistakes);
      ensureMistakePatterns(draft, ans, distractors);
      return draft;
    } else if (level === 2) {
      const patternId = "transfer-integers-negatives-d2";
      const a = tools.pick(rng, rangeInclusive(4, 15));
      const m = tools.pick(rng, rangeInclusive(-3, 6));
      const ansNum = 2 * m + a;
      const ans = String(ansNum);
      const distractors = uniqueDistractors(ansNum, [
        m + a,
        2 * m - a,
        ansNum + 1,
        ansNum - 1,
        m - a,
        2 * m,
      ]);

      const draft: ProblemDraft = {
        patternId,
        prompt: `The midpoint between ${tex(`-${a}`)} and an unknown integer ${tex(`x`)} is ${tex(`${m}`)}. Find the unknown integer ${tex(`x`)}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `Write the midpoint as an average of the two endpoints, then solve for ${tex(`x`)} by undoing the average and moving the known endpoint.`,
        steps: [
          `The midpoint equation is ${tex(`(-${a} + x) / 2 = ${m}`)}.`,
          `Multiply both sides by ${tex(`2`)} to get ${tex(`-${a} + x = ${2 * m}`)}.`,
          `Add ${tex(`${a}`)} to both sides to isolate ${tex(`x`)}: ${tex(`x = ${ansNum}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes = selectMistakes(
        ans,
        [
          {
            id: "forgetting-to-double-midpoint",
            answer: String(m + a),
            diagnosis:
              "The midpoint must be doubled before undoing the addition of the known endpoint.",
          },
          {
            id: "sign-slip-on-known-endpoint",
            answer: String(2 * m - a),
            diagnosis:
              "Moving the known negative endpoint to the other side reverses its sign, so its magnitude is added.",
          },
        ],
        [
          {
            id: "subtracting-endpoint-magnitude",
            answer: String(m - a),
            diagnosis:
              "Subtracting the endpoint magnitude moves in the wrong direction when undoing the midpoint equation.",
          },
          {
            id: "doubling-the-known-endpoint",
            answer: String(2 * m + 2 * a),
            diagnosis:
              "The known endpoint enters only once in the midpoint equation, so doubling it overcounts its effect.",
          },
        ],
      );

      tools.attachMentor(patternId, draft, mistakes);
      ensureMistakePatterns(draft, ans, distractors);
      return draft;
    } else {
      const patternId = `transfer-integers-negatives-d${level}`;
      const a = tools.pick(rng, rangeInclusive(3, 15));
      const r = tools.pick(rng, rangeInclusive(4, 20));
      const d = tools.pick(rng, rangeInclusive(3, 18));
      const ansNum = -a + r - d;
      const ans = String(ansNum);
      const distractors = uniqueDistractors(ansNum, [
        a + r - d,
        -a - r + d,
        -a + r + d,
        -a - r - d,
        ansNum + 1,
        ansNum - 1,
      ]);

      const draft: ProblemDraft = {
        patternId,
        prompt: `A temperature starts at ${tex(`-${a}`)} degrees, rises by ${tex(`${r}`)} degrees, then drops by ${tex(`${d}`)} degrees. A student ignored the starting negative sign and got ${tex(`${a + r - d}`)} degrees. Find the true final temperature.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `Keep the starting sign negative, add the rise, and subtract the drop, in that order.`,
        steps: [
          `Start at ${tex(`-${a}`)} degrees.`,
          `After the rise, the temperature is ${tex(`-${a} + ${r} = ${-a + r}`)} degrees.`,
          `After the drop, the final temperature is ${tex(`-${a} + ${r} - ${d} = ${ansNum}`)} degrees.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes = selectMistakes(
        ans,
        [
          {
            id: "ignoring-starting-negative-sign",
            answer: String(a + r - d),
            diagnosis:
              "The starting temperature was negative, so ignoring that sign shifts the whole calculation in the wrong direction.",
          },
          {
            id: "reversing-rise-and-drop",
            answer: String(-a - r + d),
            diagnosis:
              "A rise should add and a drop should subtract, so reversing both changes gives the opposite movement.",
          },
        ],
        [
          {
            id: "keeping-the-drop-positive",
            answer: String(-a + r + d),
            diagnosis:
              "A drop lowers the temperature, so its sign must stay negative in the final calculation.",
          },
          {
            id: "reversing-both-changes",
            answer: String(-a - r - d),
            diagnosis:
              "Both the rise and the drop were given the wrong direction, so neither change is applied correctly.",
          },
        ],
      );

      tools.attachMentor(patternId, draft, mistakes);
      ensureMistakePatterns(draft, ans, distractors);
      return draft;
    }
  };
}
