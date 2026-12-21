import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function uniqueStrings(candidates: readonly string[], exclude: string): string[] {
  const seen = new Set<string>([exclude]);
  const out: string[] = [];
  for (const candidate of candidates) {
    if (seen.has(candidate)) continue;
    seen.add(candidate);
    out.push(candidate);
  }
  return out;
}

export function createTrigIdentitiesTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const triple = tools.pick(rng, [[3, 4, 5], [5, 12, 13], [8, 15, 17]] as const);
      const a = triple[0];
      const b = triple[1];
      const c = triple[2];
      const quadrant = tools.pick(rng, ["II", "III"] as const);
      const sinIsNegative = quadrant === "III";
      const sinTex = sinIsNegative
        ? "-\\frac{" + a + "}{" + c + "}"
        : "\\frac{" + a + "}{" + c + "}";
      const ans = tools.formatFrac(-b, c);
      const mistakes: MistakePattern[] = [
        {
          id: "dropped-quadrant-sign",
          answer: tools.formatFrac(b, c),
          diagnosis: "Cosine is negative in the given quadrant, so the negative sign must be kept.",
        },
        {
          id: "used-one-minus-sine",
          answer: tools.formatFrac(c - a, c),
          diagnosis: "The identity needs the squared sine value subtracted from one, not the sine value itself.",
        },
        {
          id: "used-sine-magnitude-for-cosine",
          answer: tools.formatFrac(-a, c),
          diagnosis: "The cosine magnitude comes from the other leg of the triple, not from the sine numerator.",
        },
      ];
      return tools.attachMentor(
        "transfer-trig-identities-d1",
        {
          prompt:
            "Given " +
            tex("\\sin\\theta = " + sinTex) +
            " and " +
            tex("\\theta") +
            " in Quadrant " +
            quadrant +
            ", find " +
            tex("\\cos\\theta") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            uniqueStrings(
              [
                tools.formatFrac(b, c),
                tools.formatFrac(c - a, c),
                tools.formatFrac(-a, c),
                tools.formatFrac(a, c),
                tools.formatFrac(-(c - a), c),
                tools.formatFrac(b, a),
              ],
              ans,
            ),
          ),
          hint: "Use the Pythagorean identity, take the square root, and choose the sign required by the quadrant.",
          steps: [
            "Square the sine value and use " +
              tex("\\sin^2\\theta + \\cos^2\\theta = 1") +
              " to find " +
              tex("\\cos^2\\theta = 1 - \\frac{" + a * a + "}{" + c * c + "} = \\frac{" + b * b + "}{" + c * c + "}") +
              ".",
            "Take the square root to get " +
              tex("\\cos\\theta = \\pm\\frac{" + b + "}{" + c + "}") +
              ", then choose the negative sign because cosine is negative in Quadrant " +
              quadrant +
              ".",
            "Therefore " + tex("\\cos\\theta = -\\frac{" + b + "}{" + c + "}") + ".",
          ],
          formatConstraint: "simplified-fraction",
        },
        mistakes,
      );
    } else if (level === 2) {
      const triple = tools.pick(rng, [[3, 4, 5], [5, 12, 13], [8, 15, 17]] as const);
      const first = triple[0];
      const second = triple[1];
      const c = triple[2];
      const swap = rng() < 0.5;
      const a = swap ? second : first;
      const b = swap ? first : second;
      const ans = tools.formatFrac(a, b);
      const mistakes: MistakePattern[] = [
        {
          id: "reciprocal-ratio",
          answer: tools.formatFrac(b, a),
          diagnosis: "Tangent is sine divided by cosine, not cosine divided by sine.",
        },
        {
          id: "used-hypotenuse-as-denominator",
          answer: tools.formatFrac(a, c),
          diagnosis: "The denominator of tangent comes from cosine, whose numerator is the other leg, not the hypotenuse.",
        },
        {
          id: "multiplied-ratios",
          answer: tools.formatFrac(a * b, c * c),
          diagnosis: "Tangent is a quotient of sine and cosine; the denominators cancel instead of multiplying.",
        },
      ];
      return tools.attachMentor(
        "transfer-trig-identities-d2",
        {
          prompt:
            "Suppose " +
            tex("\\theta") +
            " is acute with " +
            tex("\\sin\\theta = \\frac{" + a + "}{" + c + "}") +
            " and " +
            tex("\\cos\\theta = \\frac{" + b + "}{" + c + "}") +
            ". Find " +
            tex("\\tan\\theta") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            uniqueStrings(
              [
                tools.formatFrac(b, a),
                tools.formatFrac(a, c),
                tools.formatFrac(b, c),
                tools.formatFrac(c, a),
                tools.formatFrac(c, b),
                tools.formatFrac(-a, b),
              ],
              ans,
            ),
          ),
          hint: "Write tangent as sine divided by cosine and cancel the common denominator.",
          steps: [
            "Use the quotient identity " + tex("\\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta}") + ".",
            "Substitute the given values to get " +
              tex("\\tan\\theta = \\frac{\\frac{" + a + "}{" + c + "}}{\\frac{" + b + "}{" + c + "}} = \\frac{" + a + "}{" + b + "}") +
              ".",
            "Therefore " + tex("\\tan\\theta = \\frac{" + a + "}{" + b + "}") + ".",
          ],
          formatConstraint: "simplified-fraction",
        },
        mistakes,
      );
    } else {
      const triple = tools.pick(rng, [[3, 4, 5], [5, 12, 13], [8, 15, 17]] as const);
      const a = triple[0];
      const b = triple[1];
      const c = triple[2];
      const quadrant = tools.pick(rng, ["I", "IV"] as const);
      const sinIsNegative = quadrant === "IV";
      const ans = tools.formatFrac(sinIsNegative ? -a : a, c);
      const mistakes: MistakePattern[] = [
        {
          id: "dropped-quadrant-sign",
          answer: tools.formatFrac(a, c),
          diagnosis: "Sine is negative in Quadrant IV, so the negative sign must be kept.",
        },
        {
          id: "used-cosine-numerator-for-sine",
          answer: tools.formatFrac(sinIsNegative ? -b : b, c),
          diagnosis: "The sine magnitude comes from the other leg of the triple, not from the cosine numerator.",
        },
        {
          id: "used-one-minus-cosine",
          answer: tools.formatFrac(c - b, c),
          diagnosis: "The identity needs the squared cosine value subtracted from one, not the cosine value itself.",
        },
      ];
      return tools.attachMentor(
        "transfer-trig-identities-d3",
        {
          prompt:
            "Given " +
            tex("\\cos\\theta = \\frac{" + b + "}{" + c + "}") +
            " and " +
            tex("\\theta") +
            " in Quadrant " +
            quadrant +
            ", find " +
            tex("\\sin\\theta") +
            ".",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            uniqueStrings(
              [
                tools.formatFrac(a, c),
                tools.formatFrac(-a, c),
                tools.formatFrac(b, c),
                tools.formatFrac(-b, c),
                tools.formatFrac(c - b, c),
                tools.formatFrac(a, b),
              ],
              ans,
            ),
          ),
          hint: "Use the Pythagorean identity with cosine, take the square root, and choose the sign required by the quadrant.",
          steps: [
            "Square the cosine value and use " +
              tex("\\sin^2\\theta + \\cos^2\\theta = 1") +
              " to find " +
              tex("\\sin^2\\theta = 1 - \\frac{" + b * b + "}{" + c * c + "} = \\frac{" + a * a + "}{" + c * c + "}") +
              ".",
            "Take the square root to get " +
              tex("\\sin\\theta = \\pm\\frac{" + a + "}{" + c + "}") +
              ", then choose the sign required by Quadrant " +
              quadrant +
              ".",
            "Therefore " +
              tex("\\sin\\theta = " + (sinIsNegative ? "-\\frac{" : "\\frac{") + a + "}{" + c + "}") +
              ".",
          ],
          formatConstraint: "simplified-fraction",
        },
        mistakes,
      );
    }
  };
}
