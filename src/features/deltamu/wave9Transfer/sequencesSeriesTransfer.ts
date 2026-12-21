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

export function createSequencesSeriesTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const m = tools.randInt(rng, 2, 7);
      const gap = tools.randInt(rng, 2, 9 - m);
      const n = m + gap;
      const d = tools.pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6] as const);
      const a1 = tools.randInt(rng, -4, 9);
      const valM = a1 + (m - 1) * d;
      const valN = a1 + (n - 1) * d;
      const ans = String(a1);
      const mistakes: MistakePattern[] = [
        {
          id: "off-by-one-backward-step",
          answer: String(a1 - d),
          diagnosis:
            "Subtracting the index times the common difference instead of one less times the common difference shifts the result by one step.",
        },
        {
          id: "add-instead-of-subtract",
          answer: String(valM + (m - 1) * d),
          diagnosis:
            "Adding the offset instead of subtracting it moves away from the first term rather than back toward it.",
        },
      ];
      return tools.attachMentor(
        "transfer-sequences-series-d1",
        {
          prompt:
            "An arithmetic sequence has " +
            tex("a_{" + m + "} = " + valM) +
            " and " +
            tex("a_{" + n + "} = " + valN) +
            ". Find the first term " +
            tex("a_{1}") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(a1, [a1 - d, valM, valM + (m - 1) * d, a1 + d, d]),
          ),
          hint:
            "First find the common difference from the gap between the two given terms, then step backward from the earlier term to the start.",
          steps: [
            "The gap spans " +
              tex(String(n - m)) +
              " steps, so the common difference is " +
              tex("(" + valN + " - (" + valM + ")) / (" + n + " - " + m + ") = " + d) +
              ".",
            "Step backward " +
              tex(String(m - 1)) +
              " times the common difference: " +
              tex("a_{1} = " + valM + " - (" + (m - 1) + ")(" + d + ") = " + a1) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    } else if (level === 2) {
      const n = tools.pick(rng, [4, 6, 8, 10] as const);
      const a1 = tools.pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6] as const);
      const step = tools.randInt(rng, -3, 4);
      let an = a1 + 2 * step;
      while (an === -a1 || an === -5 * a1) {
        an += 2;
      }
      const sum = (n / 2) * (a1 + an);
      const ans = String(an);
      const wrongNoDouble = (an - a1) / 2;
      const wrongAdd = an + 2 * a1;
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-factor-of-two",
          answer: String(wrongNoDouble),
          diagnosis:
            "Forgetting to double the partial sum before dividing by the count leaves the pair sum halved.",
        },
        {
          id: "add-instead-of-subtract",
          answer: String(wrongAdd),
          diagnosis:
            "Adding the first term instead of subtracting it moves the result in the wrong direction.",
        },
      ];
      return tools.attachMentor(
        "transfer-sequences-series-d2",
        {
          prompt:
            "The first " +
            tex(String(n)) +
            " terms of an arithmetic sequence have first term " +
            tex("a_{1} = " + a1) +
            " and sum " +
            tex("S_{" + n + "} = " + sum) +
            ". Find the last term " +
            tex("a_{" + n + "}") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(an, [wrongNoDouble, wrongAdd, a1, (a1 + an) / 2]),
          ),
          hint:
            "Use the partial sum formula, solve for the sum of the first and last terms, then isolate the last term.",
          steps: [
            "From " +
              tex("S_{" + n + "} = " + n + "(a_{1} + a_{" + n + "}) / 2") +
              ", double both sides to get " +
              tex("a_{1} + a_{" + n + "} = " + 2 * sum + " / " + n + " = " + (a1 + an)) +
              ".",
            "Subtract " +
              tex(String(a1)) +
              " to isolate the last term: " +
              tex("a_{" + n + "} = " + (a1 + an) + " - (" + a1 + ") = " + an) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    } else {
      const c = tools.randInt(rng, 2, 5);
      const r = tools.randInt(rng, 2, 3);
      const trueTerm = c * r * r * r;
      const studentPred = c + 3 * c * (r - 1);
      const offByOne = c * r * r * r * r;
      const ans = String(trueTerm);
      const mistakes: MistakePattern[] = [
        {
          id: "arithmetic-instead-of-geometric",
          answer: String(studentPred),
          diagnosis:
            "Treating geometric growth as equal additions keeps the step fixed instead of scaling each term by the same factor.",
        },
        {
          id: "off-by-one-exponent",
          answer: String(offByOne),
          diagnosis:
            "Counting one extra multiplication by the ratio overshoots the position being requested.",
        },
      ];
      return tools.attachMentor(
        "transfer-sequences-series-d3",
        {
          prompt:
            "A sequence starts with " +
            tex("a_{1} = " + c) +
            " and " +
            tex("a_{2} = " + c * r) +
            ". A student treated it as arithmetic, adding " +
            tex(String(c * (r - 1))) +
            " each step. The sequence is actually geometric. Find the true fourth term " +
            tex("a_{4}") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(trueTerm, [studentPred, offByOne, c * r * r, c * r]),
          ),
          hint:
            "Find the constant ratio from the first two terms, then multiply repeatedly from the first term.",
          steps: [
            "The ratio is " + tex("r = " + c * r + " / " + c + " = " + r) + ".",
            "Each geometric term multiplies by the ratio, so three multiplications reach the fourth term: " +
              tex("a_{4} = " + c + " \\cdot " + r + "^3 = " + trueTerm) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }
  };
}
