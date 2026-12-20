import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

export function createConditionalProbabilityBayesGenerator(
  tools: CalcExpansionTools,
) {
  const { randInt, makeChoices, attachMentor, formatFrac } = tools;

  return (rng: Rng, difficulty?: DifficultyLevel, patternId?: string): ProblemDraft => {
    const resolved: DifficultyLevel =
      patternId === "conditional-probability-bayes-warmup"
        ? 1
        : patternId === "conditional-probability-bayes-core"
          ? 2
          : patternId === "conditional-probability-bayes-mastery"
            ? 3
            : difficulty ?? (rng() < 0.34 ? 1 : rng() < 0.67 ? 2 : 3);
    if (resolved === 1) {
      let total = 6;
      let both = 2;
      let answer = "";
      let complement = "";
      let plusOne = "";
      let shiftedDenom = "";
      let combined = "";

      while (true) {
        total = randInt(rng, 6, 12);
        both = randInt(rng, 2, total - 2);
        answer = formatFrac(both, total);
        complement = formatFrac(total - both, total);
        plusOne = formatFrac(both + 1, total);
        shiftedDenom = formatFrac(both, total - 1);
        combined = formatFrac(both + 1, total + 1);
        if (
          new Set([answer, complement, plusOne, shiftedDenom, combined]).size ===
          5
        ) {
          break;
        }
      }

      const mistakes: MistakePattern[] = [
        {
          id: "conditional-probability-bayes-warmup-complement",
          answer: complement,
          diagnosis:
            "Used the complement of the desired conditional probability instead of dividing the joint count by the conditioning count.",
        },
        {
          id: "conditional-probability-bayes-warmup-plus-one",
          answer: plusOne,
          diagnosis:
            "Changed the joint count without a justification from the given information.",
        },
        {
          id: "conditional-probability-bayes-warmup-shifted-denominator",
          answer: shiftedDenom,
          diagnosis:
            "Changed the conditioning count instead of using the count given for the conditioning event.",
        },
      ];

      const draft: ProblemDraft = {
        prompt: `A group has $${total}$ members. Exactly $${both}$ members satisfy both conditions A and B. The conditioning event B has count $${total}$. Find $P(A \\mid B)$ as a simplified fraction.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          complement,
          plusOne,
          shiftedDenom,
          combined,
        ]),
        hint: "For a conditional probability based on counts, divide the count satisfying both conditions by the count for the conditioning event.",
        steps: [
          `Identify the joint count as $${both}$ and the conditioning count as $${total}$.`,
          `Divide the joint count by the conditioning count to get $\\frac{${both}}{${total}}$.`,
          `Simplify $\\frac{${both}}{${total}}$ to obtain ${answer}.`,
        ],
        formatConstraint: "simplified-fraction",
      };

      return attachMentor("conditional-probability-bayes-warmup", draft, mistakes);
    }

    if (resolved === 3) {
      let sensitivity = 6;
      let prevalence = 4;
      let falsePositive = 3;
      let answer = "";
      let likelihoodAnswer = "";
      let priorAnswer = "";
      let wrongWeightAnswer = "";
      let complementAnswer = "";

      while (true) {
        sensitivity = randInt(rng, 2, 9);
        prevalence = randInt(rng, 2, 8);
        falsePositive = randInt(rng, 1, 9);
        const numerator = sensitivity * prevalence;
        const denominator =
          sensitivity * prevalence + falsePositive * (10 - prevalence);
        answer = formatFrac(numerator, denominator);
        likelihoodAnswer = formatFrac(sensitivity, 10);
        priorAnswer = formatFrac(prevalence, 10);
        wrongWeightAnswer = formatFrac(
          sensitivity * prevalence,
          sensitivity * prevalence + falsePositive * sensitivity,
        );
        complementAnswer = formatFrac(
          falsePositive * (10 - prevalence),
          denominator,
        );
        if (
          new Set([
            answer,
            likelihoodAnswer,
            priorAnswer,
            wrongWeightAnswer,
            complementAnswer,
          ]).size === 5
        ) {
          break;
        }
      }

      const mistakes: MistakePattern[] = [
        {
          id: "conditional-probability-bayes-mastery-likelihood",
          answer: likelihoodAnswer,
          diagnosis:
            "Reported the detection rate given the condition instead of updating it with the prior information.",
        },
        {
          id: "conditional-probability-bayes-mastery-prior",
          answer: priorAnswer,
          diagnosis:
            "Reported the prior frequency of the condition instead of conditioning on the positive result.",
        },
        {
          id: "conditional-probability-bayes-mastery-wrong-weight",
          answer: wrongWeightAnswer,
          diagnosis:
            "Weighted the evidence incorrectly by using a swapped or inconsistent pairing of prior and likelihood information.",
        },
      ];

      const draft: ProblemDraft = {
        prompt: `Let A be a condition that occurs in $${prevalence}$ out of every ten people. A test detects the condition in $${sensitivity}$ out of every ten people who have it, and gives a positive result for $${falsePositive}$ out of every ten people who do not have it. Given a positive result, find $P(A \\mid +)$ as a simplified fraction.`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [
          likelihoodAnswer,
          priorAnswer,
          wrongWeightAnswer,
          complementAnswer,
        ]),
        hint: "Use Bayes' rule: compare the positive-result weight for people with the condition with the total positive-result weight.",
        steps: [
          `The prior count for the condition is $${prevalence}$ out of ten, and the detection rate is $${sensitivity}$ out of ten.`,
          `The positive-result weight with the condition is $${sensitivity * prevalence}$, while the positive-result weight without it is $${falsePositive * (10 - prevalence)}$.`,
          `Apply Bayes' rule: $\\frac{${sensitivity * prevalence}}{${sensitivity * prevalence + falsePositive * (10 - prevalence)}}$, which simplifies to ${answer}.`,
        ],
        formatConstraint: "simplified-fraction",
      };

      return attachMentor("conditional-probability-bayes-mastery", draft, mistakes);
    }

    let total = 8;
    let special = 4;
    let answer = "";
    let independentAnswer = "";
    let secondOnlyAnswer = "";
    let firstOnlyAnswer = "";
    let inflatedAnswer = "";

    while (true) {
      total = randInt(rng, 7, 12);
      special = randInt(rng, 3, total - 2);
      answer = formatFrac(special * (special - 1), total * (total - 1));
      independentAnswer = formatFrac(special * special, total * total);
      secondOnlyAnswer = formatFrac(special - 1, total - 1);
      firstOnlyAnswer = formatFrac(special, total);
      inflatedAnswer = formatFrac(
        (special + 1) * special,
        total * (total - 1),
      );
      if (
        new Set([
          answer,
          independentAnswer,
          secondOnlyAnswer,
          firstOnlyAnswer,
          inflatedAnswer,
        ]).size === 5
      ) {
        break;
      }
    }

    const mistakes: MistakePattern[] = [
      {
        id: "conditional-probability-bayes-core-independent",
        answer: independentAnswer,
        diagnosis:
          "Treated the draws as independent even though drawing without replacement changes the second probability.",
        },
      {
        id: "conditional-probability-bayes-core-second-only",
        answer: secondOnlyAnswer,
        diagnosis:
          "Used only the conditional probability for the second draw and omitted the probability of the first draw.",
        },
      {
        id: "conditional-probability-bayes-core-first-only",
        answer: firstOnlyAnswer,
        diagnosis:
          "Used only the probability of the first draw and omitted the updated probability for the second draw.",
        },
      {
        id: "conditional-probability-bayes-core-inflated",
        answer: inflatedAnswer,
        diagnosis:
          "Increased the count of special items for the second draw instead of decreasing it after a special item is removed.",
      },
    ];

    const draft: ProblemDraft = {
      prompt: `A bag contains $${total}$ items, of which $${special}$ are marked A. Two items are drawn without replacement. Find the probability that both drawn items are marked A as a simplified fraction.`,
      answer,
      acceptableAnswers: [answer],
      choices: makeChoices(rng, answer, [
        independentAnswer,
        secondOnlyAnswer,
        firstOnlyAnswer,
        inflatedAnswer,
      ]),
      hint: "Multiply the probability for the first draw by the updated conditional probability for the second draw.",
      steps: [
        `The probability that the first item is marked A is $\\frac{${special}}{${total}}$.`,
        `After one marked item is removed, the probability that the second item is marked A is $\\frac{${special - 1}}{${total - 1}}$.`,
        `Multiply and simplify $\\frac{${special}}{${total}} \\cdot \\frac{${special - 1}}{${total - 1}}$ to obtain ${answer}.`,
      ],
      formatConstraint: "simplified-fraction",
    };

    return attachMentor("conditional-probability-bayes-core", draft, mistakes);
  };
}
