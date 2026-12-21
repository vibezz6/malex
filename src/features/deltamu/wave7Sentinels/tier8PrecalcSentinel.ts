import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

interface TrigEntry {
  fn: string;
  argTex: string;
  num: number;
  den: number;
}

interface Triple {
  p: number;
  q: number;
  r: number;
}

const TRIPLES: readonly Triple[] = [
  { p: 3, q: 4, r: 5 },
  { p: 5, q: 12, r: 13 },
  { p: 8, q: 15, r: 17 },
  { p: 7, q: 24, r: 25 },
];

const TRIG_ENTRIES: readonly TrigEntry[] = [
  { fn: "\\sin", argTex: "\\frac{\\pi}{6}", num: 1, den: 2 },
  { fn: "\\cos", argTex: "\\frac{\\pi}{3}", num: 1, den: 2 },
  { fn: "\\tan", argTex: "\\frac{\\pi}{4}", num: 1, den: 1 },
  { fn: "\\sin", argTex: "\\frac{\\pi}{2}", num: 1, den: 1 },
  { fn: "\\cos", argTex: "\\frac{\\pi}{2}", num: 0, den: 1 },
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

function fracTex(num: number, den: number): string {
  if (den === 0) return "0";
  let n = num;
  let d = den;
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  const rn = n / g;
  const rd = d / g;
  if (rd === 1) return String(rn);
  if (rn < 0) return `-\\frac{${Math.abs(rn)}}{${rd}}`;
  return `\\frac{${rn}}{${rd}}`;
}

function pickDistinct(answer: string, candidates: readonly string[]): string[] {
  const seen = new Set<string>([answer]);
  const out: string[] = [];
  for (const candidate of candidates) {
    if (!seen.has(candidate)) {
      seen.add(candidate);
      out.push(candidate);
      if (out.length >= 3) break;
    }
  }
  return out;
}

export function createTier8PrecalcSentinelGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const makeWarmup = (rng: Rng): ProblemDraft => {
    const entry = tools.pick(rng, TRIG_ENTRIES);
    const kind = tools.randInt(rng, 0, 1);

    let outerA: number;
    let outerB: number;
    let outerExpr: string;
    let resultNum: number;
    let resultDen: number;

    if (kind === 0) {
      outerA = tools.randInt(rng, 2, 5);
      outerB = tools.randInt(rng, -3, 3);
      outerExpr = tools.formatLinear(outerA, outerB);
      resultNum = outerA * entry.num + outerB * entry.den;
      resultDen = entry.den;
    } else {
      outerA = tools.randInt(rng, 2, 4);
      outerB = tools.randInt(rng, 1, 3);
      outerExpr = `${outerA}x^2 + ${outerB}`;
      resultNum = outerA * entry.num * entry.num + outerB * entry.den * entry.den;
      resultDen = entry.den * entry.den;
    }

    const evalOuter = (vn: number, vd: number): [number, number] =>
      kind === 0
        ? [outerA * vn + outerB * vd, vd]
        : [outerA * vn * vn + outerB * vd * vd, vd * vd];

    const g = gcd(resultNum, resultDen);
    const redNum = resultNum / g;
    const redDen = resultDen / g;
    const answer = tools.formatFrac(resultNum, resultDen);

    const altValues = [
      { num: 0, den: 1 },
      { num: 1, den: 2 },
      { num: 1, den: 1 },
    ].filter((v) => v.num !== entry.num || v.den !== entry.den);

    const distractorCandidates: string[] = altValues.map((alt) => {
      const [n, d] = evalOuter(alt.num, alt.den);
      return tools.formatFrac(n, d);
    });
    distractorCandidates.push(
      tools.formatFrac(resultNum + 1, resultDen),
      tools.formatFrac(resultNum - 1, resultDen),
      tools.formatFrac(resultNum + 2, resultDen),
      tools.formatFrac(resultNum - 2, resultDen),
    );
    const distractors = pickDistinct(answer, distractorCandidates);

    const mistakes: MistakePattern[] = [];
    if (altValues[0]) {
      const [n, d] = evalOuter(altValues[0].num, altValues[0].den);
      mistakes.push({
        id: "t8-wrong-inner-trig",
        answer: tools.formatFrac(n, d),
        diagnosis: "Used the wrong inner trigonometric value before applying the outer function.",
      });
    }
    mistakes.push(
      {
        id: "t8-stopped-at-inner",
        answer: tools.formatFrac(entry.num, entry.den),
        diagnosis: "Stopped after evaluating the inner trigonometric function without applying the outer function.",
      },
      {
        id: "t8-outer-arithmetic-slip",
        answer: tools.formatFrac(resultNum + 1, resultDen),
        diagnosis: "Evaluated the composition in the right order but slipped on the outer arithmetic.",
      },
    );

    return tools.attachMentor(
      "sentinel-t8-warmup",
      {
        difficulty: 1,
        prompt:
          "Define " +
          tex(`g(x)=${entry.fn}(x)`) +
          " and " +
          tex(`f(x)=${outerExpr}`) +
          ". Evaluate " +
          tex("f(g(\\alpha))") +
          " for " +
          tex(`\\alpha=${entry.argTex}`) +
          ".",
        hint: "Evaluate the exact unit-circle trigonometric value first, then substitute that value into the outer function.",
        steps: [
          "Inner value: " + tex(`g(\\alpha) = ${fracTex(entry.num, entry.den)}`) + ".",
          "Substitute into " + tex(`f(x) = ${outerExpr}`) + ".",
          "Simplify to obtain " + tex(`f(g(\\alpha)) = ${fracTex(redNum, redDen)}`) + ".",
        ],
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(rng, answer, distractors),
        formatConstraint: redDen === 1 ? "evaluated-integer" : "simplified-fraction",
      },
      mistakes,
    );
  };

  const makeCore = (rng: Rng): ProblemDraft => {
    const a = tools.randInt(rng, 2, 6);
    const c = tools.pick(rng, [-5, -4, -3, -2, 2, 3, 4, 5] as const);
    let b = tools.randInt(rng, 1, 7);
    if (a * c + b === 0) b += 1;
    const m = tools.randInt(rng, 2, 4);
    const k = tools.randInt(rng, -3, 5);
    const asymSum = a + c;
    const d = asymSum - m * k;

    const answer = String(k);
    const appliedForward = m * asymSum + d;
    const signFlipVaSum = a - c;
    const wrongSignAsym = Math.round((signFlipVaSum - d) / m);
    const distractors = pickDistinct(answer, [
      String(appliedForward),
      String(asymSum),
      String(wrongSignAsym),
      String(k + 1),
      String(k - 1),
      String(k + 2),
      String(-k),
    ]);

    const mistakes: MistakePattern[] = [
      {
        id: "t8-applied-forward-not-inverse",
        answer: String(appliedForward),
        diagnosis:
          "Evaluated the forward function instead of solving backward for the inverse input.",
      },
      {
        id: "t8-skipped-inverse-step",
        answer: String(asymSum),
        diagnosis:
          "Found the sum of the asymptotes cleanly, but forgot to apply the inverse function afterward.",
      },
      {
        id: "t8-asymptote-sign-flip",
        answer: String(wrongSignAsym !== k ? wrongSignAsym : k + 1),
        diagnosis:
          "Check the sign of the vertical asymptote by setting the denominator equal to zero before combining.",
      },
    ];

    const denomTex = c > 0 ? `x - ${c}` : `x + ${Math.abs(c)}`;
    const numTex = `${a}x + ${b}`;
    const linearTex = tools.formatLinear(m, d);

    return tools.attachMentor(
      "sentinel-t8-core",
      {
        difficulty: 2,
        prompt:
          "Let " +
          tex(`R(x) = \\frac{${numTex}}{${denomTex}}`) +
          " have vertical asymptote " +
          tex("x = v") +
          " and horizontal asymptote " +
          tex("y = h") +
          ". If " +
          tex(`f(x) = ${linearTex}`) +
          ", compute " +
          tex("f^{-1}(h + v)") +
          ".",
        hint: "Read the vertical asymptote from the zero of the denominator and the horizontal asymptote from the ratio of leading coefficients, then invert the linear function.",
        steps: [
          "Set the denominator equal to zero: " + tex(`${denomTex} = 0 \\Rightarrow v = ${c}`) + ".",
          "Take the ratio of leading coefficients for the horizontal asymptote: " + tex(`h = ${a}`) + ".",
          "Sum the asymptotes: " + tex(`h + v = ${a} + (${c}) = ${asymSum}`) + ".",
          "Solve " + tex(`${linearTex} = ${asymSum}`) + " to obtain " + tex(`f^{-1}(${asymSum}) = ${k}`) + ".",
        ],
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(rng, answer, distractors),
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };

  const makeMastery = (rng: Rng): ProblemDraft => {
    const triple = tools.pick(rng, TRIPLES);
    const { p, q, r } = triple;
    const quadrantII = tools.pick(rng, [true, false] as const);
    const cosNum = quadrantII ? -q : q;
    const askSinDouble = tools.pick(rng, [true, false] as const);

    const num = askSinDouble ? 2 * p * cosNum : cosNum * cosNum - p * p;
    const otherNum = askSinDouble ? cosNum * cosNum - p * p : 2 * p * cosNum;
    const den = r * r;
    const answer = tools.formatFrac(num, den);

    const targetTex = askSinDouble ? "\\sin(2\\theta)" : "\\cos(2\\theta)";
    const formulaTex = askSinDouble
      ? "\\sin(2\\theta)=2\\sin(\\theta)\\cos(\\theta)"
      : "\\cos(2\\theta)=\\cos^2(\\theta)-\\sin^2(\\theta)";

    const flippedSignNum = askSinDouble ? -num : p * p - cosNum * cosNum;
    const distractors = pickDistinct(answer, [
      tools.formatFrac(otherNum, den),
      tools.formatFrac(flippedSignNum, den),
      tools.formatFrac(q, r),
      tools.formatFrac(p, r),
      tools.formatFrac(num + 1, den),
      tools.formatFrac(num - 1, den),
    ]);

    const mistakes: MistakePattern[] = [
      {
        id: "t8-wrong-double-angle-formula",
        answer: tools.formatFrac(otherNum, den),
        diagnosis:
          "Used the other double-angle identity instead of the target identity requested.",
      },
      {
        id: "t8-quadrant-sign-slip",
        answer: tools.formatFrac(flippedSignNum, den),
        diagnosis:
          "Check the sign of cosine in the specified quadrant and the subtraction order in the identity.",
      },
      {
        id: "t8-stopped-at-cosine",
        answer: tools.formatFrac(q, r),
        diagnosis:
          "Found the cosine ratio cleanly, but stopped before applying the double-angle identity.",
      },
    ];

    const quadLabel = quadrantII ? "Quadrant II" : "Quadrant I";
    return tools.attachMentor(
      "sentinel-t8-mastery",
      {
        difficulty: 3,
        prompt:
          `In ${quadLabel}, ` +
          tex(`\\sin(\\theta)=${fracTex(p, r)}`) +
          " and " +
          tex("\\sin^2(\\theta)+\\cos^2(\\theta)=1") +
          ". Find " +
          tex("\\cos(\\theta)") +
          ", then evaluate " +
          tex(targetTex) +
          " using " +
          tex(formulaTex) +
          ".",
        hint: "Use the Pythagorean identity to determine the magnitude of cosine, apply the quadrant sign, then substitute into the double-angle identity.",
        steps: [
          "Pythagorean identity: " +
            tex(`\\cos^2(\\theta) = 1 - ${fracTex(p * p, r * r)} = ${fracTex(q * q, r * r)}`) +
            ".",
          `In ${quadLabel}, ` + tex(`\\cos(\\theta) = ${fracTex(cosNum, r)}`) + ".",
          askSinDouble
            ? "Double-angle sine: " +
              tex(`\\sin(2\\theta) = 2 \\cdot ${fracTex(p, r)} \\cdot \\left(${fracTex(cosNum, r)}\\right) = ${fracTex(num, den)}`) +
              "."
            : "Double-angle cosine: " +
              tex(`\\cos(2\\theta) = ${fracTex(q * q, r * r)} - ${fracTex(p * p, r * r)} = ${fracTex(num, den)}`) +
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
    if (level === 2) return makeCore(rng);
    if (level === 3) return makeMastery(rng);
    return makeWarmup(rng);
  };
}
