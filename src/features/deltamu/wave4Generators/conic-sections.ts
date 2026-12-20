import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function orderedPair(x: number, y: number): string {
  return `(${x}, ${y})`;
}

function integerDistractors(answer: number, candidates: number[]): string[] {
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

export function createConicSectionsGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const { randInt, pick, makeChoices, attachMentor } = tools;

  function warmup(rng: Rng): ProblemDraft {
    const h = randInt(rng, 1, 5);
    const k = randInt(rng, 5, 8);
    const p = randInt(rng, 1, 5);
    const answer = orderedPair(h, k + p);

    const mistakes: MistakePattern[] = [
      {
        id: "parabola-down-shift",
        answer: orderedPair(h, k - p),
        diagnosis: "Shifted downward instead of upward when the parabola opens upward.",
      },
      {
        id: "parabola-horizontal-shift",
        answer: orderedPair(h + p, k),
        diagnosis: "Shifted horizontally instead of vertically from the vertex.",
      },
    ];

    return attachMentor(
      "conic-sections-warmup",
      {
        prompt: `For the parabola $(x - ${h})^2 = 4(${p})(y - ${k})$, find the focus as an ordered pair.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          orderedPair(h, k - p),
          orderedPair(h + p, k),
          orderedPair(h, k),
          orderedPair(h, k + p + 1),
          orderedPair(h + 1, k + p),
        ]),
        hint: "Find the vertex first, then shift vertically by $p$ in the opening direction.",
        steps: [
          `Identify the vertex $(${h}, ${k})$ from standard form.`,
          `Use the given value $p = ${p}$.`,
          `Add $p$ to the vertical coordinate: $(${h}, ${k} + ${p}) = (${h}, ${k + p})$.`,
        ],
      },
      mistakes,
    );
  }

  function core(rng: Rng): ProblemDraft {
    const [a, b] = pick(rng, [
      [5, 4],
      [13, 5],
      [17, 8],
    ]);
    const ans = Math.round(Math.sqrt(a * a - b * b));
    const answer = String(ans);

    const mistakes: MistakePattern[] = [
      {
        id: "ellipse-plus-sign",
        answer: `sqrt(${a * a + b * b})`,
        diagnosis:
          "Added the squared semiaxes instead of subtracting the smaller square from the larger square for an ellipse.",
      },
      {
        id: "ellipse-direct-difference",
        answer: String(a - b),
        diagnosis:
          "Subtracted the semiaxes directly instead of combining their squares and taking a square root.",
      },
    ];

    return attachMentor(
      "conic-sections-core",
      {
        prompt: `For the ellipse $\\frac{x^2}{a^2} + \\frac{y^2}{b^2} = 1$ with $a = ${a}$ and $b = ${b}$, find the focal distance $c$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, integerDistractors(ans, [a - b, b, a])),
        hint: "Compare the semiaxes, then use the ellipse focal relation involving their squares.",
        steps: [
          `Identify $a = ${a}$ as the larger semiaxis and $b = ${b}$ as the smaller semiaxis.`,
          `Apply $c^2 = a^2 - b^2 = ${a * a} - ${b * b}$.`,
          `Take the positive square root: $c = \\sqrt{${a * a - b * b}} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    const [a, b] = pick(rng, [
      [4, 3],
      [12, 5],
      [15, 8],
    ]);
    const ans = Math.round(Math.sqrt(a * a + b * b));
    const answer = String(ans);

    const mistakes: MistakePattern[] = [
      {
        id: "hyperbola-minus-sign",
        answer: `sqrt(${a * a - b * b})`,
        diagnosis:
          "Used the ellipse focal relation and subtracted the squared semiaxes instead of adding them for a hyperbola.",
      },
      {
        id: "hyperbola-direct-sum",
        answer: String(a + b),
        diagnosis:
          "Added the semiaxes directly instead of combining their squares and taking a square root.",
      },
    ];

    return attachMentor(
      "conic-sections-mastery",
      {
        prompt: `For the hyperbola $\\frac{x^2}{a^2} - \\frac{y^2}{b^2} = 1$ with $a = ${a}$ and $b = ${b}$, find the focal distance $c$.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, integerDistractors(ans, [a + b, a, b])),
        hint: "Match the sign rule to the hyperbola family, then combine the squared semiaxes.",
        steps: [
          `Identify $a = ${a}$ and $b = ${b}$ from the standard form.`,
          `Apply $c^2 = a^2 + b^2 = ${a * a} + ${b * b}$ for a hyperbola.`,
          `Take the positive square root: $c = \\sqrt{${a * a + b * b}} = ${ans}$.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }

  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    if (difficulty === 1) return warmup(rng);
    if (difficulty === 2) return core(rng);
    if (difficulty === 3) return mastery(rng);
    const roll = rng();
    if (roll < 0.34) return warmup(rng);
    if (roll < 0.67) return core(rng);
    return mastery(rng);
  };
}
