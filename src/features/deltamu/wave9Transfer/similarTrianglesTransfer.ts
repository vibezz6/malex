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

export function createSimilarTrianglesTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const k = tools.randInt(rng, 2, 5);
      const s = tools.randInt(rng, 2, 5);
      const p1 = tools.randInt(rng, 9, 18);
      const p2 = k * p1;
      const ansNum = k * s;
      const ans = String(ansNum);
      const addDiffMistake = s + (p2 - p1);
      const overScaleMistake = (k + 1) * s;
      const underScaleMistake = (k - 1) * s;
      const mistakes: MistakePattern[] = [
        {
          id: "added-perimeter-difference",
          answer: String(addDiffMistake),
          diagnosis: "Adding the difference of the perimeters does not apply the scale factor to a single side.",
        },
        {
          id: "used-ratio-above-perimeter-quotient",
          answer: String(overScaleMistake),
          diagnosis: "The ratio comes from the perimeter quotient itself, not a value larger than that quotient.",
        },
        {
          id: "used-ratio-below-perimeter-quotient",
          answer: String(underScaleMistake),
          diagnosis: "The ratio comes from the perimeter quotient itself, not a value smaller than that quotient.",
        },
      ];
      return tools.attachMentor(
        "transfer-similar-triangles-d1",
        {
          prompt:
            "Two similar triangles have perimeters " +
            tex(String(p1)) +
            " and " +
            tex(String(p2)) +
            ". A side of the smaller triangle has length " +
            tex(String(s)) +
            ". Find the length of the corresponding side of the larger triangle.",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansNum, [addDiffMistake, overScaleMistake, underScaleMistake]),
          ),
          hint:
            "Find the scale factor from the perimeter ratio first, then multiply the smaller side by that factor.",
          steps: [
            "The perimeter ratio is " + tex(p2 + " / " + p1 + " = " + k) + ", so the linear scale factor is " + tex(String(k)) + ".",
            "Multiply the smaller side by the scale factor: " + tex(s + " \\times " + k + " = " + ansNum) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    } else if (level === 2) {
      const k = tools.randInt(rng, 2, 5);
      const s = tools.randInt(rng, 2, 6);
      const a1 = tools.randInt(rng, 4, 12);
      const a2 = k * k * a1;
      const ansNum = k * s;
      const ans = String(ansNum);
      const areaRatioMistake = k * k * s;
      const overScaleMistake = (k + 1) * s;
      const underScaleMistake = (k - 1) * s;
      const mistakes: MistakePattern[] = [
        {
          id: "used-area-ratio-for-length",
          answer: String(areaRatioMistake),
          diagnosis: "The area ratio is the square of the length ratio, so the length factor is its square root.",
        },
        {
          id: "used-ratio-above-length-ratio",
          answer: String(overScaleMistake),
          diagnosis: "The square root of the area ratio gives the length factor, not a value above it.",
        },
        {
          id: "used-ratio-below-length-ratio",
          answer: String(underScaleMistake),
          diagnosis: "The square root of the area ratio gives the length factor, not a value below it.",
        },
      ];
      return tools.attachMentor(
        "transfer-similar-triangles-d2",
        {
          prompt:
            "Two similar triangles have areas " +
            tex(String(a1)) +
            " and " +
            tex(String(a2)) +
            ". A side of the smaller triangle has length " +
            tex(String(s)) +
            ". Find the length of the corresponding side of the larger triangle.",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansNum, [areaRatioMistake, overScaleMistake, underScaleMistake]),
          ),
          hint:
            "The area ratio is the square of the length ratio, so recover the length ratio before scaling.",
          steps: [
            "The area ratio is " +
              tex(a2 + " / " + a1 + " = " + k * k) +
              ", so the length ratio is " +
              tex("\\sqrt{" + k * k + "} = " + k) +
              ".",
            "Multiply the smaller side by the length ratio: " + tex(k + " \\times " + s + " = " + ansNum) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    } else {
      const p = tools.randInt(rng, 2, 4);
      const q = tools.randInt(rng, 5, 7);
      const m = tools.randInt(rng, 2, 4);
      const r = m * p;
      const ansNum = m * (p + q);
      const ans = String(ansNum);
      const dbMistake = m * q;
      const deMistake = r;
      const fullSideMistake = p + q;
      const mistakes: MistakePattern[] = [
        {
          id: "used-db-instead-of-ab",
          answer: String(dbMistake),
          diagnosis: "The denominator must use the full side length, not just the lower segment.",
        },
        {
          id: "matched-upper-segment-only",
          answer: String(deMistake),
          diagnosis: "Matching only the upper segment misses the scale applied to the whole side.",
        },
        {
          id: "added-segments-only",
          answer: String(fullSideMistake),
          diagnosis: "Adding the two pieces gives the full side, but the base still needs the scale factor.",
        },
      ];
      return tools.attachMentor(
        "transfer-similar-triangles-d3",
        {
          prompt:
            "In triangle " +
            tex("ABC") +
            ", a line parallel to " +
            tex("BC") +
            " cuts " +
            tex("AB") +
            " at " +
            tex("D") +
            " and " +
            tex("AC") +
            " at " +
            tex("E") +
            ". The lengths are " +
            tex("AD = " + p) +
            ", " +
            tex("DB = " + q) +
            ", and " +
            tex("DE = " + r) +
            ". A student used " +
            tex("\\frac{AD}{DB} = \\frac{DE}{BC}") +
            " instead of " +
            tex("\\frac{AD}{AB} = \\frac{DE}{BC}") +
            ". Find the true exact length of " +
            tex("BC") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansNum, [dbMistake, deMistake, fullSideMistake]),
          ),
          hint:
            "The denominator for the upper segment must be the whole side " +
            tex("AB") +
            ", which is the sum of " +
            tex("AD") +
            " and " +
            tex("DB") +
            ".",
          steps: [
            "The full side is " + tex("AB = AD + DB = " + p + " + " + q + " = " + (p + q)) + ".",
            "Use the correct ratio " +
              tex("\\frac{" + p + "}{" + (p + q) + "} = \\frac{" + r + "}{BC}") +
              ", so " +
              tex("BC = " + r + " \\times " + (p + q) + " / " + p) +
              ".",
            "Simplify to " + tex("BC = " + ansNum) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }
  };
}
