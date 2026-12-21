import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function uniqueDistractors(answer: number, candidates: readonly number[]): string[] {
  const seen = new Set<number>([answer]);
  const out: string[] = [];
  for (const c of candidates) {
    if (Number.isInteger(c) && !seen.has(c)) {
      seen.add(c);
      out.push(String(c));
      if (out.length === 3) return out;
    }
  }
  let step = 1;
  while (out.length < 3) {
    for (const v of [answer + step, answer - step]) {
      if (!seen.has(v)) {
        seen.add(v);
        out.push(String(v));
        if (out.length === 3) return out;
      }
    }
    step += 1;
  }
  return out;
}

export function createRelatedRatesOptTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const s = tools.randInt(rng, 3, 10);
      const weighted = tools.pick(rng, [false, true] as const);
      if (!weighted) {
        const sumVal = 2 * s;
        const ansNum = s * s;
        const ans = String(ansNum);
        const mistakes: MistakePattern[] = [
          {
            id: "opt-returned-variable-not-product",
            answer: String(s),
            diagnosis:
              "You gave the optimal variable value instead of evaluating the maximum product itself.",
          },
          {
            id: "opt-used-sum-directly",
            answer: String(sumVal),
            diagnosis:
              "The fixed sum is the constraint, not the maximum product; substitute the balanced values back into the product.",
          },
        ];
        return tools.attachMentor(
          "transfer-related-rates-opt-d1",
          {
            prompt: `Two positive numbers satisfy ${tex(`x + y = ${sumVal}`)}. What is the maximum possible value of their product ${tex("P = xy")}?`,
            answer: ans,
            acceptableAnswers: [ans],
            choices: tools.makeChoices(
              rng,
              ans,
              uniqueDistractors(ansNum, [s, sumVal, 2 * ansNum, ansNum - s]),
            ),
            hint: `Rewrite ${tex(`y = ${sumVal} - x`)}, differentiate ${tex("P(x)")}, and set ${tex("P'(x) = 0")}.`,
            steps: [
              `Substitute ${tex(`y = ${sumVal} - x`)} into ${tex(`P(x) = x(${sumVal} - x) = ${sumVal}x - x^2`)}.`,
              `Set ${tex(`P'(x) = ${sumVal} - 2x = 0`)}, giving ${tex(`x = ${s}`)} and ${tex(`y = ${s}`)}.`,
              `Evaluate the maximum product: ${tex(`P = ${s} \\cdot ${s} = ${ansNum}`)}.`,
            ],
            formatConstraint: "evaluated-integer",
          },
          mistakes,
        );
      }

      const rhs = 4 * s;
      const ansNum = 2 * s * s;
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = [
        {
          id: "opt-weighted-returned-half-product",
          answer: String(s * s),
          diagnosis:
            "Check how the weighted constraint splits between the two variables before multiplying them.",
        },
        {
          id: "opt-weighted-returned-x",
          answer: String(2 * s),
          diagnosis:
            "You found one optimal dimension instead of the maximum product of both dimensions.",
        },
      ];
      return tools.attachMentor(
        "transfer-related-rates-opt-d1",
        {
          prompt: `Two positive numbers satisfy ${tex(`2x + y = ${rhs}`)}. Find the maximum possible value of ${tex("A = xy")}.`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            uniqueDistractors(ansNum, [s * s, 2 * s, 4 * s * s, ansNum + s]),
          ),
          hint: `Express ${tex(`y = ${rhs} - 2x`)}, differentiate ${tex("A(x)")}, and solve ${tex("A'(x) = 0")}.`,
          steps: [
            `Write ${tex(`A(x) = x(${rhs} - 2x) = ${rhs}x - 2x^2`)}.`,
            `Set ${tex(`A'(x) = ${rhs} - 4x = 0`)}, yielding ${tex(`x = ${s}`)} and ${tex(`y = ${2 * s}`)}.`,
            `Compute the maximum area: ${tex(`A = ${s} \\cdot ${2 * s} = ${ansNum}`)}.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const s0 = tools.randInt(rng, 3, 8);
      const v = tools.randInt(rng, 2, 7);
      const dAdt = 2 * s0 * v;
      const ans = String(v);
      const mistakes: MistakePattern[] = [
        {
          id: "rates-dropped-power-factor",
          answer: String(2 * v),
          diagnosis:
            "Differentiating a squared side length introduces a leading factor from the power rule before solving for the side rate.",
        },
        {
          id: "rates-multiplied-instead-of-divided",
          answer: String(dAdt),
          diagnosis:
            "Divide the area rate by the derivative of area with respect to side length rather than returning the area rate itself.",
        },
      ];
      return tools.attachMentor(
        "transfer-related-rates-opt-d2",
        {
          prompt: `A square's area ${tex("A = s^2")} is growing at ${tex(`\\frac{dA}{dt} = ${dAdt}`)} square units per second at the instant when its side length is ${tex(`s = ${s0}`)}. Find the exact rate ${tex("\\frac{ds}{dt}")} at that instant.`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            uniqueDistractors(v, [2 * v, dAdt, v + s0, Math.max(1, v - 1)]),
          ),
          hint: `Differentiate ${tex("A = s^2")} with respect to ${tex("t")} using the Chain Rule: ${tex("\\frac{dA}{dt} = 2s\\frac{ds}{dt}")}.`,
          steps: [
            `Differentiate implicitly with respect to time: ${tex("\\frac{dA}{dt} = 2s \\frac{ds}{dt}")}.`,
            `Substitute ${tex(`\\frac{dA}{dt} = ${dAdt}`)} and ${tex(`s = ${s0}`)}: ${tex(`${dAdt} = ${2 * s0} \\frac{ds}{dt}`)}.`,
            `Divide to obtain ${tex(`\\frac{ds}{dt} = ${v}`)}.`,
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    // Level 3: Spot-the-flaw rectangle product rule rate vs multiplying rates directly
    const x0 = tools.randInt(rng, 2, 7);
    let y0 = tools.randInt(rng, 2, 7);
    if (y0 === x0) y0 = x0 < 7 ? x0 + 1 : x0 - 1;
    const u = tools.randInt(rng, 2, 5);
    let v = tools.randInt(rng, 2, 5);
    if (v === u) v = u < 5 ? u + 1 : u - 1;
    const ansNum = x0 * v + y0 * u;
    const ans = String(ansNum);
    const multRatesTrap = u * v;
    const swappedPairTrap = x0 * u + y0 * v;
    const mistakes: MistakePattern[] = [
      {
        id: "rates-multiplied-derivatives-directly",
        answer: String(multRatesTrap),
        diagnosis:
          "The derivative of a product is not the product of the derivatives; apply the Product Rule across both changing dimensions.",
      },
      {
        id: "rates-paired-side-with-own-rate",
        answer: String(swappedPairTrap),
        diagnosis:
          "In the Product Rule each dimension multiplies the rate of change of the other dimension, not its own rate.",
      },
    ];
    return tools.attachMentor(
      "transfer-related-rates-opt-d3",
      {
        prompt: `A rectangle has width ${tex("x")} growing at ${tex(`\\frac{dx}{dt} = ${u}`)} and height ${tex("y")} growing at ${tex(`\\frac{dy}{dt} = ${v}`)}. A student claimed ${tex("\\frac{dA}{dt} = \\frac{dx}{dt} \\cdot \\frac{dy}{dt}")}. At the instant ${tex(`x = ${x0}`)} and ${tex(`y = ${y0}`)}, what is the true value of ${tex("\\frac{dA}{dt}")} for ${tex("A = xy")}?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          uniqueDistractors(ansNum, [multRatesTrap, swappedPairTrap, x0 * y0, ansNum + u]),
        ),
        hint: `Use the Product Rule on ${tex("A = xy")}: ${tex("\\frac{dA}{dt} = x\\frac{dy}{dt} + y\\frac{dx}{dt}")}.`,
        steps: [
          `Differentiate ${tex("A = xy")} with the Product Rule: ${tex("\\frac{dA}{dt} = x\\frac{dy}{dt} + y\\frac{dx}{dt}")}.`,
          `Substitute ${tex(`x = ${x0}, y = ${y0}, \\frac{dx}{dt} = ${u}, \\frac{dy}{dt} = ${v}`)}.`,
          `Compute ${tex(`\\frac{dA}{dt} = (${x0})(${v}) + (${y0})(${u}) = ${x0 * v} + ${y0 * u} = ${ansNum}`)}.`,
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
