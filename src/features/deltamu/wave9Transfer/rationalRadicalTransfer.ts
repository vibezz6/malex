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

export function createRationalRadicalTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const r = tools.randInt(rng, 2, 7);
      let s = tools.randInt(rng, 2, 7);
      while (s === r) {
        s = tools.randInt(rng, 2, 7);
      }
      const k = s - r;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "sign-flip",
          answer: String(r - s),
          diagnosis:
            "Flipping the sign gives the opposite value from the one that makes the factor vanish.",
        },
        {
          id: "add-constants",
          answer: String(r + s),
          diagnosis:
            "Adding the constants instead of subtracting them does not make the numerator vanish at the excluded input.",
        },
      ];
      return tools.attachMentor(
        "transfer-rational-radical-d1",
        {
          prompt:
            "Find the exact integer " +
            tex("k") +
            " so that " +
            tex("x - " + r) +
            " is a factor of the numerator of " +
            tex("\\frac{x^2 + kx - " + r * s + "}{x - " + r + "}") +
            " and can cancel from the fraction.",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(k, [r - s, r + s, -k, s]),
          ),
          hint:
            "Substitute " +
            tex("x = " + r) +
            " into the numerator, then factor out " +
            tex(String(r)) +
            " and solve for " +
            tex("k") +
            ".",
          steps: [
            "Substitute " +
              tex("x = " + r) +
              " into the numerator to require " +
              tex("r^2 + kr - " + r * s + " = 0") +
              ".",
            "Factor out " +
              tex(String(r)) +
              " to get " +
              tex("r + k - s = 0") +
              ".",
            "Solve for " +
              tex("k") +
              " to obtain " +
              tex("k = " + s + " - " + r + " = " + k) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    } else if (level === 2) {
      const r = tools.randInt(rng, 3, 8);
      const b = tools.randInt(rng, 1, 4);
      const d = tools.randInt(rng, 1, 4);
      const e = d + r;
      const x = r * r - b;
      const ans = String(x);
      const mistakes: MistakePattern[] = [
        {
          id: "square-both-terms-separately",
          answer: String(e * e - d * d - b),
          diagnosis:
            "Squaring each part separately gives a different result from squaring the isolated difference.",
        },
        {
          id: "forget-square-radical-result",
          answer: String(r - b),
          diagnosis:
            "Forgetting to square the isolated radical value leaves the inside of the radical too small.",
        },
      ];
      return tools.attachMentor(
        "transfer-rational-radical-d2",
        {
          prompt:
            "Solve for the exact integer " +
            tex("x") +
            " in " +
            tex("\\sqrt{x + " + b + "} + " + d + " = " + e) +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(x, [e * e - d * d - b, r - b, r * r, x + 1]),
          ),
          hint:
            "Isolate the radical by subtracting " +
            tex(String(d)) +
            " first, then square both sides once.",
          steps: [
            "Subtract " +
              tex(String(d)) +
              " from both sides to get " +
              tex("\\sqrt{x + " + b + "} = " + r) +
              ".",
            "Square both sides to get " +
              tex("x + " + b + " = " + r * r) +
              ".",
            "Subtract " +
              tex(String(b)) +
              " to obtain " +
              tex("x = " + x) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    } else {
      const x0 = tools.randInt(rng, 3, 6);
      const b = tools.randInt(rng, 2, 3);
      const q = tools.randInt(rng, 2, 6);
      const sum = x0 + b;
      const a = q * sum - x0;
      const ans = String(q);
      const mistakes: MistakePattern[] = [
        {
          id: "cancel-added-terms",
          answer: String(Math.floor(a / b)),
          diagnosis:
            "Terms that are added cannot be cancelled, so the ratio of the constants is not the value of the fraction.",
        },
        {
          id: "subtract-constants",
          answer: String(a - b),
          diagnosis:
            "Subtracting the constants ignores the given input and the denominator of the fraction.",
        },
      ];
      return tools.attachMentor(
        "transfer-rational-radical-d3",
        {
          prompt:
            "A student simplified " +
            tex("\\frac{x + " + a + "}{x + " + b + "}") +
            " by cancelling the " +
            tex("x") +
            " terms and wrote " +
            tex("\\frac{" + a + "}{" + b + "}") +
            ". What is the correct exact integer value of " +
            tex("\\frac{x + " + a + "}{x + " + b + "}") +
            " when " +
            tex("x = " + x0) +
            "?",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(q, [Math.floor(a / b), a - b, q + 1, q - 1]),
          ),
          hint:
            "Do not cancel added terms. Substitute " +
            tex("x = " + x0) +
            " into the original fraction, then divide.",
          steps: [
            "Substitute " +
              tex("x = " + x0) +
              " into the original fraction to get " +
              tex("\\frac{" + (x0 + a) + "}{" + sum + "} = \\frac{" + q * sum + "}{" + sum + "}") +
              ".",
            "Divide numerator and denominator by " +
              tex(String(sum)) +
              " to obtain " +
              tex(String(q)) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }
  };
}
