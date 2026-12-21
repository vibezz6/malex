import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function signedConst(n: number): string {
  if (n > 0) return `+ ${n}`;
  if (n < 0) return `- ${Math.abs(n)}`;
  return "";
}

function linearXTerm(coeff: number): string {
  if (coeff === 0) return "";
  if (coeff === 1) return "+ x";
  if (coeff === -1) return "- x";
  return coeff > 0 ? `+ ${coeff}x` : `- ${Math.abs(coeff)}x`;
}

function quadTex(p: number, q: number): string {
  const lead = p === 1 ? "x^2" : `${p}x^2`;
  const lin = linearXTerm(q);
  return lin ? `${lead} ${lin}` : lead;
}

function buildDistractors(answer: number, candidates: readonly number[]): string[] {
  const seen = new Set<number>([answer]);
  const result: string[] = [];
  for (const candidate of candidates) {
    if (!Number.isInteger(candidate) || seen.has(candidate)) continue;
    seen.add(candidate);
    result.push(String(candidate));
    if (result.length >= 3) return result;
  }
  let offset = 1;
  while (result.length < 3) {
    for (const candidate of [answer + offset, answer - offset]) {
      if (!seen.has(candidate)) {
        seen.add(candidate);
        result.push(String(candidate));
        if (result.length >= 3) return result;
      }
    }
    offset += 1;
  }
  return result;
}

export function createTier9Calculus1SentinelGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const p = tools.randInt(rng, 1, 3);
      const a = tools.randInt(rng, 1, 4);
      const q = tools.pick(rng, [-3, -2, -1, 1, 2, 3] as const);
      const fA = p * a * a + q * a;
      const slope = 2 * p * a + q;
      const answerNum = fA + slope;
      const exactNext = p * (a + 1) * (a + 1) + q * (a + 1);
      const missedFactorTwo = fA + p * a + q;
      const answer = String(answerNum);

      const mistakes: MistakePattern[] = [
        {
          id: "t9-slope-only",
          answer: String(slope),
          diagnosis:
            "Computed the tangent-line slope accurately, but stopped before evaluating the linear approximation.",
        },
        {
          id: "t9-exact-curve-value",
          answer: String(exactNext),
          diagnosis:
            "Evaluated the original curve instead of following the tangent-line linear approximation.",
        },
        {
          id: "t9-power-rule-factor",
          answer: String(missedFactorTwo),
          diagnosis:
            "Forgot the power rule multiplier when differentiating the quadratic term.",
        },
      ];

      const fnTex = quadTex(p, q);
      return tools.attachMentor(
        "sentinel-t9-warmup",
        {
          difficulty: 1,
          prompt:
            "Let " +
            tex(`f(x) = ${fnTex}`) +
            ". Find the tangent-line slope " +
            tex(`f'(${a})`) +
            ", then compute the linear approximation " +
            tex(`L(${a + 1})`) +
            " anchored at " +
            tex(`x = ${a}`) +
            ".",
          hint: "Compute both the point value and the derivative at the anchor, then advance one unit along the tangent line.",
          steps: [
            "Anchor value: " + tex(`f(${a}) = ${fA}`) + ".",
            "Derivative: " + tex(`f'(x) = ${2 * p}x ${signedConst(q)}`) + ", so " + tex(`f'(${a}) = ${slope}`) + ".",
            "Linear approximation: " + tex(`L(${a + 1}) = f(${a}) + f'(${a})(1) = ${fA} + (${slope}) = ${answerNum}`) + ".",
          ],
          answer,
          acceptableAnswers: [answer],
          choices: tools.makeChoices(
            rng,
            answer,
            buildDistractors(answerNum, [slope, exactNext, missedFactorTwo, fA, answerNum + p]),
          ),
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const c = tools.randInt(rng, 2, 4);
      const k = tools.randInt(rng, 1, 4);
      const d = tools.randInt(rng, -2, 3);
      const answerNum = k * c * c;
      const answer = String(answerNum);

      const evalIntegrand = 2 * k * c;
      const missedHalf = 2 * k * c * c;
      const missedCoeff = c * c;

      const mistakes: MistakePattern[] = [
        {
          id: "t9-evaluated-integrand",
          answer: String(evalIntegrand),
          diagnosis: "Evaluated the integrand at the upper limit instead of finding its antiderivative.",
        },
        {
          id: "t9-missed-antiderivative-factor",
          answer: String(missedHalf),
          diagnosis: "Forgot to divide by the new exponent when finding the power-rule antiderivative.",
        },
        {
          id: "t9-dropped-integrand-coeff",
          answer: String(missedCoeff),
          diagnosis: "Dropped the constant factor in front of the integrand while integrating.",
        },
      ];

      const cubicTex = `x^3 - ${3 * c * c}x${d !== 0 ? " " + signedConst(d) : ""}`;
      return tools.attachMentor(
        "sentinel-t9-core",
        {
          difficulty: 2,
          prompt:
            "Let " +
            tex(`f(x) = ${cubicTex}`) +
            ". Find its positive critical point " +
            tex("c") +
            ", then evaluate " +
            tex(`\\int_0^c ${2 * k}x\\,dx`) +
            " using the Fundamental Theorem of Calculus.",
          hint:
            "Factor " +
            tex("f'(x) = 0") +
            " to find the positive critical point, then integrate " +
            tex(`${2 * k}x`) +
            " from zero to that bound.",
          steps: [
            "Differentiate: " + tex(`f'(x) = 3x^2 - ${3 * c * c} = 3(x - ${c})(x + ${c})`) + ".",
            "The positive critical point is " + tex(`c = ${c}`) + ".",
            "Antiderivative: " + tex(`\\int ${2 * k}x\\,dx = ${k}x^2 + C`) + ".",
            "Evaluate on the interval: " + tex(`${k}(${c})^2 - 0 = ${answerNum}`) + ".",
          ],
          answer,
          acceptableAnswers: [answer],
          choices: tools.makeChoices(
            rng,
            answer,
            buildDistractors(answerNum, [evalIntegrand, missedHalf, missedCoeff, k * c, k * (c + 1) * (c + 1)]),
          ),
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const useUSub = tools.pick(rng, [true, false] as const);
    if (useUSub) {
      const b = tools.randInt(rng, 2, 4);
      const rawK = tools.randInt(rng, 1, 3);
      const k = b % 2 === 1 && rawK % 2 === 1 ? rawK + 1 : rawK;
      const m = tools.randInt(rng, 1, 4);
      const upper = k * b * b + m;
      const answerNum = (upper * upper - m * m) / 2;
      const answer = String(answerNum);

      const missedHalf = upper * upper - m * m;
      const missedLower = Math.floor((upper * upper) / 2);
      const evalIntegrand = 2 * k * b * upper;

      const mistakes: MistakePattern[] = [
        {
          id: "t9-usub-missed-half",
          answer: String(missedHalf),
          diagnosis:
            "Forgot the one-half factor from integrating the linear substitution variable.",
        },
        {
          id: "t9-usub-missed-lower-bound",
          answer: String(missedLower),
          diagnosis:
            "Evaluated only the upper transformed bound and forgot to subtract the lower bound.",
        },
        {
          id: "t9-usub-evaluated-integrand",
          answer: String(evalIntegrand),
          diagnosis: "Evaluated the integrand at the upper limit instead of integrating it.",
        },
      ];

      const innerTex = k === 1 ? `x^2 + ${m}` : `${k}x^2 + ${m}`;
      return tools.attachMentor(
        "sentinel-t9-mastery",
        {
          difficulty: 3,
          prompt:
            "Evaluate " +
            tex(`\\int_0^{${b}} ${2 * k}x(${innerTex})\\,dx`) +
            " using " +
            tex("u") +
            "-substitution and the Fundamental Theorem of Calculus.",
          hint: "Let the grouped quadratic expression be your substitution variable and change both integration bounds.",
          steps: [
            "Set " + tex(`u = ${innerTex}`) + ", so " + tex(`du = ${2 * k}x\\,dx`) + ".",
            "Transform the bounds: when " +
              tex("x = 0") +
              ", " +
              tex(`u = ${m}`) +
              "; when " +
              tex(`x = ${b}`) +
              ", " +
              tex(`u = ${upper}`) +
              ".",
            "Evaluate " +
              tex(`\\left[\\frac{u^2}{2}\\right]_{${m}}^{${upper}} = \\frac{${upper}^2 - ${m}^2}{2} = ${answerNum}`) +
              ".",
          ],
          answer,
          acceptableAnswers: [answer],
          choices: tools.makeChoices(
            rng,
            answer,
            buildDistractors(answerNum, [missedHalf, missedLower, evalIntegrand, upper * upper, k * b * b]),
          ),
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const a = tools.randInt(rng, 2, 4);
    const c = tools.randInt(rng, 1, 5);
    const x0 = tools.randInt(rng, 1, 3);
    const innerValue = 2 * a * x0 + c;
    const answerNum = a * innerValue;
    const answer = String(answerNum);

    const forgotChain = innerValue;
    const forgotSubUpper = a * (2 * x0 + c);
    const forgotConst = 2 * a * a * x0;

    const mistakes: MistakePattern[] = [
      {
        id: "t9-ftc-forgot-chain",
        answer: String(forgotChain),
        diagnosis:
          "Substituted the upper limit into the integrand, but forgot to multiply by the derivative of the upper limit.",
      },
      {
        id: "t9-ftc-missed-upper-sub",
        answer: String(forgotSubUpper),
        diagnosis:
          "Multiplied by the chain factor, but substituted the bare variable instead of the full upper limit.",
      },
      {
        id: "t9-ftc-dropped-constant",
        answer: String(forgotConst),
        diagnosis: "Omitted the constant term inside the integrand when evaluating at the upper limit.",
      },
    ];

    return tools.attachMentor(
      "sentinel-t9-mastery",
      {
        difficulty: 3,
        prompt:
          "Let " +
          tex(`F(x) = \\int_0^{${a}x} (2t + ${c})\\,dt`) +
          ". Use the Fundamental Theorem of Calculus and the chain rule to find " +
          tex(`F'(${x0})`) +
          ".",
        hint: "Substitute the upper limit into the integrand, then multiply by the derivative of the upper limit.",
        steps: [
          "By the Fundamental Theorem and chain rule: " +
            tex(`F'(x) = (2(${a}x) + ${c}) \\cdot ${a}`) +
            ".",
          "Substitute " +
            tex(`x = ${x0}`) +
            ": " +
            tex(`F'(${x0}) = (${innerValue})(${a}) = ${answerNum}`) +
            ".",
        ],
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(
          rng,
          answer,
          buildDistractors(answerNum, [forgotChain, forgotSubUpper, forgotConst, 2 * x0 + c, answerNum + a]),
        ),
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
