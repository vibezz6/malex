import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function pickInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function fmtLine(m: number, b: number): string {
  if (m === 0) {
    return `y=${b}`;
  }
  const slopePart = m < 0 ? `-${Math.abs(m)}x` : `${m}x`;
  if (b === 0) {
    return `y=${slopePart}`;
  }
  const interceptPart = b < 0 ? `-${Math.abs(b)}` : `+${b}`;
  return `y=${slopePart}${interceptPart}`;
}

function threeDistractors(answerNum: number, seeds: number[]): string[] {
  const seen = new Set<string>([String(answerNum)]);
  const distractors: string[] = [];
  for (const seed of seeds) {
    if (distractors.length >= 3) {
      break;
    }
    const text = String(seed);
    if (!seen.has(text)) {
      seen.add(text);
      distractors.push(text);
    }
  }
  let offset = 2;
  while (distractors.length < 3) {
    const text = String(answerNum + offset);
    if (!seen.has(text)) {
      seen.add(text);
      distractors.push(text);
    }
    offset += 1;
  }
  return distractors;
}

export function createGraphingSystemsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "transfer-graphing-systems-d1";
      const d = pickInt(rng, 2, 5);
      const m = pickInt(rng, 2, 6);
      const b1 = pickInt(rng, 2, 5);
      const c = pickInt(rng, 3, 9);
      const k = m * d;
      const ans = String(k);
      const distractors = threeDistractors(k, [m, -k, k + 1, k - 1, m + d, -m, k + d]);
      const draft = {
        prompt: `The lines ${tex(`y=${m}x+${b1}`)} and ${tex(`kx-${d}y=${c}`)} are parallel for exactly one integer value of ${tex("k")}. The second line is not the same line as the first. Find ${tex("k")}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `Rewrite the second equation with ${tex("y")} isolated and compare slopes. The slope of the first line is ${tex(`${m}`)}.`,
        steps: [
          `Isolate ${tex("y")} in ${tex(`kx-${d}y=${c}`)} to get slope ${tex(`k/${d}`)}.`,
          `Parallel lines have equal slopes, so ${tex(`k/${d}=${m}`)}.`,
          `Multiply both sides by ${tex(`${d}`)} to obtain ${tex(`k=${k}`)}.`,
          "The intercepts differ, so the lines are parallel rather than coincident.",
        ],
        formatConstraint: "evaluated-integer" as const,
      };
      const mistakes: MistakePattern[] = [
        {
          id: "forget-scale-by-coefficient",
          answer: String(m),
          diagnosis:
            "Matching only the first slope value forgets to scale by the coefficient of the vertical term.",
        },
        {
          id: "sign-flip",
          answer: String(-k),
          diagnosis:
            "Flipping the sign reverses the direction of the slope and breaks parallelism.",
        },
        {
          id: "small-offset",
          answer: String(k + 1),
          diagnosis:
            "Changing the value by a small amount changes the slope and the lines will meet.",
        },
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "transfer-graphing-systems-d2";
      const x0 = pickInt(rng, 2, 8);
      const y0 = pickInt(rng, 2, 12);
      const m1 = pickInt(rng, 2, 5);
      const m2 = pickInt(rng, -3, 1);
      const b1 = y0 - m1 * x0;
      const b2 = y0 - m2 * x0;
      const answerNum = x0 + y0;
      const ans = String(answerNum);
      const distractors = threeDistractors(answerNum, [
        x0,
        y0,
        x0 + 1,
        y0 + 1,
        answerNum + 1,
        answerNum - 1,
        Math.abs(x0 - y0),
        x0 * y0,
      ]);
      const draft = {
        prompt: `The lines ${tex(fmtLine(m1, b1))} and ${tex(fmtLine(m2, b2))} meet at exactly one point. Find the sum of the coordinates of that intersection point.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `Set the two expressions for ${tex("y")} equal, solve for ${tex("x")}, then substitute back to find ${tex("y")}.`,
        steps: [
          `Equate the right sides and solve for ${tex("x")}.`,
          `The intersection point is ${tex(`(${x0},${y0})`)}.`,
          `Add the coordinates: ${tex(`${x0}+${y0}=${answerNum}`)}.`,
        ],
        formatConstraint: "evaluated-integer" as const,
      };
      const mistakes: MistakePattern[] = [
        {
          id: "only-horizontal-coordinate",
          answer: String(x0),
          diagnosis:
            "Returning only the horizontal coordinate forgets that the question asks for the sum of both coordinates.",
        },
        {
          id: "only-vertical-coordinate",
          answer: String(y0),
          diagnosis:
            "Returning only the vertical coordinate forgets that the question asks for the sum of both coordinates.",
        },
        {
          id: "difference-instead-of-sum",
          answer: String(answerNum - 1),
          diagnosis:
            "Subtracting instead of adding gives a difference rather than the requested sum.",
        },
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const patternId = "transfer-graphing-systems-d3";
      const a = pickInt(rng, 2, 5);
      const b = pickInt(rng, 2, 5);
      const c = pickInt(rng, 3, 9);
      const t = pickInt(rng, 2, 4);
      const answerNum = t * c;
      const ans = String(answerNum);
      const distractors = threeDistractors(answerNum, [
        c,
        c + t,
        answerNum + 1,
        answerNum - 1,
        t,
        c + 1,
        answerNum + t,
      ]);
      const draft = {
        prompt: `The lines ${tex(`${a}x+${b}y=${c}`)} and ${tex(`${t * a}x+${t * b}y=k`)} are the same line for exactly one integer value of ${tex("k")}. Find ${tex("k")}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `Coincident lines are exact scalar multiples, including the constant term. Scale the first equation by ${tex(`${t}`)}.`,
        steps: [
          `The second equation scales the left side by ${tex(`${t}`)}.`,
          `For coincidence the right side scales by the same factor: ${tex(`k=${t}\\cdot${c}`)}.`,
          `Therefore ${tex(`k=${answerNum}`)}.`,
        ],
        formatConstraint: "evaluated-integer" as const,
      };
      const mistakes: MistakePattern[] = [
        {
          id: "forget-scale-right-side",
          answer: String(c),
          diagnosis:
            "Multiplying only the left side by the scale factor leaves the right side unchanged and the lines stay parallel instead of coincident.",
        },
        {
          id: "add-instead-of-multiply",
          answer: String(c + t),
          diagnosis:
            "Adding the scale factor instead of multiplying changes the constant by the wrong amount.",
        },
        {
          id: "small-change-to-constant",
          answer: String(answerNum + 1),
          diagnosis:
            "Changing the constant slightly breaks the exact proportion and leaves only parallel lines.",
        },
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
