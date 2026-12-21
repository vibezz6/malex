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

function distinctIntegerDistractors(
  candidates: readonly number[],
  answer: number,
): string[] {
  const seen = new Set<number>();
  const result: string[] = [];
  for (const candidate of candidates) {
    if (
      !Number.isInteger(candidate) ||
      candidate === answer ||
      candidate <= 0 ||
      seen.has(candidate)
    ) {
      continue;
    }
    seen.add(candidate);
    result.push(String(candidate));
    if (result.length === 3) {
      return result;
    }
  }
  let offset = 1;
  while (result.length < 3) {
    const candidate = answer + offset;
    offset += 1;
    if (candidate > 0 && !seen.has(candidate)) {
      seen.add(candidate);
      result.push(String(candidate));
    }
  }
  return result;
}

function integerMistake(
  id: string,
  value: number,
  diagnosis: string,
  answer: number,
): MistakePattern | null {
  if (!Number.isInteger(value) || value <= 0 || value === answer) {
    return null;
  }
  return { id, answer: String(value), diagnosis };
}

function collectMistakes(
  candidates: readonly (MistakePattern | null)[],
): MistakePattern[] {
  const seen = new Set<string>();
  const mistakes: MistakePattern[] = [];
  for (const candidate of candidates) {
    if (candidate === null || seen.has(candidate.answer)) {
      continue;
    }
    seen.add(candidate.answer);
    mistakes.push(candidate);
  }
  return mistakes;
}

export function createSurfaceAreaVolumeTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "transfer-sa-vol-d1";
      const pair = tools.pick(rng, [
        [2, 2],
        [3, 6],
        [6, 3],
        [6, 6],
        [8, 8],
      ]);
      const l = pair[0];
      const w = pair[1];
      let h: number;
      if (l === 6 && w === 6) {
        h = tools.pick(rng, [3, 6, 9]);
      } else if (l === 8 && w === 8) {
        h = tools.pick(rng, [2, 4, 6, 8]);
      } else {
        h = randInt(rng, 2, 9);
      }

      const surfaceArea = 2 * l * w + 2 * (l + w) * h;
      const ans = String(h);

      const mistakes = collectMistakes([
        integerMistake(
          "forget-top-and-bottom",
          surfaceArea / (2 * (l + w)),
          `Forgetting to subtract the top and bottom faces leaves extra area in the side calculation for ${tex("h")}.`,
          h,
        ),
        integerMistake(
          "divide-by-base-area",
          surfaceArea / (l * w),
          `Dividing ${tex("SA")} by base area confuses surface area with volume and ignores the vertical side faces.`,
          h,
        ),
        integerMistake(
          "forget-side-factor",
          2 * h,
          `Forgetting the factor of two for the side faces doubles the height estimate for ${tex("h")}.`,
          h,
        ),
        integerMistake(
          "extra-step-height",
          h + 2,
          `Adding an extra step to the height overlooks the exact side-area division for ${tex("h")}.`,
          h,
        ),
        integerMistake(
          "one-less-height",
          h - 1,
          `Subtracting one from the height underestimates the remaining side area for ${tex("h")}.`,
          h,
        ),
      ]);

      const distractors = distinctIntegerDistractors(
        [
          surfaceArea / (2 * (l + w)),
          surfaceArea / (l * w),
          2 * h,
          h + 1,
          h + 2,
          h - 1,
        ],
        h,
      );
      const draft: ProblemDraft = {
        patternId,
        prompt: `A rectangular prism has length ${tex("l=" + l)} and width ${tex("w=" + w)}. Its total surface area is ${tex("SA=" + surfaceArea)}. Use ${tex("SA=2lw+2(l+w)h")} to find the height ${tex("h")}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `First remove the top and bottom faces with ${tex("2lw")}, then divide by ${tex("2(l+w)")}.`,
        steps: [
          `Subtract the top and bottom areas using ${tex("2lw=" + 2 * l * w)}.`,
          `Divide the remaining side area by ${tex("2(l+w)=" + 2 * (l + w))} to isolate ${tex("h")}.`,
          `The height is ${tex("h=" + h)}.`,
        ],
        formatConstraint: "evaluated-integer",
        mistakePatterns: mistakes,
      };
      return tools.attachMentor(patternId, draft, mistakes);
    }

    if (level === 2) {
      const patternId = "transfer-sa-vol-d2";
      const v0 = randInt(rng, 3, 12);
      const k = randInt(rng, 2, 4);
      const ansNum = v0 * k * k * k;
      const ans = String(ansNum);
      const linearMistake = v0 * k;
      const squareMistake = v0 * k * k;

      const mistakes = collectMistakes([
        integerMistake(
          "linear-volume-scaling",
          linearMistake,
          `Multiplying volume by the linear factor alone treats volume as a one-dimensional quantity for ${tex("k")}.`,
          ansNum,
        ),
        integerMistake(
          "square-volume-scaling",
          squareMistake,
          `Multiplying volume by the square of the linear factor treats volume as a two-dimensional quantity for ${tex("k")}.`,
          ansNum,
        ),
        integerMistake(
          "add-scale-factor",
          v0 + k * k * k,
          `Adding the cubed scale factor instead of multiplying confuses scaling with translation for ${tex("V")}.`,
          ansNum,
        ),
        integerMistake(
          "one-less-cube",
          v0 * (k - 1) * (k - 1) * (k - 1),
          `Cubing one less than the scale factor underestimates the enlarged volume for ${tex("V")}.`,
          ansNum,
        ),
      ]);

      const distractors = distinctIntegerDistractors(
        [linearMistake, squareMistake, v0 + k * k * k, v0 * (k - 1) * (k - 1) * (k - 1), ansNum - 1],
        ansNum,
      );
      const draft: ProblemDraft = {
        patternId,
        prompt: `A solid has volume ${tex("V=" + v0)}. Every linear dimension is multiplied by ${tex("k=" + k)}. Find the new volume.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `Volume scales by the cube of the linear scale factor, so use ${tex("V'=Vk^3")}.`,
        steps: [
          `Cube the linear scale factor using ${tex("k^3=" + k * k * k)}.`,
          `Multiply the original volume by that factor using ${tex("V'=" + v0 + "\\times" + k * k * k)}.`,
          `The new volume is ${tex("V'=" + ansNum)}.`,
        ],
        formatConstraint: "evaluated-integer",
        mistakePatterns: mistakes,
      };
      return tools.attachMentor(patternId, draft, mistakes);
    }

    const patternId = "transfer-sa-vol-d3";
    const triple = tools.pick(rng, [
      [2, 3, 4],
      [3, 3, 5],
      [2, 4, 5],
      [3, 4, 4],
    ]);
    const l = triple[0];
    const w = triple[1];
    const h = triple[2];
    const k = tools.pick(rng, [2, 3]);
    const originalVolume = l * w * h;
    const originalSurfaceArea = 2 * (l * w + l * h + w * h);
    const ansNum = originalVolume * k * k * k;
    const ans = String(ansNum);
    const linearMistake = originalVolume * k;
    const squareMistake = originalVolume * k * k;
    const surfaceScalingMistake = originalSurfaceArea * k * k;

    const mistakes = collectMistakes([
      integerMistake(
        "linear-volume-scaling",
        linearMistake,
        `Scaling volume by the linear factor alone ignores the three dimensions for ${tex("k")}.`,
        ansNum,
      ),
      integerMistake(
        "square-volume-scaling",
        squareMistake,
        `Scaling volume by the square of the factor uses surface-area scaling instead of volume scaling for ${tex("k")}.`,
        ansNum,
      ),
      integerMistake(
        "surface-area-value",
        surfaceScalingMistake,
        `Using the scaled surface area as a volume mixes area units with volume units for ${tex("V")}.`,
        ansNum,
      ),
      integerMistake(
        "original-volume-plus-scale",
        originalVolume + k * k * k,
        `Adding the cubed scale factor instead of multiplying confuses scaling with translation for ${tex("V")}.`,
        ansNum,
      ),
    ]);

    const distractors = distinctIntegerDistractors(
      [linearMistake, squareMistake, surfaceScalingMistake, originalVolume + k * k * k, ansNum - 1],
      ansNum,
    );
    const draft: ProblemDraft = {
      patternId,
      prompt: `A rectangular prism has length ${tex("l=" + l)}, width ${tex("w=" + w)}, and height ${tex("h=" + h)}. Every linear dimension is multiplied by ${tex("k=" + k)}. Find the new volume.`,
      answer: ans,
      acceptableAnswers: [ans],
      choices: tools.makeChoices(rng, ans, distractors),
      hint: `First find the original volume, then multiply by ${tex("k^3")}, not by ${tex("k")} or ${tex("k^2")}.`,
      steps: [
        `Find the original volume using ${tex("V=lwh=" + originalVolume)}.`,
        `Cube the linear scale factor using ${tex("k^3=" + k * k * k)}.`,
        `Multiply to get the new volume, ${tex("V'=" + ansNum)}.`,
      ],
      formatConstraint: "evaluated-integer",
      mistakePatterns: mistakes,
    };
    return tools.attachMentor(patternId, draft, mistakes);
  };
}
