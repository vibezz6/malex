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

function buildDistractors(answer: number, candidates: number[]): string[] {
  const seen = new Set<number>();
  const chosen: number[] = [];
  for (const candidate of candidates) {
    if (candidate === answer) continue;
    if (!Number.isInteger(candidate)) continue;
    if (candidate < 0) continue;
    if (seen.has(candidate)) continue;
    seen.add(candidate);
    chosen.push(candidate);
    if (chosen.length >= 3) break;
  }
  let offset = 1;
  while (chosen.length < 3) {
    const up = answer + offset;
    if (up !== answer && !seen.has(up)) {
      seen.add(up);
      chosen.push(up);
    }
    if (chosen.length >= 3) break;
    const down = answer - offset;
    if (down >= 0 && down !== answer && !seen.has(down)) {
      seen.add(down);
      chosen.push(down);
    }
    offset += 1;
  }
  return chosen.slice(0, 3).map((value) => String(value));
}

export function createStatsProbabilityTransferGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "transfer-stats-prob-d1";
      const s1 = randInt(rng, 45, 75);
      const s2 = randInt(rng, 45, 75);
      const x = randInt(rng, 85, 100);
      const s3Base = randInt(rng, 45, 75);
      const delta = (4 - ((s1 + s2 + s3Base + x) % 4)) % 4;
      const s3 = s3Base + delta;
      const sum = s1 + s2 + s3;
      const target = (sum + x) / 4;
      const ans = String(x);
      const trapThree = 3 * target - sum;
      const meanThree = Math.round(sum / 3);
      const distractors = buildDistractors(x, [
        trapThree,
        meanThree,
        x + 10,
        x - 10,
        x + 5,
        x - 5,
        x + 15,
      ]);
      const mistakes: MistakePattern[] = [
        {
          id: "multiply-by-three",
          answer: String(trapThree),
          diagnosis: "Used three trials instead of four when building the total for the target mean.",
        },
        {
          id: "mean-of-three",
          answer: String(meanThree),
          diagnosis: "Averaged only the known scores and ignored the missing fourth score.",
        },
      ];
      return tools.attachMentor(
        patternId,
        {
          prompt: `Three trials scored ${tex("s_1=" + s1)}, ${tex("s_2=" + s2)}, and ${tex("s_3=" + s3)}. What fourth score ${tex("x")} gives a mean of ${tex("T=" + target)} across all four trials?`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, distractors),
          hint: `Build the four-trial total from the target mean, then subtract the known scores: ${tex("4\\times" + target)}`,
          steps: [
            `The four-trial total needed is ${tex("4\\times" + target + "=" + 4 * target)}.`,
            `Subtract the three known scores: ${tex("x=" + 4 * target + "-(s_1+s_2+s_3)")}.`,
            `The missing score is ${tex("x=" + x)}.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes
      );
    } else if (level === 2) {
      const patternId = "transfer-stats-prob-d2";
      const ratio = tools.pick(rng, [[1, 3], [3, 1], [1, 2], [2, 1], [2, 3], [3, 2]] as const);
      const baseN1 = ratio[0];
      const baseN2 = ratio[1];
      const mult = tools.pick(rng, [2, 3] as const);
      const n1 = baseN1 * mult;
      const n2 = baseN2 * mult;
      const m1 = randInt(rng, 10, 20);
      let d = randInt(rng, 3, 7);
      while (((n1 + n2) * d) % 2 !== 0) {
        d += 1;
      }
      const m2 = m1 + (n1 + n2) * d;
      const combined = m1 + n2 * d;
      const unweighted = m1 + ((n1 + n2) * d) / 2;
      const ans = String(combined);
      const distractors = buildDistractors(combined, [
        unweighted,
        m2,
        m1,
        combined + d,
        combined - d,
        combined + 5,
        combined - 5,
      ]);
      const mistakes: MistakePattern[] = [
        {
          id: "unweighted-mean",
          answer: String(unweighted),
          diagnosis: "Averaged the two group means without weighting them by group size.",
        },
        {
          id: "second-group-only",
          answer: String(m2),
          diagnosis: "Reported the second group's mean instead of combining both groups.",
        },
      ];
      return tools.attachMentor(
        patternId,
        {
          prompt: `Group A has ${tex("n_1=" + n1)} students with mean ${tex("m_1=" + m1)}. Group B has ${tex("n_2=" + n2)} students with mean ${tex("m_2=" + m2)}. What is the combined mean of all students?`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, distractors),
          hint: `Weight each group mean by its size: ${tex("(n_1m_1+n_2m_2)/(n_1+n_2)")}`,
          steps: [
            `The combined total is ${tex("n_1m_1+n_2m_2=" + n1 * m1 + "+" + n2 * m2 + "=" + (n1 * m1 + n2 * m2))}.`,
            `Divide by the total number of students: ${tex("(" + (n1 * m1 + n2 * m2) + ")/(" + n1 + "+" + n2 + ")")}.`,
            `The combined mean is ${tex("M=" + combined)}.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes
      );
    } else {
      const patternId = "transfer-stats-prob-d3";
      const k = tools.pick(rng, [2, 3, 4, 6, 7, 8] as const);
      const scale = tools.pick(rng, [1, 2, 4, 5] as const);
      const red = k * scale;
      const blue = (10 - k) * scale;
      const total = red + blue;
      const ansValue = k * 10;
      const ans = String(ansValue);
      const wrongDenominator = Math.round((100 * red) / (total - 1));
      const complement = 100 - ansValue;
      const distractors = buildDistractors(ansValue, [
        wrongDenominator,
        complement,
        red,
        ansValue + 10,
        ansValue - 10,
        ansValue + 5,
        ansValue - 5,
      ]);
      const mistakes: MistakePattern[] = [
        {
          id: "count-as-percent",
          answer: String(red),
          diagnosis: "Reported the red-ball count instead of converting the fraction to a percent.",
        },
        {
          id: "complement-probability",
          answer: String(complement),
          diagnosis: "Computed the probability of drawing a blue ball instead of a red ball.",
        },
      ];
      return tools.attachMentor(
        patternId,
        {
          prompt: `An urn contains ${tex("r=" + red)} red balls and ${tex("b=" + blue)} blue balls. One ball is drawn at random. What is the probability of drawing a red ball, expressed as a whole percent?`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, distractors),
          hint: `Divide the number of red balls by the total number of balls, then convert to a percent: ${tex("P(red)=r/(r+b)")}`,
          steps: [
            `The total number of balls is ${tex("r+b=" + red + "+" + blue + "=" + total)}.`,
            `The probability of red is ${tex("P(red)=" + red + "/" + total)}.`,
            `As a percent, this is ${tex("P(red)=" + ansValue + "\\%")}.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes
      );
    }
  };
}
