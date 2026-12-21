import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function positiveDistractors(ans: number, wrongs: readonly number[]): string[] {
  const used = new Set<number>([ans]);
  const out: string[] = [];
  const candidates: number[] = [
    ...wrongs,
    ans + 1,
    ans + 2,
    ans + 3,
    ans + 4,
    ans + 5,
    ans - 1,
    ans - 2,
    ans - 3,
    ans * 2,
  ];
  for (const w of candidates) {
    if (w <= 0 || used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 6) break;
  }
  return out;
}

export function createProportionsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const a = tools.randInt(rng, 2, 6);
      const d = tools.randInt(rng, 2, 5);
      const m = tools.randInt(rng, 2, 4);
      const b = m * d;
      const c = tools.randInt(rng, 1, m * a - 2);
      const k = m * a - c;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "added-constant-instead-of-subtracting",
          answer: String(m * a + c),
          diagnosis: "The offset must be removed before matching the scaled ratio; adding it again inflates the result.",
        },
        {
          id: "forgot-offset",
          answer: String(m * a),
          diagnosis: "The offset inside the parentheses must be accounted for, not ignored.",
        },
      ];
      return tools.attachMentor(
        "transfer-proportions-d1",
        {
          prompt:
            "Find " +
            tex("k") +
            " so that " +
            tex("(k + " + c + ") / " + b + " = " + a + " / " + d) +
            " holds. The fraction on the right stays unchanged when both parts scale by the same factor.",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, positiveDistractors(k, [m * a + c, m * a, k + 1, k - 1])),
          hint: "Cross-multiply, simplify using the shared factor, then remove the offset before solving.",
          steps: [
            "Cross-multiply to get " +
              tex("(k + " + c + ") \\times " + d + " = " + b + " \\times " + a) +
              ".",
            "Since " +
              tex("b = " + m + " \\times " + d) +
              ", divide by " +
              tex(String(d)) +
              " to get " +
              tex("k + " + c + " = " + m * a) +
              ".",
            "Subtract " + tex(String(c)) + " from both sides to obtain " + tex("k = " + k) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    } else if (level === 2) {
      const w1 = tools.randInt(rng, 2, 6);
      const t1 = tools.randInt(rng, 2, 6);
      const totalWork = w1 * t1;
      const divisors: number[] = [];
      for (let n = 2; n <= totalWork; n++) {
        if (totalWork % n === 0 && n !== w1) {
          divisors.push(n);
        }
      }
      const w2 = tools.pick(rng, divisors);
      const ansNum = totalWork / w2;
      const ans = String(ansNum);
      const directAnswer: number | undefined =
        (t1 * w2) % w1 === 0 ? (t1 * w2) / w1 : undefined;
      const shiftAnswer = t1 + (w1 - w2);
      const mistakes: MistakePattern[] = [];
      if (directAnswer !== undefined && directAnswer !== ansNum) {
        mistakes.push({
          id: "direct-proportion",
          answer: String(directAnswer),
          diagnosis: "More workers does not take more time; total work stays fixed, so time scales inversely.",
        });
      }
      if (
        shiftAnswer > 0 &&
        shiftAnswer !== ansNum &&
        !mistakes.some((entry) => entry.answer === String(shiftAnswer))
      ) {
        mistakes.push({
          id: "additive-shift",
          answer: String(shiftAnswer),
          diagnosis: "Time does not shift by the change in worker count; it rescales by the ratio of worker counts.",
        });
      }
      if (mistakes.length < 2) {
        const fallback = ansNum + 1;
        if (!mistakes.some((entry) => entry.answer === String(fallback))) {
          mistakes.push({
            id: "nearest-integer",
            answer: String(fallback),
            diagnosis: "The total work divided by the new worker count gives the exact time, not a nearby guess.",
          });
        }
      }
      const wrongs: number[] = [];
      if (directAnswer !== undefined) wrongs.push(directAnswer);
      if (shiftAnswer > 0) wrongs.push(shiftAnswer);
      wrongs.push(t1, ansNum + 1);
      return tools.attachMentor(
        "transfer-proportions-d2",
        {
          prompt:
            "A fixed job takes " +
            tex(String(w1)) +
            " workers " +
            tex(String(t1)) +
            " hours at a steady rate. If " +
            tex(String(w2)) +
            " workers do the same job at the same rate, how many hours will it take?",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, positiveDistractors(ansNum, wrongs)),
          hint: "Total worker-hours stay fixed. Find the total first, then divide by the new worker count.",
          steps: [
            "The total work is " +
              tex(String(w1) + " \\times " + String(t1) + " = " + String(totalWork)) +
              " worker-hours.",
            "With " +
              tex(String(w2)) +
              " workers, divide the total by " +
              tex(String(w2)) +
              ": " +
              tex(String(totalWork) + " / " + String(w2) + " = " + String(ansNum)) +
              ".",
            "So the job takes " + tex(String(ansNum)) + " hours.",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    } else {
      const a = tools.randInt(rng, 2, 6);
      let b = tools.randInt(rng, 2, 7);
      if (b === a) {
        b = a + 1;
      }
      const m = tools.randInt(rng, 2, 4);
      const s = a * (m - 1);
      const ansNum = b * m;
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = [
        {
          id: "additive-shift",
          answer: String(b + s),
          diagnosis: "Adding the same shift to both parts does not preserve a ratio; each part must scale by the same factor.",
        },
        {
          id: "left-second-unchanged",
          answer: String(b),
          diagnosis: "Both parts of a ratio must grow by the same multiplicative factor.",
        },
        {
          id: "copied-first-growth",
          answer: String(a * m),
          diagnosis: "The second quantity scales from its own starting value, not from the first quantity.",
        },
      ];
      return tools.attachMentor(
        "transfer-proportions-d3",
        {
          prompt:
            "A student claimed that adding the same amount to both parts of a ratio keeps it proportional, writing " +
            tex(a + " / " + b + " = (" + a + " + " + s + ") / (" + b + " + " + s + ")") +
            ". If the first quantity grows from " +
            tex(String(a)) +
            " to " +
            tex(String(a * m)) +
            ", what must the second quantity become to preserve the true ratio?",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, positiveDistractors(ansNum, [b + s, b, a * m, ansNum + 1])),
          hint: "A ratio is preserved by multiplying both parts by the same factor, not by adding the same amount to both parts.",
          steps: [
            "The first quantity grows by a factor of " +
              tex(String(m)) +
              ", from " +
              tex(String(a)) +
              " to " +
              tex(String(a * m)) +
              ".",
            "Multiply the second quantity by the same factor: " +
              tex(String(b) + " \\times " + String(m) + " = " + String(ansNum)) +
              ".",
            "The additive shift would give " +
              tex(String(b + s)) +
              ", which does not preserve the ratio when the parts differ.",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }
  };
}
