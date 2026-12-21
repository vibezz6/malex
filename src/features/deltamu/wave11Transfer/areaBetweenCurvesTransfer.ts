import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createAreaBetweenCurvesTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const pickInt = (rng: Rng, min: number, max: number): number => {
    const values: number[] = [];
    for (let value = min; value <= max; value += 1) {
      values.push(value);
    }
    return tools.pick(rng, values);
  };

  const distinctDistractors = (
    answer: number,
    candidates: number[],
  ): string[] => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const candidate of candidates) {
      const text = String(candidate);
      if (text === String(answer)) {
        continue;
      }
      if (seen.has(text)) {
        continue;
      }
      seen.add(text);
      result.push(text);
      if (result.length === 3) {
        break;
      }
    }
    let offset = 7;
    while (result.length < 3) {
      const text = String(answer + offset);
      if (text !== String(answer) && !seen.has(text)) {
        seen.add(text);
        result.push(text);
      }
      offset += 11;
    }
    return result;
  };

  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "transfer-area-vol-d1";
      const w = tools.pick(rng, [2, 4, 6, 8]);
      const m2 = tools.pick(rng, [1, 2, 3, 4, 5]);
      const m1Values: number[] = [];
      for (let value = 1; value <= 6; value += 1) {
        if (value > m2) {
          m1Values.push(value);
        }
      }
      const m1 = tools.pick(rng, m1Values);
      const b2 = tools.pick(rng, [1, 2, 3, 4, 5, 6, 7]);
      const b1Values: number[] = [];
      for (let value = 1; value <= 8; value += 1) {
        if (value > b2) {
          b1Values.push(value);
        }
      }
      const b1 = tools.pick(rng, b1Values);

      const diffM = m1 - m2;
      const diffB = b1 - b2;
      const slopeTerm = (diffM * w * w) / 2;
      const gapTerm = diffB * w;
      const area = slopeTerm + gapTerm;
      const ans = String(area);
      const sumSlopeValue = ((m1 + m2) * w * w) / 2 + gapTerm;

      const choices = tools.makeChoices(
        rng,
        ans,
        distinctDistractors(area, [-area, slopeTerm, gapTerm, sumSlopeValue]),
      );

      const mistakes: MistakePattern[] = [
        {
          id: "reversed-lines",
          answer: String(-area),
          diagnosis:
            "Reversing the order of the lines gives a negative result instead of subtracting the lower line from the upper line.",
        },
        {
          id: "forget-constant-gap",
          answer: String(slopeTerm),
          diagnosis:
            "Keeping only the slope part of the gap forgets the constant vertical gap between the lines.",
        },
        {
          id: "sum-of-slopes",
          answer: String(sumSlopeValue),
          diagnosis:
            "Adding the slopes instead of subtracting them makes the vertical gap too large.",
        },
      ];

      const draft: ProblemDraft = {
        patternId,
        prompt: `Find the exact area between the upper line ${tex(`y=${m1}x+${b1}`)} and the lower line ${tex(`y=${m2}x+${b2}`)} on the interval ${tex(`[0,${w}]`)}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint: `Subtract the lower line from the upper line to get a linear gap, then integrate that gap across the interval ${tex(`[0,${w}]`)}.`,
        steps: [
          `The vertical gap is ${tex(`(${diffM})x+${diffB}`)} after subtracting the lower line from the upper line.`,
          `Integrate the gap term by term from ${tex("0")} to ${tex(`${w}`)} and evaluate the antiderivative at the endpoints.`,
          `The exact area is ${tex(`${area}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
        mistakePatterns: [],
      };

      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "transfer-area-vol-d2";
      const a = tools.pick(rng, [2, 3, 4, 5, 6]);
      const b = pickInt(rng, 2, 2 * a);
      const lineCoeff = 6 * a;
      const lineOnly = 3 * a * b * b;
      const parabolaOnly = b * b * b;
      const area = lineOnly - parabolaOnly;
      const ans = String(area);
      const sumValue = lineOnly + parabolaOnly;

      const choices = tools.makeChoices(
        rng,
        ans,
        distinctDistractors(area, [-area, lineOnly, sumValue, parabolaOnly]),
      );

      const mistakes: MistakePattern[] = [
        {
          id: "reversed-curves",
          answer: String(-area),
          diagnosis:
            "Reversing the curves gives a negative result instead of subtracting the lower curve from the upper curve.",
        },
        {
          id: "line-only",
          answer: String(lineOnly),
          diagnosis:
            "Integrating only the upper curve forgets to subtract the lower curve from the gap.",
        },
        {
          id: "add-lower-curve",
          answer: String(sumValue),
          diagnosis:
            "Adding the lower curve instead of subtracting it makes the gap too large.",
        },
      ];

      const draft: ProblemDraft = {
        patternId,
        prompt: `Find the exact area between the line ${tex(`y=${lineCoeff}x`)} and the parabola ${tex("y=3x^2")} on the interval ${tex(`[0,${b}]`)}. Use the line as the upper curve and subtract the parabola.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint: `Subtract the parabola from the line to form the gap ${tex(`${lineCoeff}x-3x^2`)}, then integrate term by term over the interval ${tex(`[0,${b}]`)}.`,
        steps: [
          `The gap is ${tex(`${lineCoeff}x-3x^2`)} because the line is above the parabola on this interval.`,
          `Integrate term by term from ${tex("0")} to ${tex(`${b}`)} and evaluate the antiderivative at the endpoints.`,
          `The exact area is ${tex(`${area}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
        mistakePatterns: [],
      };

      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const patternId = "transfer-area-vol-d3";
      const r = pickInt(rng, 2, 5);
      const outer = pickInt(rng, r + 2, r + 5);
      const h = pickInt(rng, 2, 6);
      const coefficient = h * (outer * outer - r * r);
      const ans = String(coefficient);
      const flawed = h * (outer - r) * (outer - r);
      const diskOnly = h * outer * outer;
      const sumSquares = h * (outer * outer + r * r);

      const choices = tools.makeChoices(
        rng,
        ans,
        distinctDistractors(coefficient, [flawed, diskOnly, sumSquares]),
      );

      const mistakes: MistakePattern[] = [
        {
          id: "squared-difference",
          answer: String(flawed),
          diagnosis:
            "Squaring the difference of the radii is not the same as subtracting the squares of the radii for a washer.",
        },
        {
          id: "disk-only",
          answer: String(diskOnly),
          diagnosis:
            "Using only the outer radius ignores the missing inner disk of the washer.",
        },
        {
          id: "add-squares",
          answer: String(sumSquares),
          diagnosis:
            "Adding the squares instead of subtracting them treats the inner region as solid material.",
        },
      ];

      const draft: ProblemDraft = {
        patternId,
        prompt: `A flat region between the horizontal lines ${tex(`y=${outer}`)} and ${tex(`y=${r}`)} on the interval ${tex(`[0,${h}]`)} is revolved around the x-axis. Find the exact integer coefficient ${tex("K")} in ${tex("V=K\\pi")} for the resulting washer volume.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint: `The outer radius is ${tex(`${outer}`)} and the inner radius is ${tex(`${r}`)}, so the washer cross-section uses ${tex("R^2-r^2")} rather than the squared difference of the radii.`,
        steps: [
          `The outer radius is ${tex(`${outer}`)} and the inner radius is ${tex(`${r}`)} for the washer.`,
          `Multiply the washer factor ${tex(`(${outer}^2-${r}^2)`)} by the length ${tex(`${h}`)} to form the coefficient.`,
          `The exact coefficient is ${tex(`K=${coefficient}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
        mistakePatterns: [],
      };

      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
