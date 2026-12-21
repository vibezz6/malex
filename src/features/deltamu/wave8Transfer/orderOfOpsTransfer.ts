import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function distinctIntDistractors(ans: number, candidates: readonly number[]): string[] {
  const used = new Set<number>([ans]);
  const out: string[] = [];
  const extras: number[] = [ans + 1, ans - 1, ans + 2, ans - 2, ans + 3, ans - 3, ans + 4, ans - 4, ans + 5, ans - 5];
  for (const w of [...candidates, ...extras]) {
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 6) break;
  }
  return out;
}

export function createOrderOfOpsTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const form = tools.pick(rng, ["add-mul", "paren"] as const);
      if (form === "add-mul") {
        const a = tools.randInt(rng, 2, 4);
        const b = tools.randInt(rng, 2, 4);
        const k = a + b + 1;
        const target = a + b * k;
        const ans = String(k);
        const leftRightAns = b + 1;
        const forgetDivideAns = b * k;
        const mistakes: MistakePattern[] = [
          {
            id: "left-to-right-grouping",
            answer: String(leftRightAns),
            diagnosis: "Addition was evaluated before multiplication, so the constant was grouped with the coefficient instead of being subtracted first.",
          },
          {
            id: "forgot-divide-by-coefficient",
            answer: String(forgetDivideAns),
            diagnosis: "The constant was removed but the unknown was not divided by its coefficient after multiplication was undone.",
          },
        ];
        return tools.attachMentor(
          "transfer-order-of-ops-d1",
          {
            prompt:
              "Solve " + tex(a + " + " + b + "*k = " + target) + " for " + tex("k") + ". Multiplication binds tighter than addition, so undo the operations in reverse order.",
            answer: ans,
            acceptableAnswers: [ans],
            choices: tools.makeChoices(rng, ans, distinctIntDistractors(k, [leftRightAns, forgetDivideAns])),
            hint: "Subtract the constant first, then divide by the coefficient of " + tex("k") + ".",
            steps: [
              "Subtract " + tex(String(a)) + " from both sides to get " + tex(b + "*k = " + (target - a)) + ".",
              "Divide by " + tex(String(b)) + " to obtain " + tex("k = " + k) + ".",
            ],
            formatConstraint: "evaluated-integer",
          },
          mistakes,
        );
      }
      const a = tools.randInt(rng, 2, 4);
      const t = tools.randInt(rng, 1, 2);
      const b = a * t;
      const k = tools.randInt(rng, 2, 8);
      const c = tools.randInt(rng, 2, 6);
      const target = a * (k + b) - c;
      const ans = String(k);
      const dropParenAns = k + t * (a - 1);
      const forgetInnerAns = k + b;
      const mistakes: MistakePattern[] = [
        {
          id: "dropped-parentheses-distribution",
          answer: String(dropParenAns),
          diagnosis: "The parentheses were opened too early, so the outside factor was applied only to the unknown and not to the whole grouped sum.",
        },
        {
          id: "forgot-remove-inner-constant",
          answer: String(forgetInnerAns),
          diagnosis: "Division by the outside factor was done but the constant inside the parentheses was never removed.",
        },
      ];
      return tools.attachMentor(
        "transfer-order-of-ops-d1",
        {
          prompt:
            "Solve " + tex(a + "*(k + " + b + ") - " + c + " = " + target) + " for " + tex("k") + ". The grouped sum inside the parentheses is multiplied as one unit.",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, distinctIntDistractors(k, [dropParenAns, forgetInnerAns])),
          hint: "Add the subtracted constant first, then divide by the outside factor, then remove the constant inside the parentheses.",
          steps: [
            "Add " + tex(String(c)) + " to both sides to get " + tex(a + "*(k + " + b + ") = " + (target + c)) + ".",
            "Divide by " + tex(String(a)) + " to get " + tex("k + " + b + " = " + (k + b)) + ".",
            "Subtract " + tex(String(b)) + " to obtain " + tex("k = " + k) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const a = tools.randInt(rng, 2, 6);
      let b = tools.randInt(rng, 2, 7);
      const c = tools.randInt(rng, 2, 5);
      if (a + b * c === a * (c - 1)) {
        b = b + 1;
      }
      const diff = a * (c - 1);
      const groupedValue = (a + b) * c;
      const ungroupedValue = a + b * c;
      const sumValue = groupedValue + ungroupedValue;
      const ans = String(diff);
      const mistakes: MistakePattern[] = [
        {
          id: "sum-instead-of-difference",
          answer: String(sumValue),
          diagnosis: "The two values were combined by addition instead of taking the grouped value minus the ungrouped value.",
        },
        {
          id: "dropped-parentheses",
          answer: "0",
          diagnosis: "Removing the parentheses made both expressions look the same, so the grouping difference was erased.",
        },
      ];
      return tools.attachMentor(
        "transfer-order-of-ops-d2",
        {
          prompt:
            "Compute the difference between the grouped expression " +
            tex("(" + a + " + " + b + ") * " + c) +
            " and the ungrouped expression " +
            tex(a + " + " + b + "*" + c) +
            ", taking the grouped value minus the ungrouped value.",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(rng, ans, distinctIntDistractors(diff, [sumValue, 0, ungroupedValue, groupedValue])),
          hint: "Evaluate the parentheses first in the grouped expression, but evaluate multiplication before addition in the ungrouped expression.",
          steps: [
            "Grouped: " + tex("(" + a + " + " + b + ") * " + c + " = " + (a + b) + "*" + c + " = " + groupedValue) + ".",
            "Ungrouped: " + tex(a + " + " + b + "*" + c + " = " + a + " + " + (b * c) + " = " + ungroupedValue) + ".",
            "Difference: " + tex(groupedValue + " - " + ungroupedValue + " = " + diff) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const a = tools.randInt(rng, 4, 9);
    const b = tools.randInt(rng, 2, 4);
    const d = tools.randInt(rng, 1, 3);
    const inner = tools.randInt(rng, 2, 4);
    const c = d + inner;
    const e = tools.randInt(rng, 1, 7);
    const trueValue = a - b * inner + e;
    const leftRightValue = (a - b) * inner + e;
    const droppedMinusValue = a - b * (c + d) + e;
    const ans = String(trueValue);
    const mistakes: MistakePattern[] = [
      {
        id: "left-to-right-before-multiplication",
        answer: String(leftRightValue),
        diagnosis: "Subtraction was done before multiplication, so the first two terms were grouped and multiplied together too soon.",
      },
      {
        id: "dropped-negative-in-distribution",
        answer: String(droppedMinusValue),
        diagnosis: "The negative sign was lost when distributing over the subtraction, turning a subtraction inside the parentheses into an addition.",
      },
    ];
    return tools.attachMentor(
      "transfer-order-of-ops-d3",
      {
        prompt:
          "A student evaluated " +
          tex(a + " - " + b + " * (" + c + " - " + d + ") + " + e) +
          " by first subtracting " +
          tex(String(b)) +
          " from " +
          tex(String(a)) +
          " and then multiplying by the parenthesized factor, claiming the value is " +
          tex(String(leftRightValue)) +
          ". Find the true value of the expression.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distinctIntDistractors(trueValue, [leftRightValue, droppedMinusValue])),
        hint: "Evaluate the parentheses first, then the product, then the addition and subtraction from left to right.",
        steps: [
          "Parentheses first: " + tex(c + " - " + d + " = " + inner) + ".",
          "Multiplication next: " + tex(b + " * " + inner + " = " + (b * inner)) + ".",
          "Then left to right: " + tex(a + " - " + (b * inner) + " + " + e + " = " + trueValue) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
