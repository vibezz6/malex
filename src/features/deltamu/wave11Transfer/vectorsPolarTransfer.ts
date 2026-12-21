import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string { return "$" + math.trim() + "$"; }

function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function takeDistractors(candidates: number[], answerValue: number, count: number): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const candidate of candidates) {
    if (candidate === answerValue) {
      continue;
    }
    const text = String(candidate);
    if (seen.has(text)) {
      continue;
    }
    seen.add(text);
    result.push(text);
    if (result.length === count) {
      break;
    }
  }
  return result;
}

export function createVectorsPolarTransferGenerator(tools: CalcExpansionTools): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const b = randInt(rng, 2, 5);
      const q = randInt(rng, 2, 6);
      const eligible: number[] = [];
      for (let candidate = 2; candidate <= 5; candidate++) {
        if ((b * b * q) % candidate === 0) {
          eligible.push(candidate);
        }
      }
      const a = tools.pick(rng, eligible);
      const c = b * q;
      const k = -a * q;
      const kCross = (b * c) / a;
      const ans = String(k);
      const distractors = takeDistractors(
        [a * q, kCross, k + 1, k - 1, -(a + 1) * q, -a * (q + 1), -c, c, k + 2, k - 2],
        k,
        3
      );
      const choices = tools.makeChoices(rng, ans, distractors);
      const draft: ProblemDraft = {
        patternId: "transfer-vectors-polar-d1",
        prompt: `Find the exact integer ${tex("k")} so that ${tex(`u=\\langle ${a},${b}\\rangle`)} and ${tex(`v=\\langle ${c},k\\rangle`)} are perpendicular. What is ${tex("k")}?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint: `Perpendicular vectors have a dot product of zero. Set up and solve ${tex(`${a}\\cdot ${c}+${b}\\cdot k=0`)} for ${tex("k")}.`,
        steps: [
          `Perpendicular vectors have a dot product of zero: ${tex(`${a}\\cdot ${c}+${b}\\cdot k=0`)}`,
          `Isolate the unknown term: ${tex(`${b}k=-${a * c}`)}`,
          `Divide by ${tex(`${b}`)} to solve: ${tex(`k=-${a * q}`)}`
        ],
        formatConstraint: "evaluated-integer"
      };
      const mistakes: MistakePattern[] = [
        {
          id: "sign-flip",
          answer: String(a * q),
          diagnosis: "Flipping the sign when isolating the unknown component from the dot product condition."
        },
        ...(kCross !== a * q
          ? [
              {
                id: "cross-condition",
                answer: String(kCross),
                diagnosis: "Using a cross product style condition instead of requiring the dot product to vanish."
              }
            ]
          : [
              {
                id: "wrong-coefficient",
                answer: String(-(a + 1) * q),
                diagnosis: "Using the wrong coefficient when solving for the unknown component from the dot product condition."
              }
            ])
      ];
      return tools.attachMentor("transfer-vectors-polar-d1", draft, mistakes);
    } else if (level === 2) {
      const triples: [number, number, number][] = [
        [3, 4, 5],
        [5, 12, 13],
        [6, 8, 10],
        [8, 15, 17],
        [9, 12, 15],
        [12, 16, 20]
      ];
      const triple = tools.pick(rng, triples);
      let p = triple[0];
      let q = triple[1];
      const hyp = triple[2];
      if (rng() < 0.5) {
        const swapped = p;
        p = q;
        q = swapped;
      }
      const x1 = randInt(rng, 1, p - 1);
      const y1 = randInt(rng, 1, q - 1);
      const x2 = p - x1;
      const y2 = q - y1;
      const ans = String(hyp);
      const distractors = takeDistractors([p + q, p * p + q * q, hyp + 1, hyp - 1, Math.abs(p - q), hyp + 2], hyp, 3);
      const choices = tools.makeChoices(rng, ans, distractors);
      const draft: ProblemDraft = {
        patternId: "transfer-vectors-polar-d2",
        prompt: `Let ${tex(`u=\\langle ${x1},${y1}\\rangle`)} and ${tex(`v=\\langle ${x2},${y2}\\rangle`)}. Find the exact integer magnitude ${tex("\\|u+v\\|")}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint: `Add corresponding components first, then use the Pythagorean relationship for magnitude: ${tex(`\\|u+v\\|=\\sqrt{${p}^2+${q}^2}`)}`,
        steps: [
          `Add corresponding components: ${tex(`u+v=\\langle ${p},${q}\\rangle`)}`,
          `Apply the Pythagorean relationship: ${tex(`\\sqrt{${p}^2+${q}^2}`)}`,
          `Simplify the radical: ${tex(`\\sqrt{${p * p + q * q}}=${hyp}`)}`
        ],
        formatConstraint: "evaluated-integer"
      };
      const mistakes: MistakePattern[] = [
        {
          id: "add-coordinates",
          answer: String(p + q),
          diagnosis: "Adding the coordinates instead of applying the Pythagorean relationship for magnitude."
        },
        {
          id: "forget-square-root",
          answer: String(p * p + q * q),
          diagnosis: "Squaring the coordinates and adding without taking the square root for magnitude."
        }
      ];
      return tools.attachMentor("transfer-vectors-polar-d2", draft, mistakes);
    } else {
      const triples: [number, number, number][] = [
        [3, 4, 5],
        [6, 8, 10],
        [5, 12, 13],
        [9, 12, 15],
        [8, 15, 17],
        [12, 16, 20]
      ];
      const triple = tools.pick(rng, triples);
      const a = triple[0];
      const b = triple[1];
      const c = triple[2];
      const ans = String(c);
      const distractors = takeDistractors([a + b, a * a + b * b, c + 1, c - 1, a * b], c, 3);
      const choices = tools.makeChoices(rng, ans, distractors);
      const draft: ProblemDraft = {
        patternId: "transfer-vectors-polar-d3",
        prompt: `Let ${tex(`u=\\langle ${a},0\\rangle`)} and ${tex(`v=\\langle 0,${b}\\rangle`)}. A student claimed ${tex(`\\|u+v\\|=\\|u\\|+\\|v\\|=${a + b}`)}. Find the true exact integer value of ${tex("\\|u+v\\|")}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint: `The vectors are perpendicular, so the resultant magnitude follows the Pythagorean relationship rather than a sum of magnitudes: ${tex(`\\|u+v\\|=\\sqrt{${a}^2+${b}^2}`)}`,
        steps: [
          `Add corresponding components: ${tex(`u+v=\\langle ${a},${b}\\rangle`)}`,
          `Use the Pythagorean relationship: ${tex(`\\sqrt{${a}^2+${b}^2}`)}`,
          `Simplify the radical: ${tex(`\\|u+v\\|=${c}`)}`
        ],
        formatConstraint: "evaluated-integer"
      };
      const mistakes: MistakePattern[] = [
        {
          id: "add-magnitudes",
          answer: String(a + b),
          diagnosis: "Adding the separate magnitudes even though the vectors are perpendicular."
        },
        {
          id: "forget-square-root",
          answer: String(a * a + b * b),
          diagnosis: "Adding the squared lengths without taking the square root for magnitude."
        }
      ];
      return tools.attachMentor("transfer-vectors-polar-d3", draft, mistakes);
    }
  };
}
