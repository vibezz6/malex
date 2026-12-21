import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(s: string): string {
  return "$" + s + "$";
}

function intDistractors(ans: number, seeds: number[]): string[] {
  const seen = new Set<string>([String(ans)]);
  const out: string[] = [];
  const candidates: number[] = [...seeds, ans + 2, ans - 3, ans + 3, ans - 4, ans + 4, ans - 1, ans + 1];
  for (const c of candidates) {
    if (!Number.isFinite(c)) continue;
    const key = String(c);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(key);
    }
    if (out.length >= 6) break;
  }
  return out;
}

function pickWrongNumbers(ans: number, seeds: number[], count: number): number[] {
  const seen = new Set<number>([ans]);
  const out: number[] = [];
  const candidates: number[] = [...seeds, ans + 2, ans - 3, ans + 3, ans - 4, ans + 4, ans - 1, ans + 1, ans + 5];
  for (const c of candidates) {
    if (!Number.isFinite(c)) continue;
    if (!seen.has(c)) {
      seen.add(c);
      out.push(c);
    }
    if (out.length >= count) break;
  }
  return out;
}

function logExpr(base: number, arg: string): string {
  return "\\log_" + base + "(" + arg + ")";
}

function buildLevel1(tools: CalcExpansionTools, rng: Rng): ProblemDraft {
  const variant = tools.randInt(rng, 1, 2);
  if (variant === 1) {
    const n = tools.randInt(rng, 2, 4);
    const b = tools.randInt(rng, 2, 5);
    const M = Math.pow(b, n);
    const wrongs = pickWrongNumbers(b, [n, b + 1, b - 1, n + b], 2);
    const mistakes: MistakePattern[] = [
      {
        id: "confused-exponent-with-base",
        answer: String(wrongs[0]),
        diagnosis: "The exponent is not the base; rewrite the statement as a power and match the base.",
      },
      {
        id: "combined-base-and-exponent",
        answer: String(wrongs[1]),
        diagnosis: "Do not combine the base and the exponent by addition or multiplication; the exponent controls repeated multiplication.",
      },
    ];
    return tools.attachMentor(
      "transfer-exp-log-d1-base",
      {
        prompt: "Find the base $b$ given " + tex("\\log_b(" + M + ") = " + n) + ".",
        answer: String(b),
        acceptableAnswers: [String(b)],
        choices: tools.makeChoices(rng, String(b), intDistractors(b, [n, b + 1, b - 1, n + b])),
        hint: "Rewrite the logarithmic equation as a power with the unknown base.",
        steps: [
          "Rewrite the logarithm as a power: " + tex("b^{" + n + "} = " + M) + ".",
          "Find the number whose " + String(n) + "-th power is " + String(M) + ": " + tex(String(b) + "^{" + n + "} = " + M) + ".",
          "So the base is " + tex(String(b)) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }

  const b = tools.randInt(rng, 2, 3);
  const n = tools.randInt(rng, 2, 3);
  const a = tools.randInt(rng, 2, 3);
  const M = Math.pow(b, n);
  let xAns = tools.randInt(rng, 2, 6);
  while (a * xAns - M < 1) {
    xAns += 1;
  }
  const c = a * xAns - M;
  const wrongs = pickWrongNumbers(xAns, [M, xAns + 1, xAns - 1, n], 2);
  const mistakes: MistakePattern[] = [
    {
      id: "forgot-to-solve-linear",
      answer: String(wrongs[0]),
      diagnosis: "After rewriting as a power, undo the multiplication and subtraction to isolate x.",
    },
    {
      id: "kept-logarithm-value",
      answer: String(wrongs[1]),
      diagnosis: "The logarithm value is the exponent; first convert to a power, then solve for x.",
    },
  ];
  return tools.attachMentor(
    "transfer-exp-log-d1-linear",
    {
      prompt: "Solve " + tex("\\log_" + b + "(" + a + "x - " + c + ") = " + n) + " for $x$.",
      answer: String(xAns),
      acceptableAnswers: [String(xAns)],
      choices: tools.makeChoices(rng, String(xAns), intDistractors(xAns, [M, xAns + 1, xAns - 1, n])),
      hint: "Rewrite the logarithm as a power, then solve the resulting linear equation.",
      steps: [
        "Rewriting gives " + tex(a + "x - " + c + " = " + b + "^{" + n + "}") + ", so " + tex(a + "x - " + c + " = " + M) + ".",
        "Add " + String(c) + " to both sides and divide by " + String(a) + ": " + tex("x = " + xAns) + ".",
        "The solution is " + tex(String(xAns)) + ".",
      ],
      formatConstraint: "evaluated-integer",
    },
    mistakes,
  );
}

function buildLevel2(tools: CalcExpansionTools, rng: Rng): ProblemDraft {
  const variant = tools.randInt(rng, 1, 3);
  const b = tools.randInt(rng, 2, 3);
  let p = 1;
  let q = 1;
  let r = 1;
  let ans = 0;
  let exprArg = "";
  let rewriteStep = "";
  if (variant === 1) {
    p = tools.randInt(rng, 1, 4);
    q = tools.randInt(rng, 1, 3);
    r = tools.randInt(rng, 1, 3);
    ans = p + 2 * q - 3 * r;
    exprArg =
      b + "^{" + p + "} \\cdot " + String(b * b) + "^{" + q + "} / " + String(b * b * b) + "^{" + r + "}";
    rewriteStep =
      "Rewrite the factors as " +
      tex(String(b * b) + " = " + b + "^2") +
      " and " +
      tex(String(b * b * b) + " = " + b + "^3") +
      ", so the argument becomes " +
      tex(b + "^{" + p + "} \\cdot (" + b + "^2)^{" + q + "} / (" + b + "^3)^{" + r + "}") +
      ".";
  } else if (variant === 2) {
    p = tools.randInt(rng, 2, 4);
    q = tools.randInt(rng, 1, 4);
    ans = 2 * p - q;
    exprArg = String(b * b) + "^{" + p + "} / " + b + "^{" + q + "}";
    rewriteStep =
      "Rewrite " +
      tex(String(b * b) + " = " + b + "^2") +
      ", so the argument becomes " +
      tex("(" + b + "^2)^{" + p + "} / " + b + "^{" + q + "}") +
      ".";
  } else {
    p = tools.randInt(rng, 2, 4);
    q = tools.randInt(rng, 1, 3);
    ans = 2 * p + q;
    exprArg = String(b * b) + "^{" + p + "} \\cdot " + b + "^{" + q + "}";
    rewriteStep =
      "Rewrite " +
      tex(String(b * b) + " = " + b + "^2") +
      ", so the argument becomes " +
      tex("(" + b + "^2)^{" + p + "} \\cdot " + b + "^{" + q + "}") +
      ".";
  }
  const naive = variant === 1 ? p + q - r : variant === 2 ? p - q : p + q;
  const wrongs = pickWrongNumbers(ans, [naive, p * q, ans + 2, ans - 2], 2);
  const mistakes: MistakePattern[] = [
    {
      id: "forgot-rewrite-power",
      answer: String(wrongs[0]),
      diagnosis: "Rewrite each factor as a power of the common base before combining exponents.",
    },
    {
      id: "multiplied-exponents",
      answer: String(wrongs[1]),
      diagnosis: "Combining a product or quotient adds or subtracts exponents; it does not multiply them.",
    },
  ];
  return tools.attachMentor(
    "transfer-exp-log-d2",
    {
      prompt: "Evaluate " + tex("\\log_" + b + "(" + exprArg + ")") + ".",
      answer: String(ans),
      acceptableAnswers: [String(ans)],
      choices: tools.makeChoices(rng, String(ans), intDistractors(ans, [naive, p * q, ans + 1, ans - 1])),
      hint: "Rewrite every factor as a power of the common base, then combine exponents.",
      steps: [
        rewriteStep,
        "Combine exponents to get " + tex(b + "^{" + ans + "}") + ".",
        "A logarithm of a power returns the exponent, so the value is " + tex(String(ans)) + ".",
      ],
      formatConstraint: "evaluated-integer",
    },
    mistakes,
  );
}

function buildLevel3(tools: CalcExpansionTools, rng: Rng): ProblemDraft {
  const b = tools.randInt(rng, 2, 3);
  const p = tools.randInt(rng, 1, 3);
  const q = tools.randInt(rng, 1, 3);
  const r = tools.randInt(rng, 1, 3);
  const k = tools.randInt(rng, 2, 4);
  const sign = tools.pick(rng, [1, -1] as const);
  const ans = k * (p + q) + sign * r;
  const rep = tools.randInt(rng, 1, 2);
  let exprInside: string;
  let finalTerm: string;
  let steps: string[];
  if (rep === 1) {
    const A = Math.pow(b, p);
    const B = Math.pow(b, q);
    const C = Math.pow(b, r);
    exprInside = logExpr(b, String(A)) + " + " + logExpr(b, String(B));
    finalTerm = logExpr(b, String(C));
    steps = [
      "Rewrite each argument as a power of the base: " +
        tex(String(A) + " = " + b + "^" + p) +
        ", " +
        tex(String(B) + " = " + b + "^" + q) +
        ", and " +
        tex(String(C) + " = " + b + "^" + r) +
        ".",
      "Each logarithm then returns its exponent, giving " +
        tex(k + "(" + p + " + " + q + ") " + (sign === 1 ? "+ " : "- ") + r) +
        ".",
      "Simplify to obtain " + tex(String(ans)) + ".",
    ];
  } else {
    exprInside = logExpr(b, b + "^{" + p + "}") + " + " + logExpr(b, b + "^{" + q + "}");
    finalTerm = logExpr(b, b + "^{" + r + "}");
    steps = [
      "Adding logarithms adds exponents, so the inner sum becomes " + tex(String(p) + " + " + String(q)) + ".",
      "Apply the multiplier and the final term to get " +
        tex(k + "(" + p + " + " + q + ") " + (sign === 1 ? "+ " : "- ") + r) +
        ".",
      "Simplify to obtain " + tex(String(ans)) + ".",
    ];
  }
  const flawedMultiply = k * (p * q) + sign * r;
  const wrongs = pickWrongNumbers(ans, [flawedMultiply, p + q + sign * r, k * (p + q), ans + 1, ans - 1], 2);
  const mistakes: MistakePattern[] = [
    {
      id: "added-arguments",
      answer: String(wrongs[0]),
      diagnosis: "Adding logarithms adds exponents after rewriting arguments as powers; it does not multiply the exponents.",
    },
    {
      id: "misapplied-multiplier",
      answer: String(wrongs[1]),
      diagnosis: "Apply the outer multiplier to the whole inner sum and keep the final term separate.",
    },
  ];
  return tools.attachMentor(
    "transfer-exp-log-d3",
    {
      prompt:
        "A student claimed that adding logarithms adds their arguments. Find the correct value of " +
        tex(k + "(" + exprInside + ") " + (sign === 1 ? "+ " : "- ") + finalTerm) +
        ".",
      answer: String(ans),
      acceptableAnswers: [String(ans)],
      choices: tools.makeChoices(rng, String(ans), intDistractors(ans, [flawedMultiply, p + q + sign * r, k * (p + q), ans + 1])),
      hint: "Rewrite arguments as powers of the base, add exponents inside the parentheses, then handle the multiplier and the final term.",
      steps,
      formatConstraint: "evaluated-integer",
    },
    mistakes,
  );
}

export function createExpLogTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) return buildLevel1(tools, rng);
    if (level === 2) return buildLevel2(tools, rng);
    return buildLevel3(tools, rng);
  };
}
