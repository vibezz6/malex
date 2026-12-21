import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function distinctDistractors(correct: number, candidates: readonly number[]): string[] {
  const seen = new Set<number>();
  const result: string[] = [];
  for (const candidate of candidates) {
    if (result.length >= 3) {
      break;
    }
    if (candidate === correct || seen.has(candidate)) {
      continue;
    }
    seen.add(candidate);
    result.push(String(candidate));
  }
  let offset = 1;
  while (result.length < 3) {
    const candidate = correct + offset;
    offset += 1;
    if (candidate === correct || seen.has(candidate)) {
      continue;
    }
    seen.add(candidate);
    result.push(String(candidate));
  }
  return result;
}

export function createScientificNotationTransferGenerator(tools: CalcExpansionTools): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const pairs: Array<[number, number]> = [
        [3, 4], [3, 5], [3, 6], [3, 7], [3, 8], [3, 9],
        [4, 4], [4, 5], [4, 6], [4, 7], [4, 8], [4, 9],
        [5, 5], [5, 6], [5, 7], [5, 8], [5, 9],
        [6, 6], [6, 7], [6, 8], [6, 9],
        [7, 7], [7, 8], [7, 9],
        [8, 8], [8, 9],
        [9, 9],
      ];
      const [a, b] = tools.pick(rng, pairs);
      const m = randInt(rng, 2, 9);
      const n = randInt(rng, 2, 9);
      const product = a * b;
      const k = m + n + 1;
      const ans = String(k);
      let multiplyWrong = m * n;
      if (multiplyWrong === k || multiplyWrong === m + n) {
        multiplyWrong = k + 3;
      }
      const distractors = distinctDistractors(k, [m + n, m * n, k + 1, k - 2]);
      const prompt = `Find the normalized exponent ${tex("k")} when ${tex("(a\\cdot10^m)(b\\cdot10^n)")} is written as ${tex("c\\cdot10^k")} with ${tex("1\\le c<10")}. Take ${tex("a=" + a)} and ${tex("b=" + b)}, with ${tex("m=" + m)} and ${tex("n=" + n)}. What is ${tex("k")}?`;
      const hint = "Multiply the mantissas first, then check whether the product reaches ten or more before choosing the final exponent.";
      const steps: string[] = [
        `Multiply the mantissas: ${tex(a + "\\cdot" + b + "=" + product)}.`,
        "The product is at least ten, so move one factor of ten into the exponent.",
        `Add the exponents and the carry: ${tex("k=" + m + "+" + n + "+1=" + k)}.`,
      ];
      const draft: ProblemDraft = {
        patternId: "transfer-sci-not-d1",
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-carry",
          answer: String(m + n),
          diagnosis: "The product of the mantissas reached or passed ten, so the normalized form needs one extra power of ten.",
        },
        {
          id: "multiplied-exponents",
          answer: String(multiplyWrong),
          diagnosis: "Adding the powers of ten is required for a product, not multiplying the exponents themselves.",
        },
      ];
      return tools.attachMentor("transfer-sci-not-d1", draft, mistakes);
    } else if (level === 2) {
      const pairs: Array<[number, number]> = [
        [2, 4], [3, 6], [2, 5], [3, 5], [4, 8], [1, 2], [4, 5],
      ];
      const [a, b] = tools.pick(rng, pairs);
      const m = randInt(rng, 7, 15);
      const n = randInt(rng, 2, 5);
      const k = m - n - 1;
      const ans = String(k);
      const distractors = distinctDistractors(k, [m - n, m + n, k + 2]);
      const prompt = `Find the normalized exponent ${tex("k")} when ${tex("(a\\cdot10^m)/(b\\cdot10^n)")} is written as ${tex("c\\cdot10^k")} with ${tex("1\\le c<10")}. Take ${tex("a=" + a)} and ${tex("b=" + b)}, with ${tex("m=" + m)} and ${tex("n=" + n)}. What is ${tex("k")}?`;
      const hint = "Divide the mantissas first, then check whether the quotient falls below one before choosing the final exponent.";
      const steps: string[] = [
        `Divide the mantissas: ${tex(a + "/" + b)}.`,
        "The quotient is below one, so move one factor of ten from the exponent into the mantissa.",
        `Subtract the exponents and apply the borrow: ${tex("k=" + m + "-" + n + "-1=" + k)}.`,
      ];
      const draft: ProblemDraft = {
        patternId: "transfer-sci-not-d2",
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-borrow",
          answer: String(m - n),
          diagnosis: "The quotient of the mantissas fell below one, so the normalized form needs one fewer power of ten.",
        },
        {
          id: "added-exponents",
          answer: String(m + n),
          diagnosis: "Dividing powers of ten subtracts the exponents, not adds them together.",
        },
      ];
      return tools.attachMentor("transfer-sci-not-d2", draft, mistakes);
    } else {
      const s = randInt(rng, 1, 2);
      const d = randInt(rng, 2, 9);
      const p = randInt(rng, 3, 11);
      const mantissa = d * (10 ** s);
      const k = p + s;
      const ans = String(k);
      const distractors = distinctDistractors(k, [p, p - s, k + 1, k + 2]);
      const prompt = `A student wrote ${tex(mantissa + "\\cdot10^{" + p + "}")} and claimed the exponent was ${tex("p=" + p)}. Normalize the mantissa into ${tex("1\\le c<10")} and find the true exponent ${tex("k")}.`;
      const hint = "Count how many times the mantissa must be divided by ten to fall below ten, then add that count to the exponent.";
      const steps: string[] = [
        `The mantissa is ${tex(String(mantissa))} and the shift needed is ${tex("s=" + s)}.`,
        `Divide the mantissa by ${tex("10^{" + s + "}")} to get ${tex("c=" + d)}.`,
        `Add the shift to the exponent: ${tex("k=" + p + "+" + s + "=" + k)}.`,
      ];
      const draft: ProblemDraft = {
        patternId: "transfer-sci-not-d3",
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "no-shift",
          answer: String(p),
          diagnosis: "The mantissa was still at least ten, so it had to be divided by a power of ten before the exponent could be read.",
        },
        {
          id: "wrong-direction",
          answer: String(p - s),
          diagnosis: "Normalizing a large mantissa raises the exponent, not lowers it.",
        },
      ];
      return tools.attachMentor("transfer-sci-not-d3", draft, mistakes);
    }
  };
}
