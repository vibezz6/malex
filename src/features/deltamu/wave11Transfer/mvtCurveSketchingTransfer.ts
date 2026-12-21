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
    if (!Number.isInteger(c) || seen.has(c)) continue;
    seen.add(c);
    out.push(String(c));
    if (out.length === 3) return out;
  }
  for (let d = 1; out.length < 3; d += 1) {
    for (const c of [answer + d, answer - d]) {
      if (out.length === 3) break;
      if (seen.has(c)) continue;
      seen.add(c);
      out.push(String(c));
    }
  }
  return out;
}

function formatQuad(a: number, b: number, d: number): string {
  const lead = a === 1 ? "x^2" : `${a}x^2`;
  const mid = b === 1 ? "+x" : b > 0 ? `+${b}x` : b === -1 ? "-x" : `${b}x`;
  const tail = d > 0 ? `+${d}` : d < 0 ? `${d}` : "";
  return `f(x)=${lead}${mid}${tail}`;
}

export function createMvtCurveSketchingTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "transfer-mvt-d1";
      const a = tools.randInt(rng, 1, 3);
      const b = tools.randInt(rng, 2, 6);
      const d = tools.randInt(rng, 1, 7);
      const p = tools.randInt(rng, 1, 5);
      const halfSpan = tools.randInt(rng, 2, 5);
      const q = p + 2 * halfSpan;
      const c = p + halfSpan;
      const secantSlope = a * (p + q) + b; // strictly > c since a >= 1, b >= 2, p+q = 2c
      const width = q - p; // 2*halfSpan; can equal c only if p === halfSpan
      const wrongWidth = width === c ? q : width;
      const ans = String(c);

      const distractors = uniqueDistractors(c, [secantSlope, wrongWidth, p, q, c + 1]);
      const poly = formatQuad(a, b, d);
      const fp = a * p * p + b * p + d;
      const fq = a * q * q + b * q + d;

      const mistakes: MistakePattern[] = [
        {
          id: "mvt-returned-secant-slope",
          answer: String(secantSlope),
          diagnosis:
            "That is the average secant slope across the interval, not the coordinate where the derivative matches that slope.",
        },
        {
          id: "mvt-returned-endpoint-or-span",
          answer: String(wrongWidth),
          diagnosis:
            "That gives an interval endpoint or span rather than solving for the interior coordinate where the tangent matches the secant.",
        },
      ];

      const draft: ProblemDraft = {
        prompt: `For ${tex(poly)} on ${tex(`[${p},${q}]`)}, find the exact integer value ${tex("c")} guaranteed by the Mean Value Theorem where ${tex(`f'(c)=\\frac{f(${q})-f(${p})}{${q}-${p}}`)}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `Compute the secant slope across ${tex(`[${p},${q}]`)} and solve ${tex(`f'(c)=${2 * a}c+${b}`)} equal to that slope.`,
        steps: [
          `Compute the secant slope: ${tex(`\\frac{f(${q})-f(${p})}{${q}-${p}}=\\frac{${fq}-${fp}}{${q - p}}=${secantSlope}`)}.`,
          `Differentiate: ${tex(`f'(x)=${2 * a}x+${b}`)}.`,
          `Solve ${tex(`${2 * a}c+${b}=${secantSlope}`)} to get ${tex(`c=${c}`)} (the exact midpoint of any quadratic MVT interval).`,
        ],
        formatConstraint: "evaluated-integer",
      };

      return tools.attachMentor(patternId, draft, mistakes);
    }

    if (level === 2) {
      const patternId = "transfer-mvt-d2";
      const a = tools.randInt(rng, 1, 3);
      const h = tools.randInt(rng, 2, 8);
      const k = tools.randInt(rng, 2, 9);
      const d = tools.randInt(rng, 1, 7);
      const bCoeff = 3 * a * h;
      const ans = String(h);
      const lead = a === 1 ? "x^3" : `${a}x^3`;
      const poly = `f(x)=${lead}-${bCoeff}x^2+${k}x+${d}`;

      const distractors = uniqueDistractors(h, [3 * h, -h, 2 * h, h + 1, bCoeff]);
      const mistakes: MistakePattern[] = [
        {
          id: "inflection-dropped-second-deriv-factor",
          answer: String(3 * h),
          diagnosis:
            "Forgetting the power-rule factor from differentiating the cubic twice shifts the inflection coordinate by a constant factor.",
        },
        {
          id: "inflection-wrong-sign",
          answer: String(-h),
          diagnosis:
            "Flipping the sign when solving the linear second-derivative equation places the inflection point on the opposite side of the axis.",
        },
      ];

      const draft: ProblemDraft = {
        prompt: `Find the exact integer ${tex("x")}-coordinate of the inflection point where the concavity of ${tex(poly)} changes.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `Compute the second derivative ${tex("f''(x)")} and solve ${tex("f''(x)=0")} where its sign changes.`,
        steps: [
          `First derivative: ${tex(`f'(x)=${3 * a}x^2-${2 * bCoeff}x+${k}`)}.`,
          `Second derivative: ${tex(`f''(x)=${6 * a}x-${2 * bCoeff}`)}.`,
          `Set ${tex(`f''(x)=0`)}: ${tex(`${6 * a}x=${2 * bCoeff}\\implies x=${h}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      };

      return tools.attachMentor(patternId, draft, mistakes);
    }

    const patternId = "transfer-mvt-d3";
    const a = tools.pick(rng, [2, 3] as const);
    const v = tools.randInt(rng, 1, 4);
    const p = v + 1;
    const step = tools.randInt(rng, 2, 5);
    const q = p + 2 * step;
    const d = tools.randInt(rng, 2, 9);
    const c = p + step;
    const secantSlope = a * (p + q - 2 * v);
    const ans = String(c);
    const poly = `f(x)=${a}x^2-${2 * a * v}x+${d}`;

    const distractors = uniqueDistractors(c, [v, secantSlope, q, p, v + step]);
    const mistakes: MistakePattern[] = [
      {
        id: "mvt-used-rolle-zero-slope",
        answer: String(v),
        diagnosis:
          "Setting the derivative equal to zero applies Rolle's condition instead of matching the nonzero secant slope across the interval.",
      },
      {
        id: "mvt-returned-slope-value",
        answer: String(secantSlope),
        diagnosis:
          "That is the secant slope value rather than the coordinate where the instantaneous slope equals that secant slope.",
      },
    ];

    const draft: ProblemDraft = {
      prompt: `On ${tex(`[${p},${q}]`)}, a student tried to find the Mean Value Theorem point for ${tex(poly)} by setting ${tex("f'(c)=0")}, ignoring that ${tex(`f(${p})\\neq f(${q})`)}. Find the true exact integer MVT value ${tex("c")}.`,
      answer: ans,
      acceptableAnswers: [ans],
      choices: tools.makeChoices(rng, ans, distractors),
      hint: `Equate ${tex(`f'(c)=${2 * a}c-${2 * a * v}`)} to the secant slope ${tex(`\\frac{f(${q})-f(${p})}{${q}-${p}}`)}, not to zero.`,
      steps: [
        `The secant slope on ${tex(`[${p},${q}]`)} is ${tex(`\\frac{f(${q})-f(${p})}{${q}-${p}}=${secantSlope}`)} (nonzero, so Rolle's zero-slope shortcut does not apply).`,
        `Solve ${tex(`f'(c)=${2 * a}c-${2 * a * v}=${secantSlope}`)}.`,
        `Divide by ${tex(String(2 * a))}: ${tex(`c=${c}`)}.`,
      ],
      formatConstraint: "evaluated-integer",
    };

    return tools.attachMentor(patternId, draft, mistakes);
  };
}
