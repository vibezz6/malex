import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function randInt(rng: Rng, lo: number, hi: number): number {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

function formatLinear(p: number, q: number): string {
  if (p === 1) {
    if (q === 0) {
      return "x";
    }
    if (q > 0) {
      return "x+" + q;
    }
    return "x-" + Math.abs(q);
  }
  if (q === 0) {
    return p + "x";
  }
  if (q > 0) {
    return p + "x+" + q;
  }
  return p + "x-" + Math.abs(q);
}

function formatAdd(first: number, second: number): string {
  if (second >= 0) {
    return first + "+" + second;
  }
  return first + "-" + Math.abs(second);
}

function takeDistractors(candidates: number[], answer: number): string[] {
  const result: string[] = [];
  for (const candidate of candidates) {
    if (candidate === answer) {
      continue;
    }
    const text = String(candidate);
    if (result.indexOf(text) !== -1) {
      continue;
    }
    result.push(text);
    if (result.length === 3) {
      break;
    }
  }
  return result;
}

export function createPartialFractionsTransferGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const a = randInt(rng, 2, 9);
      let b = randInt(rng, 2, 9);
      while (b === a) {
        b = randInt(rng, 2, 9);
      }
      const r1 = randInt(rng, 1, 4);
      const r2 = randInt(rng, r1 + 1, r1 + 4);
      const p = a + b;
      const q = -(a * r2 + b * r1);
      const numerator = formatLinear(p, q);
      const denominator = "(x-" + r1 + ")(x-" + r2 + ")";
      const ans = String(a);
      const distractors = takeDistractors([b, a + b, a + 1, a - 1, a + 2, r1, r2], a);
      const draft: ProblemDraft = {
        prompt:
          "Cover-up coefficient recovery: in " +
          tex("\\frac{" + numerator + "}{" + denominator + "} = \\frac{A}{x-" + r1 + "} + \\frac{B}{x-" + r2 + "}") +
          ", use the cover-up at " +
          tex("x=" + r1) +
          " to recover the exact integer value of " +
          tex("A") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Clear denominators, then set " +
          tex("x=" + r1) +
          " so the term involving " +
          tex("B") +
          " vanishes and only the first coefficient remains.",
        steps: [
          "Multiply both sides by " +
            tex(denominator) +
            " to clear denominators and obtain " +
            tex(numerator + "=A(x-" + r2 + ")+B(x-" + r1 + ")") +
            ".",
          "Substitute " +
            tex("x=" + r1) +
            ", giving " +
            tex(formatAdd(p * r1, q) + "=A(" + r1 + "-" + r2 + ")") +
            ".",
          "Divide by " +
            tex(r1 + "-" + r2) +
            ", which equals " +
            tex(String(r1 - r2)) +
            ", to get " +
            tex("A=" + a) +
            ".",
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "pfd-d1-wrong-root",
          answer: String(b),
          diagnosis:
            "The cover-up was evaluated at the wrong root, swapping " +
            tex("A") +
            " and " +
            tex("B") +
            ".",
        },
        {
          id: "pfd-d1-sum",
          answer: String(a + b),
          diagnosis:
            "The coefficient sum in " +
            tex("A+B") +
            " was reported instead of the single coefficient recovered by the cover-up.",
        },
      ];
      return tools.attachMentor("transfer-pfd-d1", draft, mistakes);
    } else if (level === 2) {
      const a = randInt(rng, 2, 9);
      let b = randInt(rng, 2, 9);
      const r1 = randInt(rng, 1, 4);
      const r2 = randInt(rng, r1 + 1, r1 + 4);
      while (a === b || a + b === r1 + r2) {
        b = randInt(rng, 2, 9);
      }
      const p = a + b;
      const q = -(a * r2 + b * r1);
      const numerator = formatLinear(p, q);
      const denominator = "(x-" + r1 + ")(x-" + r2 + ")";
      const ans = String(p);
      const distractors = takeDistractors([q, r1 + r2, a, b], p);
      const draft: ProblemDraft = {
        prompt:
          "Coefficient-sum invariant: in " +
          tex("\\frac{" + numerator + "}{" + denominator + "} = \\frac{A}{x-" + r1 + "} + \\frac{B}{x-" + r2 + "}") +
          ", find the exact integer value of " +
          tex("A+B") +
          " directly from the numerator, without solving for each coefficient separately.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Clear denominators and compare the coefficient of " +
          tex("x") +
          "; the constant term is not needed for this sum.",
        steps: [
          "Multiply both sides by " +
            tex(denominator) +
            " to clear denominators, giving " +
            tex(numerator + "=A(x-" + r2 + ")+B(x-" + r1 + ")") +
            ".",
          "Expand the right side and compare the coefficient of " +
            tex("x") +
            ": the left coefficient is " +
            tex(String(p)) +
            ", while the right coefficient is " +
            tex("A+B") +
            ".",
          "Therefore " + tex("A+B=" + p) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "pfd-d2-constant",
          answer: String(q),
          diagnosis:
            "The constant term was reported instead of the invariant in " +
            tex("A+B") +
            ".",
        },
        {
          id: "pfd-d2-root-sum",
          answer: String(r1 + r2),
          diagnosis:
            "The sum of the factor locations was used, but the invariant involves the coefficient of " +
            tex("x") +
            ".",
        },
      ];
      return tools.attachMentor("transfer-pfd-d2", draft, mistakes);
    } else {
      const a = randInt(rng, 2, 7);
      let b = randInt(rng, 3, 12);
      const r = randInt(rng, 2, 5);
      while (b === a || b === a * r || b === a * (r + 1)) {
        b = randInt(rng, 3, 12);
      }
      const p = a;
      const q = b - a * r;
      const numerator = formatLinear(p, q);
      const ans = String(b);
      const distractors = takeDistractors([q, p, b + 1, b - 1, p + 1, b + 2], b);
      const draft: ProblemDraft = {
        prompt:
          "Repeated-root cover-up check: in " +
          tex("\\frac{" + numerator + "}{(x-" + r + ")^2} = \\frac{A}{x-" + r + "} + \\frac{B}{(x-" + r + ")^2}") +
          ", the numerator constant alone does not give " +
          tex("B") +
          ". Find the true exact integer value of " +
          tex("B") +
          ", where " +
          tex("B") +
          " is the cover-up value of the numerator at " +
          tex("x=" + r) +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Do not read the constant term directly; evaluate the whole numerator at the repeated root.",
        steps: [
          "For a repeated root, the coefficient of the squared factor is the numerator evaluated at the root, so set " +
            tex("x=" + r) +
            ".",
          "Evaluate the numerator as " +
            tex(formatAdd(p * r, q)) +
            ", which simplifies to " +
            tex(String(b)) +
            ".",
          "Hence " + tex("B=" + b) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "pfd-d3-constant",
          answer: String(q),
          diagnosis:
            "The numerator constant was read directly as " +
            tex("B") +
            ", but the squared-factor coefficient requires evaluating the full numerator at the repeated root.",
        },
        {
          id: "pfd-d3-slope",
          answer: String(p),
          diagnosis:
            "The leading coefficient " +
            tex("A") +
            " was reported, but the squared-factor coefficient comes from the full evaluation, not the slope alone.",
        },
      ];
      return tools.attachMentor("transfer-pfd-d3", draft, mistakes);
    }
  };
}
