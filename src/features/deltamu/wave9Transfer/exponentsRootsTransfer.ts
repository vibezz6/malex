import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function ipow(base: number, exponent: number): number {
  let result = 1;
  for (let i = 0; i < exponent; i += 1) {
    result *= base;
  }
  return result;
}

function intDistractors(answer: number, candidates: readonly number[]): string[] {
  const seen = new Set<number>([answer]);
  const result: string[] = [];
  for (const candidate of [...candidates, answer + 1, answer - 1, answer + 2, answer - 2, answer + 3, answer + 4]) {
    if (candidate <= 0 || seen.has(candidate)) continue;
    seen.add(candidate);
    result.push(String(candidate));
    if (result.length >= 6) break;
  }
  return result;
}

export function createExponentsRootsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      let a = 4;
      let k = 7;
      let r = 4;
      for (let attempt = 0; attempt < 25; attempt += 1) {
        const candidateA = tools.randInt(rng, 2, 5);
        const candidateR = tools.randInt(rng, 3, 9);
        const candidateK = tools.randInt(rng, 3, 12);
        const candidateB = candidateA * candidateK - candidateR * candidateR;
        if (candidateB > 0 && candidateR !== candidateK && 2 * candidateR !== candidateK) {
          a = candidateA;
          k = candidateK;
          r = candidateR;
          break;
        }
      }
      const b = a * k - r * r;
      const radicand = a + "k - " + b;
      const ans = String(k);
      const mistakes: MistakePattern[] = [
        {
          id: "returned-root-directly",
          answer: String(r),
          diagnosis: "Returning the right-hand value skips squaring both sides and isolating the variable.",
        },
        {
          id: "doubled-instead-of-squaring",
          answer: String(2 * r),
          diagnosis: "Doubling the right-hand side instead of squaring both sides fails to invert the square root.",
        },
      ];
      return tools.attachMentor(
        "transfer-exponents-roots-d1",
        {
          prompt:
            "Find the exact positive integer " +
            tex("k") +
            " so that " +
            tex("\\sqrt{" + radicand + "} = " + r) +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(k, [r, 2 * r, k + 1, k + 2])),
          hint: "Square both sides first to remove the square root, then isolate " + tex("k") + ".",
          steps: [
            "Square both sides to get " + tex(radicand + " = " + r * r) + ".",
            "Add " + tex(String(b)) + " to both sides to get " + tex(a + "k = " + (r * r + b)) + ".",
            "Divide by " + tex(String(a)) + " to obtain " + tex("k = " + k) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const variant = tools.pick(rng, [1, 2, 3] as const);
      if (variant === 1) {
        const b = tools.randInt(rng, 2, 4);
        const n = tools.randInt(rng, 2, 3);
        const m = tools.randInt(rng, 2, 4);
        const p = tools.randInt(rng, 2, 3);
        const first = ipow(b, n);
        const second = ipow(m, p);
        const ansNum = first + second;
        const ans = String(ansNum);
        const expr = "\\sqrt{" + b + "^{" + 2 * n + "}} + (\\sqrt{" + m + "^2})^{" + p + "}";
        const mistakes: MistakePattern[] = [
          {
            id: "halved-base-instead-of-exponent",
            answer: String(b + second),
            diagnosis: "Taking the square root of an even power halves the exponent, not the entire power down to the base.",
          },
          {
            id: "dropped-outer-power",
            answer: String(first + m),
            diagnosis: "Keep the outer exponent after simplifying the square root of the squared base.",
          },
        ];
        return tools.attachMentor(
          "transfer-exponents-roots-d2",
          {
            prompt: "Evaluate " + tex(expr) + ".",
            answer: ans,
            acceptableAnswers: [ans],
            choices: tools.makeChoices(rng, ans, intDistractors(ansNum, [b + second, first + m, ansNum + 2])),
            hint: "Halve the exponent inside the first square root, simplify the second root, then add.",
            steps: [
              "Halve the exponent inside the root: " + tex("\\sqrt{" + b + "^{" + 2 * n + "}} = " + b + "^{" + n + "} = " + first) + ".",
              "Simplify the second term: " + tex("(\\sqrt{" + m + "^2})^{" + p + "} = " + m + "^{" + p + "} = " + second) + ".",
              "Add the two values to obtain " + tex(first + " + " + second + " = " + ansNum) + ".",
            ],
            formatConstraint: "evaluated-integer",
          },
          mistakes,
        );
      }
      if (variant === 2) {
        const a = tools.randInt(rng, 3, 6);
        const b = tools.randInt(rng, 3, 6);
        const c = tools.randInt(rng, 2, 5);
        const ansNum = a * b - c;
        const ans = String(ansNum);
        const expr = "\\sqrt{" + a + "^2 \\cdot " + b + "^2} - " + c;
        const mistakes: MistakePattern[] = [
          {
            id: "added-bases-instead-of-multiplying",
            answer: String(a + b - c),
            diagnosis: "The square root of a product of squares equals the product of the bases, not their sum.",
          },
          {
            id: "forgot-final-subtraction",
            answer: String(a * b),
            diagnosis: "Remember to subtract the trailing constant after simplifying the square root.",
          },
        ];
        return tools.attachMentor(
          "transfer-exponents-roots-d2",
          {
            prompt: "Evaluate " + tex(expr) + ".",
            answer: ans,
            acceptableAnswers: [ans],
            choices: tools.makeChoices(rng, ans, intDistractors(ansNum, [a + b - c, a * b, ansNum + 2])),
            hint: "Simplify the square root of the product first, then subtract " + tex(String(c)) + ".",
            steps: [
              "Reduce the square root: " + tex("\\sqrt{" + a + "^2 \\cdot " + b + "^2} = " + a + " \\cdot " + b + " = " + a * b) + ".",
              "Subtract " + tex(String(c)) + " to get " + tex(a * b + " - " + c + " = " + ansNum) + ".",
            ],
            formatConstraint: "evaluated-integer",
          },
          mistakes,
        );
      }
      const t = tools.randInt(rng, 3, 6);
      const s = tools.randInt(rng, 2, 5);
      const ansNum = t * s;
      const ans = String(ansNum);
      const expr = "\\sqrt[3]{" + t + "^{3}} \\cdot " + s;
      const mistakes: MistakePattern[] = [
        {
          id: "kept-cubed-radicand",
          answer: String(ipow(t, 3) * s),
          diagnosis: "A cube root undoes cubing, so replace the radical with the base before multiplying.",
        },
        {
          id: "added-instead-of-multiplying",
          answer: String(t + s),
          diagnosis: "Multiply the simplified root by the outside factor instead of adding them.",
        },
      ];
      return tools.attachMentor(
        "transfer-exponents-roots-d2",
        {
          prompt: "Evaluate " + tex(expr) + ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(ansNum, [ipow(t, 3) * s, t + s, ansNum + 2])),
          hint: "Undo the cube inside the cube root first, then multiply by the outside factor.",
          steps: [
            "Reduce the cube root: " + tex("\\sqrt[3]{" + t + "^{3}} = " + t) + ".",
            "Multiply by " + tex(String(s)) + " to get " + tex(t + " \\cdot " + s + " = " + ansNum) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const baseTriple = tools.pick(
      rng,
      [
        [3, 4, 5],
        [5, 12, 13],
        [8, 15, 17],
        [7, 24, 25],
      ] as const,
    );
    const scale = tools.randInt(rng, 1, 2);
    const a = baseTriple[0] * scale;
    const b = baseTriple[1] * scale;
    const c = baseTriple[2] * scale;
    const wrongSum = a + b;
    const wrongSquares = a * a + b * b;
    const ans = String(c);
    const mistakes: MistakePattern[] = [
      {
        id: "distributed-root-over-sum",
        answer: String(wrongSum),
        diagnosis: "A square root does not distribute over addition; combine the squares inside the radical first.",
      },
      {
        id: "forgot-square-root",
        answer: String(wrongSquares),
        diagnosis: "After adding the squares inside the radical, take the positive square root.",
      },
    ];
    return tools.attachMentor(
      "transfer-exponents-roots-d3",
      {
        prompt:
          "A student claimed " +
          tex("\\sqrt{" + a + "^2 + " + b + "^2} = " + wrongSum) +
          ". Find the true exact value of " +
          tex("\\sqrt{" + a + "^2 + " + b + "^2}") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, intDistractors(c, [wrongSum, wrongSquares, c + 1, c + 2])),
        hint: "Add the squares inside the radical first before taking the square root.",
        steps: [
          "Compute the squares inside the radical: " + tex(a + "^2 + " + b + "^2 = " + a * a + " + " + b * b + " = " + wrongSquares) + ".",
          "Take the positive square root: " + tex("\\sqrt{" + wrongSquares + "} = " + c) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
