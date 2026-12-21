import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function uniqueDistractors(answer: number, candidates: readonly number[]): string[] {
  const seen = new Set<number>([answer]);
  const out: string[] = [];
  for (const c of candidates) {
    if (!Number.isInteger(c) || c <= 0 || c >= 100 || seen.has(c)) continue;
    seen.add(c);
    out.push(String(c));
    if (out.length === 3) return out;
  }
  for (const offset of [10, -10, 5, -5, 15, -15, 20, -20, 4, -4, 8, -8]) {
    const c = answer + offset;
    if (c <= 0 || c >= 100 || seen.has(c)) continue;
    seen.add(c);
    out.push(String(c));
    if (out.length === 3) break;
  }
  return out;
}

function pickMistakes(
  answer: number,
  candidates: readonly { id: string; value: number; diagnosis: string }[],
): MistakePattern[] {
  const seen = new Set<number>([answer]);
  const out: MistakePattern[] = [];
  for (const c of candidates) {
    if (!Number.isInteger(c.value) || c.value < 0 || c.value > 100 || seen.has(c.value)) continue;
    seen.add(c.value);
    out.push({ id: c.id, answer: String(c.value), diagnosis: c.diagnosis });
    if (out.length === 2) break;
  }
  return out;
}

const LEVEL1_TABLES: ReadonlyArray<{ both: number; bOnly: number; aOnly: number }> = [
  { both: 4, bOnly: 16, aOnly: 20 },
  { both: 6, bOnly: 14, aOnly: 24 },
  { both: 8, bOnly: 12, aOnly: 22 },
  { both: 12, bOnly: 8, aOnly: 18 },
  { both: 14, bOnly: 6, aOnly: 16 },
  { both: 16, bOnly: 4, aOnly: 24 },
  { both: 6, bOnly: 19, aOnly: 15 },
  { both: 9, bOnly: 16, aOnly: 21 },
  { both: 12, bOnly: 13, aOnly: 28 },
  { both: 17, bOnly: 8, aOnly: 23 },
  { both: 21, bOnly: 4, aOnly: 19 },
  { both: 14, bOnly: 36, aOnly: 16 },
  { both: 19, bOnly: 31, aOnly: 11 },
  { both: 32, bOnly: 18, aOnly: 18 },
  { both: 37, bOnly: 13, aOnly: 13 },
];

const LEVEL2_COHORTS: ReadonlyArray<{ nPos: number; tp: number; fp: number }> = [
  { nPos: 20, tp: 15, fp: 10 },
  { nPos: 20, tp: 14, fp: 11 },
  { nPos: 20, tp: 17, fp: 8 },
  { nPos: 20, tp: 16, fp: 24 },
  { nPos: 20, tp: 18, fp: 22 },
  { nPos: 20, tp: 12, fp: 28 },
  { nPos: 25, tp: 20, fp: 30 },
  { nPos: 25, tp: 21, fp: 29 },
  { nPos: 40, tp: 30, fp: 20 },
  { nPos: 40, tp: 32, fp: 18 },
  { nPos: 40, tp: 36, fp: 14 },
  { nPos: 50, tp: 32, fp: 8 },
  { nPos: 50, tp: 34, fp: 6 },
];

const LEVEL3_TABLES: ReadonlyArray<{ ab: number; aOnly: number; bOnly: number }> = [
  { ab: 10, aOnly: 40, bOnly: 15 },
  { ab: 15, aOnly: 35, bOnly: 10 },
  { ab: 18, aOnly: 32, bOnly: 7 },
  { ab: 12, aOnly: 38, bOnly: 8 },
  { ab: 16, aOnly: 34, bOnly: 4 },
  { ab: 8, aOnly: 32, bOnly: 17 },
  { ab: 12, aOnly: 28, bOnly: 13 },
  { ab: 14, aOnly: 6, bOnly: 36 },
  { ab: 18, aOnly: 7, bOnly: 32 },
  { ab: 10, aOnly: 10, bOnly: 30 },
];

export function createConditionalBayesTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "transfer-cond-bayes-d1";
      const row = tools.pick(rng, LEVEL1_TABLES);
      const { both, bOnly, aOnly } = row;
      const totalB = both + bOnly;
      const neither = 100 - both - bOnly - aOnly;
      const ansNum = (100 * both) / totalB;
      const ans = String(ansNum);
      const complement = 100 - ansNum;
      const jointPct = both;

      const mistakes = pickMistakes(ansNum, [
        {
          id: "cond-joint-over-total",
          value: jointPct,
          diagnosis:
            "Dividing by the entire cohort gives the joint probability instead of restricting the denominator to the conditioned group.",
        },
        {
          id: "cond-complement",
          value: complement,
          diagnosis:
            "This gives the complement probability among the conditioned group rather than the probability of having both properties.",
        },
      ]);

      const distractors = uniqueDistractors(ansNum, [
        jointPct,
        complement,
        totalB,
        Math.round((100 * both) / (both + aOnly)),
        bOnly,
      ]);

      const draft: ProblemDraft = {
        prompt: `In a cohort of ${tex("100")} items, ${tex(String(both))} have both property ${tex("A")} and property ${tex("B")}, ${tex(String(bOnly))} have property ${tex("B")} without ${tex("A")}, ${tex(String(aOnly))} have property ${tex("A")} without ${tex("B")}, and ${tex(String(neither))} have neither. Find ${tex("P(A \\mid B)")} as an exact integer percent (enter the number only).`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `Conditioning on ${tex("B")} shrinks the denominator to only the ${tex(`${both}+${bOnly}=${totalB}`)} items with property ${tex("B")}.`,
        steps: [
          `Count all items with property ${tex("B")}: ${tex(`${both}+${bOnly}=${totalB}`)}.`,
          `Among those items, ${tex(String(both))} also have property ${tex("A")}.`,
          `Convert the conditional ratio to a percent: ${tex(`\\frac{${both}}{${totalB}}\\times 100\\%=${ansNum}\\%`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      return tools.attachMentor(patternId, draft, mistakes);
    }

    if (level === 2) {
      const patternId = "transfer-cond-bayes-d2";
      const row = tools.pick(rng, LEVEL2_COHORTS);
      const { nPos, tp, fp } = row;
      const nGood = 200 - nPos;
      const totalFlagged = tp + fp;
      const ansNum = (100 * tp) / totalFlagged;
      const sensPct = (100 * tp) / nPos;
      const falseRatePct = (100 * fp) / totalFlagged;
      const ans = String(ansNum);

      const mistakes = pickMistakes(ansNum, [
        {
          id: "bayes-sensitivity-trap",
          value: sensPct,
          diagnosis:
            "That is the sensor sensitivity among defective items, not the inverted posterior probability given a sensor flag.",
        },
        {
          id: "bayes-false-alarm-share",
          value: falseRatePct,
          diagnosis:
            "That is the false-alarm share among flagged items rather than the truly defective share.",
        },
      ]);

      const distractors = uniqueDistractors(ansNum, [
        sensPct,
        falseRatePct,
        Math.round((100 * tp) / 200),
        totalFlagged,
        nPos,
      ]);

      const draft: ProblemDraft = {
        prompt: `Out of ${tex("200")} tested items, ${tex(String(nPos))} are truly defective and ${tex(String(nGood))} are good. A sensor flags ${tex(String(tp))} of the defective items as true positives and raises ${tex(String(fp))} false positives among the good items. Given that an item was flagged, find ${tex("P(\\text{defective} \\mid \\text{flagged})")} as an exact integer percent (enter the number only).`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `Restrict to all flagged items (${tex(`${tp}+${fp}`)}), then divide true positives by that total flagged count.`,
        steps: [
          `Total flagged items equal true positives plus false positives: ${tex(`${tp}+${fp}=${totalFlagged}`)}.`,
          `Divide the true positives by all flagged items: ${tex(`\\frac{${tp}}{${totalFlagged}}`)}.`,
          `Convert to a percent: ${tex(`\\frac{${tp}}{${totalFlagged}}\\times 100\\%=${ansNum}\\%`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      return tools.attachMentor(patternId, draft, mistakes);
    }

    const patternId = "transfer-cond-bayes-d3";
    const row = tools.pick(rng, LEVEL3_TABLES);
    const { ab, aOnly, bOnly } = row;
    const totalMath = ab + aOnly;
    const totalMusic = ab + bOnly;
    const neither = 100 - ab - aOnly - bOnly;
    const ansNum = (100 * ab) / totalMusic;
    const swappedPct = (100 * ab) / totalMath;
    const ans = String(ansNum);

    const mistakes = pickMistakes(ansNum, [
      {
        id: "prosecutors-fallacy-swapped",
        value: swappedPct,
        diagnosis:
          "Conditioning on the wrong group swaps the two conditional probabilities and changes the denominator.",
      },
      {
        id: "joint-instead-of-conditional",
        value: ab,
        diagnosis:
          "Using the joint percent out of the whole school forgets to restrict the denominator to the Music group.",
      },
    ]);

    const distractors = uniqueDistractors(ansNum, [
      swappedPct,
      ab,
      100 - ansNum,
      totalMusic,
      totalMath,
    ]);

    const draft: ProblemDraft = {
      prompt: `In a survey of ${tex("100")} students, ${tex(String(ab))} study both Math and Music, ${tex(String(aOnly))} study Math only, ${tex(String(bOnly))} study Music only, and ${tex(String(neither))} study neither. A student computed ${tex("P(\\text{Music} \\mid \\text{Math})")} when asked for ${tex("P(\\text{Math} \\mid \\text{Music})")}. Find the true ${tex("P(\\text{Math} \\mid \\text{Music})")} as an exact integer percent (enter the number only).`,
      answer: ans,
      acceptableAnswers: [ans],
      choices: tools.makeChoices(rng, ans, distractors),
      hint: `Keep the given event in the denominator: divide the students in both clubs by all students studying Music (${tex(`${ab}+${bOnly}`)}).`,
      steps: [
        `Count everyone studying Music: ${tex(`${ab}+${bOnly}=${totalMusic}`)}.`,
        `Among Music students, ${tex(String(ab))} also study Math (swapping the condition would divide by ${tex(String(totalMath))} instead).`,
        `Compute ${tex(`P(\\text{Math}\\mid\\text{Music})=\\frac{${ab}}{${totalMusic}}\\times 100\\%=${ansNum}\\%`)}.`,
      ],
      formatConstraint: "evaluated-integer",
    };

    return tools.attachMentor(patternId, draft, mistakes);
  };
}
