import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function integerRange(min: number, max: number): number[] {
  const values: number[] = [];
  for (let value = min; value <= max; value++) {
    values.push(value);
  }
  return values;
}

export function createSeparableOdesTransferGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      let y0 = tools.pick(rng, integerRange(2, 9));
      const k = tools.pick(rng, integerRange(2, 5));
      let m = tools.pick(rng, integerRange(2, 6));
      while (y0 * m === y0 + m) {
        y0 = tools.pick(rng, integerRange(2, 9));
        m = tools.pick(rng, integerRange(2, 6));
      }
      const ansValue = y0 * m;
      const ans = String(ansValue);
      const distractors: string[] = [
        String(y0 + m),
        String(y0 * k * m),
        String(y0 * (m + 1)),
      ];
      const prompt =
        "Solve the separable initial value problem " +
        tex("y'=ky") +
        " with " +
        tex("k=" + String(k)) +
        " and " +
        tex("y(0)=" + String(y0)) +
        ". What is the exact value of " +
        tex("y(\\frac{\\ln(" + String(m) + ")}{" + String(k) + "})") +
        " ?";
      const hint =
        "Separate the variables in " +
        tex("y'=ky") +
        ", integrate, then use " +
        tex("y(0)=" + String(y0)) +
        " to set the constant as a factor, not a shift.";
      const steps: string[] = [
        "Separate variables as " + tex("\\frac{dy}{dx}=ky") + " and rewrite as " + tex("\\frac{dy}{y}=kdx") + ".",
        "Integrate to obtain " + tex("\\ln|y|=kx+C") + " and exponentiate to get " + tex("y=Ae^{kx}") + ".",
        "Use " + tex("y(0)=" + String(y0)) + " to get " + tex("A=" + String(y0)) + ", so " + tex("y=" + String(y0) + "e^{kx}") + ".",
        "At " + tex("x=\\frac{\\ln(" + String(m) + ")}{" + String(k) + "}") + ", the exponential factor equals " + tex(String(m)) + ", giving " + tex("y=" + String(ansValue)) + ".",
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "additive-instead-of-multiplicative",
          answer: String(y0 + m),
          diagnosis:
            "Adding the initial value to the exponential factor treats the constant as a shift instead of a multiplier, since " +
            tex("y") +
            " should scale with " +
            tex("e^{kx}") +
            ".",
        },
        {
          id: "extra-rate-multiplier",
          answer: String(y0 * k * m),
          diagnosis:
            "Multiplying again by the rate constant double counts the growth rate, since " +
            tex("k") +
            " is already built into the exponential factor.",
        },
        {
          id: "shifted-exponential-factor",
          answer: String(y0 * (m + 1)),
          diagnosis:
            "Increasing the exponential factor by one confuses the given input value with a shifted factor, rather than using the factor exactly as given in " +
            tex("e^{kx}") +
            ".",
        },
      ];
      const draft: ProblemDraft = {
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer",
      };
      return tools.attachMentor("transfer-odes-d1", draft, mistakes);
    } else if (level === 2) {
      const triples: [number, number, number][] = [
        [3, 4, 5],
        [4, 3, 5],
        [5, 12, 13],
        [12, 5, 13],
        [6, 8, 10],
        [8, 6, 10],
        [8, 15, 17],
        [9, 12, 15],
        [12, 16, 20],
      ];
      const triple = tools.pick(rng, triples);
      const x0 = triple[0];
      const b = triple[1];
      const y1 = triple[2];
      const ans = String(y1);
      const distractors: string[] = [
        String(x0 + b),
        String(x0 * x0 + b * b),
        String(Math.abs(x0 - b)),
      ];
      const prompt =
        "The curve satisfies " +
        tex("y'=\\frac{x}{y}") +
        " with " +
        tex("y(0)=" + String(b)) +
        " and " +
        tex("y>0") +
        ". Find the exact value of " +
        tex("y(" + String(x0) + ")") +
        ".";
      const hint =
        "Separate the variables, integrate to relate " +
        tex("x") +
        " and " +
        tex("y") +
        ", then apply the initial condition and take the positive square root.";
      const steps: string[] = [
        "Separate variables as " + tex("\\frac{dy}{dx}=\\frac{x}{y}") + " and rewrite as " + tex("ydy=xdx") + ".",
        "Integrate to obtain " + tex("\\frac{y^2}{2}=\\frac{x^2}{2}+C") + ", or " + tex("y^2=x^2+C") + ".",
        "Use " + tex("y(0)=" + String(b)) + " to find " + tex("C=" + String(b * b)) + ", so " + tex("y^2=x^2+" + String(b * b)) + ".",
        "At " + tex("x=" + String(x0)) + ", substitute to get " + tex("y^2=" + String(y1 * y1)) + ", and with " + tex("y>0") + " the exact value is " + tex(String(y1)) + ".",
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "sum-instead-of-hypotenuse",
          answer: String(x0 + b),
          diagnosis:
            "Adding the horizontal input and the initial value treats the integrated relation as a sum instead of a squared relation between " +
            tex("x") +
            " and " +
            tex("y") +
            ".",
        },
        {
          id: "missing-square-root",
          answer: String(x0 * x0 + b * b),
          diagnosis:
            "Forgetting the square root leaves a squared value instead of the curve height itself, after the initial condition sets the constant for " +
            tex("y") +
            ".",
        },
        {
          id: "difference-instead-of-height",
          answer: String(Math.abs(x0 - b)),
          diagnosis:
            "Subtracting the input and the initial value confuses a difference with the positive height determined by the integrated relation and the sign condition on " +
            tex("y") +
            ".",
        },
      ];
      const draft: ProblemDraft = {
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer",
      };
      return tools.attachMentor("transfer-odes-d2", draft, mistakes);
    } else {
      const y0 = tools.pick(rng, integerRange(3, 9));
      const m = tools.pick(rng, integerRange(3, 7));
      const k = tools.pick(rng, integerRange(2, 5));
      const ansValue = y0 * m;
      const ans = String(ansValue);
      const distractors: string[] = [
        String(m + y0 - 1),
        String(y0 + m),
        String(y0 * k * m),
      ];
      const prompt =
        "A student solved " +
        tex("y'=ky") +
        " with " +
        tex("k=" + String(k)) +
        " and " +
        tex("y(0)=" + String(y0)) +
        " by writing " +
        tex("y=e^{kx}+(" + String(y0) + "-1)") +
        " instead of the multiplicative form. At the input where " +
        tex("e^{kx}=" + String(m)) +
        ", what is the true exact value of " +
        tex("y") +
        " ?";
      const hint =
        "Check the student's formula at " +
        tex("x=0") +
        ", then integrate " +
        tex("y'=ky") +
        " and apply " +
        tex("y(0)=" + String(y0)) +
        " as a multiplier.";
      const steps: string[] = [
        "Separate variables and integrate " + tex("y'=ky") + " to obtain " + tex("y=Ae^{kx}") + ".",
        "Apply " + tex("y(0)=" + String(y0)) + " to get " + tex("A=" + String(y0)) + ", so the correct solution is " + tex("y=" + String(y0) + "e^{kx}") + ", not an additive shift.",
        "At the given input, the exponential factor equals " + tex(String(m)) + ", while the student's additive constant would give " + tex(String(m + y0 - 1)) + ".",
        "Multiply instead of adding, giving " + tex("y=" + String(y0) + "\\times" + String(m)) + " = " + tex(String(ansValue)) + ".",
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "student-additive-constant",
          answer: String(m + y0 - 1),
          diagnosis:
            "The additive constant shifts the exponential curve instead of scaling it, so the formula fails to match the initial height when the input is zero for " +
            tex("y") +
            ".",
        },
        {
          id: "sum-instead-of-product",
          answer: String(y0 + m),
          diagnosis:
            "Adding the initial value and the exponential factor treats growth as a sum instead of a product, even though the initial value should scale the whole exponential term in " +
            tex("y") +
            ".",
        },
        {
          id: "repeated-rate-multiplier",
          answer: String(y0 * k * m),
          diagnosis:
            "Multiplying again by the rate constant double counts the growth rate, since that rate is already built into the exponential factor " +
            tex("e^{kx}") +
            ".",
        },
      ];
      const draft: ProblemDraft = {
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint,
        steps,
        formatConstraint: "evaluated-integer",
      };
      return tools.attachMentor("transfer-odes-d3", draft, mistakes);
    }
  };
}
