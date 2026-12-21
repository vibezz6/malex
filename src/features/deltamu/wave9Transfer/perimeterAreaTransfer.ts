import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intDistractors(ans: number, wrongs: readonly number[]): string[] {
  const used = new Set<number>([ans]);
  const out: string[] = [];
  for (const w of [...wrongs, ans + 1, ans - 1, ans + 2, ans - 2, ans + 3, ans - 3, -ans]) {
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 6) break;
  }
  return out;
}

export function createPerimeterAreaTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const w = tools.randInt(rng, 2, 7);
      const h = tools.randInt(rng, 2, 9);
      const perimeter = 2 * (w + h);
      const ansNum = w * h;
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-to-halve-perimeter",
          answer: String(w * (perimeter - w)),
          diagnosis: "Halve the perimeter before subtracting the width to find the other side.",
        },
        {
          id: "returned-side-instead-of-area",
          answer: String(h),
          diagnosis: "Finding one side is only part of the task; multiply the two side lengths to get the area.",
        },
      ];
      return tools.attachMentor(
        "transfer-perimeter-area-d1",
        {
          prompt:
            "A rectangle has width " +
            tex(String(w)) +
            " and perimeter " +
            tex(String(perimeter)) +
            ". What is its area?",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansNum, [w * (perimeter - w), h, w, perimeter, w + h, ansNum + w]),
          ),
          hint: "Halve the perimeter first, then subtract the width to find the other side before multiplying.",
          steps: [
            "Half the perimeter gives " + tex(w + " + h = " + perimeter / 2) + ".",
            "Subtract the width to find " + tex("h = " + h) + ".",
            "Multiply the sides to get the area " + tex("A = " + ansNum) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const d = tools.randInt(rng, 3, 7);
      const s = tools.randInt(rng, d + 2, d + 6);
      const perimeter = 4 * s;
      const ansNum = d * d;
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = [
        {
          id: "same-perimeter-same-area",
          answer: "0",
          diagnosis:
            "Equal perimeters do not force equal areas; the square encloses more area than the stretched rectangle.",
        },
        {
          id: "linear-area-difference",
          answer: String(2 * d),
          diagnosis:
            "The area shortfall depends on the square of the shift from the side length, not on a simple multiple of that shift.",
        },
      ];
      return tools.attachMentor(
        "transfer-perimeter-area-d2",
        {
          prompt:
            "A square and a rectangle both have perimeter " +
            tex(String(perimeter)) +
            ". The rectangle has width " +
            tex(String(s - d)) +
            " and length " +
            tex(String(s + d)) +
            ". How much greater is the square's area than the rectangle's area?",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansNum, [0, 2 * d, d, s, s - d, s + d, (s - d) * (s + d)]),
          ),
          hint: "Find the square side from its perimeter, compute both areas, then subtract.",
          steps: [
            "The square side is " + tex(String(perimeter) + " / 4 = " + s) + ".",
            "The square area is " +
              tex(s + "^2 = " + s * s) +
              " and the rectangle area is " +
              tex((s - d) + " \\times " + (s + d) + " = " + (s * s - d * d)) +
              ".",
            "Subtract to get " + tex(s * s + " - " + (s * s - d * d) + " = " + ansNum) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const area0 = tools.randInt(rng, 6, 20);
    const k = tools.randInt(rng, 2, 5);
    const ansNum = area0 * k * k;
    const ans = String(ansNum);
    const mistakes: MistakePattern[] = [
      {
        id: "linear-scaling-trap",
        answer: String(area0 * k),
        diagnosis:
          "Area depends on two length dimensions, so the scale factor must be squared rather than applied only once.",
      },
      {
        id: "additive-scaling",
        answer: String(area0 + k * k),
        diagnosis:
          "Scaling multiplies the original area by the squared factor; it does not add the squared factor to the original area.",
      },
    ];
    return tools.attachMentor(
      "transfer-perimeter-area-d3",
      {
        prompt:
          "A figure has area " +
          tex(String(area0)) +
          ". Every side length is multiplied by " +
          tex(String(k)) +
          ". A student claimed the new area is " +
          tex(String(area0 * k)) +
          ". What is the true new area?",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          intDistractors(ansNum, [area0 * k, area0 + k * k, area0, k * k, ansNum - k]),
        ),
        hint: "Area uses two length dimensions, so apply the scale factor once for each dimension.",
        steps: [
          "Each dimension scales by " +
            tex(String(k)) +
            ", so a product of two dimensions scales by " +
            tex(String(k) + " \\times " + String(k) + " = " + k * k) +
            ".",
          "Multiply the original area by the squared factor: " +
            tex(area0 + " \\times " + k * k + " = " + ansNum) +
            ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
