import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function pickDistractors(answerValue: number, preferred: readonly number[]): string[] {
  const seen = new Set<number>();
  const result: string[] = [];
  const candidates: number[] = [...preferred];
  for (let offset = 1; offset <= 10; offset += 1) {
    candidates.push(answerValue + offset);
    if (answerValue - offset > 0) {
      candidates.push(answerValue - offset);
    }
  }
  for (const candidate of candidates) {
    if (candidate <= 0) {
      continue;
    }
    if (candidate === answerValue) {
      continue;
    }
    if (seen.has(candidate)) {
      continue;
    }
    seen.add(candidate);
    result.push(String(candidate));
    if (result.length === 3) {
      break;
    }
  }
  return result;
}

const LEVEL_ONE_PAIRS: Array<{ n: number; d: number; dec: string }> = [
  { n: 1, d: 4, dec: "0.25" },
  { n: 3, d: 4, dec: "0.75" },
  { n: 1, d: 5, dec: "0.2" },
  { n: 2, d: 5, dec: "0.4" },
  { n: 3, d: 5, dec: "0.6" },
  { n: 4, d: 5, dec: "0.8" },
  { n: 1, d: 8, dec: "0.125" },
  { n: 3, d: 8, dec: "0.375" },
  { n: 5, d: 8, dec: "0.625" },
  { n: 7, d: 8, dec: "0.875" },
  { n: 1, d: 20, dec: "0.05" },
  { n: 3, d: 20, dec: "0.15" },
  { n: 7, d: 20, dec: "0.35" },
  { n: 9, d: 20, dec: "0.45" },
  { n: 11, d: 20, dec: "0.55" },
  { n: 13, d: 20, dec: "0.65" },
  { n: 17, d: 20, dec: "0.85" },
  { n: 19, d: 20, dec: "0.95" },
  { n: 1, d: 25, dec: "0.04" },
  { n: 2, d: 25, dec: "0.08" },
  { n: 3, d: 25, dec: "0.12" },
  { n: 7, d: 25, dec: "0.28" },
  { n: 9, d: 25, dec: "0.36" },
  { n: 11, d: 25, dec: "0.44" },
  { n: 13, d: 25, dec: "0.52" },
  { n: 16, d: 25, dec: "0.64" },
  { n: 17, d: 25, dec: "0.68" },
  { n: 19, d: 25, dec: "0.76" },
  { n: 21, d: 25, dec: "0.84" },
  { n: 23, d: 25, dec: "0.92" },
];

const LEVEL_TWO_PAIRS: Array<{ dec: string; a: number; b: number }> = [
  { dec: "0.15", a: 3, b: 20 },
  { dec: "0.35", a: 7, b: 20 },
  { dec: "0.45", a: 9, b: 20 },
  { dec: "0.65", a: 13, b: 20 },
  { dec: "0.12", a: 3, b: 25 },
  { dec: "0.28", a: 7, b: 25 },
  { dec: "0.36", a: 9, b: 25 },
  { dec: "0.44", a: 11, b: 25 },
  { dec: "0.64", a: 16, b: 25 },
  { dec: "0.16", a: 4, b: 25 },
  { dec: "0.20", a: 1, b: 5 },
  { dec: "0.40", a: 2, b: 5 },
  { dec: "0.60", a: 3, b: 5 },
  { dec: "0.80", a: 4, b: 5 },
  { dec: "0.25", a: 1, b: 4 },
  { dec: "0.50", a: 1, b: 2 },
  { dec: "0.75", a: 3, b: 4 },
  { dec: "0.10", a: 1, b: 10 },
  { dec: "0.30", a: 3, b: 10 },
  { dec: "0.70", a: 7, b: 10 },
  { dec: "0.90", a: 9, b: 10 },
  { dec: "0.24", a: 6, b: 25 },
  { dec: "0.32", a: 8, b: 25 },
  { dec: "0.48", a: 12, b: 25 },
  { dec: "0.56", a: 14, b: 25 },
  { dec: "0.68", a: 17, b: 25 },
  { dec: "0.72", a: 18, b: 25 },
  { dec: "0.88", a: 22, b: 25 },
  { dec: "0.05", a: 1, b: 20 },
  { dec: "0.08", a: 2, b: 25 },
];

const LEVEL_THREE_PAIRS: Array<{ k: number; dd: number; dec: string }> = [
  { k: 2, dd: 8, dec: "0.08" },
  { k: 3, dd: 12, dec: "0.12" },
  { k: 4, dd: 16, dec: "0.16" },
  { k: 6, dd: 24, dec: "0.24" },
  { k: 7, dd: 28, dec: "0.28" },
  { k: 8, dd: 32, dec: "0.32" },
  { k: 9, dd: 36, dec: "0.36" },
  { k: 11, dd: 44, dec: "0.44" },
  { k: 12, dd: 48, dec: "0.48" },
  { k: 13, dd: 52, dec: "0.52" },
  { k: 14, dd: 56, dec: "0.56" },
  { k: 16, dd: 64, dec: "0.64" },
  { k: 17, dd: 68, dec: "0.68" },
  { k: 18, dd: 72, dec: "0.72" },
  { k: 19, dd: 76, dec: "0.76" },
  { k: 21, dd: 84, dec: "0.84" },
  { k: 22, dd: 88, dec: "0.88" },
];

export function createFractionsDecimalsConvTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const pair = tools.pick(rng, LEVEL_ONE_PAIRS);
      const { n, d, dec } = pair;
      const digitValue = parseInt(dec.slice(2), 10);
      const distractors = pickDistractors(n, [digitValue, d]);
      const prompt = `If ${tex("\\frac{n}{" + String(d) + "}=" + dec)}, what is the exact integer ${tex("n")}?`;
      const hint = `Multiply the decimal by the denominator rather than reading its digits: ${tex("n")} equals ${tex(String(d))} times ${tex(dec)}.`;
      const steps = [
        `${tex("\\frac{n}{" + String(d) + "}=" + dec)}`,
        `Multiply both sides by ${tex(String(d))} so ${tex("n")} is isolated.`,
        `Compute ${tex("n")} as ${tex(String(d))} times ${tex(dec)}, giving ${tex(String(n))}.`,
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "digit-reading",
          answer: String(digitValue),
          diagnosis: `Reading the decimal digits as the numerator confuses place value with counting units; multiply the decimal by the denominator to recover ${tex("n")}.`,
        },
        {
          id: "denominator-as-answer",
          answer: String(d),
          diagnosis: "Substituting the denominator for the numerator swaps the roles of the two parts of the fraction; the denominator is already given, so solve for the missing numerator.",
        },
      ];
      const draft: ProblemDraft = {
        prompt,
        answer: String(n),
        acceptableAnswers: [String(n)],
        choices: tools.makeChoices(rng, String(n), distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer",
      };
      return tools.attachMentor("transfer-frac-dec-d1", draft, mistakes);
    } else if (level === 2) {
      const pair = tools.pick(rng, LEVEL_TWO_PAIRS);
      const { dec, a, b } = pair;
      const sum = a + b;
      const dd = parseInt(dec.slice(2), 10);
      const distractors = pickDistractors(sum, [dd + 100, b - a, dd]);
      const prompt = `Write ${tex(dec)} as a fraction in lowest terms ${tex("\\frac{a}{b}")} and find the exact integer ${tex("a+b")}.`;
      const hint = `Convert the decimal to a fraction over one hundred, reduce it fully, then add the reduced numerator and denominator: ${tex("a+b")}.`;
      const steps = [
        `${tex(dec + "=\\frac{" + String(dd) + "}{100}")}`,
        `Reduce by the greatest common factor to ${tex("\\frac{" + String(a) + "}{" + String(b) + "}")}.`,
        `Add the reduced parts: ${tex(String(a) + "+" + String(b) + "=" + String(sum))}.`,
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "unreduced-sum",
          answer: String(dd + 100),
          diagnosis: `Adding the numerator and denominator before reducing keeps the fraction in unreduced form; simplify to lowest terms first, then add the reduced ${tex("a")} and ${tex("b")}.`,
        },
        {
          id: "subtraction-instead-of-addition",
          answer: String(b - a),
          diagnosis: "Subtracting instead of adding changes the operation requested; the task asks for the sum of the reduced numerator and denominator.",
        },
      ];
      const draft: ProblemDraft = {
        prompt,
        answer: String(sum),
        acceptableAnswers: [String(sum)],
        choices: tools.makeChoices(rng, String(sum), distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer",
      };
      return tools.attachMentor("transfer-frac-dec-d2", draft, mistakes);
    } else {
      const pair = tools.pick(rng, LEVEL_THREE_PAIRS);
      const { k, dd, dec } = pair;
      const distractors = pickDistractors(k, [dd, 25]);
      const prompt = `A student saw ${tex("\\frac{x}{25}=" + dec)} and copied the decimal digits to claim ${tex("x=" + String(dd))}. That copies the digit count without undoing the scaling. Find the true integer ${tex("x")}.`;
      const hint = `Divide the copied decimal digits by the common scaling factor to undo the conversion, then check the result against ${tex("\\frac{x}{25}")}.`;
      const steps = [
        `${tex("\\frac{x}{25}=" + dec)}`,
        `Write the decimal as ${tex("\\frac{" + String(dd) + "}{100}")} and reduce by dividing the top and bottom by ${tex("4")}.`,
        `The reduced fraction is ${tex("\\frac{" + String(k) + "}{25}")}, so ${tex("x")} equals ${tex(String(k))}.`,
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "copied-digits",
          answer: String(dd),
          diagnosis: "Copying the decimal digits as the numerator skips the conversion step; dividing the digit count by the common scaling factor gives the true numerator.",
        },
        {
          id: "denominator-as-answer",
          answer: "25",
          diagnosis: "Using the denominator as the answer confuses the given denominator with the missing numerator; solve for the numerator from the decimal value.",
        },
      ];
      const draft: ProblemDraft = {
        prompt,
        answer: String(k),
        acceptableAnswers: [String(k)],
        choices: tools.makeChoices(rng, String(k), distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer",
      };
      return tools.attachMentor("transfer-frac-dec-d3", draft, mistakes);
    }
  };
}
