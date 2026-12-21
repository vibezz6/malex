import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

interface MistakeInput {
  id: string;
  answer: number;
  diagnosis: string;
}

function tex(latex: string): string {
  return "$" + latex.trim() + "$";
}

function signedTerm(coeff: number, variable: string): string {
  if (coeff === 0) {
    return "";
  }
  const sign = coeff > 0 ? "+" : "-";
  const abs = Math.abs(coeff);
  if (variable === "") {
    return sign + " " + String(abs);
  }
  if (abs === 1) {
    return sign + " " + variable;
  }
  return sign + " " + String(abs) + variable;
}

function factorStr(root: number): string {
  if (root > 0) {
    return "(x - " + String(root) + ")";
  }
  if (root < 0) {
    return "(x + " + String(-root) + ")";
  }
  return "x";
}

function intDistractors(value: number, candidates: readonly number[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const candidate of candidates) {
    if (!Number.isFinite(candidate) || !Number.isInteger(candidate)) {
      continue;
    }
    if (candidate === value) {
      continue;
    }
    const text = String(candidate);
    if (!seen.has(text)) {
      seen.add(text);
      result.push(text);
    }
  }
  return result;
}

function makeMistakes(inputs: readonly MistakeInput[], correct: number): MistakePattern[] {
  const seen = new Set<number>();
  const result: MistakePattern[] = [];
  for (const input of inputs) {
    if (!Number.isFinite(input.answer) || !Number.isInteger(input.answer)) {
      continue;
    }
    if (input.answer === correct || seen.has(input.answer)) {
      continue;
    }
    seen.add(input.answer);
    result.push({ id: input.id, answer: String(input.answer), diagnosis: input.diagnosis });
  }
  return result;
}

export function createFactoringQuadraticsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {

  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const pool = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
      const r1 = tools.pick(rng, pool);
      const r2Options = pool.filter((v) => v !== r1 && v !== -r1);
      const r2 = tools.pick(rng, r2Options);
      const b = -(r1 + r2);
      const k = r1 * r2;
      const ans = String(k);
      const signFlipK = -r1 * (-b + r1);
      const mistakes = makeMistakes(
        [
          {
            id: "sign-flipped-given-root",
            answer: signFlipK,
            diagnosis: "Flipping the sign of the given root before using Vieta relations gives the wrong partner root.",
          },
          {
            id: "negated-product",
            answer: -k,
            diagnosis: "Negating the product of the two roots instead of keeping the Vieta product rule.",
          },
          {
            id: "sum-instead-of-product",
            answer: r1 + r2,
            diagnosis: "Adding the roots instead of multiplying them to find the constant term.",
          },
        ],
        k,
      );
      return tools.attachMentor(
        "transfer-factoring-quadratics-d1",
        {
          prompt:
            "If " +
            tex(factorStr(r1)) +
            " is a factor of " +
            tex("x^2" + signedTerm(b, "x") + " + k") +
            ", find " +
            tex("k") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(k, [signFlipK, -k, r1 + r2, r1 * r1, b, -b])),
          hint: "Use the factor to get one root, use Vieta relations for the sum of the roots to get the other root, then multiply the roots.",
          steps: [
            "The given factor shows that one root is " + tex(String(r1)) + ".",
            "The roots sum to " + tex(String(-b)) + ", so the other root is " + tex(String(r2)) + ".",
            "The constant term is the product of the roots, so " + tex("k = (" + r1 + ")(" + r2 + ") = " + k) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const variant = tools.pick(rng, ["square", "sum"] as const);
      if (variant === "square") {
        const p = tools.pick(rng, [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6] as const);
        const pool = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
        const r1Options = pool.filter((v) => {
          const other = -2 * p - v;
          return v !== -p && other !== v && other !== 0 && other >= -6 && other <= 6 && pool.includes(other);
        });
        const r1 = tools.pick(rng, r1Options.length > 0 ? r1Options : pool);
        const r2 = -2 * p - r1;
        const q = r1 * r2;
        const ansNum = p * p;
        const ans = String(ansNum);
        const mistakes = makeMistakes(
          [
            {
              id: "forgot-to-square-shift",
              answer: p,
              diagnosis: "Forgetting to square the half of the middle coefficient when completing the square.",
            },
            {
              id: "doubled-shift",
              answer: 2 * p,
              diagnosis: "Using twice the shift instead of squaring the shift for the constant term.",
            },
            {
              id: "kept-original-constant",
              answer: q,
              diagnosis: "Keeping the original constant term instead of finding the new constant term for a perfect square.",
            },
            {
              id: "negated-square",
              answer: -ansNum,
              diagnosis: "Negating the squared shift when the perfect square constant term must be positive.",
            },
          ],
          ansNum,
        );
        return tools.attachMentor(
          "transfer-factoring-quadratics-d2",
          {
            prompt:
              "The equation " +
              tex("x^2" + signedTerm(2 * p, "x") + signedTerm(q, "")) +
              " = 0 has integer roots " +
              tex(String(r1)) +
              " and " +
              tex(String(r2)) +
              ". Find the value of " +
              tex("c") +
              " that makes " +
              tex("x^2" + signedTerm(2 * p, "x") + " + c") +
              " a perfect square trinomial.",
            answer: ans,
            acceptableAnswers: [ans],
            choices: tools.makeChoices(rng, ans, intDistractors(ansNum, [p, 2 * p, q, -ansNum, -p, p + 1])),
            hint: "Halve the middle coefficient to find the shift, then square that shift for the constant term of a perfect square.",
            steps: [
              "The roots sum to " + tex(String(r1 + r2)) + ", which matches the negative of the middle coefficient.",
              "Halve the middle coefficient " + tex(String(2 * p)) + " to get " + tex(String(p)) + ".",
              "Squaring that half gives the constant term for a perfect square, so " + tex("c = (" + p + ")(" + p + ") = " + ansNum) + ".",
            ],
            formatConstraint: "evaluated-integer",
          },
          mistakes,
        );
      }

      const pool = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
      const r1 = tools.pick(rng, pool);
      const r2Options = pool.filter((v) => v !== r1 && v !== -r1);
      const r2 = tools.pick(rng, r2Options);
      const b = -(r1 + r2);
      const c = r1 * r2;
      const ansNum = b + c;
      const ans = String(ansNum);
      const mistakes = makeMistakes(
        [
          {
            id: "middle-coefficient-only",
            answer: b,
            diagnosis: "Reporting only the middle coefficient instead of adding both coefficients.",
          },
          {
            id: "constant-term-only",
            answer: c,
            diagnosis: "Reporting only the constant term instead of adding both coefficients.",
          },
          {
            id: "flipped-middle-sign",
            answer: -b + c,
            diagnosis: "Flipping the sign of the middle coefficient when expanding the product.",
          },
          {
            id: "difference-instead-of-sum",
            answer: b - c,
            diagnosis: "Subtracting the coefficients instead of adding them as requested.",
          },
        ],
        ansNum,
      );
      return tools.attachMentor(
        "transfer-factoring-quadratics-d2",
        {
          prompt:
            "The product " +
            tex(factorStr(r1) + factorStr(r2)) +
            " expands to a quadratic of the form " +
            tex("x^2 + bx + c") +
            ". Find the value of " +
            tex("b + c") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, intDistractors(ansNum, [b, c, -b + c, b - c, -(b + c), r1 + r2])),
          hint: "Expand using Vieta relations: the middle coefficient comes from the sum of the roots and the constant term from their product.",
          steps: [
            "The roots are " +
              tex(String(r1)) +
              " and " +
              tex(String(r2)) +
              ", so the middle coefficient is " +
              tex("b = -(" + r1 + " + " + r2 + ") = " + b) +
              ".",
            "The constant term is the product of the roots, so " + tex("c = (" + r1 + ")(" + r2 + ") = " + c) + ".",
            "Adding the coefficients gives " + tex("b + c = " + b + " + " + c + " = " + ansNum) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const pool = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
    const r1 = tools.pick(rng, pool);
    const r2Options = pool.filter((v) => v !== r1 && v !== -r1);
    const r2 = tools.pick(rng, r2Options);
    const b = -(r1 + r2);
    const c = r1 * r2;
    const ansNum = r1 * r1 + r2 * r2;
    const ans = String(ansNum);
    const mistakes = makeMistakes(
      [
        {
          id: "square-of-sum",
          answer: (r1 + r2) * (r1 + r2),
          diagnosis: "Squaring the sum of the roots instead of adding the squares of the individual roots.",
        },
        {
          id: "forgot-cross-term",
          answer: b * b,
          diagnosis: "Using only the square of the middle coefficient and forgetting to subtract twice the constant term.",
        },
        {
          id: "product-instead-of-squares",
          answer: c,
          diagnosis: "Reporting the product of the roots instead of the sum of their squares.",
        },
        {
          id: "sum-of-roots",
          answer: r1 + r2,
          diagnosis: "Adding the roots instead of squaring each root and then adding.",
        },
      ],
      ansNum,
    );
    return tools.attachMentor(
      "transfer-factoring-quadratics-d3",
      {
        prompt:
          "The quadratic " +
          tex("x^2" + signedTerm(b, "x") + signedTerm(c, "")) +
          " factors as " +
          tex(factorStr(r1) + factorStr(r2)) +
          ". Find the value of " +
          tex("r_1^2 + r_2^2") +
          ", where " +
          tex("r_1") +
          " and " +
          tex("r_2") +
          " are its roots.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, intDistractors(ansNum, [(r1 + r2) * (r1 + r2), b * b, c, r1 + r2, r1 * r1, r2 * r2])),
        hint: "Square each root separately and add the results, or use Vieta relations with the square of the sum.",
        steps: [
          "The roots are " + tex(String(r1)) + " and " + tex(String(r2)) + ".",
          "Squaring each root gives " + tex(r1 + "^2 = " + r1 * r1) + " and " + tex(r2 + "^2 = " + r2 * r2) + ".",
          "Adding the squares gives " + tex("r_1^2 + r_2^2 = " + r1 * r1 + " + " + r2 * r2 + " = " + ansNum) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
