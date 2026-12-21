import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function distinctDistractors(answer: number, candidates: readonly number[]): string[] {
  const seen = new Set<number>();
  const result: string[] = [];
  for (const candidate of candidates) {
    if (!Number.isFinite(candidate) || candidate === answer || seen.has(candidate)) {
      continue;
    }
    seen.add(candidate);
    result.push(String(candidate));
    if (result.length === 3) {
      break;
    }
  }
  const offsets = [1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6];
  for (const offset of offsets) {
    if (result.length === 3) {
      break;
    }
    const candidate = answer + offset;
    if (candidate <= 0 || candidate === answer || seen.has(candidate)) {
      continue;
    }
    seen.add(candidate);
    result.push(String(candidate));
  }
  return result;
}

function pickMistakes(
  answer: number,
  candidates: readonly { id: string; value: number; diagnosis: string }[],
): MistakePattern[] {
  const seenIds = new Set<string>();
  const seenValues = new Set<number>();
  const mistakes: MistakePattern[] = [];
  for (const candidate of candidates) {
    if (
      !Number.isFinite(candidate.value) ||
      candidate.value === answer ||
      seenValues.has(candidate.value) ||
      seenIds.has(candidate.id)
    ) {
      continue;
    }
    seenValues.add(candidate.value);
    seenIds.add(candidate.id);
    mistakes.push({
      id: candidate.id,
      answer: String(candidate.value),
      diagnosis: candidate.diagnosis,
    });
    if (mistakes.length === 2) {
      break;
    }
  }
  return mistakes;
}

export function createGraphingLinesTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "transfer-graphing-lines-d1";
      const a = tools.randInt(rng, 2, 6);
      const b = tools.randInt(rng, 2, 6);
      const p = tools.randInt(rng, 2, 9);
      const c = p * a;
      const answer = String(p);
      const yInterceptValue = c % b === 0 ? c / b : p + b;

      const mistakes = pickMistakes(p, [
        {
          id: "return-constant",
          value: c,
          diagnosis:
            "Keeping the constant as the answer skips dividing by the coefficient of the requested variable.",
        },
        ...(c % b === 0
          ? [
              {
                id: "other-intercept",
                value: c / b,
                diagnosis:
                  "Setting the other variable to zero finds the intercept on the other axis, not the intercept requested here.",
              },
            ]
          : []),
        {
          id: "near-miss-high",
          value: p + 1,
          diagnosis:
            "A nearby whole value does not follow from dividing the constant by the coefficient of the requested variable.",
        },
        {
          id: "near-miss-low",
          value: p - 1,
          diagnosis:
            "A nearby whole value does not follow from dividing the constant by the coefficient of the requested variable.",
        },
        {
          id: "use-other-coefficient",
          value: b,
          diagnosis:
            "Using the coefficient of the other variable does not solve for the intercept on this axis.",
        },
        {
          id: "use-x-coefficient",
          value: a,
          diagnosis:
            "The coefficient itself is not the intercept; the constant must be divided by the coefficient.",
        },
      ]);

      const distractors = distinctDistractors(p, [
        ...mistakes.map((mistake) => Number(mistake.answer)),
        c,
        yInterceptValue,
        p + 1,
        p - 1,
        a,
        b,
        p + a,
        p + b,
        p + 2,
      ]);

      const draft: ProblemDraft = {
        patternId,
        prompt:
          "A line is given in standard form by " +
          tex(`${a}x+${b}y=${c}`) +
          ". At the x-intercept, " +
          tex("y=0") +
          ". Find the exact integer x-intercept of this line.",
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(rng, answer, distractors),
        hint:
          "Set " +
          tex("y=0") +
          " and solve the resulting equation for " +
          tex("x") +
          " by dividing by the coefficient of " +
          tex("x") +
          ".",
        steps: [
          "Substitute " + tex("y=0") + " into " + tex(`${a}x+${b}y=${c}`) + ".",
          "This simplifies to " + tex(`${a}x=${c}`) + ".",
          "Divide both sides by " + tex(`${a}`) + " to obtain " + tex(`x=${p}`) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };

      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "transfer-graphing-lines-d2";
      const x0 = tools.pick(rng, [2, 4, 6, 8, 10] as const);
      const y0 = tools.randInt(rng, 3, 9);
      const product = x0 * y0;
      const area = product / 2;
      const answer = String(area);

      const mistakes = pickMistakes(area, [
        {
          id: "forget-half",
          value: product,
          diagnosis:
            "Multiplying the intercept lengths gives the area of the rectangle, but the triangle formed with the axes is only half of that rectangle.",
        },
        {
          id: "add-intercepts",
          value: x0 + y0,
          diagnosis:
            "Adding the intercept lengths does not give area; area comes from multiplying the base and height and then halving the product.",
        },
        {
          id: "near-miss-high",
          value: area + 1,
          diagnosis:
            "A nearby value does not follow from multiplying the intercept lengths and halving the product.",
        },
        {
          id: "near-miss-low",
          value: area - 1,
          diagnosis:
            "A nearby value does not follow from multiplying the intercept lengths and halving the product.",
        },
        {
          id: "use-x-intercept",
          value: x0,
          diagnosis:
            "One intercept length alone is a side length, not the area of the triangle.",
        },
        {
          id: "use-y-intercept",
          value: y0,
          diagnosis:
            "One intercept length alone is a side length, not the area of the triangle.",
        },
      ]);

      const distractors = distinctDistractors(area, [
        ...mistakes.map((mistake) => Number(mistake.answer)),
        product,
        x0 + y0,
        area + 1,
        area - 1,
        x0,
        y0,
        area + x0,
        area + y0,
      ]);

      const draft: ProblemDraft = {
        patternId,
        prompt:
          "A line crosses the positive x-axis at " +
          tex(`(${x0},0)`) +
          " and the positive y-axis at " +
          tex(`(0,${y0})`) +
          ". In standard form the line is " +
          tex(`${y0}x+${x0}y=${product}`) +
          ". Find the exact area of the triangle formed by the line and the coordinate axes.",
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(rng, answer, distractors),
        hint:
          "Use the two axis intercepts as base and height, then apply " +
          tex("A=\\frac{1}{2}bh") +
          " with base " +
          tex(`${x0}`) +
          " and height " +
          tex(`${y0}`) +
          ".",
        steps: [
          "The base along the x-axis is " + tex(`${x0}`) + " and the height along the y-axis is " + tex(`${y0}`) + ".",
          "Multiply base and height: " + tex(`${x0}\\times${y0}=${product}`) + ".",
          "Take half of that product: " + tex(`\\frac{${product}}{2}=${area}`) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };

      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const patternId = "transfer-graphing-lines-d3";
      const m = tools.randInt(rng, 2, 5);
      const dx = tools.randInt(rng, 2, 5);
      const x1 = tools.randInt(rng, 1, 6);
      const y1 = tools.randInt(rng, 1, 8);
      const x2 = x1 + dx;
      const y2 = y1 + m * dx;
      const answer = String(y2);

      const mistakes = pickMistakes(y2, [
        {
          id: "swapped-run-rise",
          value: y1 + dx,
          diagnosis:
            "Moving horizontally by the slope amount and vertically by one swaps rise and run, so the change in height should be the slope times the horizontal change.",
        },
        {
          id: "wrong-sign",
          value: y1 - m * dx,
          diagnosis:
            "Using a negative change reverses the direction of the line; a positive slope rises as the horizontal coordinate increases.",
        },
        {
          id: "slope-only",
          value: y1 + m,
          diagnosis:
            "Adding the slope only once ignores that the rise repeats for each unit of horizontal change.",
        },
        {
          id: "near-miss-high",
          value: y2 + 1,
          diagnosis:
            "A nearby whole value does not follow from adding the slope times the horizontal change to the starting height.",
        },
        {
          id: "near-miss-low",
          value: y2 - 1,
          diagnosis:
            "A nearby whole value does not follow from adding the slope times the horizontal change to the starting height.",
        },
        {
          id: "add-run-and-slope",
          value: y1 + dx + m,
          diagnosis:
            "Adding the run and the slope separately does not compute the rise, which is the slope multiplied by the run.",
        },
      ]);

      const distractors = distinctDistractors(y2, [
        ...mistakes.map((mistake) => Number(mistake.answer)),
        y1 + dx,
        y1 - m * dx,
        y1 + m,
        y1 + m * dx - 1,
        y1 + m * dx + 1,
        y1 + 2 * dx,
        y1 + dx + m,
        y1 + 3 * dx,
      ]);

      const draft: ProblemDraft = {
        patternId,
        prompt:
          "A line passes through " +
          tex(`(${x1},${y1})`) +
          " and has slope " +
          tex(`m=${m}`) +
          ". A student moved " +
          tex(`${m}`) +
          " units horizontally and " +
          tex("1") +
          " unit vertically from the known point. Find the true y-coordinate on this line when " +
          tex(`x=${x2}`) +
          ", where " +
          tex(`x=${x2}`) +
          " is " +
          tex(`${dx}`) +
          " units to the right of the known point.",
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(rng, answer, distractors),
        hint:
          "The rise equals the slope times the horizontal change, so add " +
          tex(`${m}\\times${dx}`) +
          " to the starting height.",
        steps: [
          "The horizontal change is " + tex(`${x2}-${x1}=${dx}`) + ".",
          "The vertical rise is " + tex(`${m}\\times${dx}=${m * dx}`) + ".",
          "Add the rise to the starting height: " + tex(`${y1}+${m * dx}=${y2}`) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };

      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
