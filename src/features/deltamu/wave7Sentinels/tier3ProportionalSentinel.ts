import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

interface PercentSpec {
  pct: number;
  den: number;
  incNum: number;
  decNum: number;
}

const PERCENT_SPECS: readonly PercentSpec[] = [
  { pct: 10, den: 10, incNum: 11, decNum: 9 },
  { pct: 20, den: 5, incNum: 6, decNum: 4 },
  { pct: 25, den: 4, incNum: 5, decNum: 3 },
  { pct: 50, den: 2, incNum: 3, decNum: 1 },
];

const ITEMS = ["notebook", "backpack", "sketchbook", "water bottle", "compass kit"] as const;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intDistractors(answer: number, candidates: readonly number[]): string[] {
  const seen = new Set<number>([answer]);
  const out: string[] = [];
  for (const value of candidates) {
    if (!Number.isInteger(value) || value <= 0 || seen.has(value)) continue;
    seen.add(value);
    out.push(String(value));
    if (out.length >= 3) return out;
  }
  let offset = 1;
  while (out.length < 3) {
    for (const candidate of [answer + offset, answer - offset]) {
      if (candidate > 0 && !seen.has(candidate)) {
        seen.add(candidate);
        out.push(String(candidate));
        if (out.length >= 3) return out;
      }
    }
    offset += 1;
  }
  return out;
}

export function createTier3ProportionalSentinelGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const spec = tools.pick(rng, PERCENT_SPECS);
      const direction = tools.pick(rng, ["increase", "decrease"] as const);
      const item = tools.pick(rng, ITEMS);
      const factorNum = direction === "increase" ? spec.incNum : spec.decNum;
      const oppositeNum = direction === "increase" ? spec.decNum : spec.incNum;

      const unitPrice = spec.den * tools.randInt(rng, 2, 7);
      const packCount = tools.randInt(rng, 2, 5);
      let targetCount = tools.randInt(rng, 3, 8);
      if (targetCount === packCount) targetCount = packCount + 2;

      const packCost = unitPrice * packCount;
      const scaledBeforePct = unitPrice * targetCount;
      const answerValue = (scaledBeforePct * factorNum) / spec.den;
      const oppositeValue = (scaledBeforePct * oppositeNum) / spec.den;
      const unscaledPct = (packCost * factorNum) / spec.den;
      const answer = String(answerValue);

      const mistakes: MistakePattern[] = [
        {
          id: "t3-forgot-percent-change",
          answer: String(scaledBeforePct),
          diagnosis:
            "Scaled the proportional cost cleanly, but left the percent change unapplied.",
        },
        {
          id: "t3-reversed-percent-direction",
          answer: String(oppositeValue),
          diagnosis:
            "Applied the percent change in the opposite direction from what the problem described.",
        },
        {
          id: "t3-forgot-proportion-scale",
          answer: String(unscaledPct),
          diagnosis:
            "Applied the percent change to the original bundle instead of scaling to the requested quantity.",
        },
      ];

      return tools.attachMentor(
        "sentinel-t3-warmup",
        {
          difficulty: 1,
          prompt:
            `At a constant unit rate, ${packCount} ${item}s cost ` +
            tex(String(packCost)) +
            ` dollars. After scaling to ${targetCount} ${item}s and applying a ` +
            tex(`${spec.pct}\\%`) +
            ` ${direction}, what is the total cost in dollars?`,
          hint: "Find the unit cost first, scale to the target quantity, then apply the percent factor.",
          steps: [
            "Unit cost: " + tex(`${packCost} \\div ${packCount} = ${unitPrice}`) + " dollars per item.",
            "Cost for " +
              tex(String(targetCount)) +
              " items before percent change: " +
              tex(`${unitPrice} \\times ${targetCount} = ${scaledBeforePct}`) +
              " dollars.",
            "Apply the " +
              tex(`${spec.pct}\\%`) +
              ` ${direction}: ` +
              tex(`${scaledBeforePct} \\times \\frac{${factorNum}}{${spec.den}} = ${answerValue}`) +
              " dollars.",
          ],
          answer,
          acceptableAnswers: [answer],
          choices: tools.makeChoices(
            rng,
            answer,
            intDistractors(answerValue, [
              scaledBeforePct,
              oppositeValue,
              unscaledPct,
              answerValue + unitPrice,
              answerValue - unitPrice,
            ]),
          ),
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const first = tools.pick(rng, PERCENT_SPECS);
      const second = tools.pick(rng, PERCENT_SPECS);
      const firstIsIncrease = tools.pick(rng, [true, false] as const);
      const secondIsIncrease = !firstIsIncrease;
      const firstNum = firstIsIncrease ? first.incNum : first.decNum;
      const secondNum = secondIsIncrease ? second.incNum : second.decNum;

      const multiplier = tools.randInt(rng, 2, 6);
      const startAmount = first.den * second.den * multiplier * 5;
      const afterFirst = (startAmount * firstNum) / first.den;
      const answerValue = (afterFirst * secondNum) / second.den;
      const naivePctDelta = (firstIsIncrease ? first.pct : -first.pct) + (secondIsIncrease ? second.pct : -second.pct);
      const naiveRaw = (startAmount * (100 + naivePctDelta)) / 100;
      const naiveValue = Number.isInteger(naiveRaw) ? naiveRaw : startAmount;
      const answer = String(answerValue);

      const firstLabel = firstIsIncrease ? "increases" : "decreases";
      const secondLabel = secondIsIncrease ? "increases" : "decreases";

      const mistakes: MistakePattern[] = [
        {
          id: "t3-naive-combined-percents",
          answer: String(naiveValue),
          diagnosis:
            "Combined the two percent rates directly instead of applying the second percent to the updated amount.",
        },
        {
          id: "t3-stopped-after-first",
          answer: String(afterFirst),
          diagnosis:
            "Stopped after applying the first percent change and omitted the second step.",
        },
        {
          id: "t3-unchanged-base",
          answer: String(startAmount),
          diagnosis:
            "Treated the opposing percent changes as canceling completely back to the starting amount.",
        },
      ];

      return tools.attachMentor(
        "sentinel-t3-core",
        {
          difficulty: 2,
          prompt:
            "A supply batch costs " +
            tex(String(startAmount)) +
            ` dollars. Its price first ${firstLabel} by ` +
            tex(`${first.pct}\\%`) +
            `, and then the new price ${secondLabel} by ` +
            tex(`${second.pct}\\%`) +
            ". What is the final price in dollars?",
          hint: "Apply each percent change sequentially to the updated amount rather than adding or subtracting the percentages.",
          steps: [
            "After the first change: " +
              tex(`${startAmount} \\times \\frac{${firstNum}}{${first.den}} = ${afterFirst}`) +
              " dollars.",
            "Apply the second change to the updated amount: " +
              tex(`${afterFirst} \\times \\frac{${secondNum}}{${second.den}} = ${answerValue}`) +
              " dollars.",
            "The final price is " + tex(String(answerValue)) + " dollars.",
          ],
          answer,
          acceptableAnswers: [answer],
          choices: tools.makeChoices(
            rng,
            answer,
            intDistractors(answerValue, [
              naiveValue,
              afterFirst,
              startAmount,
              answerValue + 10,
              answerValue - 10,
            ]),
          ),
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const spec = tools.pick(rng, PERCENT_SPECS);
    const changeKind = tools.pick(rng, ["discount", "markup"] as const);
    const factorNum = changeKind === "markup" ? spec.incNum : spec.decNum;
    const originalUnit = spec.den * tools.randInt(rng, 2, 9);
    const changedUnit = (originalUnit * factorNum) / spec.den;
    const givenQty = tools.randInt(rng, 2, 5);
    let targetQty = tools.randInt(rng, 3, 8);
    if (targetQty === givenQty) targetQty = givenQty + 2;

    const givenTotal = changedUnit * givenQty;
    const answerValue = originalUnit * targetQty;
    const scaledChanged = changedUnit * targetQty;
    const keptGivenQty = originalUnit * givenQty;
    const answer = String(answerValue);

    const mistakes: MistakePattern[] = [
      {
        id: "t3-scaled-changed-price",
        answer: String(scaledChanged),
        diagnosis:
          "Scaled the post-change unit price instead of recovering the original unit price first.",
      },
      {
        id: "t3-kept-given-quantity",
        answer: String(keptGivenQty),
        diagnosis:
          "Recovered the original cost for the starting quantity instead of scaling to the requested quantity.",
      },
      {
        id: "t3-returned-unit-price",
        answer: String(originalUnit),
        diagnosis:
          "Found the original unit price cleanly, but stopped before multiplying by the requested quantity.",
      },
    ];

    return tools.attachMentor(
      "sentinel-t3-mastery",
      {
        difficulty: 3,
        prompt:
          "After a " +
          tex(`${spec.pct}\\%`) +
          ` ${changeKind} on every item, ` +
          tex(String(givenQty)) +
          " items cost " +
          tex(String(givenTotal)) +
          " dollars in total. How many dollars would " +
          tex(String(targetQty)) +
          " items have cost at the original price before the change?",
        hint: "Find the post-change unit price, invert the percent scale factor to recover the original unit price, then scale.",
        steps: [
          "Post-change unit price: " + tex(`${givenTotal} \\div ${givenQty} = ${changedUnit}`) + " dollars.",
          "Recover the original unit price: " +
            tex(`${changedUnit} \\times \\frac{${spec.den}}{${factorNum}} = ${originalUnit}`) +
            " dollars.",
          "Scale to the target quantity: " +
            tex(`${originalUnit} \\times ${targetQty} = ${answerValue}`) +
            " dollars.",
        ],
        answer,
        acceptableAnswers: [answer],
        choices: tools.makeChoices(
          rng,
          answer,
          intDistractors(answerValue, [
            scaledChanged,
            keptGivenQty,
            originalUnit,
            givenTotal,
            answerValue + originalUnit,
          ]),
        ),
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
