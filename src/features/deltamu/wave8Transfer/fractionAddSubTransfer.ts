import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

type FracReduced = { n: number; d: number };

function tex(value: string): string {
  return "$" + value.trim() + "$";
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x === 0 ? 1 : x;
}

function reducePair(numerator: number, denominator: number): FracReduced {
  if (denominator === 0 || numerator === 0) {
    return { n: 0, d: 1 };
  }
  const sign = denominator < 0 ? -1 : 1;
  const divisor = gcd(numerator, denominator);
  return { n: (sign * numerator) / divisor, d: Math.abs(denominator) / divisor };
}

function isSame(a: FracReduced, b: FracReduced): boolean {
  return a.n === b.n && a.d === b.d;
}

function addFracMistake(
  tools: CalcExpansionTools,
  mistakes: MistakePattern[],
  ansRed: FracReduced,
  id: string,
  numerator: number,
  denominator: number,
  diagnosis: string
): void {
  if (denominator <= 0) {
    return;
  }
  const red = reducePair(numerator, denominator);
  if (isSame(red, ansRed)) {
    return;
  }
  const answerStr = tools.formatFrac(red.n, red.d);
  if (mistakes.some((m) => m.answer === answerStr)) {
    return;
  }
  mistakes.push({ id, answer: answerStr, diagnosis });
}

function addIntMistake(
  mistakes: MistakePattern[],
  ans: number,
  id: string,
  value: number,
  diagnosis: string
): void {
  if (value === ans) {
    return;
  }
  const answerStr = String(value);
  if (mistakes.some((m) => m.answer === answerStr)) {
    return;
  }
  mistakes.push({ id, answer: answerStr, diagnosis });
}

function distinctFracDistractors(
  tools: CalcExpansionTools,
  ansRed: FracReduced,
  candidates: ReadonlyArray<readonly [number, number]>
): string[] {
  const used = new Set<string>([tools.formatFrac(ansRed.n, ansRed.d)]);
  const result: string[] = [];
  const tryAdd = (numerator: number, denominator: number): void => {
    if (denominator <= 0) {
      return;
    }
    const red = reducePair(numerator, denominator);
    if (isSame(red, ansRed)) {
      return;
    }
    const value = tools.formatFrac(red.n, red.d);
    if (used.has(value)) {
      return;
    }
    used.add(value);
    result.push(value);
  };
  for (const [cn, cd] of candidates) {
    tryAdd(cn, cd);
  }
  const fallback: Array<readonly [number, number]> = [
    [ansRed.n + 1, ansRed.d],
    [ansRed.n, ansRed.d + 1],
    [ansRed.n + 1, ansRed.d + 1],
    [ansRed.n - 1, ansRed.d],
    [ansRed.n, ansRed.d - 1],
    [ansRed.d, ansRed.n],
    [ansRed.n + 2, ansRed.d],
    [ansRed.n, ansRed.d + 2]
  ];
  for (const [cn, cd] of fallback) {
    tryAdd(cn, cd);
  }
  let offset = 3;
  while (result.length < 6) {
    tryAdd(ansRed.n + offset, ansRed.d);
    offset += 1;
  }
  return result;
}

function distinctIntDistractors(ans: number, candidates: readonly number[]): string[] {
  const used = new Set<string>([String(ans)]);
  const result: string[] = [];
  const tryAdd = (value: number): void => {
    const text = String(value);
    if (used.has(text)) {
      return;
    }
    used.add(text);
    result.push(text);
  };
  for (const value of candidates) {
    tryAdd(value);
  }
  let offset = 3;
  while (result.length < 6) {
    tryAdd(ans + offset);
    offset += 1;
  }
  return result;
}

export function createFractionAddSubTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficultyInput?: DifficultyLevel): ProblemDraft => {
    const difficulty: DifficultyLevel = difficultyInput ?? tools.pick(rng, [1, 2, 3] as const);

    if (difficulty === 1) {
      let q = tools.pick(rng, [2, 3, 4, 5, 6, 8]);
      let s = tools.pick(rng, [2, 3, 4, 5, 6, 8]);
      for (let attempt = 0; attempt < 20 && s === q; attempt += 1) {
        s = tools.pick(rng, [2, 3, 4, 5, 6, 8]);
      }
      if (s === q) {
        s = q === 2 ? 3 : 2;
      }
      let p = tools.pick(rng, [1, 2, 3, 4, 5, 6, 7]);
      let r = tools.pick(rng, [1, 2, 3, 4, 5, 6, 7]);
      for (let attempt = 0; attempt < 50; attempt += 1) {
        p = tools.pick(rng, [1, 2, 3, 4, 5, 6, 7]);
        r = tools.pick(rng, [1, 2, 3, 4, 5, 6, 7]);
        if (p < q && r < s && p * s > r * q) {
          break;
        }
      }
      if (!(p < q && r < s && p * s > r * q)) {
        q = 2;
        p = 1;
        s = 3;
        r = 1;
      }
      const diffNum = p * s - r * q;
      const diffDen = q * s;
      const ansRed = reducePair(diffNum, diffDen);
      const ans = tools.formatFrac(diffNum, diffDen);
      const mistakes: MistakePattern[] = [];
      addFracMistake(tools, mistakes, ansRed, "add-numerators-keep-product", p + r, q * s, "Adding numerators while keeping the product denominator mixes operations and loses the scaling of each term.");
      addFracMistake(tools, mistakes, ansRed, "straight-across", p - r, q - s, "Fractions are not subtracted by subtracting numerators and denominators straight across; a common denominator is required first.");
      addFracMistake(tools, mistakes, ansRed, "addition-instead-of-subtraction", p * s + r * q, q * s, "The second term was added instead of subtracted after scaling to the common denominator.");
      addFracMistake(tools, mistakes, ansRed, "only-first-term", p, q, "Only one term was counted, so the other fraction was omitted from the difference.");
      addFracMistake(tools, mistakes, ansRed, "only-second-term", r, s, "Only one term was counted, so the other fraction was omitted from the difference.");
      addFracMistake(tools, mistakes, ansRed, "scale-one-term-only", p * s - r, q * s, "Only one term was scaled to the common denominator before subtracting.");
      const distractors = distinctFracDistractors(tools, ansRed, [
        [p + r, q * s],
        [p - r, q - s],
        [p, q],
        [r, s],
        [diffNum + 1, diffDen],
        [diffNum, diffDen + 1]
      ]);
      return tools.attachMentor("transfer-fraction-add-sub-d1", {
        prompt: "Subtract the fractions and simplify. " + tex(p + "/" + q + "-" + r + "/" + s) + " = ?",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Use " + tex(String(q * s)) + " as the common denominator, scale each numerator, then subtract.",
        steps: [
          "Find the common denominator " + tex(String(q * s)) + ".",
          "Scale both fractions: " + tex(p + "/" + q + "=" + (p * s) + "/" + (q * s)) + " and " + tex(r + "/" + s + "=" + (r * q) + "/" + (q * s)) + ".",
          "Subtract the scaled numerators: " + tex((p * s) + "-" + (r * q) + "=" + diffNum) + ".",
          "Simplify " + tex(diffNum + "/" + diffDen) + " to " + tex(ansRed.n + "/" + ansRed.d) + "."
        ],
        formatConstraint: "simplified-fraction"
      }, mistakes);
    }

    if (difficulty === 2) {
      let a = tools.pick(rng, [2, 3, 4, 5, 6, 8]);
      let c = tools.pick(rng, [2, 3, 4, 5, 6, 8]);
      for (let attempt = 0; attempt < 30; attempt += 1) {
        if (c !== a && gcd(a, c) === 1) {
          break;
        }
        c = tools.pick(rng, [2, 3, 4, 5, 6, 8]);
      }
      if (c === a || gcd(a, c) !== 1) {
        a = 2;
        c = 3;
      }
      const k = tools.pick(rng, [1, 2, 3, 4, 5]);
      const targetNum = k * c + a;
      const ansRed = reducePair(targetNum, c);
      const mistakes: MistakePattern[] = [];
      addIntMistake(mistakes, k, "forgot-fraction-part", k + 1, "The fractional part was ignored when clearing the denominator.");
      addIntMistake(mistakes, k, "off-by-one", k - 1, "The scaled numerator was shifted by one before dividing by the denominator.");
      addIntMistake(mistakes, k, "numerator-as-answer", targetNum, "The unreduced numerator was reported instead of dividing by the common denominator.");
      addIntMistake(mistakes, k, "fraction-numerator-as-answer", a, "Only the fraction numerator was used, so the integer part was lost.");
      addIntMistake(mistakes, k, "denominator-as-answer", c, "The denominator was reported instead of solving for the integer.");
      const distractors = distinctIntDistractors(k, [k + 1, k - 1, targetNum, a, c, k + 2]);
      return tools.attachMentor("transfer-fraction-add-sub-d2", {
        prompt: "Find the integer " + tex("k") + " such that " + tex("k+" + a + "/" + c + "=" + targetNum + "/" + c) + ".",
        answer: String(k),
        acceptableAnswers: [String(k)],
        choices: tools.makeChoices(rng, String(k), distractors),
        hint: "Multiply every term by " + tex(String(c)) + " to clear the fraction, then solve for " + tex("k") + ".",
        steps: [
          "Multiply both sides by " + tex(String(c)) + ": " + tex(c + "k+" + a + "=" + targetNum) + ".",
          "Subtract " + tex(String(a)) + " from both sides: " + tex(c + "k=" + (targetNum - a)) + ".",
          "Divide by " + tex(String(c)) + ": " + tex("k=" + k) + ".",
          "Check: " + tex(k + "+" + a + "/" + c + "=" + ansRed.n + "/" + ansRed.d) + "."
        ],
        formatConstraint: "evaluated-integer"
      }, mistakes);
    }

    let q = tools.pick(rng, [2, 3, 4, 5, 6, 8]);
    let s = tools.pick(rng, [2, 3, 4, 5, 6, 8]);
    for (let attempt = 0; attempt < 20 && s === q; attempt += 1) {
      s = tools.pick(rng, [2, 3, 4, 5, 6, 8]);
    }
    if (s === q) {
      s = q === 2 ? 3 : 2;
    }
    let p = tools.pick(rng, [1, 2, 3, 4, 5, 6, 7]);
    let r = tools.pick(rng, [1, 2, 3, 4, 5, 6, 7]);
    for (let attempt = 0; attempt < 50; attempt += 1) {
      p = tools.pick(rng, [1, 2, 3, 4, 5, 6, 7]);
      r = tools.pick(rng, [1, 2, 3, 4, 5, 6, 7]);
      if (p < q && r < s) {
        break;
      }
    }
    if (!(p < q && r < s)) {
      q = 2;
      p = 1;
      s = 3;
      r = 1;
    }
    const sumNum = p * s + r * q;
    const sumDen = q * s;
    const ansRed = reducePair(sumNum, sumDen);
    const ans = tools.formatFrac(sumNum, sumDen);
    const mistakes: MistakePattern[] = [];
    addFracMistake(tools, mistakes, ansRed, "straight-across", p + r, q + s, "Fractions are not added by adding numerators and denominators straight across; a common denominator is required first.");
    addFracMistake(tools, mistakes, ansRed, "add-numerators-keep-product", p + r, q * s, "Adding numerators while keeping the product denominator mixes operations and loses the scaling of each term.");
    addFracMistake(tools, mistakes, ansRed, "only-first-term", p, q, "Only one term was counted, so the other fraction was omitted from the sum.");
    addFracMistake(tools, mistakes, ansRed, "only-second-term", r, s, "Only one term was counted, so the other fraction was omitted from the sum.");
    addFracMistake(tools, mistakes, ansRed, "scale-one-term-only", p * s + r, q * s, "Only one term was scaled to the common denominator before adding.");
    addFracMistake(tools, mistakes, ansRed, "subtraction-instead-of-addition", p * s - r * q, q * s, "The second term was subtracted instead of added after scaling to the common denominator.");
    const distractors = distinctFracDistractors(tools, ansRed, [
      [p + r, q + s],
      [p + r, q * s],
      [p, q],
      [r, s],
      [sumNum + 1, sumDen],
      [sumNum, sumDen + 1]
    ]);
    return tools.attachMentor("transfer-fraction-add-sub-d3", {
      prompt: "Add the fractions and simplify. " + tex(p + "/" + q + "+" + r + "/" + s) + " = ?",
      answer: ans,
      acceptableAnswers: [ans],
      choices: tools.makeChoices(rng, ans, distractors),
      hint: "Use " + tex(String(q * s)) + " as the common denominator, scale each numerator, then add.",
      steps: [
        "Find the common denominator " + tex(String(q * s)) + ".",
        "Scale both fractions: " + tex(p + "/" + q + "=" + (p * s) + "/" + (q * s)) + " and " + tex(r + "/" + s + "=" + (r * q) + "/" + (q * s)) + ".",
        "Add the scaled numerators: " + tex((p * s) + "+" + (r * q) + "=" + sumNum) + ".",
        "Simplify " + tex(sumNum + "/" + sumDen) + " to " + tex(ansRed.n + "/" + ansRed.d) + "."
      ],
      formatConstraint: "simplified-fraction"
    }, mistakes);
  };

}
