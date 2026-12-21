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
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0 ? 1 : x;
}

function normalizeFraction(num: number, den: number): { n: number; d: number } {
  let n = num;
  let d = den;
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

function intDistractors(ans: number, wrongs: number[]): string[] {
  const used = new Set<number>([ans]);
  const out: string[] = [];
  const candidates: number[] = [
    ...wrongs,
    ans + 1,
    ans - 1,
    ans + 2,
    ans - 2,
    ans + 3,
    ans - 3,
    ans + 4,
    ans - 4,
    ans + 5,
    ans - 5,
  ];
  for (const w of candidates) {
    if (!Number.isFinite(w)) continue;
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 4) break;
  }
  return out;
}

function stringDistractors(ans: string, wrongs: string[]): string[] {
  const used = new Set<string>([ans]);
  const out: string[] = [];
  for (const w of wrongs) {
    if (!w || used.has(w)) continue;
    used.add(w);
    out.push(w);
    if (out.length >= 4) break;
  }
  return out;
}

function uniqueMistakes(ans: string, candidates: MistakePattern[]): MistakePattern[] {
  const seen = new Set<string>([ans]);
  const out: MistakePattern[] = [];
  for (const candidate of candidates) {
    if (!candidate.answer || seen.has(candidate.answer)) continue;
    seen.add(candidate.answer);
    out.push(candidate);
  }
  return out.slice(0, 4);
}

function slopeTex(num: number, den: number): string {
  const p = normalizeFraction(num, den);
  if (p.d === 1) {
    return String(p.n);
  }
  return "\\frac{" + p.n + "}{" + p.d + "}";
}

function fractionString(num: number, den: number): string {
  const p = normalizeFraction(num, den);
  if (p.d === 1) {
    return String(p.n);
  }
  return p.n + "/" + p.d;
}

type SlopeConfig = {
  mode: "parallel" | "perpendicular";
  gN: number;
  gD: number;
  newN: number;
  newD: number;
};

export function createSlopeInterceptTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const m = tools.pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4] as const);
      const x1 = tools.randInt(rng, -5, 5);
      const dx = tools.randInt(rng, 2, 4);
      const x2 = x1 + dx;
      const y1 = tools.randInt(rng, -5, 5);
      const k = y1 + m * dx;
      const ans = String(k);
      const mistakes = uniqueMistakes(ans, [
        {
          id: "sign-flip-slope",
          answer: String(y1 - m * dx),
          diagnosis: "Flipped the sign of the slope when applying the rise over the run.",
        },
        {
          id: "forgot-run-factor",
          answer: String(y1 + m),
          diagnosis:
            "Added the slope only once and forgot to scale it by the change in the horizontal coordinate.",
        },
        {
          id: "used-run-as-slope",
          answer: String(y1 + dx),
          diagnosis: "Used the change in the horizontal coordinate as if it were the slope.",
        },
        {
          id: "single-unit-adjustment",
          answer: String(k + 1),
          diagnosis:
            "Adjusted the result by a single unit instead of using the slope times the horizontal change.",
        },
      ]);
      return tools.attachMentor(
        "transfer-slope-intercept-d1",
        {
          prompt:
            "A line has slope " +
            tex(String(m)) +
            " and passes through " +
            tex("(" + x1 + ", " + y1 + ")") +
            " and " +
            tex("(" + x2 + ", k)") +
            ". Find " +
            tex("k") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(k, [y1 - m * dx, y1 + m, y1 + dx, y1 - dx]),
          ),
          hint:
            "The change in the vertical coordinate equals the slope times the change in the horizontal coordinate.",
          steps: [
            "The horizontal change is " +
              tex(String(dx)) +
              ", from " +
              tex(String(x1)) +
              " to " +
              tex(String(x2)) +
              ".",
            "Write " +
              tex("k = " + y1 + " + (" + m + ") \\cdot " + dx + " = " + k) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const configs: SlopeConfig[] = [
        { mode: "parallel", gN: 1, gD: 2, newN: 1, newD: 2 },
        { mode: "parallel", gN: -1, gD: 2, newN: -1, newD: 2 },
        { mode: "parallel", gN: 2, gD: 3, newN: 2, newD: 3 },
        { mode: "parallel", gN: -2, gD: 3, newN: -2, newD: 3 },
        { mode: "parallel", gN: 1, gD: 3, newN: 1, newD: 3 },
        { mode: "parallel", gN: -1, gD: 3, newN: -1, newD: 3 },
        { mode: "parallel", gN: 2, gD: 1, newN: 2, newD: 1 },
        { mode: "parallel", gN: -3, gD: 1, newN: -3, newD: 1 },
        { mode: "perpendicular", gN: 1, gD: 2, newN: -2, newD: 1 },
        { mode: "perpendicular", gN: -1, gD: 2, newN: 2, newD: 1 },
        { mode: "perpendicular", gN: 1, gD: 3, newN: -3, newD: 1 },
        { mode: "perpendicular", gN: -1, gD: 3, newN: 3, newD: 1 },
        { mode: "perpendicular", gN: 2, gD: 3, newN: -3, newD: 2 },
        { mode: "perpendicular", gN: -2, gD: 3, newN: 3, newD: 2 },
        { mode: "perpendicular", gN: 2, gD: 1, newN: -1, newD: 2 },
        { mode: "perpendicular", gN: -2, gD: 1, newN: 1, newD: 2 },
      ];
      const cfg = tools.pick(rng, configs);
      const given = fractionString(cfg.gN, cfg.gD);
      const ans = fractionString(cfg.newN, cfg.newD);
      const signFlip = fractionString(-cfg.newN, cfg.newD);
      const reciprocal =
        cfg.newN !== 0 ? fractionString(cfg.newD, Math.abs(cfg.newN)) : given;
      const numeratorOff = fractionString(cfg.newN + 1, cfg.newD);
      const denominatorOff = fractionString(cfg.newN, cfg.newD + 1);
      const numeratorPlusTwo = fractionString(cfg.newN + 2, cfg.newD);
      const denominatorPlusTwo = fractionString(cfg.newN, cfg.newD + 2);
      const ansPlusOne = fractionString(cfg.newN + cfg.newD, cfg.newD);
      const ansMinusOne = fractionString(cfg.newN - cfg.newD, cfg.newD);
      const mistakes = uniqueMistakes(ans, [
        {
          id: "sign-flip-slope",
          answer: signFlip,
          diagnosis:
            cfg.mode === "parallel"
              ? "Changed the sign of the slope, but parallel lines keep the same slope."
              : "Forgot to change the sign when taking the negative reciprocal.",
        },
        {
          id: "reciprocal-without-sign",
          answer: reciprocal,
          diagnosis:
            cfg.mode === "perpendicular"
              ? "Took the reciprocal of the slope but forgot that perpendicular slopes are negative reciprocals."
              : "Took the reciprocal of the slope instead of keeping the same slope for parallel lines.",
        },
        {
          id: "used-given-slope",
          answer: given,
          diagnosis:
            cfg.mode === "parallel"
              ? "Copied the given slope without checking whether a new line was requested."
              : "Used the given slope itself instead of finding a perpendicular slope.",
        },
        {
          id: "off-by-one-numerator",
          answer: numeratorOff,
          diagnosis: "Adjusted the numerator by one instead of using the required slope relationship.",
        },
        {
          id: "denominator-off-by-one",
          answer: denominatorOff,
          diagnosis: "Changed the denominator by one instead of using the required slope relationship.",
        },
        {
          id: "numerator-plus-two",
          answer: numeratorPlusTwo,
          diagnosis: "Shifted the numerator by two instead of applying the parallel or perpendicular rule.",
        },
      ]);
      const relation =
        cfg.mode === "parallel"
          ? "Parallel lines have the same slope."
          : "Perpendicular lines have slopes that are negative reciprocals of each other.";
      return tools.attachMentor(
        "transfer-slope-intercept-d2",
        {
          prompt:
            "A line has slope " +
            tex(slopeTex(cfg.gN, cfg.gD)) +
            ". What is the slope of a line " +
            cfg.mode +
            " to it?",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            stringDistractors(ans, [
              signFlip,
              reciprocal,
              given,
              numeratorOff,
              denominatorOff,
              numeratorPlusTwo,
              denominatorPlusTwo,
              ansPlusOne,
              ansMinusOne,
            ]),
          ),
          hint: relation,
          steps: [
            "The given slope is " + tex(slopeTex(cfg.gN, cfg.gD)) + ".",
            relation,
            "The required slope is " + tex(slopeTex(cfg.newN, cfg.newD)) + ".",
          ],
        },
        mistakes,
      );
    }

    const m = tools.pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4] as const);
    const x1 = tools.randInt(rng, -5, 5);
    const y1 = tools.randInt(rng, -5, 5);
    const b = y1 - m * x1;
    const ans = String(b);
    const mistakes = uniqueMistakes(ans, [
      {
        id: "added-slope-times-x",
        answer: String(y1 + m * x1),
        diagnosis: "Added the slope times the horizontal coordinate instead of subtracting it.",
      },
      {
        id: "forgot-slope-factor",
        answer: String(y1 - x1),
        diagnosis: "Subtracted the horizontal coordinate without multiplying by the slope first.",
      },
      {
        id: "used-y-as-intercept",
        answer: String(y1),
        diagnosis: "Used the vertical coordinate of the point as if it were the y-intercept.",
      },
      {
        id: "off-by-one-intercept",
        answer: String(b + 1),
        diagnosis: "Adjusted the intercept by one instead of solving for it exactly.",
      },
    ]);
    return tools.attachMentor(
      "transfer-slope-intercept-d3",
      {
        prompt:
          "A line in slope-intercept form has slope " +
          tex(String(m)) +
          " and passes through " +
          tex("(" + x1 + ", " + y1 + ")") +
          ". Find the y-intercept " +
          tex("b") +
          " in " +
          tex("y = mx + b") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          intDistractors(b, [y1 + m * x1, y1 - x1, y1, y1 + x1]),
        ),
        hint:
          "Substitute the point and slope into the slope-intercept form, then solve for the intercept.",
        steps: [
          "Substitute " +
            tex("x = " + x1) +
            ", " +
            tex("y = " + y1) +
            ", and " +
            tex("m = " + m) +
            " into " +
            tex("y = mx + b") +
            ".",
          "Write " +
            tex(y1 + " = (" + m + ") \\cdot " + x1 + " + b") +
            ".",
          "Solve to get " + tex("b = " + y1 + " - (" + m + ") \\cdot " + x1 + " = " + b) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
