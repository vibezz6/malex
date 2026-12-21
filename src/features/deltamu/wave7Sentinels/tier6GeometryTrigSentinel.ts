import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

interface Triple {
  readonly a: number;
  readonly b: number;
  readonly c: number;
}

const TRIPLES: readonly Triple[] = [
  { a: 3, b: 4, c: 5 },
  { a: 5, b: 12, c: 13 },
  { a: 8, b: 15, c: 17 },
  { a: 7, b: 24, c: 25 },
  { a: 20, b: 21, c: 29 },
  { a: 9, b: 40, c: 41 },
];

function tex(content: string): string {
  return "$" + content.trim() + "$";
}

function gcd(x: number, y: number): number {
  let a = Math.abs(x);
  let b = Math.abs(y);
  while (b !== 0) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a || 1;
}

function reducedParts(numerator: number, denominator: number): { num: number; den: number } {
  const g = gcd(numerator, denominator);
  return { num: numerator / g, den: denominator / g };
}

function pickDistinctStrings(
  pool: readonly string[],
  answer: string,
  fallback: (step: number) => string,
): string[] {
  const seen = new Set<string>([answer]);
  const out: string[] = [];
  for (const item of pool) {
    if (!seen.has(item)) {
      seen.add(item);
      out.push(item);
      if (out.length >= 3) return out;
    }
  }
  let step = 1;
  while (out.length < 3 && step <= 40) {
    const candidate = fallback(step);
    step += 1;
    if (!seen.has(candidate)) {
      seen.add(candidate);
      out.push(candidate);
    }
  }
  return out;
}

export function createTier6GeometryTrigSentinelGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const reducedFrac = (num: number, den: number): string => {
    const p = reducedParts(num, den);
    return tools.formatFrac(p.num, p.den);
  };

  const buildWarmup = (rng: Rng): ProblemDraft => {
    const triple = tools.pick(rng, TRIPLES);
    const scale = tools.randInt(rng, 1, 4);
    const legA = triple.a * scale;
    const legB = triple.b * scale;
    const hyp = triple.c * scale;
    const useSin = tools.pick(rng, [true, false] as const);
    const targetLeg = useSin ? legB : legA;
    const otherLeg = useSin ? legA : legB;
    const parts = reducedParts(targetLeg, hyp);
    const answer = tools.formatFrac(parts.num, parts.den);

    const swappedRatio = reducedFrac(otherLeg, hyp);
    const tangentRatio = reducedFrac(legB, legA);
    const sumDenomRatio = reducedFrac(targetLeg, legA + legB);

    const distractors = pickDistinctStrings(
      [
        swappedRatio,
        tangentRatio,
        sumDenomRatio,
        reducedFrac(legA, legB),
        reducedFrac(triple.c - 1, triple.c),
        reducedFrac(1, 2),
        reducedFrac(1, 3),
      ],
      answer,
      (step) => tools.formatFrac(1, step + 2),
    );

    const mistakes: MistakePattern[] = [
      {
        id: "t6-swapped-sin-cos",
        answer: swappedRatio,
        diagnosis:
          "Used the adjacent leg where the opposite leg was needed (or vice versa) when forming the trigonometric ratio.",
      },
      {
        id: "t6-used-tangent",
        answer: tangentRatio,
        diagnosis:
          "Divided the two legs instead of dividing the target leg by the hypotenuse.",
      },
      {
        id: "t6-added-legs-as-hyp",
        answer: sumDenomRatio,
        diagnosis:
          "Added the two leg lengths instead of using the Pythagorean theorem to find the hypotenuse.",
      },
    ];

    const trigSym = useSin ? "\\sin(\\theta)" : "\\cos(\\theta)";
    const prompt = useSin
      ? `A right triangle has legs of length ${tex(String(legA))} and ${tex(String(legB))}. Angle ${tex("\\theta")} is opposite the leg of length ${tex(String(legB))}. Find ${tex(trigSym)} as a simplified fraction.`
      : `A right triangle has legs of length ${tex(String(legA))} and ${tex(String(legB))}. Angle ${tex("\\theta")} is adjacent to the leg of length ${tex(String(legA))}. Find ${tex(trigSym)} as a simplified fraction.`;

    return tools.attachMentor(
      "sentinel-t6-warmup",
      {
        difficulty: 1,
        prompt,
        hint: "Use the Pythagorean theorem to find the hypotenuse first, then divide the required leg by the hypotenuse.",
        steps: [
          "Find the hypotenuse: " + tex(`\\sqrt{${legA}^2+${legB}^2} = \\sqrt{${hyp * hyp}} = ${hyp}`) + ".",
          "Form the ratio: " + tex(`${trigSym} = \\frac{${targetLeg}}{${hyp}}`) + ".",
          "Simplify to lowest terms: " + tex(`\\frac{${parts.num}}{${parts.den}}`) + ".",
        ],
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(rng, answer, distractors),
        formatConstraint: "simplified-fraction",
      },
      mistakes,
    );
  };

  const buildCore = (rng: Rng): ProblemDraft => {
    const triple = tools.pick(rng, TRIPLES.slice(0, 4));
    const scale = tools.randInt(rng, 2, 5);
    const askArea = tools.pick(rng, [true, false] as const);

    const baseArea = (triple.a * triple.b) / 2;
    const basePerim = triple.a + triple.b + triple.c;
    const scaledA = triple.a * scale;
    const scaledB = triple.b * scale;
    const scaledC = triple.c * scale;
    const answerNum = askArea ? (scaledA * scaledB) / 2 : scaledA + scaledB + scaledC;
    const answer = String(answerNum);

    const linearScaleTrap = askArea ? baseArea * scale : basePerim * scale * scale;
    const forgotHalfTrap = askArea ? scaledA * scaledB : scaledA + scaledB;
    const unscaledTrap = askArea ? baseArea : basePerim;

    const distractors = pickDistinctStrings(
      [
        String(linearScaleTrap),
        String(forgotHalfTrap),
        String(unscaledTrap),
        String(answerNum + scale),
        String(Math.max(1, answerNum - scale)),
      ],
      answer,
      (step) => String(answerNum + step),
    );

    const mistakes: MistakePattern[] = [
      {
        id: "t6-area-scale-factor",
        answer: String(linearScaleTrap),
        diagnosis: askArea
          ? "Multiplied the original area by the linear scale factor instead of squaring the scale factor."
          : "Squared the scale factor when scaling a perimeter instead of multiplying linearly.",
      },
      {
        id: "t6-triangle-formula-slip",
        answer: String(forgotHalfTrap),
        diagnosis: askArea
          ? "Multiplied the two perpendicular legs without taking half for the area of a triangle."
          : "Added only the two legs and forgot to include the hypotenuse in the perimeter.",
      },
      {
        id: "t6-forgot-scaling",
        answer: String(unscaledTrap),
        diagnosis: "Computed the measure of the original triangle without applying the similarity scale factor.",
      },
    ];

    const prompt = askArea
      ? `A right triangle with legs ${tex(String(triple.a))} and ${tex(String(triple.b))} is enlarged by a similarity scale factor of ${tex(String(scale))}. Find the area of the enlarged right triangle.`
      : `A right triangle with legs ${tex(String(triple.a))} and ${tex(String(triple.b))} is enlarged by a similarity scale factor of ${tex(String(scale))}. Find the perimeter of the enlarged right triangle.`;

    const steps = askArea
      ? [
          "Scale both perpendicular legs: " + tex(`${scaledA}`) + " and " + tex(`${scaledB}`) + ".",
          "Compute the area: " + tex(`\\frac{1}{2}(${scaledA})(${scaledB}) = ${answerNum}`) + ".",
        ]
      : [
          "Find the original hypotenuse: " + tex(`\\sqrt{${triple.a}^2+${triple.b}^2} = ${triple.c}`) + ".",
          "Scale all sides by " +
            tex(String(scale)) +
            " to get " +
            tex(`${scaledA}, ${scaledB}, ${scaledC}`) +
            ".",
          "Sum the scaled sides: " + tex(`${scaledA} + ${scaledB} + ${scaledC} = ${answerNum}`) + ".",
        ];

    return tools.attachMentor(
      "sentinel-t6-core",
      {
        difficulty: 2,
        prompt,
        hint: askArea
          ? "Scale both legs by the similarity factor before taking half their product (or multiply the base area by the square of the scale factor)."
          : "Find the hypotenuse via the Pythagorean theorem, scale every side, then sum all three sides.",
        steps,
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(rng, answer, distractors),
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };

  const buildMastery = (rng: Rng): ProblemDraft => {
    const triple = tools.pick(rng, TRIPLES.slice(0, 4));
    const padX = tools.randInt(rng, 1, 5);
    const padY = tools.randInt(rng, 1, 5);
    const askOutside = tools.pick(rng, [true, false] as const);

    const rectW = triple.a + padX;
    const rectH = triple.b + padY;
    const rectArea = rectW * rectH;
    const triArea = (triple.a * triple.b) / 2;
    const favorable = askOutside ? rectArea - triArea : triArea;
    const parts = reducedParts(favorable, rectArea);
    const answer = tools.formatFrac(parts.num, parts.den);

    const complement = reducedFrac(rectArea - favorable, rectArea);
    const forgotHalf = reducedFrac(Math.min(rectArea - 1, triple.a * triple.b), rectArea);
    const legHypRatio = reducedFrac(triple.a, triple.c);

    const distractors = pickDistinctStrings(
      [
        complement,
        forgotHalf,
        legHypRatio,
        reducedFrac(Math.max(1, favorable - 1), rectArea),
        reducedFrac(Math.min(rectArea - 1, favorable + 1), rectArea),
        reducedFrac(1, 2),
        reducedFrac(1, 3),
      ],
      answer,
      (step) => tools.formatFrac(1, step + 2),
    );

    const mistakes: MistakePattern[] = [
      {
        id: "t6-probability-complement",
        answer: complement,
        diagnosis:
          "Computed the complementary region probability instead of the target region requested.",
      },
      {
        id: "t6-forgot-triangle-half",
        answer: forgotHalf,
        diagnosis:
          "Used the full product of the legs as the triangle area instead of taking half.",
      },
    ];

    const regionPhrase = askOutside ? "outside the triangle" : "inside the triangle";
    const prompt =
      `A right triangle with legs ${tex(String(triple.a))} and ${tex(String(triple.b))} lies inside a rectangle of dimensions ${tex(`${rectW} \\times ${rectH}`)}. ` +
      `If a point is chosen uniformly at random in the rectangle, what is the probability it lands ${regionPhrase}? Write a simplified fraction.`;

    return tools.attachMentor(
      "sentinel-t6-mastery",
      {
        difficulty: 3,
        prompt,
        hint: "Divide the target region's area by the total area of the bounding rectangle, then reduce.",
        steps: [
          "Rectangle area: " + tex(`${rectW} \\times ${rectH} = ${rectArea}`) + ".",
          "Right triangle area: " + tex(`\\frac{1}{2}(${triple.a})(${triple.b}) = ${triArea}`) + ".",
          askOutside
            ? "Area outside the triangle: " + tex(`${rectArea} - ${triArea} = ${favorable}`) + "."
            : "Favorable area inside the triangle: " + tex(String(favorable)) + ".",
          "Probability: " +
            tex(`\\frac{${favorable}}{${rectArea}} = \\frac{${parts.num}}{${parts.den}}`) +
            ".",
        ],
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(rng, answer, distractors),
        formatConstraint: "simplified-fraction",
      },
      mistakes,
    );
  };

  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) return buildWarmup(rng);
    if (level === 2) return buildCore(rng);
    return buildMastery(rng);
  };
}
