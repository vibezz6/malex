import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function signedTerm(coefficient: number): string {
  return coefficient >= 0 ? "+" + String(coefficient) : String(coefficient);
}

function allDistinct(values: readonly number[]): boolean {
  return new Set(values).size === values.length;
}

export function createBridgeAlgebraToProductQuotientGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "bridge-alg-pq-d1";
      let a = 2;
      let b = 1;
      let c = 2;
      let d = 1;
      let x0 = 1;
      let attempts = 0;
      while (attempts < 60) {
        a = tools.pick(rng, [2, 3, 4] as const);
        b = tools.pick(rng, [1, 2, 3, 4] as const);
        c = tools.pick(rng, [2, 3, 4] as const);
        d = tools.pick(rng, [1, 2, 3, 4] as const);
        x0 = tools.pick(rng, [-2, -1, 1, 2] as const);
        const candidateAnswer = 2 * a * c * x0 + a * d + b * c;
        const candidateDistractors = [a * c, a * d + b * c, a * c * x0 + a * d + b * c];
        if (
          candidateDistractors.every((value) => value !== candidateAnswer) &&
          allDistinct(candidateDistractors)
        ) {
          break;
        }
        attempts += 1;
      }
      const answerValue = 2 * a * c * x0 + a * d + b * c;
      const answer = String(answerValue);
      const distractorValues = [a * c, a * d + b * c, a * c * x0 + a * d + b * c];
      const draft: ProblemDraft = {
        prompt:
          "Find " +
          tex("f'(x_0)") +
          " for " +
          tex("f(x)=(" + String(a) + "x+" + String(b) + ")(" + String(c) + "x+" + String(d) + ")") +
          " at " +
          tex("x_0=" + String(x0)) +
          ". Use the product rule, or expand first and differentiate, then evaluate exactly.",
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(rng, answer, distractorValues.map((value) => String(value))),
        hint:
          "Apply " +
          tex("f'(x)=" + String(c) + "(" + String(a) + "x+" + String(b) + ")+" + String(a) + "(" + String(c) + "x+" + String(d) + ")") +
          " and simplify, then substitute " +
          tex("x_0=" + String(x0)) +
          ".",
        steps: [
          "Write the product rule for " +
            tex("f(x)=(" + String(a) + "x+" + String(b) + ")(" + String(c) + "x+" + String(d) + ")") +
            " as " +
            tex("f'(x)=" + String(c) + "(" + String(a) + "x+" + String(b) + ")+" + String(a) + "(" + String(c) + "x+" + String(d) + ")") +
            ".",
          "Expand and simplify to " +
            tex("f'(x)=" + String(2 * a * c) + "x+" + String(a * d + b * c)) +
            ".",
          "Evaluate at " +
            tex("x_0=" + String(x0)) +
            " to get " +
            tex("f'(" + String(x0) + ")=" + String(answerValue)) +
            ".",
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "multiply-derivatives",
          answer: String(a * c),
          diagnosis: "Multiplying the two separate derivatives gives only one term and misses the contributions from each factor.",
        },
        {
          id: "omit-x-term",
          answer: String(a * d + b * c),
          diagnosis: "Keeping only the constant part of the expanded derivative misses the term that grows with the input value.",
        },
        {
          id: "count-cross-terms-once",
          answer: String(a * c * x0 + a * d + b * c),
          diagnosis: "Counting the cross terms only once understates how often the leading coefficients combine after expansion.",
        },
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "bridge-alg-pq-d2";
      let a = 2;
      let b = 1;
      let c = 1;
      let attempts = 0;
      while (attempts < 60) {
        a = tools.pick(rng, [2, 3, 4] as const);
        b = tools.pick(rng, [1, 2, 3, 4] as const);
        c = tools.pick(rng, [1, 2, 3] as const);
        const candidateAnswer = a * c - b;
        const candidateDistractors = [b - a * c, a, a * c + b];
        if (
          candidateAnswer !== 0 &&
          candidateDistractors.every((value) => value !== candidateAnswer) &&
          allDistinct(candidateDistractors)
        ) {
          break;
        }
        attempts += 1;
      }
      const x0 = 1 - c;
      const answerValue = a * c - b;
      const answer = String(answerValue);
      const distractorValues = [b - a * c, a, a * c + b];
      const draft: ProblemDraft = {
        prompt:
          "Find " +
          tex("f'(x_0)") +
          " for " +
          tex("f(x)=\\frac{" + String(a) + "x+" + String(b) + "}{x+" + String(c) + "}") +
          " at " +
          tex("x_0=" + String(x0)) +
          ". Use the quotient rule and evaluate exactly.",
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(rng, answer, distractorValues.map((value) => String(value))),
        hint:
          "Use " +
          tex("f'(x)=\\frac{" + String(a) + "(x+" + String(c) + ")-(" + String(a) + "x+" + String(b) + ")}{(x+" + String(c) + ")^2}") +
          " and simplify the numerator before evaluating at " +
          tex("x_0=" + String(x0)) +
          ".",
        steps: [
          "Apply the quotient rule to get " +
            tex("f'(x)=\\frac{" + String(a) + "(x+" + String(c) + ")-(" + String(a) + "x+" + String(b) + ")}{(x+" + String(c) + ")^2}") +
            ".",
          "Simplify the numerator to " +
            tex("f'(x)=\\frac{" + String(answerValue) + "}{(x+" + String(c) + ")^2}") +
            ".",
          "At " +
            tex("x_0=" + String(x0)) +
            ", the denominator becomes " +
            tex("(x_0+" + String(c) + ")^2=1") +
            " and " +
            tex("f'(" + String(x0) + ")=" + String(answerValue)) +
            ".",
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "reverse-subtraction",
          answer: String(b - a * c),
          diagnosis: "Subtracting the numerator terms in the wrong order reverses the sign of the simplified quotient derivative.",
        },
        {
          id: "top-derivative-over-bottom-derivative",
          answer: String(a),
          diagnosis: "Dividing the derivative of the top by the derivative of the bottom ignores the cross term required by the quotient rule.",
        },
        {
          id: "add-constant-instead-of-subtracting",
          answer: String(a * c + b),
          diagnosis: "Adding the constant term instead of subtracting it changes the sign of the contribution from the numerator constant.",
        },
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const patternId = "bridge-alg-pq-d3";
      let a = 2;
      let b = 1;
      let r = 1;
      let x0 = -1;
      let attempts = 0;
      while (attempts < 80) {
        a = tools.pick(rng, [2, 3] as const);
        b = tools.pick(rng, [1, 2, 3, 4] as const);
        r = tools.pick(rng, [1, 2, 3] as const);
        x0 = tools.pick(rng, [-2, -1, 1, 2] as const);
        const coefficient = b - a * r;
        const candidateAnswer = 2 * a * x0 + b;
        const numeratorDerivative = 3 * a * x0 * x0 + 2 * coefficient * x0 - b * r;
        const candidateDistractors = [numeratorDerivative, 2 * a * x0, a];
        if (
          x0 !== r &&
          coefficient !== 0 &&
          candidateDistractors.every((value) => value !== candidateAnswer) &&
          allDistinct(candidateDistractors)
        ) {
          break;
        }
        attempts += 1;
      }
      const coefficient = b - a * r;
      const answerValue = 2 * a * x0 + b;
      const numeratorDerivative = 3 * a * x0 * x0 + 2 * coefficient * x0 - b * r;
      const answer = String(answerValue);
      const distractorValues = [numeratorDerivative, 2 * a * x0, a];
      const draft: ProblemDraft = {
        prompt:
          "Simplify first, then find " +
          tex("f'(x_0)") +
          " for " +
          tex("f(x)=\\frac{" + String(a) + "x^3" + signedTerm(coefficient) + "x^2-" + String(b * r) + "x}{x-" + String(r) + "}") +
          " at " +
          tex("x_0=" + String(x0)) +
          ", where " +
          tex("x\\neq" + String(r)) +
          ".",
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(rng, answer, distractorValues.map((value) => String(value))),
        hint:
          "Factor the numerator, cancel the common factor " +
          tex("x-" + String(r)) +
          ", and differentiate the remaining polynomial before evaluating.",
        steps: [
          "Factor the numerator as " +
            tex("x(x-" + String(r) + ")(" + String(a) + "x+" + String(b) + ")") +
            " so " +
            tex("f(x)=\\frac{x(x-" + String(r) + ")(" + String(a) + "x+" + String(b) + ")}{x-" + String(r) + "}") +
            ".",
          "Cancel " +
            tex("x-" + String(r)) +
            " for " +
            tex("x\\neq" + String(r)) +
            " to obtain " +
            tex("f(x)=" + String(a) + "x^2+" + String(b) + "x") +
            ".",
          "Differentiate to get " +
            tex("f'(x)=" + String(2 * a) + "x+" + String(b)) +
            " and evaluate at " +
            tex("x_0=" + String(x0)) +
            " to get " +
            tex("f'(" + String(x0) + ")=" + String(answerValue)) +
            ".",
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "differentiate-unsimplified-quotient",
          answer: String(numeratorDerivative),
          diagnosis: "Differentiating the unsimplified quotient without cancelling the common factor gives a different value at the evaluation point.",
        },
        {
          id: "omit-constant-term",
          answer: String(2 * a * x0),
          diagnosis: "Dropping the constant term from the simplified derivative misses the contribution of the linear term after simplification.",
        },
        {
          id: "use-leading-coefficient-only",
          answer: String(a),
          diagnosis: "Using only the leading coefficient ignores both the factor of two from differentiating the squared term and the linear contribution.",
        },
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
