import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function pairString(x: number, y: number): string {
  return `(${x}, ${y})`;
}

export function createPartialDerivativesGradientsGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel, patternId?: string) => ProblemDraft {
  const { randInt, makeChoices, attachMentor, formatFrac } = tools;

  function distinctNumericDistractors(answer: number, candidates: number[]): string[] {
    const used = new Set<number>([answer]);
    const out: string[] = [];
    for (const v of [...candidates, answer + 1, answer - 1, answer + 2, answer - 2, answer + 3]) {
      if (!Number.isFinite(v) || used.has(v)) continue;
      used.add(v);
      out.push(String(v));
      if (out.length >= 4) break;
    }
    return out;
  }

  function distinctFractionDistractors(
    answerNum: number,
    answerDen: number,
    candidates: Array<[number, number]>,
  ): string[] {
    const used = new Set<string>([formatFrac(answerNum, answerDen)]);
    const out: string[] = [];
    const all: Array<[number, number]> = [
      ...candidates,
      [answerNum + 1, answerDen],
      [answerNum - 1, answerDen],
      [answerNum + 2, answerDen],
      [answerNum - 2, answerDen],
      [answerNum + 3, answerDen],
    ];
    for (const [n, d] of all) {
      const s = formatFrac(n, d);
      if (used.has(s)) continue;
      used.add(s);
      out.push(s);
      if (out.length >= 4) break;
    }
    return out;
  }

  function warmup(rng: Rng): ProblemDraft {
    let a = 3;
    let b = 2;
    let p = 2;
    let q = 3;
    for (let attempt = 0; attempt < 30; attempt++) {
      const ca = randInt(rng, 2, 4);
      const cb = randInt(rng, 2, 3);
      const cp = randInt(rng, 2, 4);
      const cq = randInt(rng, 2, 4);
      if (cp === cq) continue;
      const cans = 2 * ca * cp + cb * cq;
      const cswapped = 2 * ca * cq + cb * cp;
      const cmissing = ca * cp + cb * cq;
      const cthird = 2 * ca * cp + 2 * cb * cq;
      if (new Set([cans, cswapped, cmissing, cthird]).size === 4) {
        a = ca;
        b = cb;
        p = cp;
        q = cq;
        break;
      }
    }

    const ans = 2 * a * p + b * q;
    const swapped = 2 * a * q + b * p;
    const missing = a * p + b * q;
    const third = 2 * a * p + 2 * b * q;
    const answer = String(ans);

    const mistakePatterns: MistakePattern[] = [
      {
        id: "swapped-substitution-warmup",
        answer: String(swapped),
        diagnosis:
          "Substituted the coordinates in the wrong order when evaluating the partial derivative.",
      },
      {
        id: "missing-power-factor-warmup",
        answer: String(missing),
        diagnosis:
          "Forgot to apply the power rule factor when differentiating the squared term.",
      },
    ];

    return attachMentor(
      "partial-derivatives-gradients-warmup",
      {
        prompt: `Let $f(x, y) = ${a}x^2 + ${b}xy + 3y$. Evaluate $f_x(${p}, ${q})$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, distinctNumericDistractors(ans, [swapped, missing, third])),
        hint: `Differentiate with respect to $x$ while holding $y$ constant, then substitute $(${p}, ${q})$.`,
        steps: [
          `Compute $f_x(x, y) = ${2 * a}x + ${b}y$.`,
          `Substitute $x = ${p}$ and $y = ${q}$: $${2 * a} \\cdot ${p} + ${b} \\cdot ${q} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakePatterns,
    );
  }

  function core(rng: Rng): ProblemDraft {
    let a = 2;
    let b = 2;
    let c = 2;
    let d = 2;
    let e = 2;
    let p = 2;
    let q = 3;

    for (let attempt = 0; attempt < 30; attempt++) {
      const ca = randInt(rng, 2, 3);
      const cb = randInt(rng, 2, 3);
      const cc = randInt(rng, 2, 3);
      const cd = randInt(rng, 2, 3);
      const ce = randInt(rng, 2, 3);
      const cp = randInt(rng, 2, 4);
      const cq = randInt(rng, 2, 4);
      if (cp === cq) continue;

      const cfx = 2 * ca * cp + cb * cq + cd;
      const cfy = cb * cp + 2 * cc * cq + ce;
      const cswappedX = 2 * ca * cq + cb * cp + cd;
      const cswappedY = cb * cq + 2 * cc * cp + ce;
      const cdroppedX = 2 * ca * cp + cb * cq;
      const cdroppedY = cb * cp + 2 * cc * cq;
      const cthirdX = ca * cp + cb * cq + cd;
      const cthirdY = cb * cp + cc * cq + ce;

      const values = [
        pairString(cfx, cfy),
        pairString(cswappedX, cswappedY),
        pairString(cdroppedX, cdroppedY),
        pairString(cthirdX, cthirdY),
      ];
      if (new Set(values).size === 4) {
        a = ca;
        b = cb;
        c = cc;
        d = cd;
        e = ce;
        p = cp;
        q = cq;
        break;
      }
    }

    const fx = 2 * a * p + b * q + d;
    const fy = b * p + 2 * c * q + e;
    const swappedPair = pairString(2 * a * q + b * p + d, b * q + 2 * c * p + e);
    const droppedPair = pairString(2 * a * p + b * q, b * p + 2 * c * q);
    const thirdPair = pairString(a * p + b * q + d, b * p + c * q + e);
    const answer = pairString(fx, fy);

    const mistakePatterns: MistakePattern[] = [
      {
        id: "swapped-gradient-components-core",
        answer: swappedPair,
        diagnosis:
          "Swapped the roles of the coordinates when evaluating the partial derivatives.",
      },
      {
        id: "dropped-linear-terms-core",
        answer: droppedPair,
        diagnosis:
          "Dropped the contributions from the linear terms when computing the partial derivatives.",
      },
    ];

    return attachMentor(
      "partial-derivatives-gradients-core",
      {
        prompt: `Let $f(x, y) = ${a}x^2 + ${b}xy + ${c}y^2 + ${d}x + ${e}y$. Evaluate $\\nabla f(${p}, ${q})$ as an ordered pair.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [swappedPair, droppedPair, thirdPair]),
        hint: `Compute $f_x$ and $f_y$, evaluate each at $(${p}, ${q})$, then list the x-partial first.`,
        steps: [
          `Compute $f_x(x, y) = ${2 * a}x + ${b}y + ${d}$ and $f_y(x, y) = ${b}x + ${2 * c}y + ${e}$.`,
          `Substitute $x = ${p}$ and $y = ${q}$ to get $f_x(${p}, ${q}) = ${fx}$ and $f_y(${p}, ${q}) = ${fy}$.`,
          `Assemble the ordered pair $(${fx}, ${fy})$ with the x-partial first.`,
        ],
      },
      mistakePatterns,
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    let a = 2;
    let b = 2;
    let c = 2;
    let p = 2;
    let q = 3;

    for (let attempt = 0; attempt < 30; attempt++) {
      const ca = randInt(rng, 2, 3);
      const cb = randInt(rng, 2, 3);
      const cc = randInt(rng, 2, 3);
      const cp = randInt(rng, 2, 4);
      const cq = randInt(rng, 2, 4);

      const cfx = 2 * ca * cp + cb * cq;
      const cfy = cb * cp + 2 * cc * cq;
      if (cfx === cfy) continue;

      const cnum = 3 * cfx + 4 * cfy;
      const cswappedNum = 3 * cfy + 4 * cfx;
      const cthirdNum = 3 * cfx + 4 * (2 * cb * cp + 2 * cc * cq);
      const values = [formatFrac(cnum, 5), String(cnum), formatFrac(cswappedNum, 5), formatFrac(cthirdNum, 5)];
      if (new Set(values).size === 4) {
        a = ca;
        b = cb;
        c = cc;
        p = cp;
        q = cq;
        break;
      }
    }

    const fx = 2 * a * p + b * q;
    const fy = b * p + 2 * c * q;
    const num = 3 * fx + 4 * fy;
    const swappedNum = 3 * fy + 4 * fx;
    const thirdNum = 3 * fx + 4 * (2 * b * p + 2 * c * q);
    const answer = formatFrac(num, 5);

    const mistakePatterns: MistakePattern[] = [
      {
        id: "unnormalized-direction-mastery",
        answer: String(num),
        diagnosis:
          "Used the unnormalized direction vector instead of its unit form, inflating the result by the length of the direction vector.",
      },
      {
        id: "swapped-gradient-components-mastery",
        answer: formatFrac(swappedNum, 5),
        diagnosis:
          "Paired each gradient component with the wrong coordinate of the unit direction vector when forming the dot product.",
      },
    ];

    const extraDistractors = distinctFractionDistractors(num, 5, [
      [swappedNum, 5],
      [thirdNum, 5],
    ]);
    const distractorSet = new Set<string>([
      formatFrac(swappedNum, 5),
      formatFrac(thirdNum, 5),
      String(num),
      ...extraDistractors,
    ]);
    distractorSet.delete(answer);
    const distractors = [...distractorSet].slice(0, 4);

    return attachMentor(
      "partial-derivatives-gradients-mastery",
      {
        prompt: `Let $f(x, y) = ${a}x^2 + ${b}xy + ${c}y^2$. Evaluate $D_{\\mathbf{u}} f(${p}, ${q})$ for $\\mathbf{u} = (\\frac{3}{5}, \\frac{4}{5})$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, distractors),
        hint: `Find the gradient at $(${p}, ${q})$, then take its dot product with the given unit direction vector.`,
        steps: [
          `Compute $f_x(x, y) = ${2 * a}x + ${b}y$ and $f_y(x, y) = ${b}x + ${2 * c}y$.`,
          `Evaluate at $(${p}, ${q})$ to get $\\nabla f(${p}, ${q}) = (${fx}, ${fy})$.`,
          `Take the dot product with $\\mathbf{u} = (\\frac{3}{5}, \\frac{4}{5})$: $\\frac{${num}}{5}$.`,
        ],
      },
      mistakePatterns,
    );
  }

  return (rng: Rng, difficulty?: DifficultyLevel, patternId?: string): ProblemDraft => {
    if (patternId === "partial-derivatives-gradients-warmup") return warmup(rng);
    if (patternId === "partial-derivatives-gradients-core") return core(rng);
    if (patternId === "partial-derivatives-gradients-mastery") return mastery(rng);
    if (difficulty === 1) return warmup(rng);
    if (difficulty === 2) return core(rng);
    if (difficulty === 3) return mastery(rng);
    const roll = rng();
    if (roll < 0.34) return warmup(rng);
    if (roll < 0.67) return core(rng);
    return mastery(rng);
  };
}
