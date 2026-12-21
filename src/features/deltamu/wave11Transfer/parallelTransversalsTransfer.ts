import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function randBetween(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function exprTeX(coefficient: number, constant: number): string {
  if (constant > 0) {
    return `${coefficient}x+${constant}`;
  }
  if (constant < 0) {
    return `${coefficient}x-${Math.abs(constant)}`;
  }
  return `${coefficient}x`;
}

function degreeExpr(coefficient: number, constant: number): string {
  return tex(`(${exprTeX(coefficient, constant)})^\\circ`);
}

function distinctWrongNumbers(answer: number, preferred: number[]): number[] {
  const result: number[] = [];
  for (const candidate of preferred) {
    if (candidate !== answer && candidate > 0 && !result.includes(candidate)) {
      result.push(candidate);
    }
  }
  let step = 1;
  while (result.length < 3) {
    const up = answer + step;
    if (up !== answer && !result.includes(up)) {
      result.push(up);
    }
    if (result.length < 3) {
      const down = answer - step;
      if (down > 0 && down !== answer && !result.includes(down)) {
        result.push(down);
      }
    }
    step += 1;
  }
  return result.slice(0, 3);
}

export function createParallelTransversalsTransferGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "transfer-parallel-trans-d1";
      let a = 5;
      let c = 4;
      let x = 18;
      let b = 10;
      let d = 8;
      for (let attempt = 0; attempt < 240; attempt += 1) {
        const candA = randBetween(rng, 2, 5);
        const candC = randBetween(rng, 2, 5);
        const candX = randBetween(rng, 8, 28);
        const candB = randBetween(rng, 5, 25);
        const candD = 180 - (candA + candC) * candX - candB;
        const firstAngle = candA * candX + candB;
        const secondAngle = candC * candX + candD;
        if (
          firstAngle > 20 &&
          firstAngle < 160 &&
          secondAngle > 20 &&
          secondAngle < 160 &&
          candD >= 0 &&
          candD <= 40
        ) {
          a = candA;
          c = candC;
          x = candX;
          b = candB;
          d = candD;
          break;
        }
      }
      const ans = String(x);
      const wrong = distinctWrongNumbers(x, [x + 4, x - 3, x + 6, x + 2]);
      const choices = tools.makeChoices(rng, ans, wrong.map((value) => String(value)));
      const prompt = `Two parallel lines are cut by a transversal, forming same-side interior angles ${degreeExpr(a, b)} and ${degreeExpr(c, d)}. Find ${tex("x")}.`;
      const hint = `Same-side interior angles between parallel lines are supplementary, so their measures add to ${tex("180")}. Combine like terms, then solve for ${tex("x")}.`;
      const steps = [
        `The same-side interior angles are supplementary, so ${tex(`(${exprTeX(a, b)})+(${exprTeX(c, d)})=180`)}.`,
        `Combine like terms to get ${tex(`${a + c}x+${b + d}=180`)}.`,
        `Subtract ${tex(String(b + d))} and divide by ${tex(String(a + c))} to get ${tex(`x=${x}`)}.`,
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "transfer-parallel-trans-d1-equal",
          answer: String(wrong[0]),
          diagnosis: `These angles are supplementary, not congruent, so their measures add to one hundred eighty degrees rather than matching each other. Setting them equal gives a wrong value for ${tex("x")}.`,
        },
        {
          id: "transfer-parallel-trans-d1-drop-constant",
          answer: String(wrong[1]),
          diagnosis: `The constant terms must be moved before dividing by the combined coefficient. Forgetting a constant term shifts the solution for ${tex("x")}.`,
        },
        {
          id: "transfer-parallel-trans-d1-divide-early",
          answer: String(wrong[2]),
          diagnosis: `After combining like terms, both the constant and the coefficient must be handled before isolating ${tex("x")}. Dividing too early leaves a shifted value.`,
        },
      ];
      const draft = {
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint,
        steps,
        formatConstraint: "evaluated-integer" as const,
        patternId,
        mistakePatterns: [],
        difficulty: level,
      };
      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "transfer-parallel-trans-d2";
      let a = 4;
      let c = 2;
      let x = 15;
      let b = 10;
      let d = 40;
      for (let attempt = 0; attempt < 240; attempt += 1) {
        const candA = randBetween(rng, 3, 5);
        const candC = randBetween(rng, 2, 4);
        const candX = randBetween(rng, 8, 25);
        const candB = randBetween(rng, 5, 20);
        const candD = candB + (candA - candC) * candX;
        const angle = candA * candX + candB;
        if (
          candA > candC &&
          angle > 30 &&
          angle < 140 &&
          candD >= 5 &&
          candD <= 45
        ) {
          a = candA;
          c = candC;
          x = candX;
          b = candB;
          d = candD;
          break;
        }
      }
      const ans = String(x);
      const wrong = distinctWrongNumbers(x, [x + 5, x - 4, x + 2, x + 7]);
      const choices = tools.makeChoices(rng, ans, wrong.map((value) => String(value)));
      const prompt = `Two parallel lines are cut by a transversal, forming alternate interior angles ${degreeExpr(a, b)} and ${degreeExpr(c, d)}. Find ${tex("x")}.`;
      const hint = `Alternate interior angles formed by parallel lines are congruent, so set the two expressions equal and solve for ${tex("x")}.`;
      const steps = [
        `The alternate interior angles are congruent, so ${tex(`(${exprTeX(a, b)})=(${exprTeX(c, d)})`)}.`,
        `Move the ${tex("x")} terms to one side and the constants to the other to get ${tex(`${a - c}x=${d - b}`)}.`,
        `Divide by ${tex(String(a - c))} to get ${tex(`x=${x}`)}.`,
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "transfer-parallel-trans-d2-supplementary",
          answer: String(wrong[0]),
          diagnosis: `Alternate interior angles are congruent, not supplementary. Adding them to one hundred eighty degrees gives a wrong value for ${tex("x")}.`,
        },
        {
          id: "transfer-parallel-trans-d2-drop-constant",
          answer: String(wrong[1]),
          diagnosis: `The constant terms must be moved before dividing by the coefficient of ${tex("x")}. Forgetting a constant term shifts the solution.`,
        },
        {
          id: "transfer-parallel-trans-d2-wrong-sign",
          answer: String(wrong[2]),
          diagnosis: `Subtracting the constants in the wrong order reverses the sign of the right side. Keep the larger constant on the correct side before dividing.`,
        },
      ];
      const draft = {
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint,
        steps,
        formatConstraint: "evaluated-integer" as const,
        patternId,
        mistakePatterns: [],
        difficulty: level,
      };
      return tools.attachMentor(patternId, draft, mistakes);
    }

    const patternId = "transfer-parallel-trans-d3";
    let a = 3;
    let c = 5;
    let x = 10;
    let b = 40;
    let d = 20;
    for (let attempt = 0; attempt < 240; attempt += 1) {
      const candA = randBetween(rng, 2, 4);
      const candC = randBetween(rng, 5, 6);
      const candX = randBetween(rng, 8, 15);
      const candB = randBetween(rng, 30, 50);
      const candD = candB + (candA - candC) * candX;
      const angle = candA * candX + candB;
      if (
        candA < candC &&
        angle > 30 &&
        angle < 140 &&
        candD >= 5 &&
        candD <= 45
      ) {
        a = candA;
        c = candC;
        x = candX;
        b = candB;
        d = candD;
        break;
      }
    }
    const ans = String(x);
    const wrong = distinctWrongNumbers(x, [x + 6, x - 5, x + 3, x + 8]);
    const choices = tools.makeChoices(rng, ans, wrong.map((value) => String(value)));
    const prompt = `Two parallel lines are cut by a transversal, forming corresponding angles ${degreeExpr(a, b)} and ${degreeExpr(c, d)}. Find ${tex("x")}.`;
    const hint = `Corresponding angles formed by parallel lines are congruent. Set the two expressions equal, collect the ${tex("x")} terms, then divide.`;
    const steps = [
      `The corresponding angles are congruent, so ${tex(`(${exprTeX(a, b)})=(${exprTeX(c, d)})`)}.`,
      `Move the ${tex("x")} terms to one side and the constants to the other to get ${tex(`${c - a}x=${b - d}`)}.`,
      `Divide by ${tex(String(c - a))} to get ${tex(`x=${x}`)}.`,
    ];
    const mistakes: MistakePattern[] = [
      {
        id: "transfer-parallel-trans-d3-supplementary",
        answer: String(wrong[0]),
        diagnosis: `Corresponding angles are congruent, not supplementary. Adding them to one hundred eighty degrees gives a wrong value for ${tex("x")}.`,
      },
      {
        id: "transfer-parallel-trans-d3-drop-constant",
        answer: String(wrong[1]),
        diagnosis: `The constant terms must be moved before dividing by the coefficient of ${tex("x")}. Forgetting a constant term shifts the solution.`,
      },
      {
        id: "transfer-parallel-trans-d3-wrong-sign",
        answer: String(wrong[2]),
        diagnosis: `Subtracting the constants in the wrong order reverses the sign of the right side. Keep the larger constant on the correct side before dividing.`,
      },
    ];
    const draft = {
      prompt,
      answer: ans,
      acceptableAnswers: [ans],
      choices,
      hint,
      steps,
      formatConstraint: "evaluated-integer" as const,
      patternId,
      mistakePatterns: [],
      difficulty: level,
    };
    return tools.attachMentor(patternId, draft, mistakes);
  };
}
