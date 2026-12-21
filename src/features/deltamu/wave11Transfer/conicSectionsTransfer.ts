import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function distinctDistractors(answerValue: number, candidates: number[]): string[] {
  const seen = new Set<string>([String(answerValue)]);
  const result: string[] = [];
  for (const candidate of candidates) {
    if (result.length >= 3) {
      break;
    }
    const text = String(candidate);
    if (!seen.has(text)) {
      seen.add(text);
      result.push(text);
    }
  }
  let offset = 1;
  while (result.length < 3) {
    const candidate = answerValue + offset;
    offset += 1;
    const text = String(candidate);
    if (!seen.has(text)) {
      seen.add(text);
      result.push(text);
    }
  }
  return result;
}

const ellipseTriples: [number, number, number][] = [
  [3, 4, 5],
  [5, 12, 13],
  [6, 8, 10],
  [8, 15, 17],
  [9, 12, 15],
  [12, 16, 20],
  [7, 24, 25],
];

export function createConicSectionsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const h: number = tools.pick(rng, [1, 2, 3, 4, 5]);
      const k: number = tools.pick(rng, [1, 2, 3, 4, 5]);
      const r: number = tools.pick(rng, [3, 4, 5, 6, 7, 8, 9]);
      const constant = r * r - h * h - k * k;
      const answer = String(r);

      let forgetCandidate: number;
      if (constant > 0) {
        forgetCandidate = Math.floor(Math.sqrt(constant));
      } else if (constant < 0) {
        forgetCandidate = -constant;
      } else {
        forgetCandidate = 0;
      }
      if (forgetCandidate === r || forgetCandidate === r * r) {
        forgetCandidate += 1;
        if (forgetCandidate === r || forgetCandidate === r * r) {
          forgetCandidate += 1;
        }
      }

      const distractors = distinctDistractors(r, [r * r, forgetCandidate, r + 1, r - 1, r + 2]);
      const equation = tex(`x^2-${2 * h}x+y^2-${2 * k}y=${constant}`);
      const prompt = `A circle is given in general form as ${equation}. Complete the square to rewrite the equation in standard form and determine the exact integer radius.`;
      const hint = `Group the ${tex("x")} terms and the ${tex("y")} terms, complete each square, and add ${tex(`${h * h}+${k * k}`)} to both sides before taking the square root.`;
      const steps: string[] = [
        `Group the ${tex("x")} and ${tex("y")} terms: ${tex(`(x-${h})^2-${h * h}+(y-${k})^2-${k * k}=${constant}`)}.`,
        `Add ${tex(`${h * h}+${k * k}`)} to both sides: ${tex(`(x-${h})^2+(y-${k})^2=${r * r}`)}.`,
        `The right side is the squared radius, so taking the square root gives a radius of ${tex(`${r}`)}.`,
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "squared-radius",
          answer: String(r * r),
          diagnosis: "Returning the squared radius instead of taking the square root leaves the value too large for the radius.",
        },
        {
          id: "missing-completion-addition",
          answer: String(forgetCandidate),
          diagnosis: "Forgetting to add the completed square terms to both sides gives a value that does not match the standard form.",
        },
      ];
      const draft = {
        prompt,
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(rng, answer, distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer" as const,
      };
      return tools.attachMentor("transfer-conics-d1", draft, mistakes);
    } else if (level === 2) {
      const triple = tools.pick(rng, ellipseTriples);
      const c = triple[0];
      const b = triple[1];
      const a = triple[2];
      const answer = String(c);

      const distractors = distinctDistractors(c, [a - b, c * c, b, a]);
      const equation = tex(`\\frac{x^2}{${a * a}}+\\frac{y^2}{${b * b}}=1`);
      const prompt = `An ellipse has equation ${equation}. The semi-major axis length is ${tex(`${a}`)} and the semi-minor axis length is ${tex(`${b}`)}. Find the exact integer focal distance from the centre to a focus.`;
      const hint = `Use the ellipse relation ${tex("c^2=a^2-b^2")}, substitute the given axis lengths, then take the positive square root.`;
      const steps: string[] = [
        `For an ellipse, the focal distance satisfies ${tex(`c^2=${a * a}-${b * b}`)}.`,
        `Substituting gives ${tex(`c^2=${c * c}`)}, so ${tex("c")} equals the positive square root of ${tex(`${c * c}`)}.`,
        `Therefore the focal distance is ${tex(`${c}`)}.`,
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "subtract-a-minus-b",
          answer: String(a - b),
          diagnosis: "Subtracting the semi-axis lengths directly skips the square root step in the focal distance relation.",
        },
        {
          id: "forgot-square-root",
          answer: String(c * c),
          diagnosis: "Leaving the result squared without taking the square root overstates the focal distance.",
        },
      ];
      const draft = {
        prompt,
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(rng, answer, distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer" as const,
      };
      return tools.attachMentor("transfer-conics-d2", draft, mistakes);
    } else {
      const triple = tools.pick(rng, ellipseTriples);
      const c = triple[0];
      const b = triple[1];
      const a = triple[2];
      const answer = String(2 * c);

      const distractors = distinctDistractors(2 * c, [c, 2 * (a - b), a, b, c * c]);
      const equation = tex(`\\frac{x^2}{${a * a}}+\\frac{y^2}{${b * b}}=1`);
      const prompt = `An ellipse has equation ${equation}. A student mistakenly used the hyperbola relation ${tex("c^2=a^2+b^2")} instead of the ellipse relation ${tex("c^2=a^2-b^2")}. Using the correct ellipse relation, find the exact integer distance between the two foci.`;
      const hint = `First find the focal distance with ${tex("c^2=a^2-b^2")}, then double that distance to get the separation between both foci.`;
      const steps: string[] = [
        `For an ellipse, use ${tex(`c^2=${a * a}-${b * b}`)} rather than adding the squares.`,
        `This gives ${tex(`c^2=${c * c}`)}, so the focal distance from the centre to one focus is ${tex(`${c}`)}.`,
        `Doubling gives the distance between the two foci: ${tex(`${2 * c}`)}.`,
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "half-distance",
          answer: String(c),
          diagnosis: "Reporting the distance from the centre to one focus instead of the full separation between both foci gives only half the focal length.",
        },
        {
          id: "direct-difference-doubled",
          answer: String(2 * (a - b)),
          diagnosis: "Doubling the direct difference of the semi-axis lengths skips the square root required for the focal distance.",
        },
      ];
      const draft = {
        prompt,
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(rng, answer, distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer" as const,
      };
      return tools.attachMentor("transfer-conics-d3", draft, mistakes);
    }
  };
}
