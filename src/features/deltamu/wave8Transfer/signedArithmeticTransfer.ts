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
  for (const w of [
    ...wrongs,
    ans + 1,
    ans - 1,
    ans + 2,
    ans - 2,
    ans + 3,
    ans - 3,
    ans + 4,
    ans - 4,
    ans + 5,
    ans - 5,
    ans + 6,
    ans - 6,
  ]) {
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 5) break;
  }
  return out;
}

export function createSignedArithmeticTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel =
      difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const variant = tools.pick(rng, [1, 2] as const);
      const a = tools.randInt(rng, 4, 8);
      const k = tools.pick(rng, [-3, -2, -1, 1, 2, 3, 4, 5] as const);

      if (variant === 1) {
        const b = a + k;
        const eq = "-" + a + " - k = -" + b;
        const ans = String(k);
        const mistakes: MistakePattern[] = [
          {
            id: "sign-flip-subtracted-term",
            answer: String(-k),
            diagnosis:
              "Treating the subtracted term as an added term flips the sign of the result.",
          },
          {
            id: "ignored-right-side-negative",
            answer: String(-(a + b)),
            diagnosis:
              "Copying the right side without keeping its negative sign changes the whole equation.",
          },
        ];
        return tools.attachMentor(
          "transfer-signed-arithmetic-d1",
          {
            prompt:
              "Find the exact integer " +
              tex("k") +
              " that satisfies " +
              tex(eq) +
              ".",
            answer: ans,
            acceptableAnswers: [ans],
            choices: tools.makeChoices(
              rng,
              ans,
              intDistractors(k, [-k, -(a + b), a + b, a, b, k + 1, k - 1]),
            ),
            hint:
              "Moving a term across the equality reverses its sign, and the same holds for a subtracted term.",
            steps: [
              "Add " +
                tex(String(a)) +
                " to both sides of " +
                tex(eq) +
                " to get " +
                tex("-k = -" + b + " + " + a) +
                ".",
              "Multiply both sides by negative one to obtain " +
                tex("k = " + k) +
                ".",
            ],
            formatConstraint: "evaluated-integer",
          },
          mistakes,
        );
      }

      const c = a + k;
      const eq = a + " - (-k) = " + c;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "single-negative-for-double-negative",
          answer: String(-k),
          diagnosis:
            "Treating the double negative as a single negative sign keeps the wrong sign on the unknown term.",
        },
        {
          id: "added-center-instead-of-subtracting",
          answer: String(a + c),
          diagnosis:
            "Adding the center term instead of subtracting it moves the unknown in the wrong direction.",
        },
      ];
      return tools.attachMentor(
        "transfer-signed-arithmetic-d1",
        {
          prompt:
            "Find the exact integer " +
            tex("k") +
            " that satisfies " +
            tex(eq) +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(k, [-k, a + c, a, c, -c, k + 1, k - 1]),
          ),
          hint:
            "Simplify the double negative first, then isolate the unknown term.",
          steps: [
            "Simplify the double negative so " +
              tex(eq) +
              " becomes " +
              tex(a + " + k = " + c) +
              ".",
            "Subtract " +
              tex(String(a)) +
              " from both sides to obtain " +
              tex("k = " + k) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const variant = tools.pick(rng, [1, 2] as const);

      if (variant === 1) {
        const a = tools.randInt(rng, 2, 8);
        const b = tools.randInt(rng, 2, 8);
        const firstDist = a + b;
        const grouped = a - b;
        const ansNum = firstDist - grouped;
        const ans = String(ansNum);
        const wrongAbsolute = Math.abs(a - b) - (a - b);
        const wrongDropped = 2 * (a + b);
        const mistakes: MistakePattern[] = [
          {
            id: "absolute-difference-as-signed-difference",
            answer: String(wrongAbsolute),
            diagnosis:
              "Replacing the distance between opposite signs with a signed difference keeps the wrong sign for one endpoint.",
          },
          {
            id: "dropped-absolute-bars-second-part",
            answer: String(wrongDropped),
            diagnosis:
              "Removing the absolute value bars from the second difference keeps negative signs that should have been removed.",
          },
        ];
        return tools.attachMentor(
          "transfer-signed-arithmetic-d2",
          {
            prompt:
              "Compute the exact integer value of " +
              tex("|(-" + a + ") - " + b + "| - (|-" + a + "| - |" + b + "|)") +
              ".",
            answer: ans,
            acceptableAnswers: [ans],
            choices: tools.makeChoices(
              rng,
              ans,
              intDistractors(ansNum, [wrongAbsolute, wrongDropped, 0, a + b, a - b, 2 * a]),
            ),
            hint:
              "Evaluate each absolute value as a distance from zero before combining the terms.",
            steps: [
              "The distance for " +
                tex("(-" + a + ") - " + b) +
                " is " +
                tex(String(firstDist)) +
                ", and the distances for " +
                tex("-" + a) +
                " and " +
                tex(String(b)) +
                " give the grouped difference " +
                tex(String(grouped)) +
                ".",
              "Subtract the grouped difference from the first distance to get " +
                tex(String(firstDist) + " - (" + grouped + ") = " + ansNum) +
                ".",
            ],
            formatConstraint: "evaluated-integer",
          },
          mistakes,
        );
      }

      const magnitude = tools.randInt(rng, 2, 8);
      const c = -magnitude;
      const r = tools.randInt(rng, 2, 6);
      const ansNum = c - r;
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = [
        {
          id: "larger-solution-instead-of-smaller",
          answer: String(c + r),
          diagnosis:
            "Choosing the solution on the right of the center instead of the smaller solution on the left gives the larger root.",
        },
        {
          id: "reversed-center-sign",
          answer: String(r - c),
          diagnosis:
            "Reversing the sign of the negative center before applying the radius moves the solution to the wrong side.",
        },
      ];
      return tools.attachMentor(
        "transfer-signed-arithmetic-d2",
        {
          prompt:
            "Find the smaller integer " +
            tex("x") +
            " that satisfies " +
            tex("|x - (" + c + ")| = " + r) +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansNum, [c + r, r - c, c, r, -c, magnitude]),
          ),
          hint:
            "An absolute value equation has solutions on both sides of the center, so pick the one farther to the left.",
          steps: [
            "The solutions are the center plus the radius and the center minus the radius: " +
              tex("x = " + c + " + " + r) +
              " or " +
              tex("x = " + c + " - " + r) +
              ".",
            "The smaller of these two values is " +
              tex("x = " + ansNum) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const a = tools.randInt(rng, 2, 6);
    const b = tools.randInt(rng, 2, 6);
    const c = tools.randInt(rng, 1, 6);
    const ansNum = -a * a + b * b - c;
    const ans = String(ansNum);
    const studentAns = a * a + b * b - c;
    const secondWrong = -a * a - b * b - c;
    const mistakes: MistakePattern[] = [
      {
        id: "leading-negative-square-as-positive",
        answer: String(studentAns),
        diagnosis:
          "The leading negative sign sits outside the square, so squaring does not make that term positive.",
      },
      {
        id: "parenthesized-negative-square-as-negative",
        answer: String(secondWrong),
        diagnosis:
          "Parentheses include the sign inside the square, so the squared result should be positive rather than negative.",
      },
    ];
    return tools.attachMentor(
      "transfer-signed-arithmetic-d3",
      {
        prompt:
          "A student wrote " +
          tex("-" + a + "^2 + (-" + b + ")^2") +
          " as " +
          tex(a + "^2 + " + b + "^2") +
          ". Find the true exact integer value of " +
          tex("-" + a + "^2 + (-" + b + ")^2 - " + c) +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          intDistractors(ansNum, [
            studentAns,
            secondWrong,
            -a * a + b * b + c,
            a * a - b * b - c,
            ansNum + 1,
            ansNum - 1,
          ]),
        ),
        hint:
          "The exponent applies only to the number beside it, not to a leading negative sign, but parentheses include the sign.",
        steps: [
          "Evaluate the signed squares: " +
            tex("-" + a + "^2 = -" + a * a) +
            " and " +
            tex("(-" + b + ")^2 = " + b * b) +
            ".",
          "Combine the results and subtract " +
            tex(String(c)) +
            " to get " +
            tex("-" + a * a + " + " + b * b + " - " + c + " = " + ansNum) +
            ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
