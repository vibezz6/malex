import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

export function createAreaBetweenCurvesVolumesGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const { pick, makeChoices, attachMentor, formatFrac } = tools;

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

  function piString(num: number, den: number): string {
    if (num === 0) {
      return "0";
    }
    const divisor = gcd(num, den);
    const reducedNum = num / divisor;
    const reducedDen = den / divisor;
    if (reducedDen === 1) {
      if (reducedNum === 1) return "pi";
      if (reducedNum === -1) return "-pi";
      return `${reducedNum}*pi`;
    }
    if (reducedNum === 1) return `pi/${reducedDen}`;
    if (reducedNum === -1) return `-pi/${reducedDen}`;
    return `${reducedNum}*pi/${reducedDen}`;
  }

  function distinctPiCandidates(
    answerNum: number,
    answerDen: number,
    candidates: Array<readonly [number, number]>,
  ): string[] {
    const answerValue = answerNum / answerDen;
    const seen = new Set<number>([answerValue]);
    const out: string[] = [];
    for (const [num, den] of candidates) {
      if (den === 0 || num <= 0) continue;
      const value = num / den;
      if (!Number.isFinite(value) || seen.has(value)) continue;
      seen.add(value);
      out.push(piString(num, den));
      if (out.length >= 4) break;
    }
    return out;
  }

  function distinctFracCandidates(
    answerNum: number,
    answerDen: number,
    candidates: Array<readonly [number, number]>,
  ): string[] {
    const answerValue = answerNum / answerDen;
    const seen = new Set<number>([answerValue]);
    const out: string[] = [];
    for (const [num, den] of candidates) {
      if (den === 0 || num <= 0) continue;
      const value = num / den;
      if (!Number.isFinite(value) || seen.has(value)) continue;
      seen.add(value);
      out.push(formatFrac(num, den));
      if (out.length >= 4) break;
    }
    return out;
  }

  function warmup(rng: Rng): ProblemDraft {
    const a = pick(rng, [1, 2]);
    const b = pick(rng, [1, 2, 3]);
    const m = pick(rng, [a * b + 1, a * b + 2]);
    const ansNum = b * b * (3 * m - 2 * a * b);
    const ansDen = 6;
    const answer = formatFrac(ansNum, ansDen);
    const parabola = a === 1 ? "x^2" : `${a}x^2`;
    const gap = `${m}x - ${parabola}`;
    const candidates: Array<readonly [number, number]> = [
      [b * b * (3 * m - 2 * a * b), 3],
      [(m - a * b) * b * b, 2],
      [b * b * (3 * m - 2 * a), 6],
      [b * b * (3 * m + 2 * a * b), 6],
      [m * b * b, 2],
      [ansNum + ansDen, ansDen],
      [ansNum, ansDen * 2],
    ];
    return attachMentor(
      "area-between-curves-volumes-warmup",
      {
        prompt: `Find the area between $y = ${m}x$ and $y = ${parabola}$ on $[0, ${b}]$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, distinctFracCandidates(ansNum, ansDen, candidates)),
        hint: `First confirm the line lies above the parabola on the interval, then integrate the gap $${gap}$.`,
        steps: [
          `Write the gap as $${gap}$ on $[0, ${b}]$.`,
          `Integrate termwise to get $\\frac{${m * b * b}}{2} - \\frac{${a * b * b * b}}{3}$.`,
          "Simplify the result to a reduced fraction.",
        ],
        formatConstraint: "simplified-fraction",
      },
      [
        {
          id: "added-quadratic-term",
          answer: formatFrac(b * b * (3 * m + 2 * a * b), 6),
          diagnosis:
            "Added the quadratic term instead of subtracting it from the linear term when forming the vertical gap.",
        },
        {
          id: "half-denominator",
          answer: formatFrac(b * b * (3 * m - 2 * a * b), 12),
          diagnosis:
            "Used a denominator that is twice as large as the combined result requires after integrating each power term.",
        },
        {
          id: "omitted-inner-curve",
          answer: formatFrac(m * b * b, 2),
          diagnosis: "Integrated only the upper curve and omitted the lower curve from the vertical gap.",
        },
      ],
    );
  }

  function core(rng: Rng): ProblemDraft {
    const k = pick(rng, [1, 2, 3]);
    const b = pick(rng, [1, 2, 3]);
    const ansNum = k * k * b * b * b;
    const ansDen = 3;
    const answer = piString(ansNum, ansDen);
    const radius = k === 1 ? "x" : `${k}x`;
    const candidates: Array<readonly [number, number]> = [
      [k * k * b * b * b, 2],
      [k * k * b * b, 3],
      [2 * k * k * b * b * b, 3],
      [k * k * b * b, 2],
      [k * k * b * b * b, 4],
      [ansNum + ansDen, ansDen],
      [k * b * b * b, 3],
    ];
    const mistakes: MistakePattern[] = [];
    if (k !== 1) {
      mistakes.push({
        id: "forgot-to-square-radius",
        answer: piString(k * b * b * b, 3),
        diagnosis: "Forgot to square the radius function before forming the area of a circular disk.",
      });
    }
    mistakes.push(
      {
        id: "integrated-unsquared-function",
        answer: piString(k * k * b * b, 2),
        diagnosis:
          "Integrated the unsquared power instead of squaring the radius first, changing the exponent after integration.",
      },
      {
        id: "omitted-pi-factor",
        answer: formatFrac(k * k * b * b * b, 3),
        diagnosis: "Omitted the circular area factor from the volume integral.",
      },
    );
    return attachMentor(
      "area-between-curves-volumes-core",
      {
        prompt: `Find the volume generated by rotating the region under $y = ${radius}$ from $x = 0$ to $x = ${b}$ about the $x$-axis using disks.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, distinctPiCandidates(ansNum, ansDen, candidates)),
        hint: `Use the disk formula with radius $${radius}$, then integrate the squared radius over the interval.`,
        steps: [
          `Set up $V = \\pi \\int_0^{${b}} (${radius})^2\\,dx$.`,
          `Simplify the integrand and integrate termwise to get $\\pi \\cdot \\frac{${k * k} x^3}{3}$ evaluated on the interval.`,
          "Evaluate at the endpoints and simplify the coefficient of pi.",
        ],
      },
      mistakes,
    );
  }

  function advanced(rng: Rng): ProblemDraft {
    const m = pick(rng, [2, 3]);
    const b = pick(rng, [2, 3]);
    const ansNum = m * m * (b * b * b - 1) - 3 * (b - 1);
    const ansDen = 3;
    const answer = piString(ansNum, ansDen);
    const candidates: Array<readonly [number, number]> = [
      [m * m * (b * b * b - 1), 3],
      [ansNum, ansDen * 2],
      [m * m * b * b * b, 3],
      [ansNum + ansDen, ansDen],
      [m * m * (b * b * b - 1) - (b - 1), 3],
      [ansNum, ansDen * 3],
      [m * (b * b * b - 1), 3],
    ];
    return attachMentor(
      "area-between-curves-volumes-advanced",
      {
        prompt: `Find the volume generated by rotating the region between $y = ${m}x$ and $y = 1$ on $[1, ${b}]$ about the $x$-axis using washers.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, distinctPiCandidates(ansNum, ansDen, candidates)),
        hint: `The outer radius is $${m}x$ and the inner radius is $1$, so subtract the squared inner radius from the squared outer radius.`,
        steps: [
          `Set up $V = \\pi \\int_1^{${b}} ((${m}x)^2 - 1^2)\\,dx$.`,
          `Integrate termwise to get $\\pi \\left(\\frac{${m * m} x^3}{3} - x\\right)$ evaluated on the interval.`,
          "Evaluate at the endpoints and simplify the coefficient of pi.",
        ],
      },
      [
        {
          id: "omitted-inner-radius",
          answer: piString(m * m * (b * b * b - 1), 3),
          diagnosis: "Used only the outer radius and omitted the inner radius from the washer area.",
        },
        {
          id: "forgot-to-square-outer-radius",
          answer: piString(m * (b * b * b - 1) - 3 * (b - 1), 3),
          diagnosis: "Forgot to square the outer radius function before subtracting the inner radius term.",
        },
        {
          id: "omitted-pi-factor",
          answer: formatFrac(ansNum, ansDen),
          diagnosis: "Omitted the circular area factor from the volume integral.",
        },
      ],
    );
  }

  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    if (difficulty !== undefined && difficulty <= 1) {
      return warmup(rng);
    }
    if (difficulty !== undefined && difficulty >= 3) {
      return advanced(rng);
    }
    return core(rng);
  };
}
