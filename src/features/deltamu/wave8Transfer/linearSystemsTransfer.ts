import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intDistractors(ans: number, wrongs: number[]): string[] {
  const used = new Set<number>([ans]);
  const out: string[] = [];
  const candidates = [...wrongs, ans + 1, ans - 1, ans + 2, ans - 2, ans + 3, ans - 3, ans + 4, ans - 4];
  for (const w of candidates) {
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 4) break;
  }
  return out;
}

export function createLinearSystemsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const x0 = tools.randInt(rng, 2, 4);
      const y0 = 2 * x0;
      const a = tools.randInt(rng, 1, 4);
      const b = tools.randInt(rng, 1, 4);
      const c = a * x0 + b * y0;
      const d = tools.randInt(rng, 1, 2);
      const k = tools.randInt(rng, 3, 7);
      const e = d * x0 + k * y0;
      const swapped = (e - d * y0) / x0;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "swapped-coordinates",
          answer: String(swapped),
          diagnosis: "Swapping the two coordinates of the known solution before substituting changes the value obtained.",
        },
        {
          id: "dropped-sign",
          answer: String(-k),
          diagnosis: "Dropping a sign when isolating the coefficient gives the opposite value.",
        },
      ];
      return tools.attachMentor(
        "transfer-linear-systems-d1",
        {
          prompt:
            "The system " +
            tex(a + "x + " + b + "y = " + c) +
            " and " +
            tex(d + "x + k y = " + e) +
            " has solution " +
            tex("(" + x0 + ", " + y0 + ")") +
            ". Find the exact integer value of " +
            tex("k") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(k, [swapped, -k, k + 1, k - 1, k + d, a + k])),
          hint:
            "Substitute the known solution into the second equation, subtract the term in " +
            tex("x") +
            ", then divide by the second coordinate.",
          steps: [
            "Substituting gives " +
              tex(d + " * " + x0 + " + k * " + y0 + " = " + e) +
              ".",
            "Subtract " +
              tex(String(d * x0)) +
              " from both sides to get " +
              tex("k * " + y0 + " = " + (e - d * x0)) +
              ".",
            "Divide by " + tex(String(y0)) + " to obtain " + tex("k = " + k) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const b1 = tools.randInt(rng, 1, 4);
      const s = tools.randInt(rng, 2, 4);
      const a1Candidates: number[] = [1, 2, 3, 4].filter((value: number) => value !== b1);
      const a1 = tools.pick(rng, a1Candidates);
      const b2 = s * b1;
      const k = s * a1;
      const c1 = tools.randInt(rng, 2, 7);
      const delta = tools.pick(rng, [-2, -1, 1, 2, 3] as const);
      const c2 = s * c1 + delta;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "unscaled-first-coefficient",
          answer: String(a1),
          diagnosis: "Using the first coefficient without scaling it by the ratio of the y coefficients.",
        },
        {
          id: "dropped-sign",
          answer: String(-k),
          diagnosis: "Dropping a sign when scaling the coefficient to match the slope gives the opposite value.",
        },
        {
          id: "shifted-by-one",
          answer: String(k + 1),
          diagnosis: "Shifting the scaled coefficient by one does not give the exact slope match.",
        },
      ];
      return tools.attachMentor(
        "transfer-linear-systems-d2",
        {
          prompt:
            "Find the exact integer value of " +
            tex("k") +
            " so that " +
            tex(a1 + "x + " + b1 + "y = " + c1) +
            " and " +
            tex("k x + " + b2 + "y = " + c2) +
            " have no solution.",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(k, [a1, -k, k + 1, b2, s, k - 1])),
          hint: "Make the slopes equal for parallel lines, then check that the constants are not in the same ratio.",
          steps: [
            "The slopes are equal when " +
              tex("k / " + b2 + " = " + a1 + " / " + b1) +
              ".",
            "Cross-multiplying gives " +
              tex("k = " + a1 + " * " + b2 + " / " + b1 + " = " + k) +
              ".",
            "Since " +
              tex(String(c2)) +
              " is not " +
              tex(s + " * " + c1 + " = " + (s * c1)) +
              ", the parallel lines are distinct, so there is no solution.",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const a1 = tools.randInt(rng, 1, 4);
    const b1 = tools.randInt(rng, 1, 4);
    const c1 = tools.randInt(rng, 2, 7);
    const m = tools.randInt(rng, 2, 3);
    const b2 = m * b1;
    const c2 = m * c1;
    const k = m * a1;
    const ans = String(k);
    const mistakes: MistakePattern[] = [
      {
        id: "unscaled-first-coefficient",
        answer: String(a1),
        diagnosis: "Using the first coefficient without scaling it by the ratio of the y coefficients.",
      },
      {
        id: "dropped-sign",
        answer: String(-k),
        diagnosis: "Dropping a sign when scaling the coefficient to match the second equation gives the opposite value.",
      },
      {
        id: "shifted-by-one",
        answer: String(k + 1),
        diagnosis: "Shifting the scaled coefficient by one breaks the exact proportionality between the equations.",
      },
    ];
    return tools.attachMentor(
      "transfer-linear-systems-d3",
      {
        prompt:
          "Find the exact integer value of " +
          tex("k") +
          " so that " +
          tex(a1 + "x + " + b1 + "y = " + c1) +
          " and " +
          tex("k x + " + b2 + "y = " + c2) +
          " have infinitely many solutions.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, intDistractors(k, [a1, -k, k + 1, b2, m, k - 1])),
        hint: "For infinitely many solutions the second equation must be a scalar multiple of the first.",
        steps: [
          "The ratio of the " +
            tex("y") +
            " coefficients is " +
            tex(b2 + " / " + b1 + " = " + m) +
            ", so the second equation should be " +
            tex(String(m)) +
            " times the first.",
          "Scaling the " +
            tex("x") +
            " coefficient gives " +
            tex("k = " + m + " * " + a1 + " = " + k) +
            ".",
          "The constant also scales correctly because " +
            tex(m + " * " + c1 + " = " + c2) +
            ", so the equations are dependent and have infinitely many solutions.",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
