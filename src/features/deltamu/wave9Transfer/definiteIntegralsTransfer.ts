import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intDistractors(ans: number, wrongs: readonly number[]): string[] {
  const used = new Set<number>([ans]);
  const out: string[] = [];
  for (const w of [...wrongs, ans + 1, ans - 1, ans + 2, ans - 2, ans + 3, ans - 3, -ans]) {
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 6) break;
  }
  return out;
}

function dedupeMistakes(ans: string, raw: readonly MistakePattern[]): MistakePattern[] {
  const seen = new Set<string>([ans]);
  const out: MistakePattern[] = [];
  for (const entry of raw) {
    if (seen.has(entry.answer)) continue;
    seen.add(entry.answer);
    out.push(entry);
  }
  return out;
}

export function createDefiniteIntegralsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const a = tools.randInt(rng, 0, 2);
      const b = a + tools.randInt(rng, 1, 3);
      const c = b + tools.randInt(rng, 1, 3);
      const i1 = tools.randInt(rng, 6, 14);
      const i2 = tools.randInt(rng, 1, 5);
      const reversed = tools.randInt(rng, 0, 1) === 1;
      const diff = i1 - i2;
      const ansNum = reversed ? -diff : diff;
      const low = reversed ? b : a;
      const high = reversed ? a : b;
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = dedupeMistakes(ans, [
        {
          id: "added-integrals",
          answer: String(i1 + i2),
          diagnosis: "Add the two given integrals instead of subtracting the second from the first.",
        },
        {
          id: "forgot-reversal-sign",
          answer: String(-ansNum),
          diagnosis: "Forget the sign change when the limits of integration are reversed.",
        },
      ]);
      const steps: string[] = [
        "Write " + tex("\\int_{" + a + "}^{" + c + "} f(x)\\, dx = \\int_{" + a + "}^{" + b + "} f(x)\\, dx + \\int_{" + b + "}^{" + c + "} f(x)\\, dx") + " by interval splitting.",
      ];
      if (reversed) {
        steps.push("Substitute the given values to get " + tex(String(i1) + " = \\int_{" + a + "}^{" + b + "} f(x)\\, dx + " + String(i2)) + ", solve for the first integral, and reverse the limits to change the sign.");
      } else {
        steps.push("Substitute the given values to get " + tex(String(i1) + " = \\int_{" + a + "}^{" + b + "} f(x)\\, dx + " + String(i2)) + ", then subtract " + tex(String(i2)) + " from both sides to isolate the first integral.");
      }
      steps.push("Therefore " + tex("\\int_{" + low + "}^{" + high + "} f(x)\\, dx = " + ansNum) + ".");
      return tools.attachMentor(
        "transfer-definite-integrals-d1",
        {
          prompt:
            "Given " +
            tex("\\int_{" + a + "}^{" + c + "} f(x)\\, dx = " + i1) +
            " and " +
            tex("\\int_{" + b + "}^{" + c + "} f(x)\\, dx = " + i2) +
            ", find " +
            tex("\\int_{" + low + "}^{" + high + "} f(x)\\, dx") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(ansNum, [i1 + i2, -ansNum, i1, i2])),
          hint: "Split the larger interval at the middle bound, solve for the unknown piece, and watch the sign when the limits are reversed.",
          steps,
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    } else if (level === 2) {
      const a = tools.randInt(rng, 0, 3);
      const width = tools.randInt(rng, 2, 4);
      const b = a + width;
      const given = tools.randInt(rng, 2, 8);
      const k = tools.randInt(rng, 2, 3);
      let m = tools.randInt(rng, -3, 3);
      if (m === 0) {
        m = 2;
      }
      const ansNum = k * given + m * width;
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = dedupeMistakes(ans, [
        {
          id: "forgot-constant-term",
          answer: String(k * given),
          diagnosis: "Multiply the given integral by the constant factor but forget to integrate the added constant over the interval width.",
        },
        {
          id: "forgot-scaling",
          answer: String(given + m * width),
          diagnosis: "Add the constant contribution but forget to scale the given integral by the constant factor.",
        },
        {
          id: "added-instead-of-multiplying",
          answer: String(k + given + m * width),
          diagnosis: "Add the scaling factor to the given integral instead of multiplying the integral by that factor.",
        },
      ]);
      const steps: string[] = [
        "Use linearity: " + tex("\\int_{" + a + "}^{" + b + "} (" + k + " f(x) + (" + m + "))\\, dx = " + k + "\\int_{" + a + "}^{" + b + "} f(x)\\, dx + " + m + "\\int_{" + a + "}^{" + b + "} 1\\, dx") + ".",
        "Substitute the given integral and use " + tex("\\int_{" + a + "}^{" + b + "} 1\\, dx = " + width) + ", giving " + tex(k + "\\cdot " + given + " + (" + m + ")\\cdot " + width + " = " + ansNum) + ".",
        "Therefore the requested integral equals " + tex(String(ansNum)) + ".",
      ];
      return tools.attachMentor(
        "transfer-definite-integrals-d2",
        {
          prompt:
            "Given " +
            tex("\\int_{" + a + "}^{" + b + "} f(x)\\, dx = " + given) +
            ", find " +
            tex("\\int_{" + a + "}^{" + b + "} (" + k + " f(x) + (" + m + "))\\, dx") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(ansNum, [k * given, given + m * width, given, k * given + m])),
          hint: "Pull the constant factor out of the integral and integrate the added constant separately over the interval length.",
          steps,
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    } else {
      const b = tools.randInt(rng, 2, 4);
      const aCoef = tools.randInt(rng, 1, 2);
      const bCoef = tools.randInt(rng, 1, 3);
      const cCoef = tools.randInt(rng, 1, 5);
      const A = 3 * aCoef;
      const B = 2 * bCoef;
      const ansNum = aCoef * b * b * b + bCoef * b * b + cCoef * b;
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = dedupeMistakes(ans, [
        {
          id: "forgot-cubic-division",
          answer: String(A * b * b * b + bCoef * b * b + cCoef * b),
          diagnosis: "Forget to divide the cubic term by three when forming the antiderivative of the quadratic term.",
        },
        {
          id: "wrong-sign-at-lower-limit",
          answer: String(-ansNum),
          diagnosis: "Subtract the upper-limit value from the lower-limit value instead of subtracting the lower-limit value from the upper-limit value.",
        },
        {
          id: "forgot-quadratic-division",
          answer: String(aCoef * b * b * b + B * b * b + cCoef * b),
          diagnosis: "Forget to divide the quadratic term by two when forming the antiderivative of the linear term.",
        },
      ]);
      const steps: string[] = [
        "Find an antiderivative: " + tex("F(x) = " + aCoef + "x^3 + " + bCoef + "x^2 + " + cCoef + "x") + ".",
        "Evaluate at the upper limit to get " + tex("F(" + b + ") = " + ansNum) + " and at the lower limit to get " + tex("F(0) = 0") + ".",
        "Subtract: " + tex(ansNum + " - 0 = " + ansNum) + ", so the definite integral equals " + tex(String(ansNum)) + ".",
      ];
      return tools.attachMentor(
        "transfer-definite-integrals-d3",
        {
          prompt:
            "Evaluate " +
            tex("\\int_{0}^{" + b + "} (" + A + "x^2 + " + B + "x + " + cCoef + ")\\, dx") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(ansNum, [A * b * b * b + bCoef * b * b + cCoef * b, aCoef * b * b * b + B * b * b + cCoef * b, -ansNum])),
          hint: "Integrate term by term, dividing each power by its new exponent, then subtract the antiderivative at zero from its value at the upper limit.",
          steps,
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }
  };
}
