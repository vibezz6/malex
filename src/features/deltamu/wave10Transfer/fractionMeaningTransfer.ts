import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const remainder = x % y;
    x = y;
    y = remainder;
  }
  return x;
}

function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pickFraction(rng: Rng): { a: number; b: number } {
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const b = randInt(rng, 4, 9);
    const a = randInt(rng, 2, b - 1);
    if (gcd(a, b) === 1) {
      return { a, b };
    }
  }
  return { a: 2, b: 3 };
}

function uniqueDistractors(answer: number, candidates: number[]): string[] {
  const seen = new Set<number>();
  seen.add(answer);
  const out: number[] = [];
  for (const candidate of candidates) {
    if (!Number.isInteger(candidate) || candidate <= 0 || seen.has(candidate)) {
      continue;
    }
    seen.add(candidate);
    out.push(candidate);
    if (out.length === 3) {
      break;
    }
  }
  let offset = 1;
  while (out.length < 3) {
    const candidate = answer + offset;
    offset += 1;
    if (candidate <= 0 || seen.has(candidate)) {
      continue;
    }
    seen.add(candidate);
    out.push(candidate);
  }
  return out.map((value) => String(value));
}

function buildMistakes(
  answer: number,
  raw: Array<{ id: string; value: number; diagnosis: string }>,
): MistakePattern[] {
  const seen = new Set<number>();
  seen.add(answer);
  const out: MistakePattern[] = [];
  for (const entry of raw) {
    if (!Number.isInteger(entry.value) || entry.value <= 0 || seen.has(entry.value)) {
      continue;
    }
    seen.add(entry.value);
    out.push({ id: entry.id, answer: String(entry.value), diagnosis: entry.diagnosis });
    if (out.length >= 3) {
      break;
    }
  }
  if (out.length === 0) {
    out.push({
      id: "wrong-direction-scaling",
      answer: String(answer + 1),
      diagnosis: "The scaling was applied in the wrong direction instead of reversing it correctly.",
    });
  }
  return out;
}

export function createFractionMeaningTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const patternId = "transfer-fraction-meaning-d1";
      const { a, b } = pickFraction(rng);
      const k = randInt(rng, 3, 9);
      const whole = k * b;
      const part = k * a;
      const ans = String(whole);
      const choices = tools.makeChoices(
        rng,
        ans,
        uniqueDistractors(whole, [part * a, part * b, whole + b, whole - a, part + b]),
      );
      const draft: ProblemDraft = {
        patternId,
        prompt: `If ${tex(`\\frac{${a}}{${b}}`)} of a hidden whole number equals ${tex(String(part))}, what is the hidden whole number?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint: `Reverse the fraction: divide the known part by ${tex(String(a))} and then multiply by ${tex(String(b))}.`,
        steps: [
          `The known part is ${tex(`\\frac{${a}}{${b}}`)} of the whole.`,
          `Divide the known part by ${tex(String(a))}: ${tex(`${part}\\div${a}=${k}`)}.`,
          `Multiply by ${tex(String(b))}: ${tex(`${k}\\times${b}=${whole}`)}.`,
          `So the hidden whole is ${tex(String(whole))}.`,
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes = buildMistakes(whole, [
        {
          id: "multiply-part-by-numerator",
          value: part * a,
          diagnosis: "The known part was multiplied by the numerator instead of dividing by the numerator and then multiplying by the denominator.",
        },
        {
          id: "multiply-part-by-denominator",
          value: part * b,
          diagnosis: "The known part was multiplied by the denominator without first dividing by the numerator.",
        },
        {
          id: "add-denominator-to-part",
          value: part + b,
          diagnosis: "The denominator was added to the known part instead of reversing the fractional scaling.",
        },
      ]);
      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "transfer-fraction-meaning-d2";
      const { a, b } = pickFraction(rng);
      const k = randInt(rng, 2, 5);
      const c = randInt(rng, 1, a);
      const scaledNum = k * a;
      const x = scaledNum - c;
      const ans = String(x);
      const choices = tools.makeChoices(
        rng,
        ans,
        uniqueDistractors(x, [scaledNum + c, scaledNum, a + (k - 1) * b - c, x + b, x + a]),
      );
      const draft: ProblemDraft = {
        patternId,
        prompt: `Find the value of ${tex("x")} so that ${tex(`\\frac{x+${c}}{${k * b}}`)} equals ${tex(`\\frac{${a}}{${b}}`)}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint: `Scale the numerator by ${tex(String(k))} first, then undo the added offset by subtracting ${tex(String(c))}.`,
        steps: [
          `The equivalent numerator for denominator ${tex(String(k * b))} is ${tex(`${a}\\times${k}=${scaledNum}`)}.`,
          `Since the numerator is written as ${tex(`x+${c}`)}, subtract ${tex(String(c))}: ${tex(`${scaledNum}-${c}=${x}`)}.`,
          `So ${tex("x")} is ${tex(String(x))}.`,
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes = buildMistakes(x, [
        {
          id: "add-offset-instead-of-subtracting",
          value: scaledNum + c,
          diagnosis: "The offset was added to the scaled numerator instead of being subtracted.",
        },
        {
          id: "forget-to-undo-offset",
          value: scaledNum,
          diagnosis: "The offset was forgotten, leaving the full scaled numerator as the answer.",
        },
        {
          id: "add-denominator-growth-to-numerator",
          value: a + (k - 1) * b - c,
          diagnosis: "The denominator growth was added to the numerator instead of scaling the numerator by the same factor.",
        },
      ]);
      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const patternId = "transfer-fraction-meaning-d3";
      const { a, b } = pickFraction(rng);
      const k = randInt(rng, 2, 5);
      const m = b * (k - 1);
      const trueNum = a * k;
      const additive = a + m;
      const ans = String(trueNum);
      const choices = tools.makeChoices(
        rng,
        ans,
        uniqueDistractors(trueNum, [additive, b * k, trueNum + a, trueNum + b, a + k]),
      );
      const draft: ProblemDraft = {
        patternId,
        prompt: `A student claimed that adding the same amount to the numerator and denominator preserves a fraction. Starting from ${tex(`\\frac{${a}}{${b}}`)}, the denominator is increased to ${tex(String(b * k))} by adding ${tex(String(m))}. What new numerator keeps the fraction equivalent to ${tex(`\\frac{${a}}{${b}}`)}?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint: "Equivalence comes from scaling both parts by the same factor, not from adding the same amount to both parts.",
        steps: [
          `The denominator changes from ${tex(String(b))} to ${tex(String(b * k))}, a factor of ${tex(String(k))}.`,
          `Scale the numerator by that same factor: ${tex(`${a}\\times${k}=${trueNum}`)}.`,
          `Adding ${tex(String(m))} would give ${tex(String(additive))}, which is not equivalent, so the new numerator is ${tex(String(trueNum))}.`,
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes = buildMistakes(trueNum, [
        {
          id: "add-same-amount-to-both",
          value: additive,
          diagnosis: "Adding the same amount to the numerator and denominator was treated as preserving equivalence, but only scaling by the same factor does so.",
        },
        {
          id: "copy-new-denominator",
          value: b * k,
          diagnosis: "The new denominator was copied as the numerator instead of scaling the original numerator by the same factor.",
        },
        {
          id: "add-factor-to-numerator",
          value: a + k,
          diagnosis: "The scaling factor was added to the numerator instead of multiplying the numerator by that factor.",
        },
      ]);
      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
