import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function mathSpan(content: string): string {
  return "$" + content.trim() + "$";
}

function lineExpr(m: number, b: number): string {
  let expr = "";
  if (m === 0) {
    expr = String(b);
    return `y=${expr}`;
  }
  if (m === 1) expr = "x";
  else if (m === -1) expr = "-x";
  else expr = `${m}x`;

  if (b > 0) expr += `+${b}`;
  else if (b < 0) expr += `${b}`;
  return `y=${expr}`;
}

function quadExpr(b: number, c: number): string {
  let expr = "x^2";
  if (b === 1) expr += "+x";
  else if (b === -1) expr += "-x";
  else if (b > 0) expr += `+${b}x`;
  else if (b < 0) expr += `${b}x`;

  if (c > 0) expr += `+${c}`;
  else if (c < 0) expr += `${c}`;
  return `y=${expr}`;
}

function factorBinomial(root: number): string {
  if (root === 0) return "x";
  return root > 0 ? `(x-${root})` : `(x+${Math.abs(root)})`;
}

function leftSide(a: number, b: number): string {
  let result = "";
  const entries: Array<[number, string]> = [
    [a, "x"],
    [b, "y"],
  ];
  for (const [coeff, variable] of entries) {
    if (coeff === 0) continue;
    const magnitude = Math.abs(coeff) === 1 ? variable : `${Math.abs(coeff)}${variable}`;
    if (result === "") {
      result = coeff < 0 ? `-${magnitude}` : magnitude;
    } else if (coeff > 0) {
      result += `+${magnitude}`;
    } else {
      result += `-${magnitude}`;
    }
  }
  return result === "" ? "0" : result;
}

function linearEquation(a: number, b: number, c: number): string {
  return `${leftSide(a, b)}=${c}`;
}

function distinctWrongValues(answer: number, candidates: number[]): string[] {
  const seen = new Set<number>([answer]);
  const result: string[] = [];
  for (const candidate of candidates) {
    if (!seen.has(candidate)) {
      seen.add(candidate);
      result.push(String(candidate));
    }
    if (result.length === 3) return result;
  }
  let offset = 1;
  while (result.length < 3) {
    for (const candidate of [answer + offset, answer - offset]) {
      if (!seen.has(candidate)) {
        seen.add(candidate);
        result.push(String(candidate));
      }
      if (result.length === 3) return result;
    }
    offset += 1;
  }
  return result;
}

function wrongValue(candidate: number, answer: number, used: number[]): number {
  if (candidate !== answer && !used.includes(candidate)) return candidate;
  let offset = 1;
  while (offset < 25) {
    for (const value of [candidate + offset, candidate - offset, answer + offset, answer - offset]) {
      if (value !== answer && !used.includes(value)) return value;
    }
    offset += 1;
  }
  return answer + 7;
}

function buildWarmup(tools: CalcExpansionTools, rng: Rng): ProblemDraft {
  const x0 = tools.randInt(rng, -4, 5);
  const y0 = tools.randInt(rng, -5, 6);
  let m1 = tools.randInt(rng, -3, 3);
  while (m1 === 0) m1 = tools.randInt(rng, -3, 3);
  let m2 = tools.randInt(rng, -3, 3);
  while (m2 === 0 || m2 === m1) m2 = tools.randInt(rng, -3, 3);

  const b1 = y0 - m1 * x0;
  const b2 = y0 - m2 * x0;
  const answerNum = x0 + y0;
  const answer = String(answerNum);
  const choices = tools.makeChoices(
    rng,
    answer,
    distinctWrongValues(answerNum, [m1 + m2, b1 + b2, x0 - y0, answerNum + 1, answerNum - 1]),
  );

  const used: number[] = [];
  const firstMistake = wrongValue(m1 + m2, answerNum, used);
  used.push(firstMistake);
  const secondMistake = wrongValue(b1 + b2, answerNum, used);
  const mistakes: MistakePattern[] = [
    {
      id: "t5-summed-slopes",
      answer: String(firstMistake),
      diagnosis: "Added the slopes together instead of finding where the two lines intersect.",
    },
    {
      id: "t5-summed-intercepts",
      answer: String(secondMistake),
      diagnosis: "Added the intercepts instead of adding the coordinates of the intersection point.",
    },
  ];

  return tools.attachMentor(
    "sentinel-t5-warmup",
    {
      difficulty: 1,
      prompt:
        "The lines " +
        mathSpan(lineExpr(m1, b1)) +
        " and " +
        mathSpan(lineExpr(m2, b2)) +
        " intersect at one point. Find the sum of the coordinates of the intersection point.",
      hint:
        "Set the two expressions for " +
        mathSpan("y") +
        " equal, solve for " +
        mathSpan("x") +
        ", then substitute into either line.",
      steps: [
        "Set the two right-hand sides equal to find where the lines meet.",
        "Solve for " +
          mathSpan(`x=${x0}`) +
          " and substitute back to get " +
          mathSpan(`y=${y0}`) +
          ".",
        "Add the two coordinates: " + mathSpan(`${x0}+(${y0})=${answerNum}`) + ".",
      ],
      answer,
      acceptableAnswers: [answer],
      formatConstraint: "evaluated-integer",
      choices,
    },
    mistakes,
  );
}

function buildCore(tools: CalcExpansionTools, rng: Rng): ProblemDraft {
  const p = tools.randInt(rng, -4, 4);
  let q = tools.randInt(rng, -4, 4);
  while (q === p) q = tools.randInt(rng, -4, 4);
  let t = tools.randInt(rng, -3, 4);
  while (t === p || t === q) t = tools.randInt(rng, -3, 4);

  const templates: readonly [number, number, number, number][] = [
    [1, 1, 1, -1],
    [2, 1, 1, 2],
    [1, 2, 2, -1],
    [3, 2, 1, 1],
    [2, -1, 1, 3],
    [1, -2, 3, 1],
  ];
  const [a1, b1, a2, b2] = tools.pick(rng, templates);
  const c1 = a1 * p + b1 * q;
  const c2 = a2 * p + b2 * q;
  const answerNum = (t - p) * (t - q);
  const answer = String(answerNum);
  const choices = tools.makeChoices(
    rng,
    answer,
    distinctWrongValues(answerNum, [(t + p) * (t + q), t - p, p + q, answerNum + 1, answerNum - 1]),
  );

  const used: number[] = [];
  const firstMistake = wrongValue((t + p) * (t + q), answerNum, used);
  used.push(firstMistake);
  const secondMistake = wrongValue(t - p, answerNum, used);
  const mistakes: MistakePattern[] = [
    {
      id: "t5-added-roots-in-factors",
      answer: String(firstMistake),
      diagnosis: "Added the solution values instead of subtracting them from " + mathSpan("x") + ".",
    },
    {
      id: "t5-single-factor-only",
      answer: String(secondMistake),
      diagnosis: "Evaluated only one linear factor instead of multiplying both factors.",
    },
  ];

  return tools.attachMentor(
    "sentinel-t5-core",
    {
      difficulty: 2,
      prompt:
        "Solve the system " +
        mathSpan(linearEquation(a1, b1, c1)) +
        " and " +
        mathSpan(linearEquation(a2, b2, c2)) +
        ". Let the solution be " +
        mathSpan("(p,q)") +
        ". Evaluate " +
        mathSpan("(x-p)(x-q)") +
        " when " +
        mathSpan(`x=${t}`) +
        ".",
      hint: "Solve the linear system first, then substitute both solution values into the factored product.",
      steps: [
        "Solve the system to identify " + mathSpan(`p=${p}`) + " and " + mathSpan(`q=${q}`) + ".",
        "Substitute " +
          mathSpan(`x=${t}`) +
          ", " +
          mathSpan(`p=${p}`) +
          ", and " +
          mathSpan(`q=${q}`) +
          " into " +
          mathSpan("(x-p)(x-q)") +
          ".",
        "Multiply the two factors: " + mathSpan(`(${t - p})(${t - q})=${answerNum}`) + ".",
      ],
      answer,
      acceptableAnswers: [answer],
      formatConstraint: "evaluated-integer",
      choices,
    },
    mistakes,
  );
}

function buildMastery(tools: CalcExpansionTools, rng: Rng): ProblemDraft {
  const r1 = tools.randInt(rng, -4, 2);
  const r2 = tools.randInt(rng, r1 + 1, 5);
  const m = tools.randInt(rng, -3, 3);
  const k = tools.randInt(rng, -4, 5);
  const b = m - (r1 + r2);
  const c = r1 * r2 + k;
  const askLarger = tools.pick(rng, [true, false] as const);
  const answerNum = askLarger ? r2 : r2 - r1;
  const answer = String(answerNum);
  const choices = tools.makeChoices(
    rng,
    answer,
    distinctWrongValues(answerNum, [r1, r1 + r2, r2 - r1 + 1, answerNum + 1, answerNum - 1]),
  );

  const used: number[] = [];
  const firstMistake = wrongValue(r1, answerNum, used);
  used.push(firstMistake);
  const secondMistake = wrongValue(r1 + r2, answerNum, used);
  const mistakes: MistakePattern[] = [
    {
      id: "t5-smaller-root",
      answer: String(firstMistake),
      diagnosis:
        "Reported the smaller intersection " + mathSpan("x") + "-coordinate instead of the requested value.",
    },
    {
      id: "t5-sum-of-roots",
      answer: String(secondMistake),
      diagnosis: "Combined the roots by adding instead of answering the requested quantity.",
    },
  ];

  const question = askLarger
    ? "Find the larger " + mathSpan("x") + "-coordinate of the two intersection points."
    : "Find the horizontal distance between the two intersection points.";

  return tools.attachMentor(
    "sentinel-t5-mastery",
    {
      difficulty: 3,
      prompt:
        "The parabola " +
        mathSpan(quadExpr(b, c)) +
        " meets the line " +
        mathSpan(lineExpr(m, k)) +
        " at two points. " +
        question,
      hint: "Set the parabola and line equal, collect all terms on one side, and factor the quadratic.",
      steps: [
        "Set the parabola and line equal to form a quadratic equation in standard form.",
        "Factor the quadratic as " +
          mathSpan(`${factorBinomial(r1)}${factorBinomial(r2)}=0`) +
          " to read the roots " +
          mathSpan(`x=${r1}`) +
          " and " +
          mathSpan(`x=${r2}`) +
          ".",
        askLarger
          ? "The larger root is " + mathSpan(`x=${r2}`) + "."
          : "Subtract the roots: " + mathSpan(`${r2}-(${r1})=${answerNum}`) + ".",
      ],
      answer,
      acceptableAnswers: [answer],
      formatConstraint: "evaluated-integer",
      choices,
    },
    mistakes,
  );
}

export function createTier5LinearSystemsSentinelGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) return buildWarmup(tools, rng);
    if (level === 3) return buildMastery(tools, rng);
    return buildCore(tools, rng);
  };
}
