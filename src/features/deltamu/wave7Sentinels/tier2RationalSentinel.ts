import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

interface Rational {
  num: number;
  den: number;
}

interface Candidate {
  id: string;
  rat: Rational;
  diagnosis: string;
}

const DECIMALS: readonly { text: string; rat: Rational }[] = [
  { text: "0.25", rat: { num: 1, den: 4 } },
  { text: "0.5", rat: { num: 1, den: 2 } },
  { text: "0.75", rat: { num: 3, den: 4 } },
  { text: "0.2", rat: { num: 1, den: 5 } },
  { text: "0.4", rat: { num: 2, den: 5 } },
  { text: "0.6", rat: { num: 3, den: 5 } },
  { text: "0.8", rat: { num: 4, den: 5 } },
  { text: "0.125", rat: { num: 1, den: 8 } },
  { text: "0.375", rat: { num: 3, den: 8 } },
  { text: "0.625", rat: { num: 5, den: 8 } },
];

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function norm(num: number, den: number): Rational {
  if (den === 0 || !Number.isFinite(num) || !Number.isFinite(den) || num === 0) {
    return { num: 0, den: 1 };
  }
  let n = num;
  let d = den;
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return { num: n / g, den: d / g };
}

function add(a: Rational, b: Rational): Rational {
  return norm(a.num * b.den + b.num * a.den, a.den * b.den);
}

function sub(a: Rational, b: Rational): Rational {
  return norm(a.num * b.den - b.num * a.den, a.den * b.den);
}

function mul(a: Rational, b: Rational): Rational {
  return norm(a.num * b.num, a.den * b.den);
}

function div(a: Rational, b: Rational): Rational {
  if (b.num === 0) return { num: 0, den: 1 };
  return norm(a.num * b.den, a.den * b.num);
}

function sameRat(a: Rational, b: Rational): boolean {
  const x = norm(a.num, a.den);
  const y = norm(b.num, b.den);
  return x.num === y.num && x.den === y.den;
}

function latexRat(r: Rational): string {
  const v = norm(r.num, r.den);
  if (v.den === 1) return String(v.num);
  if (v.num < 0) return `-\\frac{${Math.abs(v.num)}}{${v.den}}`;
  return `\\frac{${v.num}}{${v.den}}`;
}

export function createTier2RationalSentinelGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  function finish(
    rng: Rng,
    level: DifficultyLevel,
    patternId: string,
    prompt: string,
    hint: string,
    steps: string[],
    answerRat: Rational,
    candidates: Candidate[],
  ): ProblemDraft {
    const answer = norm(answerRat.num, answerRat.den);
    const selected: Candidate[] = [];
    for (const candidate of candidates) {
      const rat = norm(candidate.rat.num, candidate.rat.den);
      if (sameRat(rat, answer)) continue;
      if (selected.some((item) => sameRat(item.rat, rat))) continue;
      selected.push({ id: candidate.id, rat, diagnosis: candidate.diagnosis });
    }

    const distractorRats: Rational[] = selected.slice(0, 3).map((item) => item.rat);
    let offset = 1;
    while (distractorRats.length < 3) {
      const fallback =
        offset % 2 === 1
          ? norm(answer.num + offset, answer.den)
          : norm(answer.num - offset, answer.den);
      if (!sameRat(fallback, answer) && !distractorRats.some((item) => sameRat(item, fallback))) {
        distractorRats.push(fallback);
      }
      offset += 1;
    }

    const answerText = tools.formatFrac(answer.num, answer.den);
    const distractorTexts = distractorRats.map((item) => tools.formatFrac(item.num, item.den));
    const mistakes: MistakePattern[] =
      selected.length > 0
        ? selected.slice(0, 3).map((item) => ({
            id: item.id,
            answer: tools.formatFrac(item.rat.num, item.rat.den),
            diagnosis: item.diagnosis,
          }))
        : [
            {
              id: "rational-sign-reduction",
              answer: distractorTexts[0]!,
              diagnosis: "Check the sign and simplify the fraction to lowest terms.",
            },
          ];

    return tools.attachMentor(
      patternId,
      {
        difficulty: level,
        prompt,
        hint,
        steps,
        answer: answerText,
        acceptableAnswers: [answerText],
        choices: tools.makeChoices(rng, answerText, distractorTexts),
        formatConstraint: "simplified-fraction",
      },
      mistakes,
    );
  }

  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const decimal = tools.pick(rng, DECIMALS);
      const q = tools.randInt(rng, 2, 6);
      const p = tools.randInt(rng, 1, q - 1);
      const fraction = norm(p, q);
      const op = tools.pick(rng, ["+", "-"] as const);
      const result = op === "+" ? add(decimal.rat, fraction) : sub(decimal.rat, fraction);
      const expr = `${decimal.text} ${op} ${latexRat(fraction)}`;
      const prompt =
        "Convert the decimal and combine it with the fraction in lowest terms: " + tex(expr) + ".";
      const hint =
        "Rewrite the terminating decimal as a fraction, find a common denominator, and reduce.";
      const steps = [
        "Rewrite the decimal as a fraction: " + tex(`${decimal.text} = ${latexRat(decimal.rat)}`) + ".",
        "Combine the fractions: " + tex(`${latexRat(decimal.rat)} ${op} ${latexRat(fraction)}`) + ".",
        "Reduce the result to lowest terms: " + tex(latexRat(result)) + ".",
      ];
      const opposite = op === "+" ? sub(decimal.rat, fraction) : add(decimal.rat, fraction);
      return finish(rng, 1, "sentinel-t2-warmup", prompt, hint, steps, result, [
        {
          id: "t2-wrong-op-sign",
          rat: opposite,
          diagnosis: "Used the opposite operation sign when combining the decimal and fraction.",
        },
        {
          id: "t2-multiplied-instead",
          rat: mul(decimal.rat, fraction),
          diagnosis: "Multiplied the decimal and the fraction instead of combining them.",
        },
        {
          id: "t2-dropped-fraction",
          rat: decimal.rat,
          diagnosis: "Stopped after converting the decimal and omitted the fraction term.",
        },
        {
          id: "t2-dropped-decimal",
          rat: fraction,
          diagnosis: "Forgot to include the decimal value in the combined result.",
        },
      ]);
    }

    if (level === 2) {
      const firstQ = tools.randInt(rng, 2, 6);
      const firstP = tools.randInt(rng, 1, firstQ - 1);
      const first = norm(firstP, firstQ);
      const secondQ = tools.randInt(rng, 2, 6);
      const secondP = tools.randInt(rng, 1, secondQ - 1);
      const second = norm(secondP, secondQ);
      const decimal = tools.pick(rng, DECIMALS);
      const negDecimal = norm(-decimal.rat.num, decimal.rat.den);
      const product = mul(negDecimal, first);
      const result = add(product, second);
      const prompt =
        "Evaluate the expression and write your answer as a reduced fraction: " +
        tex(`-${decimal.text} \\times ${latexRat(first)} + ${latexRat(second)}`) +
        ".";
      const hint =
        "Convert the negative decimal to a fraction, multiply first, then add the final fraction.";
      const steps = [
        "Convert the negative decimal and multiply: " +
          tex(`${latexRat(negDecimal)} \\times ${latexRat(first)} = ${latexRat(product)}`) +
          ".",
        "Add the final fraction term: " + tex(`${latexRat(product)} + ${latexRat(second)}`) + ".",
        "Reduce the result to lowest terms: " + tex(latexRat(result)) + ".",
      ];
      return finish(rng, 2, "sentinel-t2-core", prompt, hint, steps, result, [
        {
          id: "t2-dropped-neg-decimal",
          rat: add(mul(decimal.rat, first), second),
          diagnosis: "Ignored the negative sign attached to the decimal factor.",
        },
        {
          id: "t2-stopped-at-product",
          rat: product,
          diagnosis: "Stopped after the multiplication and forgot the final fraction term.",
        },
        {
          id: "t2-subtracted-final",
          rat: sub(product, second),
          diagnosis: "Subtracted the final fraction term instead of adding it.",
        },
        {
          id: "t2-flipped-first-frac",
          rat: add(mul(negDecimal, norm(first.den, first.num)), second),
          diagnosis: "Inverted the first fraction when multiplying.",
        },
      ]);
    }

    const q = tools.randInt(rng, 2, 6);
    const p = tools.randInt(rng, 1, q - 1);
    const first = norm(p, q);
    let decimal = tools.pick(rng, DECIMALS);
    let inside = sub(first, decimal.rat);
    for (let attempt = 0; attempt < 12 && inside.num === 0; attempt += 1) {
      decimal = tools.pick(rng, DECIMALS);
      inside = sub(first, decimal.rat);
    }
    if (inside.num === 0) {
      for (const candidateDecimal of DECIMALS) {
        const trial = sub(first, candidateDecimal.rat);
        if (trial.num !== 0) {
          decimal = candidateDecimal;
          inside = trial;
          break;
        }
      }
    }
    const s = tools.randInt(rng, 2, 6);
    const r = tools.randInt(rng, 1, s - 1);
    const divFrac = norm(r, s);
    const divisor = norm(-r, s);
    const result = div(inside, divisor);
    const prompt =
      "Evaluate the rational expression and reduce to lowest terms: " +
      tex(`\\left(${latexRat(first)} - ${decimal.text}\\right) \\div \\left(-${latexRat(divFrac)}\\right)`) +
      ".";
    const hint =
      "Convert the decimal to a fraction, compute the grouped difference, then multiply by the negative reciprocal.";
    const steps = [
      "Convert the decimal and subtract: " +
        tex(`${latexRat(first)} - ${latexRat(decimal.rat)} = ${latexRat(inside)}`) +
        ".",
      "Multiply by the reciprocal of the negative divisor: " +
        tex(`${latexRat(inside)} \\cdot \\left(${latexRat(norm(-s, r))}\\right)`) +
        ".",
      "Multiply and reduce to lowest terms: " + tex(latexRat(result)) + ".",
    ];
    return finish(rng, 3, "sentinel-t2-mastery", prompt, hint, steps, result, [
      {
        id: "t2-dropped-divisor-sign",
        rat: div(inside, divFrac),
        diagnosis: "Forgot that the divisor is negative, so the final sign came out reversed.",
      },
      {
        id: "t2-reversed-inner-sub",
        rat: div(sub(decimal.rat, first), divisor),
        diagnosis: "Subtracted in the wrong order inside the parentheses.",
      },
      {
        id: "t2-added-inner",
        rat: div(add(first, decimal.rat), divisor),
        diagnosis: "Added the decimal instead of subtracting it from the first fraction.",
      },
      {
        id: "t2-multiplied-by-divisor",
        rat: mul(inside, divisor),
        diagnosis: "Multiplied by the divisor instead of using its reciprocal.",
      },
    ]);
  };
}
