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

function xTerm(coeff: number): string {
  if (coeff === 1) return "x";
  if (coeff === -1) return "-x";
  return String(coeff) + "x";
}

function appendSignedConstant(base: string, constant: number): string {
  if (constant > 0) return base + " + " + String(constant);
  if (constant < 0) return base + " - " + String(-constant);
  return base;
}

function appendSignedX(base: string, coeff: number): string {
  if (coeff === 0) return base;
  if (coeff === 1) return base + " + x";
  if (coeff === -1) return base + " - x";
  if (coeff > 0) return base + " + " + String(coeff) + "x";
  return base + " - " + String(-coeff) + "x";
}

function xSquaredTerm(coeff: number): string {
  if (coeff === 1) return "x^2";
  if (coeff === -1) return "-x^2";
  return String(coeff) + "x^2";
}

function binomial(a: number, b: number): string {
  return appendSignedConstant(xTerm(a), b);
}

function factorForm(r: number): string {
  if (r > 0) return "(x - " + String(r) + ")";
  return "(x + " + String(-r) + ")";
}

function polynomialForm(c: number): string {
  if (c > 0) return "x^2 + kx + " + String(c);
  if (c < 0) return "x^2 + kx - " + String(-c);
  return "x^2 + kx";
}

export function createPolynomialOpsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const roots = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5] as const;
      const r: number = tools.pick(rng, roots);
      let s: number = tools.pick(rng, roots);
      while (s === r || s === -r) {
        s = tools.pick(rng, roots);
      }
      const k = -(r + s);
      const c = r * s;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-negative-sign",
          answer: String(r + s),
          diagnosis: "Forgot to apply the negative sign when combining the roots.",
        },
        {
          id: "used-product-instead-of-sum",
          answer: String(c),
          diagnosis: "Used the product of the roots instead of combining them with a sign change.",
        },
      ];
      let substituted = "(" + String(r) + ")^2 + k(" + String(r) + ")";
      if (c > 0) {
        substituted += " + " + String(c);
      } else if (c < 0) {
        substituted += " - " + String(-c);
      }
      substituted += " = 0";
      return tools.attachMentor(
        "transfer-polynomial-ops-d1",
        {
          prompt:
            "Find " +
            tex("k") +
            " so that " +
            tex(factorForm(r)) +
            " is a factor of " +
            tex("P(x) = " + polynomialForm(c)) +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(k, [-k, c, k + 1, k - 1])),
          hint:
            "Substitute the root " +
            tex(String(r)) +
            " into " +
            tex("P(x)") +
            " and set the result equal to " +
            tex("0") +
            ".",
          steps: [
            "Because " + tex(factorForm(r)) + " is a factor, " + tex("P(" + String(r) + ") = 0") + ".",
            "Substituting gives " + tex(substituted) + ".",
            "Solve for " + tex("k") + " and divide by " + tex(String(r)) + " to get " + tex("k = " + String(k)) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    } else if (level === 2) {
      const small = [-4, -3, -2, -1, 1, 2, 3, 4] as const;
      let a: number = tools.pick(rng, small);
      let b: number = tools.pick(rng, small);
      let cVal: number = tools.pick(rng, small);
      let d: number = tools.pick(rng, small);
      let ansNum = a * d + b * cVal;
      while (a * cVal === ansNum || b * d === ansNum || ansNum === 0) {
        a = tools.pick(rng, small);
        b = tools.pick(rng, small);
        cVal = tools.pick(rng, small);
        d = tools.pick(rng, small);
        ansNum = a * d + b * cVal;
      }
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = [
        {
          id: "only-first-terms",
          answer: String(a * cVal),
          diagnosis: "Only multiplied the first terms and ignored the cross terms.",
        },
        {
          id: "only-last-terms",
          answer: String(b * d),
          diagnosis: "Only multiplied the last terms and ignored the cross terms.",
        },
        {
          id: "subtracted-cross-terms",
          answer: String(a * d - b * cVal),
          diagnosis: "Subtracted the cross products instead of adding them.",
        },
      ];
      const expanded = appendSignedConstant(appendSignedX(xSquaredTerm(a * cVal), ansNum), b * d);
      return tools.attachMentor(
        "transfer-polynomial-ops-d2",
        {
          prompt:
            "Find the coefficient of " +
            tex("x") +
            " in the expansion of " +
            tex("(" + binomial(a, b) + ")(" + binomial(cVal, d) + ")") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(ansNum, [a * cVal, b * d, a * d - b * cVal, ansNum + 1, ansNum - 1])),
          hint:
            "Add the outer and inner cross products, then read off the coefficient of " +
            tex("x") +
            ".",
          steps: [
            "Multiply each term in the first factor by each term in the second factor.",
            "The expansion is " + tex(expanded) + ".",
            "The coefficient of " + tex("x") + " is " + tex(String(ansNum)) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    } else {
      const small = [-4, -3, -2, -1, 1, 2, 3, 4] as const;
      const evalPoints = [-4, -3, -2, -1, 2, 3, 4] as const;
      const a: number = tools.pick(rng, small);
      const b: number = tools.pick(rng, small);
      const cVal: number = tools.pick(rng, small);
      const r: number = tools.pick(rng, evalPoints);
      const ansNum = a * r * r + b * r + cVal;
      const forgotSquare = a * r + b * r + cVal;
      const flippedXSign = a * r * r - b * r + cVal;
      const omittedConstant = a * r * r + b * r;
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-to-square",
          answer: String(forgotSquare),
          diagnosis: "Forgot to square the substituted value in the quadratic term.",
        },
        {
          id: "flipped-linear-sign",
          answer: String(flippedXSign),
          diagnosis: "Changed the sign of the linear term when substituting.",
        },
        {
          id: "omitted-constant",
          answer: String(omittedConstant),
          diagnosis: "Omitted the constant term when evaluating the polynomial.",
        },
      ];
      const poly = appendSignedConstant(appendSignedX(xSquaredTerm(a), b), cVal);
      const substituted = String(a) + "(" + String(r) + ")^2 + " + String(b) + "(" + String(r) + ") + " + String(cVal);
      return tools.attachMentor(
        "transfer-polynomial-ops-d3",
        {
          prompt:
            "Evaluate " +
            tex("P(x) = " + poly) +
            " at " +
            tex("x = " + String(r)) +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansNum, [forgotSquare, flippedXSign, omittedConstant, ansNum + 1, ansNum - 1]),
          ),
          hint:
            "Substitute " +
            tex("x = " + String(r)) +
            " into every term of " +
            tex("P(x)") +
            ", square first, then add the three terms.",
          steps: [
            "Substituting gives " + tex(substituted) + ".",
            "The three terms are " + tex(String(a * r * r)) + ", " + tex(String(b * r)) + ", and " + tex(String(cVal)) + ".",
            "Adding them gives " + tex("P(" + String(r) + ") = " + String(ansNum)) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }
  };
}
