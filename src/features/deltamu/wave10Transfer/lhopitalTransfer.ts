import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function drawInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function selectDistractors(candidates: readonly number[], answerValue: number): string[] {
  const seen = new Set<number>();
  const result: string[] = [];
  for (const candidate of candidates) {
    if (candidate === answerValue || candidate < 0 || seen.has(candidate)) {
      continue;
    }
    seen.add(candidate);
    result.push(String(candidate));
    if (result.length === 3) {
      return result;
    }
  }
  let extra = answerValue + 2;
  while (result.length < 3) {
    if (extra !== answerValue && !seen.has(extra)) {
      seen.add(extra);
      result.push(String(extra));
    }
    extra += 1;
  }
  return result;
}

function sanitizeMistakes(
  mistakes: readonly MistakePattern[],
  correctAnswer: string,
): MistakePattern[] {
  const seen = new Set<string>();
  const result: MistakePattern[] = [];
  for (const mistake of mistakes) {
    const answer = mistake.answer.trim();
    if (!answer || answer === correctAnswer.trim() || seen.has(answer)) {
      continue;
    }
    seen.add(answer);
    result.push({
      id: mistake.id,
      answer,
      diagnosis: mistake.diagnosis,
    });
  }
  if (result.length === 0) {
    let fallback = "0";
    if (fallback === correctAnswer.trim()) {
      fallback = "1";
    }
    if (fallback === correctAnswer.trim()) {
      fallback = "2";
    }
    result.push({
      id: "direct-substitution-error",
      answer: fallback,
      diagnosis:
        "Direct substitution gives an indeterminate form, not a numeric value, so the limit cannot be read off without differentiating.",
    });
  }
  return result;
}

function attachSafely(
  tools: CalcExpansionTools,
  patternId: string,
  draft: ProblemDraft,
  mistakes: readonly MistakePattern[],
): void {
  const sanitized = sanitizeMistakes(mistakes, draft.answer);
  tools.attachMentor(patternId, draft, sanitized);
  if (!draft.mistakePatterns || draft.mistakePatterns.length === 0) {
    draft.mistakePatterns = sanitized;
  }
}

export function createLhopitalTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const kind = tools.pick(rng, ["exp", "sin"] as const);
      if (kind === "exp") {
        const b = drawInt(rng, 2, 4);
        const m = drawInt(rng, 2, 7);
        const a = m * b;
        const ans = String(m);
        const distractors = selectDistractors([0, 1, a, m + 1, m - 1, b, m + 2], m);
        const draft: ProblemDraft = {
          patternId: "transfer-lhopital-d1",
          prompt: `Evaluate ${tex(`\\lim_{x\\to0}\\frac{e^{${a}x}-1}{${b}x}`)} using L'Hopital's Rule.`,
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, distractors),
          hint: `Check that substitution gives an indeterminate quotient, differentiate top and bottom, then set ${tex("x=0")}.`,
          steps: [
            `Substitution gives ${tex("\\frac{0}{0}")}, so L'Hopital's Rule applies.`,
            `Differentiate to get ${tex(`\\frac{${a}e^{${a}x}}{${b}}`)}.`,
            `Set ${tex("x=0")} to obtain ${tex(`\\frac{${a}}{${b}}=${m}`)}.`,
          ],
          formatConstraint: "evaluated-integer",
        };
        const mistakes: MistakePattern[] = [
          {
            id: "zero-over-zero-as-zero",
            answer: "0",
            diagnosis:
              "Direct substitution gives an indeterminate form, not a numeric value, so the limit cannot be read off as zero.",
          },
          {
            id: "forgot-chain-factor",
            answer: "1",
            diagnosis:
              "The exponential derivative keeps its inner factor, so treating the numerator derivative as a bare one loses that factor.",
          },
          {
            id: "dropped-denominator-factor",
            answer: String(a),
            diagnosis:
              "Differentiating the denominator gives a constant factor that must stay in the ratio before simplifying.",
          },
        ];
        attachSafely(tools, "transfer-lhopital-d1", draft, mistakes);
        return draft;
      }

      const coeff = drawInt(rng, 2, 5);
      let kInner = drawInt(rng, 2, 4);
      if (kInner === coeff) {
        kInner = kInner === 4 ? 2 : kInner + 1;
      }
      const ansNum = coeff * kInner;
      const ans = String(ansNum);
      const distractors = selectDistractors(
        [0, coeff, kInner, ansNum + 1, ansNum - 1, coeff + 1, ansNum + 2],
        ansNum,
      );
      const draft: ProblemDraft = {
        patternId: "transfer-lhopital-d1",
        prompt: `Evaluate ${tex(`\\lim_{x\\to0}\\frac{${coeff}\\sin(${kInner}x)}{x}`)} using L'Hopital's Rule.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `Check that substitution gives an indeterminate quotient, differentiate top and bottom, then set ${tex("x=0")}.`,
        steps: [
          `Substitution gives ${tex("\\frac{0}{0}")}, so L'Hopital's Rule applies.`,
          `Differentiate to get ${tex(`\\frac{${ansNum}\\cos(${kInner}x)}{1}`)}.`,
          `Set ${tex("x=0")} and use ${tex("\\cos(0)=1")} to obtain ${tex(String(ansNum))}.`,
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "zero-over-zero-as-zero",
          answer: "0",
          diagnosis:
            "Direct substitution gives an indeterminate form, not a numeric value, so the limit cannot be read off as zero.",
        },
        {
          id: "dropped-chain-factor",
          answer: String(coeff),
          diagnosis:
            "The sine derivative keeps its inner factor, so dropping it loses part of the rate of change.",
        },
        {
          id: "dropped-coefficient",
          answer: String(kInner),
          diagnosis:
            "The original coefficient in front of the sine term remains after differentiation and must stay in the final value.",
        },
      ];
      attachSafely(tools, "transfer-lhopital-d1", draft, mistakes);
      return draft;
    } else if (level === 2) {
      const a = drawInt(rng, 2, 4);
      const k = drawInt(rng, 2, 6);
      const b = drawInt(rng, 1, 5);
      const target = k * a + b;
      const ans = String(k);
      const distractors = selectDistractors(
        [target - b, target + b, k + 1, k - 1, k + 2, a, b, 0],
        k,
      );
      const draft: ProblemDraft = {
        patternId: "transfer-lhopital-d2",
        prompt: `Find the integer ${tex("k")} so that ${tex(`\\lim_{x\\to0}\\frac{k\\sin(${a}x)+${b}x}{x}=${target}`)}.`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `Differentiate numerator and denominator, set ${tex("x=0")}, then solve the resulting equation for ${tex("k")}.`,
        steps: [
          `Substitution gives ${tex("\\frac{0}{0}")}, so L'Hopital's Rule applies.`,
          `Differentiate to get ${tex(`\\frac{${a}k\\cos(${a}x)+${b}}{1}`)}.`,
          `Set ${tex("x=0")} and use ${tex("\\cos(0)=1")} to get ${tex(`${a}k+${b}=${target}`)}.`,
          `Subtract ${tex(String(b))} and divide by ${tex(String(a))} to obtain ${tex(String(k))}.`,
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "dropped-chain-factor",
          answer: String(target - b),
          diagnosis:
            "The sine derivative keeps its inner factor, so omitting it changes the equation used to solve for the unknown coefficient.",
        },
        {
          id: "added-instead-of-subtracting",
          answer: String(target + b),
          diagnosis:
            "Solving the derivative equation requires subtracting the constant term from the target, not adding it.",
        },
        {
          id: "zero-over-zero-as-zero",
          answer: "0",
          diagnosis:
            "Direct substitution gives an indeterminate form, not a numeric value, so the target must be matched through differentiation.",
        },
      ];
      attachSafely(tools, "transfer-lhopital-d2", draft, mistakes);
      return draft;
    } else {
      const levelValue: number = level;
      const patternId = levelValue === 4 ? "transfer-lhopital-d4" : "transfer-lhopital-d3";
      const q = drawInt(rng, 2, 7);
      const d = drawInt(rng, 2, 4);
      const c = q * d;
      let p = drawInt(rng, 2, 7);
      while (p === q) {
        p = drawInt(rng, 2, 7);
      }
      let b = drawInt(rng, 2, 4);
      while (p * b === q) {
        b = drawInt(rng, 2, 4);
      }
      const a = p * b;
      const ans = String(q);
      const distractors = selectDistractors([p, 0, q + 1, q - 1, a, q + 2], q);
      const draft: ProblemDraft = {
        patternId,
        prompt: `A student blindly applied L'Hopital's Rule to ${tex(`\\lim_{x\\to0}\\frac{${a}x+${c}}{${b}x+${d}}`)} and obtained ${tex(String(p))}. What is the correct limit?`,
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: `First check whether substitution at ${tex("x=0")} gives an indeterminate form before differentiating.`,
        steps: [
          `Substitute ${tex("x=0")} to get ${tex(`\\frac{${c}}{${d}}`)}.`,
          "This quotient is determinate because both constant terms are nonzero.",
          `Simplify ${tex(`\\frac{${c}}{${d}}`)} to obtain ${tex(String(q))}.`,
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "blind-lhopital",
          answer: String(p),
          diagnosis:
            "L'Hopital applies only to indeterminate quotients, so direct substitution is required when both constant terms are nonzero at the point.",
        },
        {
          id: "zero-over-zero-as-zero",
          answer: "0",
          diagnosis:
            "Substituting the endpoint directly gives a quotient of the constant terms, not a zero value.",
        },
        {
          id: "derivative-ratio-as-limit",
          answer: String(a),
          diagnosis:
            "The ratio of the slope coefficients is not the limit when the original quotient is determinate.",
        },
      ];
      attachSafely(tools, patternId, draft, mistakes);
      return draft;
    }
  };
}
