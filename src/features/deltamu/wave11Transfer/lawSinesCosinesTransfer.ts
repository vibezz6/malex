import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function uniqueDistractors(answer: number, candidates: readonly number[]): string[] {
  const seen = new Set<number>([answer]);
  const out: string[] = [];
  for (const c of candidates) {
    if (!Number.isInteger(c) || c <= 0 || seen.has(c)) continue;
    seen.add(c);
    out.push(String(c));
    if (out.length === 3) return out;
  }
  for (let d = 1; out.length < 3; d += 1) {
    for (const c of [answer + d, answer - d]) {
      if (out.length === 3) break;
      if (c <= 0 || seen.has(c)) continue;
      seen.add(c);
      out.push(String(c));
    }
  }
  return out;
}

const LEVEL1_CONFIGS: ReadonlyArray<{ a: number; p: number; q: number }> = [
  { a: 6, p: 2, q: 3 },
  { a: 9, p: 2, q: 3 },
  { a: 12, p: 2, q: 3 },
  { a: 8, p: 3, q: 4 },
  { a: 12, p: 3, q: 4 },
  { a: 16, p: 3, q: 4 },
  { a: 10, p: 3, q: 5 },
  { a: 15, p: 2, q: 5 },
  { a: 15, p: 4, q: 5 },
  { a: 12, p: 5, q: 6 },
  { a: 14, p: 3, q: 7 },
  { a: 14, p: 4, q: 7 },
];

// Exact 60-degree Law of Cosines triples: a^2 + b^2 - a*b = c^2
const COS60_TRIPLES: ReadonlyArray<readonly [number, number, number]> = [
  [3, 8, 7],
  [5, 8, 7],
  [7, 15, 13],
  [8, 15, 13],
  [5, 21, 19],
  [16, 21, 19],
];

// Exact 120-degree Law of Cosines triples: a^2 + b^2 + a*b = c^2
const COS120_TRIPLES: ReadonlyArray<readonly [number, number, number]> = [
  [3, 5, 7],
  [7, 8, 13],
  [5, 16, 19],
  [11, 24, 31],
];

export function createLawSinesCosinesTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "transfer-law-sc-d1";
      const cfg = tools.pick(rng, LEVEL1_CONFIGS);
      const b = (2 * cfg.a * cfg.p) / cfg.q;
      const ans = String(b);
      const forgotDouble = (cfg.a * cfg.p) / cfg.q;
      const halfInsteadOfDouble = Math.max(1, Math.round(forgotDouble / 2));

      const distractors = uniqueDistractors(b, [
        forgotDouble,
        cfg.a * 2,
        b + cfg.p,
        halfInsteadOfDouble,
      ]);

      const mistakes: MistakePattern[] = [
        {
          id: "law-sines-forgot-sin30-factor",
          answer: String(forgotDouble),
          diagnosis:
            "Dividing by the sine of thirty degrees doubles the side ratio; forgetting that factor leaves the side half as large as it should be.",
        },
        {
          id: "law-sines-omitted-sin-b",
          answer: String(cfg.a * 2),
          diagnosis:
            "Doubling the known side gives the circumdiameter, which still must be multiplied by the sine of the target angle.",
        },
      ];

      const draft: ProblemDraft = {
        prompt: `In triangle ${tex("ABC")}, angle ${tex("A=30^\\circ")} is opposite side ${tex(`a=${cfg.a}`)}, and angle ${tex("B")} satisfies ${tex(`\\sin B=\\frac{${cfg.p}}{${cfg.q}}`)}. Using the Law of Sines, find the exact integer length of side ${tex("b")} opposite angle ${tex("B")}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `Write ${tex("\\frac{b}{\\sin B}=\\frac{a}{\\sin 30^\\circ}")} and substitute ${tex("\\sin 30^\\circ=\\frac{1}{2}")}.`,
        steps: [
          `By the Law of Sines, ${tex(`\\frac{b}{\\sin B}=\\frac{${cfg.a}}{\\sin 30^\\circ}=\\frac{${cfg.a}}{1/2}=${2 * cfg.a}`)}.`,
          `Multiply by ${tex(`\\sin B=\\frac{${cfg.p}}{${cfg.q}}`)}: ${tex(`b=${2 * cfg.a}\\cdot\\frac{${cfg.p}}{${cfg.q}}=${b}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      return tools.attachMentor(patternId, draft, mistakes);
    }

    if (level === 2) {
      const patternId = "transfer-law-sc-d2";
      const base = tools.pick(rng, COS60_TRIPLES);
      const scale = tools.pick(rng, [1, 2, 3] as const);
      const a = base[0] * scale;
      const b = base[1] * scale;
      const c = base[2] * scale;
      const ans = String(c);
      const cSquared = c * c;
      const wrongPlusTerm = a * a + b * b + a * b;

      const distractors = uniqueDistractors(c, [
        cSquared,
        a + b,
        Math.abs(b - a),
        c + scale,
        wrongPlusTerm,
      ]);

      const mistakes: MistakePattern[] = [
        {
          id: "law-cos60-forgot-sqrt",
          answer: String(cSquared),
          diagnosis:
            "That equals the square of the missing side; take the positive square root to obtain the side length.",
        },
        {
          id: "law-cos60-wrong-sign-squared",
          answer: String(wrongPlusTerm),
          diagnosis:
            "Adding the cross-product term uses the wrong sign for an acute included angle and also leaves the result squared.",
        },
      ];

      const draft: ProblemDraft = {
        prompt: `In triangle ${tex("ABC")}, sides ${tex(`a=${a}`)} and ${tex(`b=${b}`)} enclose angle ${tex("C=60^\\circ")}. Using the Law of Cosines, find the exact integer length of side ${tex("c")} opposite angle ${tex("C")}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `Substitute ${tex("\\cos 60^\\circ=\\frac{1}{2}")} into ${tex("c^2=a^2+b^2-2ab\\cos C")} so ${tex("c^2=a^2+b^2-ab")}.`,
        steps: [
          `Apply the Law of Cosines with ${tex("\\cos 60^\\circ=\\frac{1}{2}")}: ${tex(`c^2=${a}^2+${b}^2-2(${a})(${b})\\left(\\frac{1}{2}\\right)=${a * a}+${b * b}-${a * b}=${cSquared}`)}.`,
          `Take the positive square root: ${tex(`c=\\sqrt{${cSquared}}=${c}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      return tools.attachMentor(patternId, draft, mistakes);
    }

    const patternId = "transfer-law-sc-d3";
    const base = tools.pick(rng, COS120_TRIPLES);
    const scale = tools.pick(rng, [1, 2, 3] as const);
    const a = base[0] * scale;
    const b = base[1] * scale;
    const c = base[2] * scale;
    const ans = String(c);
    const cSquared = c * c;
    const sumSides = a + b;
    const pythagSum = a * a + b * b;

    const distractors = uniqueDistractors(c, [cSquared, sumSides, pythagSum, c - scale, c + scale]);

    const mistakes: MistakePattern[] = [
      {
        id: "law-cos120-forgot-sqrt",
        answer: String(cSquared),
        diagnosis:
          "That value is the square of the missing side; take the positive square root to get the exact length.",
      },
      {
        id: "law-cos120-added-sides",
        answer: String(sumSides),
        diagnosis:
          "Simply adding the two given side lengths violates the triangle inequality and ignores the cosine term for the obtuse angle.",
      },
    ];

    const draft: ProblemDraft = {
      prompt: `A triangle has sides ${tex(`a=${a}`)} and ${tex(`b=${b}`)} enclosing an obtuse angle ${tex("C=120^\\circ")}. A student ignored the negative sign of ${tex("\\cos 120^\\circ=-\\frac{1}{2}")} and used ${tex("a^2+b^2")} instead. Find the true exact integer length of side ${tex("c")}.`,
      answer: ans,
      acceptableAnswers: [ans],
      choices: tools.makeChoices(rng, ans, distractors),
      hint: `Since ${tex("\\cos 120^\\circ=-\\frac{1}{2}")}, subtracting ${tex("2ab\\cos 120^\\circ")} adds ${tex("ab")}, giving ${tex("c^2=a^2+b^2+ab")}.`,
      steps: [
        `Substitute ${tex("\\cos 120^\\circ=-\\frac{1}{2}")} into ${tex("c^2=a^2+b^2-2ab\\cos C")}.`,
        `The minus signs cancel: ${tex(`c^2=${a * a}+${b * b}+${a * b}=${cSquared}`)}.`,
        `Take the positive square root: ${tex(`c=\\sqrt{${cSquared}}=${c}`)}.`,
      ],
      formatConstraint: "evaluated-integer",
    };

    return tools.attachMentor(patternId, draft, mistakes);
  };
}
