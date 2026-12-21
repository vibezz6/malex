import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;
type Triple = readonly [number, number, number];

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

const TRIPLES: readonly Triple[] = [
  [4, 3, 5],
  [12, 5, 13],
  [8, 6, 10],
  [8, 15, 17],
  [12, 9, 15],
  [16, 12, 20],
  [24, 7, 25],
  [48, 14, 50],
  [20, 21, 29],
  [12, 35, 37],
  [20, 15, 25],
  [24, 10, 26],
];

function intDistractors(ans: number, wrongs: readonly number[]): string[] {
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
    -ans,
  ]) {
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 6) break;
  }
  return out;
}

export function createPythagoreanTheoremTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const triple: Triple = tools.pick(rng, TRIPLES);
      const a = triple[0];
      const b = triple[1];
      const c = triple[2];
      const ansNum = (a * b) / 2;
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = [
        {
          id: "used-hypotenuse-as-leg",
          answer: String((a * c) / 2),
          diagnosis: "Used the hypotenuse as a second leg instead of finding the other leg first.",
        },
        {
          id: "forgot-divide-by-two",
          answer: String(a * b),
          diagnosis: "The area of a triangle uses half the product of the two legs, not the full product.",
        },
        {
          id: "stopped-at-missing-leg",
          answer: String(b),
          diagnosis: "The missing leg alone is not the area; multiply the legs and take half.",
        },
      ];
      return tools.attachMentor(
        "transfer-pythagorean-d1",
        {
          prompt:
            "A right triangle has hypotenuse " +
            tex(String(c)) +
            " and one leg " +
            tex(String(a)) +
            ". Find its exact area.",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansNum, [(a * c) / 2, a * b, b, ansNum + a, ansNum + b]),
          ),
          hint: "Find the missing leg with the Pythagorean Theorem first, then use the two legs for the area.",
          steps: [
            "The missing leg " +
              tex("b") +
              " satisfies " +
              tex("b^2 = " + c * c + " - " + a * a + " = " + b * b) +
              ", so " +
              tex("b = " + b) +
              ".",
            "Area uses the two legs, not the hypotenuse: " +
              tex("Area = " + a + " * " + b + " / 2 = " + ansNum) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const triple: Triple = tools.pick(rng, TRIPLES);
      const a = triple[0];
      const b = triple[1];
      const c = triple[2];
      const ansNum = 2 * (a + b);
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = [
        {
          id: "diagonal-as-side",
          answer: String(2 * (a + c)),
          diagnosis: "The diagonal is not a side of the rectangle, so it must not be used in the perimeter sum.",
        },
        {
          id: "half-perimeter",
          answer: String(a + b),
          diagnosis: "The perimeter counts all four sides, so the sum of the two different side lengths must be doubled.",
        },
        {
          id: "multiplied-the-sides",
          answer: String(a * b),
          diagnosis: "Multiplying the sides gives area, not the distance around the rectangle.",
        },
      ];
      return tools.attachMentor(
        "transfer-pythagorean-d2",
        {
          prompt:
            "A rectangle has width " +
            tex(String(a)) +
            " and diagonal " +
            tex(String(c)) +
            ". Find its perimeter.",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansNum, [2 * (a + c), a + b, a * b, ansNum + 2, ansNum - 2]),
          ),
          hint: "The diagonal is the hypotenuse of a right triangle, so find the other side first.",
          steps: [
            "Let " +
              tex("b") +
              " be the other side. Then " +
              tex("b^2 = " + c * c + " - " + a * a + " = " + b * b) +
              ", so " +
              tex("b = " + b) +
              ".",
            "Perimeter counts each side twice: " +
              tex("2 * (" + a + " + " + b + ") = " + ansNum) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const triple: Triple = tools.pick(rng, TRIPLES);
    const a = triple[0];
    const b = triple[1];
    const c = triple[2];
    const ans = String(b);
    const mistakes: MistakePattern[] = [
      {
        id: "added-squares",
        answer: String(Math.round(Math.sqrt(c * c + a * a))),
        diagnosis: "The hypotenuse is the longest side, so its square must be reduced by the square of the known leg.",
      },
      {
        id: "linear-subtraction",
        answer: String(c - a),
        diagnosis: "Subtracting the side lengths directly skips squaring each length first.",
      },
      {
        id: "added-side-lengths",
        answer: String(c + a),
        diagnosis: "Adding the given lengths does not use the Pythagorean relationship.",
      },
    ];
    return tools.attachMentor(
      "transfer-pythagorean-d3",
      {
        prompt:
          "A student tried to find the missing leg " +
          tex("x") +
          " of a right triangle with hypotenuse " +
          tex(String(c)) +
          " and leg " +
          tex(String(a)) +
          " by writing " +
          tex("x^2 = " + c * c + " + " + a * a) +
          ". Find the true exact value of " +
          tex("x") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          intDistractors(b, [
            c - a,
            c + a,
            Math.round(Math.sqrt(c * c + a * a)),
            b * 2,
            b + 1,
            c,
          ]),
        ),
        hint: "The hypotenuse is the longest side, so its square must be reduced by the square of the known leg.",
        steps: [
          "Subtract the square of the known leg from the square of the hypotenuse: " +
            tex("x^2 = " + c * c + " - " + a * a + " = " + b * b) +
            ".",
          "Take the positive square root, since a side length is positive: " +
            tex("x = " + b) +
            ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
