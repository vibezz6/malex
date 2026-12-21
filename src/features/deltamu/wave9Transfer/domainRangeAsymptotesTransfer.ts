import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function signed(value: number): string {
  if (value === 0) return "";
  return value >= 0 ? "+" + value : String(value);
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

export function createDomainRangeAsymptotesTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const b = tools.randInt(rng, 2, 5);
      const a = tools.randInt(rng, -4, 4);
      let v = tools.randInt(rng, -5, 6);
      while (v === 0 || v === -a) {
        v = tools.randInt(rng, -5, 6);
      }
      const k = b * v;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-coefficient-in-denominator",
          answer: String(v),
          diagnosis: "Setting the parameter equal to the asymptote location forgets the coefficient on the variable in the denominator.",
        },
        {
          id: "sign-flip-in-denominator",
          answer: String(-k),
          diagnosis: "The denominator must vanish at the given location, so the parameter keeps the sign produced when moving the term across.",
        },
      ];
      return tools.attachMentor(
        "transfer-domain-asymptotes-d1",
        {
          prompt:
            "Find the integer " +
            tex("k") +
            " so that " +
            tex("f(x) = \\frac{x" + signed(a) + "}{" + b + "x - k}") +
            " has a vertical asymptote at " +
            tex("x = " + v) +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(k, [v, -k, -v, b, a])),
          hint: "A vertical asymptote occurs where the denominator vanishes without cancelling the numerator.",
          steps: [
            "Set the denominator equal to zero: " + tex(b + "x - k = 0") + ".",
            "Substitute " + tex("x = " + v) + " to get " + tex(b + " \\cdot " + v + " - k = 0") + ".",
            "Solve for " + tex("k") + ": " + tex("k = " + k) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const d = tools.randInt(rng, 2, 5);
      let h = tools.randInt(rng, -4, 5);
      while (h === 0) {
        h = tools.randInt(rng, -4, 5);
      }
      const k = d * h;
      const a = tools.randInt(rng, 1, 5);
      const b = tools.randInt(rng, 1, 6);
      const c = tools.randInt(rng, 1, 5);
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-denominator-leading-coefficient",
          answer: String(h),
          diagnosis: "For equal-degree polynomials, the horizontal asymptote is the ratio of leading coefficients, so multiply by the denominator coefficient.",
        },
        {
          id: "sign-flip-in-leading-ratio",
          answer: String(-k),
          diagnosis: "Keep the sign of the target horizontal asymptote when solving for the leading numerator coefficient.",
        },
      ];
      return tools.attachMentor(
        "transfer-domain-asymptotes-d2",
        {
          prompt:
            "Find the integer " +
            tex("k") +
            " so that " +
            tex("f(x) = \\frac{kx^2 + " + a + "x + " + b + "}{" + d + "x^2 + " + c + "}") +
            " has horizontal asymptote " +
            tex("y = " + h) +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(k, [h, -k, d, b, c])),
          hint: "Set the ratio of leading coefficients equal to the target horizontal asymptote.",
          steps: [
            "The ratio of leading coefficients is " + tex("\\frac{k}{" + d + "}") + ".",
            "Set " + tex("\\frac{k}{" + d + "} = " + h) + ".",
            "Multiply by " + tex(String(d)) + " to get " + tex("k = " + k) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const h = tools.pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4] as const);
    let v = tools.pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5] as const);
    while (v === h || v === -h) {
      v = tools.pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5] as const);
    }
    let a = tools.randInt(rng, 1, 5);
    while (a === -v || a === -h) {
      a += 1;
    }
    // f(x) = ((x - h)(x + a)) / ((x - h)(x - v))
    const numB = a - h;
    const numC = -a * h;
    const denB = -(h + v);
    const denC = h * v;
    const poly = (bCoef: number, cCoef: number): string => {
      let s = "x^2";
      if (bCoef === 1) s += "+x";
      else if (bCoef === -1) s += "-x";
      else if (bCoef > 0) s += "+" + bCoef + "x";
      else if (bCoef < 0) s += "-" + Math.abs(bCoef) + "x";
      if (cCoef > 0) s += "+" + cCoef;
      else if (cCoef < 0) s += "-" + Math.abs(cCoef);
      return s;
    };
    const factorX = (root: number): string =>
      root > 0 ? "(x-" + root + ")" : "(x+" + Math.abs(root) + ")";
    const ans = String(v);
    const mistakes: MistakePattern[] = [
      {
        id: "confused-hole-with-asymptote",
        answer: String(h),
        diagnosis: "A factor that cancels from both numerator and denominator creates a removable hole, not a vertical asymptote.",
      },
      {
        id: "sign-flip-on-asymptote",
        answer: String(-v),
        diagnosis: "Set the surviving denominator factor equal to zero rather than reading off the constant with its sign reversed.",
      },
    ];
    return tools.attachMentor(
      "transfer-domain-asymptotes-d3",
      {
        prompt:
          "A student claimed every root of the denominator of " +
          tex("f(x) = \\frac{" + poly(numB, numC) + "}{" + poly(denB, denC) + "}") +
          " is a vertical asymptote. Factor and cancel any common factor to find the exact " +
          tex("x") +
          "-coordinate of the only true vertical asymptote.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, intDistractors(v, [h, -v, -h, -a])),
        hint: "Factor both numerator and denominator first; cancelled roots are holes, not vertical asymptotes.",
        steps: [
          "Factor numerator and denominator: " +
            tex("f(x) = \\frac{" + factorX(h) + "(x+" + a + ")}{" + factorX(h) + factorX(v) + "}") +
            ".",
          "The common factor " + tex(factorX(h)) + " cancels, leaving a removable hole at " + tex("x = " + h) + ".",
          "The remaining denominator factor " + tex(factorX(v)) + " vanishes at " + tex("x = " + v) + ", the only vertical asymptote.",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
