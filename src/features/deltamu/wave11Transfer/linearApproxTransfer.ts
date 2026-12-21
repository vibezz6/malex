import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim().replace(/\s+/g, " ") + "$";
}

function buildDistractors(answer: number, candidates: readonly number[]): string[] {
  const seen = new Set<string>([String(answer)]);
  const result: string[] = [];
  for (const candidate of candidates) {
    if (result.length >= 3) break;
    if (!Number.isInteger(candidate)) continue;
    const text = String(candidate);
    if (seen.has(text)) continue;
    seen.add(text);
    result.push(text);
  }
  let delta = 1;
  while (result.length < 3) {
    for (const candidate of [answer + delta, answer - delta]) {
      if (result.length >= 3) break;
      const text = String(candidate);
      if (seen.has(text)) continue;
      seen.add(text);
      result.push(text);
    }
    delta += 1;
  }
  return result;
}

export function createLinearApproxTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "transfer-lin-approx-d1";
      const a = tools.randInt(rng, 2, 8);
      let y0 = tools.randInt(rng, 5, 25);
      const m = tools.randInt(rng, 2, 7);
      const dx = tools.randInt(rng, 2, 5);
      if (m * a === y0) {
        y0 = y0 >= 25 ? 24 : y0 + 1;
      }
      const x1 = a + dx;
      const answerNumber = y0 + m * dx;
      const answer = String(answerNumber);
      const wrongMultiplyFullInput = m * x1;
      const wrongOmitStartingValue = m * dx;
      const distractors = buildDistractors(answerNumber, [
        wrongMultiplyFullInput,
        wrongOmitStartingValue,
        y0 + m * a,
        y0 + m * (dx + 1),
        y0 + a * dx,
      ]);

      const draft: ProblemDraft = {
        prompt: `A function satisfies ${tex(`f(${a})=${y0}`)} and ${tex(`f'(${a})=${m}`)}. Using the tangent-line approximation ${tex("L(x)=f(a)+f'(a)(x-a)")} centered at ${tex(`x=${a}`)}, find the exact integer value of ${tex(`L(${x1})`)}.`,
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(rng, answer, distractors),
        hint: `Compute the input shift ${tex(`x-a=${x1}-${a}=${dx}`)}, multiply by the slope, and add ${tex(`f(${a})`)}.`,
        steps: [
          `Find the step size from the tangency point: ${tex(`\\Delta x=${x1}-${a}=${dx}`)}.`,
          `Multiply the slope by the step size: ${tex(`${m}\\cdot${dx}=${m * dx}`)}.`,
          `Add the starting value: ${tex(`L(${x1})=${y0}+${m * dx}=${answerNumber}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes: MistakePattern[] = [
        {
          id: "transfer-lin-approx-d1-multiply-full-input",
          answer: String(wrongMultiplyFullInput),
          diagnosis:
            "The slope was multiplied by the full new coordinate instead of only the change from the tangency point.",
        },
        {
          id: "transfer-lin-approx-d1-omit-starting-value",
          answer: String(wrongOmitStartingValue),
          diagnosis:
            "Only the differential change was returned without adding the starting value at the tangency point.",
        },
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    }

    if (level === 2) {
      const patternId = "transfer-lin-approx-d2";
      const a = tools.randInt(rng, 2, 8);
      const dx = tools.randInt(rng, 2, 5);
      const m: number = tools.pick(rng, [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8] as const);
      const multiplier = tools.randInt(rng, 3, 5);
      const y0 = multiplier * dx;
      const y1 = y0 + m * dx;
      const x1 = a + dx;
      const answerNumber = m;
      const answer = String(answerNumber);
      const wrongForgotDivide = m * dx;
      const wrongDivideTotal = y1 / dx;
      const distractors = buildDistractors(answerNumber, [
        wrongForgotDivide,
        wrongDivideTotal,
        -m,
        m + 1,
        m - 1,
      ]);

      const draft: ProblemDraft = {
        prompt: `The tangent-line approximation to ${tex("f")} at ${tex(`x=${a}`)} has ${tex(`f(${a})=${y0}`)} and gives ${tex(`L(${x1})=${y1}`)}. Recover the exact integer derivative ${tex(`f'(${a})`)}.`,
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(rng, answer, distractors),
        hint: `Subtract ${tex(`f(${a})`)} from ${tex(`L(${x1})`)} to get the tangent rise, then divide by ${tex(`\\Delta x=${x1}-${a}=${dx}`)}.`,
        steps: [
          `Compute the change in output along the tangent line: ${tex(`L(${x1})-f(${a})=${y1}-${y0}=${m * dx}`)}.`,
          `Compute the change in input: ${tex(`${x1}-${a}=${dx}`)}.`,
          `Divide rise by run: ${tex(`f'(${a})=\\frac{${m * dx}}{${dx}}=${m}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes: MistakePattern[] = [
        {
          id: "transfer-lin-approx-d2-forgot-divide",
          answer: String(wrongForgotDivide),
          diagnosis:
            "The rise along the tangent line was returned without dividing by the step size in the input.",
        },
        {
          id: "transfer-lin-approx-d2-divide-total",
          answer: String(wrongDivideTotal),
          diagnosis:
            "The entire approximated output was divided by the step size instead of subtracting the starting value first.",
        },
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    }

    const patternId = "transfer-lin-approx-d3";
    const a = tools.randInt(rng, 3, 8);
    const c = tools.randInt(rng, 2, 10);
    const dx = tools.randInt(rng, 2, 4);
    const x1 = a + dx;
    const startingValue = a * a + c;
    const differential = 2 * a * dx;
    const answerNumber = startingValue + differential;
    const answer = String(answerNumber);
    const wrongDifferentialOnly = differential;
    const wrongExactValue = x1 * x1 + c;
    const distractors = buildDistractors(answerNumber, [
      wrongDifferentialOnly,
      wrongExactValue,
      a * a + differential,
      startingValue + a * dx,
      startingValue + dx,
    ]);

    const draft: ProblemDraft = {
      prompt: `To estimate ${tex(`f(${x1})`)} for ${tex(`f(x)=x^2+${c}`)} linearized at ${tex(`x=${a}`)}, a student reported only the differential ${tex(`dy=${differential}`)}. Find the true tangent-line approximation ${tex(`L(${x1})`)}.`,
      answer,
      acceptableAnswers: [answer],
      choices: tools.makeChoices(rng, answer, distractors),
      hint: `A differential ${tex("dy=f'(a)\\,dx")} measures only the change; add it to ${tex(`f(${a})`)} to obtain ${tex(`L(${x1})`)}.`,
      steps: [
        `Evaluate the function at the tangency point: ${tex(`f(${a})=${a}^2+${c}=${startingValue}`)}.`,
        `Evaluate the slope ${tex(`f'(x)=2x`)} at ${tex(`x=${a}`)}: ${tex(`f'(${a})=${2 * a}`)}, giving ${tex(`dy=${2 * a}\\cdot${dx}=${differential}`)}.`,
        `Add the differential to the starting value: ${tex(`L(${x1})=${startingValue}+${differential}=${answerNumber}`)}.`,
      ],
      formatConstraint: "evaluated-integer",
    };

    const mistakes: MistakePattern[] = [
      {
        id: "transfer-lin-approx-d3-differential-only",
        answer: String(wrongDifferentialOnly),
        diagnosis:
          "Only the differential change was reported instead of adding it to the starting function value.",
      },
      {
        id: "transfer-lin-approx-d3-exact-value",
        answer: String(wrongExactValue),
        diagnosis:
          "The exact curved function value was computed instead of using the tangent-line linearization.",
      },
    ];
    return tools.attachMentor(patternId, draft, mistakes);
  };
}
