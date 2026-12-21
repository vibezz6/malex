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
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  return (a / gcd(a, b)) * b;
}

function distinctDistractors(answer: number, candidates: readonly number[]): string[] {
  const seen = new Set<number>([answer]);
  const result: string[] = [];
  for (const candidate of candidates) {
    if (Number.isInteger(candidate) && candidate > 0 && !seen.has(candidate)) {
      seen.add(candidate);
      result.push(String(candidate));
      if (result.length === 3) return result;
    }
  }
  let offset = 1;
  while (result.length < 3) {
    for (const v of [answer + offset, answer - offset]) {
      if (v > 0 && !seen.has(v)) {
        seen.add(v);
        result.push(String(v));
        if (result.length === 3) return result;
      }
    }
    offset += 1;
  }
  return result;
}

const RATIO_PAIRS: ReadonlyArray<readonly [number, number]> = [
  [2, 3],
  [3, 4],
  [2, 5],
  [3, 5],
  [4, 5],
  [3, 7],
  [4, 7],
  [5, 6],
];

const PIPE_PAIRS: ReadonlyArray<{ r1: number; r2: number; mins: number }> = [
  { r1: 4, r2: 6, mins: 5 },
  { r1: 5, r2: 7, mins: 6 },
  { r1: 6, r2: 9, mins: 4 },
  { r1: 8, r2: 12, mins: 7 },
  { r1: 5, r2: 10, mins: 8 },
  { r1: 9, r2: 11, mins: 9 },
];

const SPEED_PAIRS: ReadonlyArray<readonly [number, number]> = [
  [20, 60],
  [30, 60],
  [40, 120],
  [24, 40],
  [15, 30],
  [30, 70],
  [45, 90],
  [20, 30],
  [12, 36],
];

export function createRatiosRatesTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const [a, b] = tools.pick(rng, RATIO_PAIRS);
      const k = tools.randInt(rng, 3, 9);
      const total = k * (a + b);
      const ansNumber = k * a;
      const ans = String(ansNumber);
      const mistakes: MistakePattern[] = [
        {
          id: "ratio-returned-other-part",
          answer: String(k * b),
          diagnosis:
            "Check which part of the ratio the question asks for after finding the scale factor.",
        },
        {
          id: "ratio-used-scale-factor-only",
          answer: String(k),
          diagnosis:
            "You found the value of one ratio share; multiply that share by the requested number of parts.",
        },
      ];
      return tools.attachMentor(
        "transfer-ratios-rates-d1",
        {
          prompt: `A mixture combines red and blue paint in the ratio ${tex(`${a}:${b}`)} for a total volume of ${tex(String(total))} liters. How many liters of red paint are in the mixture?`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            distinctDistractors(ansNumber, [k * b, k, a + b, ansNumber + a]),
          ),
          hint: `Add the ratio parts ${tex(`${a} + ${b}`)} first to find the size of one share.`,
          steps: [
            `Total ratio parts equal ${tex(`${a} + ${b} = ${a + b}`)}.`,
            `Each share holds ${tex(`\\frac{${total}}{${a + b}} = ${k}`)} liters.`,
            `Red paint uses ${tex(String(a))} shares, giving ${tex(`${a} \\cdot ${k} = ${ansNumber}`)} liters.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const { r1, r2, mins } = tools.pick(rng, PIPE_PAIRS);
      const combined = r1 + r2;
      const volume = combined * mins;
      const ans = String(mins);
      const mistakes: MistakePattern[] = [
        {
          id: "rates-returned-combined-rate",
          answer: String(combined),
          diagnosis:
            "You computed the combined fill rate per minute; divide the total volume by that combined rate to find the time.",
        },
        {
          id: "rates-only-one-pipe",
          answer: String(Math.round(volume / r1)),
          diagnosis:
            "Both pipes operate at the same time, so add their individual flow rates before dividing.",
        },
      ];
      return tools.attachMentor(
        "transfer-ratios-rates-d2",
        {
          prompt: `Pipe A delivers ${tex(String(r1))} liters per minute and Pipe B delivers ${tex(String(r2))} liters per minute. Working together, how many minutes do they need to fill ${tex(String(volume))} liters?`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            distinctDistractors(mins, [combined, mins + 2, Math.round(volume / r1), mins + 4]),
          ),
          hint: `Combine both rates into ${tex(`${r1} + ${r2}`)} liters per minute, then divide the total volume.`,
          steps: [
            `Together the pipes deliver ${tex(`${r1} + ${r2} = ${combined}`)} liters per minute.`,
            `Divide volume by combined rate: ${tex(`\\frac{${volume}}{${combined}} = ${mins}`)} minutes.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    // Level 3: Spot-the-flaw harmonic average speed vs arithmetic mean
    const [v1, v2] = tools.pick(rng, SPEED_PAIRS);
    const ansNumber = (2 * v1 * v2) / (v1 + v2);
    const ans = String(ansNumber);
    const distance = lcm(v1, v2);
    const mean = (v1 + v2) / 2;
    const mistakes: MistakePattern[] = [
      {
        id: "average-speed-arithmetic-mean",
        answer: String(mean),
        diagnosis:
          "Average speed is total distance divided by total time, not the simple average of the two speeds, because the slower leg takes longer.",
      },
      {
        id: "average-speed-single-leg",
        answer: String(v1),
        diagnosis:
          "Account for both legs of the round trip using total distance over total time.",
      },
    ];
    return tools.attachMentor(
      "transfer-ratios-rates-d3",
      {
        prompt: `A cyclist rides ${tex(String(distance))} kilometers out at ${tex(String(v1))} km/h and returns the same ${tex(String(distance))} kilometers at ${tex(String(v2))} km/h. A student averaged the two speeds and got ${tex(String(mean))} km/h. What is the true average speed in km/h?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          distinctDistractors(ansNumber, [mean, v1, v2, ansNumber + 4]),
        ),
        hint: `Compute total distance ${tex(`2 \\cdot ${distance}`)} divided by total time ${tex(`\\frac{${distance}}{${v1}} + \\frac{${distance}}{${v2}}`)}.`,
        steps: [
          `Total distance is ${tex(`2 \\cdot ${distance} = ${2 * distance}`)} km.`,
          `Total time is ${tex(`\\frac{${distance}}{${v1}} + \\frac{${distance}}{${v2}} = ${distance / v1} + ${distance / v2} = ${distance / v1 + distance / v2}`)} hours.`,
          `Average speed equals ${tex(`\\frac{${2 * distance}}{${distance / v1 + distance / v2}} = ${ansNumber}`)} km/h.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
