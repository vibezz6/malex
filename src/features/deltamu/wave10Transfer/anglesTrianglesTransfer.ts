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
  const result: string[] = [];
  const seen = new Set<string>([String(answer)]);
  for (const candidate of candidates) {
    if (!Number.isInteger(candidate) || candidate < 1 || candidate > 175) {
      continue;
    }
    const text = String(candidate);
    if (seen.has(text)) {
      continue;
    }
    seen.add(text);
    result.push(text);
    if (result.length === 3) {
      return result;
    }
  }
  const offsets = [-10, 10, -20, 20, -15, 15, -5, 5, -25, 25, -30, 30, 1, -1, 2, -2];
  for (const offset of offsets) {
    const candidate = answer + offset;
    if (candidate < 1 || candidate > 175) {
      continue;
    }
    const text = String(candidate);
    if (seen.has(text)) {
      continue;
    }
    seen.add(text);
    result.push(text);
    if (result.length === 3) {
      return result;
    }
  }
  for (let candidate = 1; candidate <= 175 && result.length < 3; candidate += 1) {
    const text = String(candidate);
    if (seen.has(text)) {
      continue;
    }
    seen.add(text);
    result.push(text);
  }
  return result;
}

export function createAnglesTrianglesTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const a = randInt(rng, 25, 75);
      let b = randInt(rng, 25, 75);
      while (
        a === b ||
        a + b === 90 ||
        2 * a + b === 180 ||
        a + 2 * b === 180 ||
        b === 2 * a ||
        a === 2 * b
      ) {
        b = randInt(rng, 25, 75);
      }
      const answerValue = a + b;
      const ans = String(answerValue);
      const distractors = buildDistractors(answerValue, [
        180 - a - b,
        Math.abs(a - b),
        180 - a,
        180 - b,
        a,
        b,
      ]);
      const draft: ProblemDraft = {
        patternId: "transfer-angles-triangles-d1",
        prompt: `A triangle has two remote interior angles of ${tex(`${a}^\\circ`)} and ${tex(`${b}^\\circ`)}. Find the measure of the exterior angle at the third vertex, in degrees.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `An exterior angle equals the sum of the two remote interior angles: ${tex(`${a}^\\circ+${b}^\\circ`)}.`,
        steps: [
          `Identify the two remote interior angles: ${tex(`${a}^\\circ`)} and ${tex(`${b}^\\circ`)}.`,
          "Apply the exterior-angle theorem: add the remote interior angles.",
          `${tex(`${a}^\\circ+${b}^\\circ=${answerValue}^\\circ`)}. The exterior angle measures ${tex(`${answerValue}^\\circ`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakeCandidates: MistakePattern[] = [
        {
          id: "third-interior-instead-of-exterior",
          answer: String(180 - a - b),
          diagnosis:
            "This computes the third interior angle instead of taking its supplement as the exterior angle.",
        },
        {
          id: "single-remote-angle",
          answer: String(a),
          diagnosis:
            "This uses only one remote interior angle instead of adding both remote interior angles.",
        },
        {
          id: "other-single-remote-angle",
          answer: String(b),
          diagnosis:
            "This uses only the other remote interior angle instead of adding both remote interior angles.",
        },
        {
          id: "subtracted-remote-angles",
          answer: String(Math.abs(a - b)),
          diagnosis:
            "This subtracts the remote interior angles instead of adding them for the exterior angle.",
        },
      ];
      return { ...draft, mistakePatterns: mistakeCandidates };
    }

    if (level === 2) {
      const a = randInt(rng, 25, 55);
      let b = randInt(rng, 25, 55);
      while (a === b || a + b === 90) {
        b = randInt(rng, 25, 55);
      }
      const exterior = a + b;
      const answerValue = b;
      const ans = String(answerValue);
      const distractors = buildDistractors(answerValue, [
        180 - exterior,
        a,
        180 - a,
        180 - b,
        exterior,
        180 - a - b,
      ]);
      const draft: ProblemDraft = {
        patternId: "transfer-angles-triangles-d2",
        prompt: `An exterior angle of a triangle measures ${tex(`${exterior}^\\circ`)}. One remote interior angle measures ${tex(`${a}^\\circ`)}. Find the measure of the other remote interior angle, in degrees.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `Subtract the known remote interior angle from the exterior angle: ${tex(`${exterior}^\\circ-${a}^\\circ`)}.`,
        steps: [
          `The exterior angle equals the sum of the two remote interior angles: ${tex(`${exterior}^\\circ=${a}^\\circ+${b}^\\circ`)}.`,
          "Subtract the known remote interior angle from both sides.",
          `${tex(`${exterior}^\\circ-${a}^\\circ=${answerValue}^\\circ`)}. The other remote interior angle measures ${tex(`${answerValue}^\\circ`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakeCandidates: MistakePattern[] = [
        {
          id: "third-interior-instead-of-remote",
          answer: String(180 - exterior),
          diagnosis:
            "This computes the third interior angle instead of finding the other remote interior angle.",
        },
        {
          id: "repeated-known-remote-angle",
          answer: String(a),
          diagnosis:
            "This repeats the known remote interior angle instead of subtracting it from the exterior angle.",
        },
        {
          id: "supplement-of-known-remote",
          answer: String(180 - a),
          diagnosis:
            "This takes the supplement of the known remote interior angle instead of subtracting it from the exterior angle.",
        },
        {
          id: "exterior-as-remote-angle",
          answer: String(exterior),
          diagnosis:
            "This reports the exterior angle itself instead of finding the other remote interior angle.",
        },
      ];
      return { ...draft, mistakePatterns: mistakeCandidates };
    }

    let a = randInt(rng, 20, 40);
    while (a === 30 || a === 36) {
      a = randInt(rng, 20, 40);
    }
    const other = 3 * a;
    const answerValue = 4 * a;
    const ans = String(answerValue);
    const distractors = buildDistractors(answerValue, [
      other,
      a,
      180 - answerValue,
      180 - a,
      180 - other,
      Math.abs(other - a),
    ]);
    const draft: ProblemDraft = {
      patternId: "transfer-angles-triangles-d3",
      prompt: `In a triangle, one remote interior angle measures ${tex(`${a}^\\circ`)} and the other remote interior angle is three times as large. Find the measure of the exterior angle at the third vertex, in degrees.`,
      answer: ans,
      acceptableAnswers: [ans],
      choices: tools.makeChoices(rng, ans, distractors),
      hint: `The second remote interior angle is ${tex(`${other}^\\circ`)}, so add both remote interior angles.`,
      steps: [
        `Three times the first remote interior angle is ${tex(`3\\times${a}^\\circ=${other}^\\circ`)}.`,
        "Apply the exterior-angle theorem: add the two remote interior angles.",
        `${tex(`${a}^\\circ+${other}^\\circ=${answerValue}^\\circ`)}. The exterior angle measures ${tex(`${answerValue}^\\circ`)}.`,
      ],
      formatConstraint: "evaluated-integer",
    };
    const mistakeCandidates: MistakePattern[] = [
      {
        id: "only-tripled-remote-angle",
        answer: String(other),
        diagnosis:
          "This uses only the tripled remote interior angle instead of adding both remote interior angles.",
      },
      {
        id: "only-single-remote-angle",
        answer: String(a),
        diagnosis:
          "This uses only the smaller remote interior angle instead of adding both remote interior angles.",
      },
      {
        id: "third-interior-instead-of-exterior",
        answer: String(180 - answerValue),
        diagnosis:
          "This computes the third interior angle instead of taking its supplement as the exterior angle.",
      },
      {
        id: "difference-of-remote-angles",
        answer: String(Math.abs(other - a)),
        diagnosis:
          "This subtracts the remote interior angles instead of adding them for the exterior angle.",
      },
    ];
    return { ...draft, mistakePatterns: mistakeCandidates };
  };
}
