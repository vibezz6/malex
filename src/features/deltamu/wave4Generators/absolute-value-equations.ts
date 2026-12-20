import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function distinctNumericDistractors(answer: number, candidates: number[]): string[] {
  const used = new Set<number>([answer]);
  const out: string[] = [];
  for (const v of [...candidates, answer + 1, answer - 1, answer + 2, answer - 2, answer + 3]) {
    if (!Number.isFinite(v) || used.has(v)) continue;
    used.add(v);
    out.push(String(v));
    if (out.length >= 4) break;
  }
  return out;
}

function formatXMinus(a: number): string {
  if (a === 0) return "x";
  if (a > 0) return `x - ${a}`;
  return `x + ${-a}`;
}

function formatAxPlusB(a: number, b: number): string {
  const coeff = a === 1 ? "x" : `${a}x`;
  if (b > 0) return `${coeff} + ${b}`;
  if (b < 0) return `${coeff} - ${-b}`;
  return coeff;
}

export function createAbsoluteValueEquationsGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const { randInt, pick, makeChoices, attachMentor } = tools;

  function warmup(rng: Rng): ProblemDraft {
    const a = randInt(rng, -5, 5);
    const c = randInt(rng, 1, 6);
    const ans = a + c;
    const answer = String(ans);
    const inner = formatXMinus(a);
    const mistakes: MistakePattern[] = [
      {
        id: "single-branch-only",
        answer: String(a - c),
        diagnosis:
          "Gave only one of the two symmetric points and forgot that distance can be reached in either direction from the center.",
      },
      {
        id: "doubled-distance",
        answer: String(a + 2 * c),
        diagnosis:
          "Moved the distance twice instead of once when traveling from the center to the farther point.",
      },
    ];
    return attachMentor(
      "absolute-value-equations-warmup",
      {
        prompt: `Solve $|${inner}| = ${c}$ and give the larger solution.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, distinctNumericDistractors(ans, [a - c, a + 2 * c, 2 * a + c])),
        hint: `The solutions are distance ${c} from ${a}; take the point on the right.`,
        steps: [
          `Write $${inner} = ${c}$ and $${inner} = -${c}$.`,
          `Solve each equation for $x$.`,
          `Choose the larger of the two values: $${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }

  function core(rng: Rng): ProblemDraft {
    const k = randInt(rng, 1, 3);
    const a = randInt(rng, 1, 2);
    const b = a === 2 ? pick(rng, [-4, -2, 2, 4]) : pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
    const d = randInt(rng, -2, 4);
    const r = randInt(rng, 1, 5);
    const m = k * r + d;
    const ans = (-2 * b) / a;
    const answer = String(ans);
    const inner = formatAxPlusB(a, b);
    const dTerm = d === 0 ? "" : d > 0 ? ` + ${d}` : ` - ${-d}`;
    const left = `${k === 1 ? "" : `${k}`}|${inner}|${dTerm}`;
    const mistakes: MistakePattern[] = [
      {
        id: "split-before-isolating",
        answer: String(-b / a),
        diagnosis:
          "Split the inner expression before isolating the absolute value, so the outer operations distorted the target distance and the center.",
      },
      {
        id: "reversed-center-sign",
        answer: String((2 * b) / a),
        diagnosis:
          "Reversed the sign when solving the inner expression for x, shifting both branches to the wrong side of the center.",
      },
    ];
    return attachMentor(
      "absolute-value-equations-core",
      {
        prompt: `Solve $${left} = ${m}$ and give the sum of the two solutions.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(
          rng,
          answer,
          distinctNumericDistractors(ans, [-b / a, (2 * b) / a, (-2 * (b + 1)) / a]),
        ),
        hint: "Isolate the absolute value before splitting into two cases.",
        steps: [
          `Isolate the absolute value to get $|${inner}| = ${r}$.`,
          `Split into the two cases $${inner} = ${r}$ and $${inner} = -${r}$.`,
          `Solve each case for $x$ and add the two solutions to get $${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    const a = randInt(rng, 1, 3);
    const b = a === 3 ? pick(rng, [-3, 3]) : pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
    const c =
      a === 3 ? 3 : a === 2 ? pick(rng, b % 2 === 0 ? [2, 4] : [1, 3, 5]) : randInt(rng, 1, 5);
    const ans = (-b + c) / a;
    const lower = (-b - c) / a;
    const answer = String(ans);
    const inner = formatAxPlusB(a, b);
    const mistakes: MistakePattern[] = [
      {
        id: "lower-branch-only",
        answer: String(lower),
        diagnosis:
          "Gave only the lower symmetric point and forgot that distance can be reached in either direction from the center.",
      },
      {
        id: "reversed-constant-sign",
        answer: String((b + c) / a),
        diagnosis:
          "Reversed the sign of the constant when solving the inner expression for x, shifting both branches to the wrong side of the center.",
      },
    ];
    return attachMentor(
      "absolute-value-equations-mastery",
      {
        prompt: `Solve $|${inner}| = ${c}$ and give the larger solution.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, distinctNumericDistractors(ans, [lower, (b + c) / a, (-b - 2 * c) / a])),
        hint: "Split into both cases, then divide by the coefficient of x in each case.",
        steps: [
          `Write $${inner} = ${c}$ and $${inner} = -${c}$.`,
          `Solve each equation for $x$ by isolating $x$ and dividing by its coefficient.`,
          `Choose the larger of the two values: $${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }

  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const levelKey = String(difficulty ?? "").trim().toLowerCase();
    if (
      levelKey === "mastery" ||
      levelKey === "hard" ||
      levelKey === "advanced" ||
      levelKey === "expert" ||
      levelKey === "3"
    ) {
      return mastery(rng);
    }
    if (levelKey === "core" || levelKey === "medium" || levelKey === "intermediate" || levelKey === "2") {
      return core(rng);
    }
    return warmup(rng);
  };
}
