import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const remainder = x % y;
    x = y;
    y = remainder;
  }
  return x === 0 ? 1 : x;
}

function decomposeSqrt(n: number): [number, number] {
  let k = Math.floor(Math.sqrt(n));
  while (k >= 1) {
    if (n % (k * k) === 0) {
      return [k, n / (k * k)];
    }
    k -= 1;
  }
  return [1, n];
}

function simplifySqrt(n: number): string {
  const [coeff, squareFree] = decomposeSqrt(n);
  if (squareFree === 1) return String(coeff);
  if (coeff === 1) return `sqrt(${squareFree})`;
  return `${coeff}*sqrt(${squareFree})`;
}

function simplifySqrtLatex(n: number): string {
  const [coeff, squareFree] = decomposeSqrt(n);
  if (squareFree === 1) return String(coeff);
  if (coeff === 1) return `\\sqrt{${squareFree}}`;
  return `${coeff}\\sqrt{${squareFree}}`;
}

function radicalWithCoeff(num: number, den: number, rad: number): string {
  const divisor = gcd(num, den);
  const numerator = num / divisor;
  const denominator = den / divisor;
  if (denominator === 1) {
    return numerator === 1 ? `sqrt(${rad})` : `${numerator}*sqrt(${rad})`;
  }
  return numerator === 1 ? `sqrt(${rad})/${denominator}` : `${numerator}*sqrt(${rad})/${denominator}`;
}

export function createLawOfSinesCosinesGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel, patternId?: string) => ProblemDraft {
  const { pick, makeChoices, attachMentor } = tools;

  function warmup(rng: Rng): ProblemDraft {
    const a = pick(rng, [4, 6, 8, 10]);
    const b = pick(rng, [4, 6, 8, 10]);
    const k = (a * b) / 4;
    const answer = `${k}*sqrt(3)`;
    const mistakePatterns: MistakePattern[] = [
      {
        id: "warmup-missing-half",
        answer: `${2 * k}*sqrt(3)`,
        diagnosis:
          "Dropped the one-half factor from the area formula and multiplied the side lengths directly by the sine of the included angle.",
      },
      {
        id: "warmup-parallelogram-area",
        answer: `${4 * k}*sqrt(3)`,
        diagnosis:
          "Kept the sine factor but skipped the division that scales the product down to a triangle area instead of a parallelogram area.",
      },
    ];
    return attachMentor(
      "law-of-sines-cosines-warmup",
      {
        prompt: `Find the exact area of a triangle with sides $a = ${a}$, $b = ${b}$, and included angle $C = 60^\\circ$. Give the answer as a simplified radical.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          String(k),
          `${2 * k}*sqrt(3)`,
          `${4 * k}*sqrt(3)`,
          radicalWithCoeff(a + b, 4, 3),
          `${k + 1}*sqrt(3)`,
        ]),
        hint: "Use $A = \\frac{1}{2}ab\\sin C$, with $\\sin 60^\\circ = \\frac{\\sqrt{3}}{2}$.",
        steps: [
          `Substitute $a = ${a}$, $b = ${b}$, and $\\sin 60^\\circ = \\frac{\\sqrt{3}}{2}$ into $A = \\frac{1}{2}ab\\sin C$.`,
          `$A = \\frac{1}{2}(${a})(${b})\\left(\\frac{\\sqrt{3}}{2}\\right) = ${k}\\sqrt{3}$.`,
          "Simplify the integer factors to obtain the simplified radical form.",
        ],
        formatConstraint: "simplified-radical",
      },
      mistakePatterns,
    );
  }

  function core(rng: Rng): ProblemDraft {
    const pairs: Array<[number, number]> = [
      [3, 3],
      [3, 4],
      [3, 6],
      [3, 7],
      [3, 8],
      [4, 4],
      [4, 5],
      [4, 6],
      [4, 7],
      [4, 8],
    ];
    const [a, b] = pick(rng, pairs);
    const squared = a * a + b * b + a * b;
    const [coeff, squareFree] = decomposeSqrt(squared);
    const answer = simplifySqrt(squared);
    const answerLatex = simplifySqrtLatex(squared);
    const missingCosAnswer = simplifySqrt(a * a + b * b);
    const wrongSignAnswer = simplifySqrt(a * a + b * b - a * b);
    const mistakePatterns: MistakePattern[] = [
      {
        id: "core-missing-cosine-term",
        answer: missingCosAnswer,
        diagnosis:
          "Used the Pythagorean form and omitted the cosine term entirely, even though the included angle is not a right angle.",
      },
      {
        id: "core-wrong-sign",
        answer: wrongSignAnswer,
        diagnosis:
          "Handled the cosine sign incorrectly for an obtuse angle, treating the cosine of the obtuse angle as positive instead of negative.",
      },
    ];
    return attachMentor(
      "law-of-sines-cosines-core",
      {
        prompt: `A triangle has sides $a = ${a}$ and $b = ${b}$ with included angle $C = 120^\\circ$. Find the exact length of the side $c$ opposite angle $C$, as a simplified radical.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          missingCosAnswer,
          wrongSignAnswer,
          String(squared),
          `${coeff + 1}*sqrt(${squareFree})`,
          String(a + b),
        ]),
        hint: "Use $c^2 = a^2 + b^2 - 2ab\\cos C$, with $\\cos 120^\\circ = -\\frac{1}{2}$.",
        steps: [
          `Substitute $a = ${a}$, $b = ${b}$, and $\\cos 120^\\circ = -\\frac{1}{2}$ into the Law of Cosines.`,
          `$c^2 = (${a})^2 + (${b})^2 - 2(${a})(${b})\\left(-\\frac{1}{2}\\right) = ${squared}$.`,
          `Take the positive square root and simplify: $c = ${answerLatex}$.`,
        ],
        formatConstraint: "simplified-radical",
      },
      mistakePatterns,
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    const a = pick(rng, [2, 3, 4, 5]);
    const answer = `${a}*sqrt(3)`;
    const mistakePatterns: MistakePattern[] = [
      {
        id: "mastery-wrong-sine-ratio",
        answer: `${a}*sqrt(2)`,
        diagnosis:
          "Used the wrong ratio of sines for the given angles, so the unknown side was scaled by an incorrect radical factor.",
      },
      {
        id: "mastery-doubled-ratio",
        answer: `${2 * a}*sqrt(3)`,
        diagnosis:
          "Doubled the sine ratio instead of dividing by the sine of the known angle, inflating the unknown side length.",
      },
    ];
    return attachMentor(
      "law-of-sines-cosines-mastery",
      {
        prompt: `In a triangle, side $a$ is opposite an angle of $30^\\circ$ and has length ${a}. Side $b$ is opposite an angle of $60^\\circ$. Find the exact length of side $b$, as a simplified radical.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          String(a),
          `${a}*sqrt(2)`,
          `${2 * a}*sqrt(3)`,
          `${a + 1}*sqrt(3)`,
          `${a}*sqrt(3)/2`,
        ]),
        hint: "Use $\\frac{a}{\\sin A} = \\frac{b}{\\sin B}$, with $\\sin 30^\\circ = \\frac{1}{2}$ and $\\sin 60^\\circ = \\frac{\\sqrt{3}}{2}$.",
        steps: [
          `Write the Law of Sines proportion as $\\frac{${a}}{\\sin 30^\\circ} = \\frac{b}{\\sin 60^\\circ}$ and substitute the sine values.`,
          `$\\frac{${a}}{\\frac{1}{2}} = \\frac{b}{\\frac{\\sqrt{3}}{2}}$, so $b = ${a}\\sqrt{3}$.`,
          "The result is already in simplified radical form.",
        ],
        formatConstraint: "simplified-radical",
      },
      mistakePatterns,
    );
  }

  return (rng: Rng, difficulty?: DifficultyLevel, patternId?: string): ProblemDraft => {
    if (patternId === "law-of-sines-cosines-warmup") return warmup(rng);
    if (patternId === "law-of-sines-cosines-core") return core(rng);
    if (patternId === "law-of-sines-cosines-mastery") return mastery(rng);
    if (difficulty === 1) return warmup(rng);
    if (difficulty === 2) return core(rng);
    if (difficulty === 3) return mastery(rng);
    const roll = rng();
    if (roll < 0.34) return warmup(rng);
    if (roll < 0.67) return core(rng);
    return mastery(rng);
  };
}
