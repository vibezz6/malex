import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function angleMath(k: number, d: number): string {
  if (k === 0) return "0";
  if (d === 1) return k === 1 ? "\\pi" : `${k}\\pi`;
  return k === 1 ? `\\frac{\\pi}{${d}}` : `\\frac{${k}\\pi}{${d}}`;
}

function halfValueMath(c: number): string {
  if (c === 2) return "1";
  if (c === -2) return "-1";
  if (c === 1) return "\\frac{1}{2}";
  if (c === -1) return "-\\frac{1}{2}";
  return "0";
}

function intDistractors(ans: number, extra: readonly number[]): string[] {
  const used = new Set<number>([ans]);
  const out: string[] = [];
  const candidates: number[] = [
    ...extra,
    ans + 1,
    ans - 1,
    ans + 2,
    ans - 2,
    ans + 3,
    ans - 3,
    ans + 4,
    ans - 4,
    ans + 30,
    ans - 30,
    -ans,
    Math.abs(ans),
  ];
  for (const w of candidates) {
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 5) break;
  }
  return out;
}

const COTERM_TABLE: readonly { k: number; d: number; total: number; coterminal: number }[] = [
  { k: 13, d: 6, total: 390, coterminal: 30 },
  { k: 25, d: 12, total: 375, coterminal: 15 },
  { k: 7, d: 3, total: 420, coterminal: 60 },
  { k: 11, d: 4, total: 495, coterminal: 135 },
  { k: 19, d: 6, total: 570, coterminal: 210 },
  { k: 23, d: 6, total: 690, coterminal: 330 },
  { k: 31, d: 12, total: 465, coterminal: 105 },
  { k: 37, d: 12, total: 555, coterminal: 195 },
];

/** Exact trig values stored as numerator over 2 (so 2 -> 1, 1 -> 1/2, 0 -> 0, -1 -> -1/2, -2 -> -1). */
const COORD_TABLE: readonly {
  k: number;
  d: number;
  cosHalf: number | null;
  sinHalf: number | null;
}[] = [
  { k: 1, d: 1, cosHalf: -2, sinHalf: 0 }, // pi: cos = -1, sin = 0
  { k: 1, d: 2, cosHalf: 0, sinHalf: 2 }, // pi/2: cos = 0, sin = 1
  { k: 3, d: 2, cosHalf: 0, sinHalf: -2 }, // 3pi/2: cos = 0, sin = -1
  { k: 5, d: 6, cosHalf: null, sinHalf: 1 }, // 5pi/6 (QII): sin = +1/2
  { k: 7, d: 6, cosHalf: null, sinHalf: -1 }, // 7pi/6 (QIII): sin = -1/2
  { k: 11, d: 6, cosHalf: null, sinHalf: -1 }, // 11pi/6 (QIV): sin = -1/2
  { k: 2, d: 3, cosHalf: -1, sinHalf: null }, // 2pi/3 (QII): cos = -1/2
  { k: 4, d: 3, cosHalf: -1, sinHalf: null }, // 4pi/3 (QIII): cos = -1/2
  { k: 5, d: 3, cosHalf: 1, sinHalf: null }, // 5pi/3 (QIV): cos = +1/2
];

const FLAW_TABLE: readonly {
  thetaK: number;
  thetaD: number;
  cosHalf: number;
  phiK: number;
  phiD: number;
  sinHalf: number;
}[] = [
  { thetaK: 2, thetaD: 3, cosHalf: -1, phiK: 5, phiD: 6, sinHalf: 1 },
  { thetaK: 1, thetaD: 1, cosHalf: -2, phiK: 1, phiD: 2, sinHalf: 2 },
  { thetaK: 4, thetaD: 3, cosHalf: -1, phiK: 7, phiD: 6, sinHalf: -1 },
  { thetaK: 5, thetaD: 3, cosHalf: 1, phiK: 11, phiD: 6, sinHalf: -1 },
  { thetaK: 2, thetaD: 3, cosHalf: -1, phiK: 3, phiD: 2, sinHalf: -2 },
  { thetaK: 1, thetaD: 1, cosHalf: -2, phiK: 7, phiD: 6, sinHalf: -1 },
];

export function createUnitCircleTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const entry = tools.pick(rng, COTERM_TABLE);
      const ans = String(entry.coterminal);
      const distractors = intDistractors(entry.coterminal, [
        entry.total,
        entry.total - 180,
        entry.total - 90,
        360 - entry.coterminal,
      ]);
      const mistakes: MistakePattern[] = [
        {
          id: "uc-forgot-subtract-turn",
          answer: String(entry.total),
          diagnosis:
            "Converted to degrees accurately, but forgot to subtract a full revolution to land in the primary interval.",
        },
        {
          id: "uc-subtracted-half-turn",
          answer: String(entry.total - 180),
          diagnosis:
            "Subtracted a half turn instead of a full revolution when finding the coterminal angle.",
        },
      ];
      return tools.attachMentor(
        "transfer-unit-circle-d1",
        {
          prompt:
            "Convert " +
            tex(angleMath(entry.k, entry.d)) +
            " to degrees and find the coterminal angle in " +
            tex("[0,360)") +
            ". Enter the degree measure.",
          hint: "Multiply by " + tex("\\frac{180}{\\pi}") + ", then subtract one full turn.",
          steps: [
            "Convert to degrees: " +
              tex(`${angleMath(entry.k, entry.d)} \\cdot \\frac{180}{\\pi} = ${entry.total}^\\circ`) +
              ".",
            "Subtract one full turn: " +
              tex(`${entry.total}^\\circ - 360^\\circ = ${entry.coterminal}^\\circ`) +
              ".",
          ],
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, distractors),
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const entry = tools.pick(rng, COORD_TABLE);
      const options: Array<"cos" | "sin"> = [];
      if (entry.cosHalf !== null) options.push("cos");
      if (entry.sinHalf !== null) options.push("sin");
      const funcName = tools.pick(rng, options);
      const isCos = funcName === "cos";
      const chosenHalf = isCos ? entry.cosHalf! : entry.sinHalf!;
      const radius = tools.pick(rng, [2, 4, 6, 8] as const);
      const ansNum = (radius * chosenHalf) / 2;
      const ans = String(ansNum);

      const flippedSign = ansNum !== 0 ? -ansNum : radius;
      const unscaledRadius = chosenHalf;
      const distractors = intDistractors(ansNum, [
        flippedSign,
        unscaledRadius,
        radius,
        -radius,
      ]);

      const coordName = isCos ? "x" : "y";
      const funcTex = isCos ? "\\cos" : "\\sin";
      const angTex = angleMath(entry.k, entry.d);

      const mistakes: MistakePattern[] = [
        {
          id: "uc-quadrant-sign-flip",
          answer: String(flippedSign),
          diagnosis:
            "The quadrant sign was reversed; verify whether the coordinate is positive or negative in this quadrant.",
        },
        {
          id: "uc-forgot-radius-scale",
          answer: String(unscaledRadius !== ansNum ? unscaledRadius : ansNum + 2),
          diagnosis:
            "Multiply the unit-circle ratio by the full circle radius to get the coordinate.",
        },
      ];

      return tools.attachMentor(
        "transfer-unit-circle-d2",
        {
          prompt:
            "On a circle of radius " +
            tex(String(radius)) +
            " centered at the origin, find the exact " +
            tex(coordName) +
            "-coordinate at angle " +
            tex(angTex) +
            ".",
          hint:
            "Compute " +
            tex(`${funcTex}(${angTex})`) +
            " with the proper quadrant sign, then multiply by the radius.",
          steps: [
            "Evaluate the unit-circle value: " +
              tex(`${funcTex}(${angTex}) = ${halfValueMath(chosenHalf)}`) +
              ".",
            "Scale by the radius: " +
              tex(`${radius} \\cdot \\left(${halfValueMath(chosenHalf)}\\right) = ${ansNum}`) +
              ".",
          ],
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, distractors),
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const entry = tools.pick(rng, FLAW_TABLE);
    const a = tools.pick(rng, [2, 4, 6] as const);
    const b = tools.pick(rng, [2, 4, 6] as const);
    const firstTerm = (a * entry.cosHalf) / 2;
    const secondTerm = (b * entry.sinHalf) / 2;
    const trueAns = firstTerm + secondTerm;
    const allPositiveFlaw = Math.abs(firstTerm) + Math.abs(secondTerm);
    const flippedFirst = -firstTerm + secondTerm;
    const flippedSecond = firstTerm - secondTerm;
    const ans = String(trueAns);

    const distractors = intDistractors(trueAns, [
      allPositiveFlaw,
      flippedFirst,
      flippedSecond,
      -trueAns,
    ]);

    const mistakes: MistakePattern[] = [
      {
        id: "uc-all-positive-q1-flaw",
        answer: String(allPositiveFlaw),
        diagnosis:
          "Used positive first-quadrant values for angles that lie in quadrants where cosine or sine is negative.",
      },
      {
        id: "uc-dropped-one-sign",
        answer: String(flippedFirst !== trueAns ? flippedFirst : flippedSecond),
        diagnosis:
          "Applied the quadrant sign to only one term; check the sign of each angle independently.",
      },
    ];

    const thetaTex = angleMath(entry.thetaK, entry.thetaD);
    const phiTex = angleMath(entry.phiK, entry.phiD);

    return tools.attachMentor(
      "transfer-unit-circle-d3",
      {
        prompt:
          "A student used positive reference-angle values and missed the quadrant signs. Find the true exact value of " +
          tex(`${a}\\cos(${thetaTex}) + ${b}\\sin(${phiTex})`) +
          ".",
        hint: "Determine the exact signed unit-circle value for each angle separately before multiplying and adding.",
        steps: [
          "Signed unit-circle values: " +
            tex(`\\cos(${thetaTex}) = ${halfValueMath(entry.cosHalf)}`) +
            " and " +
            tex(`\\sin(${phiTex}) = ${halfValueMath(entry.sinHalf)}`) +
            ".",
          "Combine the scaled terms: " +
            tex(`(${firstTerm}) + (${secondTerm}) = ${trueAns}`) +
            ".",
        ],
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
