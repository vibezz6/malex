import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intDistractors(ans: number, wrongs: number[]): string[] {
  const used = new Set<number>([ans]);
  const out: string[] = [];
  const candidates: number[] = [
    ...wrongs,
    ans + 1,
    ans - 1,
    ans + 2,
    ans - 2,
    ans + 3,
    ans - 3,
    ans + 5,
    ans - 5,
    ans + 10,
    ans - 10,
    ans + 20,
    ans + 25,
    ans * 2,
    ans + 50,
  ];
  for (const w of candidates) {
    if (!Number.isInteger(w) || w < 0 || used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 6) break;
  }
  return out;
}

export function createPercentChangeTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel =
      difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const isDiscount = tools.pick(rng, [true, false]);
      const percent = isDiscount
        ? tools.pick(rng, [20, 25, 50] as const)
        : tools.pick(rng, [10, 20, 25, 50] as const);
      const orig = tools.randInt(rng, 2, 12) * 20;
      const scale = isDiscount ? 100 - percent : 100 + percent;
      const finalVal = (orig * scale) / 100;
      const trapScale = isDiscount ? 100 + percent : 100 - percent;
      const trapVal = (finalVal * trapScale) / 100;
      const ans = String(orig);
      const mistakes: MistakePattern[] = [
        {
          id: "applied-percent-to-final",
          answer: String(trapVal),
          diagnosis:
            "The percent acts on the original value rather than on the final value, so divide by the scale factor instead of reversing the percent on the final amount.",
        },
        {
          id: "reported-final-value",
          answer: String(finalVal),
          diagnosis:
            "The question asks for the starting value, so undo the change rather than reporting the value after the change.",
        },
      ];
      return tools.attachMentor(
        "transfer-percent-change-d1",
        {
          prompt: isDiscount
            ? "A price was discounted by " +
              tex(percent + "\\%") +
              " and now equals " +
              tex(String(finalVal)) +
              ". What was the original price?"
            : "A value increased by " +
              tex(percent + "\\%") +
              " to become " +
              tex(String(finalVal)) +
              ". What was the original value?",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(orig, [
              finalVal,
              orig + percent,
              orig - percent,
              orig + 10,
              orig - 10,
            ]),
          ),
          hint:
            "Undo the change by dividing " +
            tex(String(finalVal)) +
            " by the scale factor for a " +
            tex(percent + "\\%") +
            " change.",
          steps: [
            isDiscount
              ? "A discount of " +
                tex(percent + "\\%") +
                " leaves " +
                tex(scale + "\\%") +
                " of the original value."
              : "An increase of " +
                tex(percent + "\\%") +
                " makes the final value " +
                tex(scale + "\\%") +
                " of the original value.",
            "Divide " +
              tex(String(finalVal)) +
              " by " +
              tex(scale + " / 100") +
              " to undo the change.",
            "The original value is " + tex(String(orig)) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const B = tools.randInt(rng, 1, 4) * 400;
      const p = tools.pick(rng, [10, 20, 25, 30, 40, 50] as const);
      const qCandidates = [10, 20, 25, 30, 40, 50].filter((q) => {
        const upCheck = (B * (100 + p)) / 100;
        const finalCheck = (upCheck * (100 - q)) / 100;
        const naiveCheck = (B * (100 + p - q)) / 100;
        return (
          finalCheck !== B && finalCheck !== naiveCheck && finalCheck !== upCheck
        );
      });
      const q = tools.pick(rng, qCandidates);
      const afterUp = (B * (100 + p)) / 100;
      const finalVal = (afterUp * (100 - q)) / 100;
      const naiveVal = (B * (100 + p - q)) / 100;
      const onlyDecrease = (B * (100 - q)) / 100;
      const ans = String(finalVal);
      const mistakes: MistakePattern[] = [
        {
          id: "added-percents",
          answer: String(naiveVal),
          diagnosis:
            "Percent changes do not combine by adding the two percents, because the second change acts on the changed value rather than on the starting value.",
        },
        {
          id: "stopped-after-rise",
          answer: String(afterUp),
          diagnosis:
            "Both changes must be applied, and the second change acts on the increased value rather than on the starting value.",
        },
      ];
      return tools.attachMentor(
        "transfer-percent-change-d2",
        {
          prompt:
            "A quantity starts at " +
            tex(String(B)) +
            ". It increases by " +
            tex(p + "\\%") +
            ", and then the new value decreases by " +
            tex(q + "\\%") +
            ". What is the final value?",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(finalVal, [naiveVal, afterUp, B, onlyDecrease]),
          ),
          hint:
            "Apply the " +
            tex(p + "\\%") +
            " rise first, then apply the " +
            tex(q + "\\%") +
            " fall to the increased value.",
          steps: [
            "After a " +
              tex(p + "\\%") +
              " increase, the value becomes " +
              tex(String(afterUp)) +
              ".",
            "The " +
              tex(q + "\\%") +
              " decrease acts on " +
              tex(String(afterUp)) +
              ", not on the starting value.",
            "So the final value is " + tex(String(finalVal)) + ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const B = tools.randInt(rng, 2, 9) * 100;
    const p = tools.pick(rng, [10, 20, 30, 40, 50] as const);
    const afterUp = (B * (100 + p)) / 100;
    const afterDown = (afterUp * (100 - p)) / 100;
    const loss = B - afterDown;
    const ans = String(loss);
    const mistakes: MistakePattern[] = [
      {
        id: "claimed-no-loss",
        answer: "0",
        diagnosis:
          "Equal percent rises and falls do not cancel, because the fall acts on a larger value than the rise did.",
      },
      {
        id: "used-one-percent",
        answer: String((B * p) / 100),
        diagnosis:
          "The loss comes from how the two changes interact, not from taking a single percent of the starting value.",
      },
    ];
    return tools.attachMentor(
      "transfer-percent-change-d3",
      {
        prompt:
          "A student claims that raising a value of " +
          tex(String(B)) +
          " by " +
          tex(p + "\\%") +
          " and then lowering the result by " +
          tex(p + "\\%") +
          " returns to " +
          tex(String(B)) +
          ". By how much does the final value fall short of the starting value?",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          intDistractors(loss, [0, (B * p) / 100, afterDown, B, afterUp]),
        ),
        hint:
          "Track the value after each change separately. The lowering acts on the increased value, not on the starting value.",
        steps: [
          "After the rise by " +
            tex(p + "\\%") +
            ", the value becomes " +
            tex(String(afterUp)) +
            ".",
          "Lowering that increased value by " +
            tex(p + "\\%") +
            " gives " +
            tex(String(afterDown)) +
            ".",
          "The shortfall is " +
            tex(String(B) + " - " + String(afterDown) + " = " + String(loss)) +
            ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
