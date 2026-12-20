import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

interface CoordValue {
  c: number;
  sqrt: boolean;
}

interface PolarEntry {
  b: number;
  cosNum: number;
  cosSqrt: boolean;
  sinNum: number;
  sinSqrt: boolean;
}

const POLAR_ENTRIES: readonly PolarEntry[] = [
  { b: 1, cosNum: 1, cosSqrt: true, sinNum: 1, sinSqrt: false },
  { b: 2, cosNum: 1, cosSqrt: false, sinNum: 1, sinSqrt: true },
  { b: 4, cosNum: -1, cosSqrt: false, sinNum: 1, sinSqrt: true },
  { b: 5, cosNum: -1, cosSqrt: true, sinNum: 1, sinSqrt: false },
];

function formatCoord(c: number, sqrt: boolean): string {
  if (c === 0) return "0";
  const sign = c < 0 ? "-" : "";
  const abs = Math.abs(c);
  if (sqrt) {
    return abs === 1 ? `${sign}sqrt(3)` : `${sign}${abs}*sqrt(3)`;
  }
  return `${sign}${abs}`;
}

function coordLatex(c: number, sqrt: boolean): string {
  if (c === 0) return "0";
  if (c < 0) return `-${coordLatex(-c, sqrt)}`;
  if (sqrt) return c === 1 ? "\\sqrt{3}" : `${c}\\sqrt{3}`;
  return `${c}`;
}

function unitLatex(num: number, sqrt: boolean): string {
  if (num === 0) return "0";
  if (num < 0) return `-${unitLatex(-num, sqrt)}`;
  if (sqrt) return "\\frac{\\sqrt{3}}{2}";
  return num === 1 ? "\\frac{1}{2}" : `${num}`;
}

function leadingTerm(coeff: number, varPart: string): string {
  if (coeff === 1) return varPart;
  if (coeff === -1) return `-${varPart}`;
  return `${coeff}${varPart}`;
}

function signedTerm(value: number, varPart = ""): string {
  if (value === 0) return "";
  const sign = value > 0 ? " + " : " - ";
  const abs = Math.abs(value);
  const body = abs === 1 && varPart !== "" ? varPart : `${abs}${varPart}`;
  return `${sign}${body}`;
}

function formatPoly(quad: number, lin: number, constant: number): string {
  const parts: string[] = [];
  const push = (coeff: number, varPart: string) => {
    if (coeff === 0) return;
    if (parts.length === 0) {
      parts.push(leadingTerm(coeff, varPart));
    } else {
      parts.push(signedTerm(coeff, varPart).trim());
    }
  };
  push(quad, "x^2");
  push(lin, "x");
  if (constant !== 0 || parts.length === 0) {
    if (parts.length === 0) {
      parts.push(`${constant}`);
    } else {
      parts.push(signedTerm(constant).trim());
    }
  }
  return parts.join(" ");
}

export function createParametricPolarCurvesGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel, patternId?: string) => ProblemDraft {
  const { randInt, pick, makeChoices, attachMentor, formatFrac } = tools;

  function warmup(rng: Rng): ProblemDraft {
    const a = pick(rng, [2, 4]);
    const entry = pick(rng, POLAR_ENTRIES);
    const cosVal: CoordValue = { c: (a * entry.cosNum) / 2, sqrt: entry.cosSqrt };
    const sinVal: CoordValue = { c: (a * entry.sinNum) / 2, sqrt: entry.sinSqrt };
    const answer = `(${formatCoord(cosVal.c, cosVal.sqrt)}, ${formatCoord(sinVal.c, sinVal.sqrt)})`;
    const swapped = `(${formatCoord(sinVal.c, sinVal.sqrt)}, ${formatCoord(cosVal.c, cosVal.sqrt)})`;
    const negY = `(${formatCoord(cosVal.c, cosVal.sqrt)}, ${formatCoord(-sinVal.c, sinVal.sqrt)})`;
    const negX = `(${formatCoord(-cosVal.c, cosVal.sqrt)}, ${formatCoord(sinVal.c, sinVal.sqrt)})`;
    const bothNeg = `(${formatCoord(-cosVal.c, cosVal.sqrt)}, ${formatCoord(-sinVal.c, sinVal.sqrt)})`;

    const mistakes: MistakePattern[] = [
      {
        id: "polar-swapped-cos-sin",
        answer: swapped,
        diagnosis: "Swapped the cosine and sine roles when forming the horizontal and vertical coordinates.",
      },
      {
        id: "polar-wrong-y-sign",
        answer: negY,
        diagnosis: "Changed the sign of the vertical component without a reason from the angle quadrant.",
      },
      {
        id: "polar-wrong-x-sign",
        answer: negX,
        diagnosis: "Used the wrong sign on the horizontal component for the angle quadrant.",
      },
    ];

    return attachMentor(
      "parametric-polar-curves-warmup",
      {
        prompt: `Find the Cartesian coordinates $(x, y)$ of the point with polar coordinates $r = ${a}$ and $\\theta = \\frac{${entry.b}\\pi}{6}$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [swapped, negY, negX, bothNeg]),
        hint: "Use $x = r\\cos(\\theta)$ and $y = r\\sin(\\theta)$ with the quadrant signs of cosine and sine.",
        steps: [
          `Substitute $r = ${a}$ and $\\theta = \\frac{${entry.b}\\pi}{6}$.`,
          `Compute $x = ${a}(${unitLatex(entry.cosNum, entry.cosSqrt)}) = ${coordLatex(cosVal.c, cosVal.sqrt)}$ and $y = ${a}(${unitLatex(entry.sinNum, entry.sinSqrt)}) = ${coordLatex(sinVal.c, sinVal.sqrt)}$.`,
          `The Cartesian point is $(${coordLatex(cosVal.c, cosVal.sqrt)}, ${coordLatex(sinVal.c, sinVal.sqrt)})$.`,
        ],
      },
      mistakes,
    );
  }

  function core(rng: Rng): ProblemDraft {
    const a = pick(rng, [1, 2]);
    const quadCoeff = randInt(rng, 1, 3);
    const c = quadCoeff * a * a;
    const b = pick(rng, [-3, -2, -1, 1, 2, 3]);
    const d = randInt(rng, -2, 3);
    const answer = formatPoly(quadCoeff, -2 * b * quadCoeff, quadCoeff * b * b + d);
    const forgotSquare = formatPoly(0, quadCoeff, d - quadCoeff * b);
    const droppedShift = formatPoly(quadCoeff, 0, d);
    const signShift = formatPoly(quadCoeff, 2 * b * quadCoeff, quadCoeff * b * b + d);
    const constantShift = formatPoly(quadCoeff, -2 * b * quadCoeff, quadCoeff * b * b + d + 1);

    const mistakes: MistakePattern[] = [
      {
        id: "parametric-forgot-square",
        answer: forgotSquare,
        diagnosis: "Forgot to square the substituted expression when replacing the quadratic term.",
      },
      {
        id: "parametric-dropped-shift",
        answer: droppedShift,
        diagnosis: "Dropped the shift arising from solving the linear equation for the parameter.",
      },
      {
        id: "parametric-wrong-shift-sign",
        answer: signShift,
        diagnosis: "Used the wrong sign when isolating the parameter from the linear equation.",
      },
    ];

    return attachMentor(
      "parametric-polar-curves-core",
      {
        prompt: `Given $x = ${leadingTerm(a, "t")}${signedTerm(b)}$ and $y = ${leadingTerm(c, "t^2")}${signedTerm(d)}$, eliminate $t$ and write $y$ as an expanded polynomial in $x$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [forgotSquare, droppedShift, signShift, constantShift]),
        hint: `Isolate $t$ from the linear equation for $x$, substitute into $y$, and expand.`,
        steps: [
          `Isolate $t$: $t = \\frac{x${signedTerm(-b)}}{${a}}$.`,
          `Substitute into $y$: $y = ${c}\\left(\\frac{x${signedTerm(-b)}}{${a}}\\right)^2${signedTerm(d)}$.`,
          `Expand and simplify to obtain $y = ${answer}$.`,
        ],
        formatConstraint: "expanded-polynomial",
      },
      mistakes,
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    let a = 2;
    let b = 1;
    let c = 1;
    let d = 1;
    let t0 = 1;
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const ca = pick(rng, [-3, -2, -1, 1, 2, 3]);
      const cb = randInt(rng, -2, 2);
      const cc = pick(rng, [-2, -1, 1, 2]);
      const cd = randInt(rng, -2, 2);
      const ct0 = pick(rng, [-2, -1, 1, 2]);
      const dx = 2 * ca * ct0 + cb;
      const dy = 3 * cc * ct0 * ct0 + 2 * cd * ct0;
      if (dx === 0 || dy === 0) continue;
      const ans = formatFrac(dy, dx);
      const recip = formatFrac(dx, dy);
      const negAns = formatFrac(-dy, dx);
      const omitC = formatFrac(3 * ct0 * ct0 + 2 * cd * ct0, dx);
      if (new Set([ans, recip, negAns, omitC]).size === 4) {
        a = ca;
        b = cb;
        c = cc;
        d = cd;
        t0 = ct0;
        break;
      }
    }
    const dxNum = 2 * a * t0 + b;
    const dyNum = 3 * c * t0 * t0 + 2 * d * t0;
    const answer = formatFrac(dyNum, dxNum);
    const reciprocal = formatFrac(dxNum, dyNum);
    const negated = formatFrac(-dyNum, dxNum);
    const omitCubicCoeff = formatFrac(3 * t0 * t0 + 2 * d * t0, dxNum);
    const shifted = formatFrac(dyNum + 1, dxNum);

    const mistakes: MistakePattern[] = [
      {
        id: "parametric-inverted-slope",
        answer: reciprocal,
        diagnosis: "Inverted the derivative ratio by putting the horizontal derivative in the numerator instead of the denominator.",
      },
      {
        id: "parametric-dropped-cubic-coeff",
        answer: omitCubicCoeff,
        diagnosis: "Dropped the leading coefficient when differentiating the cubic term in the numerator.",
      },
      {
        id: "parametric-wrong-slope-sign",
        answer: negated,
        diagnosis: "Dropped a negative sign when evaluating the derivatives at the parameter value.",
      },
    ];

    return attachMentor(
      "parametric-polar-curves-mastery",
      {
        prompt: `For $x = ${leadingTerm(a, "t^2")}${signedTerm(b, "t")}$ and $y = ${leadingTerm(c, "t^3")}${signedTerm(d, "t^2")}$, find $\\frac{dy}{dx}$ at $t = ${t0}$ as a simplified fraction.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [reciprocal, omitCubicCoeff, negated, shifted]),
        hint: "Use $\\frac{dy}{dx} = \\frac{dy/dt}{dx/dt}$ and evaluate both derivatives at the given $t$.",
        steps: [
          `Compute $\\frac{dx}{dt} = ${2 * a}t${signedTerm(b)}$ and $\\frac{dy}{dt} = ${3 * c}t^2${signedTerm(2 * d, "t")}$.`,
          `At $t = ${t0}$, $\\frac{dx}{dt} = ${dxNum}$ and $\\frac{dy}{dt} = ${dyNum}$.`,
          `Therefore $\\frac{dy}{dx} = \\frac{${dyNum}}{${dxNum}} = ${answer}$.`,
        ],
        formatConstraint: "simplified-fraction",
      },
      mistakes,
    );
  }

  return (rng: Rng, difficulty?: DifficultyLevel, patternId?: string): ProblemDraft => {
    if (patternId === "parametric-polar-curves-warmup") return warmup(rng);
    if (patternId === "parametric-polar-curves-core") return core(rng);
    if (patternId === "parametric-polar-curves-mastery") return mastery(rng);
    if (difficulty === 1) return warmup(rng);
    if (difficulty === 2) return core(rng);
    if (difficulty === 3) return mastery(rng);
    const roll = rng();
    if (roll < 0.34) return warmup(rng);
    if (roll < 0.67) return core(rng);
    return mastery(rng);
  };
}
