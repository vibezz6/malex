import { describe, expect, it } from "vitest";
import { diagnoseMistakeOrFallback } from "./mentor";
import { generateFreshTransferTwin, generateTransferOrBridgeProblem } from "./transferExam";

describe("diagnoseMistakeOrFallback — Topic-Accurate Wrong-Answer Mentoring", () => {
  it("never falls back to generic algebra 'undoes the last move' copy on Place Value or Geometry misses", () => {
    const placeMsg = diagnoseMistakeOrFallback(
      {
        nodeId: "place-value",
        answer: "800",
        acceptableAnswers: [],
        formatConstraint: "evaluated-integer",
      },
      "60",
    );
    expect(placeMsg.toLowerCase()).toContain("column");
    expect(placeMsg.toLowerCase()).not.toContain("undoes the last move");

    const geoMsg = diagnoseMistakeOrFallback(
      {
        nodeId: "circles",
        answer: "25pi",
        acceptableAnswers: [],
      },
      "12",
    );
    expect(geoMsg.toLowerCase()).toContain("formula");
    expect(geoMsg.toLowerCase()).not.toContain("undoes the last move");

    const calcMsg = diagnoseMistakeOrFallback(
      {
        nodeId: "derivatives-power-chain",
        answer: "6x^2",
        acceptableAnswers: [],
      },
      "3x",
    );
    expect(calcMsg.toLowerCase()).toContain("derivative");
    expect(calcMsg.toLowerCase()).not.toContain("undoes the last move");
  });

  it("explains format-only mismatches when the learner's value is mathematically equivalent", () => {
    const unreduced = diagnoseMistakeOrFallback(
      {
        nodeId: "fraction-add-sub",
        answer: "3/4",
        acceptableAnswers: [],
        formatConstraint: "simplified-fraction",
      },
      "6/8",
    );
    expect(unreduced.toLowerCase()).toContain("lowest terms");

    const unfactored = diagnoseMistakeOrFallback(
      {
        nodeId: "factoring-quadratics",
        answer: "(x+2)(x+3)",
        acceptableAnswers: [],
        formatConstraint: "factored-product",
      },
      "x^2 + 5x + 6",
    );
    expect(unfactored.toLowerCase()).toContain("factored");

    const uneval = diagnoseMistakeOrFallback(
      {
        nodeId: "place-value",
        answer: "800",
        acceptableAnswers: [],
        formatConstraint: "evaluated-integer",
      },
      "8 * 100",
    );
    expect(uneval.toLowerCase()).toContain("single final number");
  });

  it("catches opposite-sign slips and factor-of-10 place-value shifts", () => {
    const signFlip = diagnoseMistakeOrFallback(
      {
        nodeId: "integers-negatives",
        answer: "-14",
        acceptableAnswers: [],
        formatConstraint: "evaluated-integer",
      },
      "14",
    );
    expect(signFlip.toLowerCase()).toContain("sign is flipped");

    const tenShift = diagnoseMistakeOrFallback(
      {
        nodeId: "place-value",
        answer: "800",
        acceptableAnswers: [],
        formatConstraint: "evaluated-integer",
      },
      "80",
    );
    expect(tenShift.toLowerCase()).toContain("factor of 10");
  });

  it("still prefers explicit problem mistakePatterns when matched", () => {
    const msg = diagnoseMistakeOrFallback(
      {
        nodeId: "place-value",
        answer: "800",
        acceptableAnswers: [],
        formatConstraint: "evaluated-integer",
        mistakePatterns: [
          {
            id: "bare-digit",
            answer: "8",
            diagnosis: "You reported the bare digit $8$ instead of its hundreds value $800$.",
          },
        ],
      },
      "8",
    );
    expect(msg).toContain("bare digit");
  });

  it("generateFreshTransferTwin returns a distinct Reverse-Transfer prompt for the same hub", () => {
    const first = generateTransferOrBridgeProblem({
      nodeId: "place-value",
      seed: 101,
      difficulty: 3,
      transfer: true,
    });
    const twin = generateFreshTransferTwin({
      currentPrompt: first.problem.prompt,
      nodeId: "place-value",
      seed: 101,
      difficulty: 3,
      transfer: true,
    });
    expect(twin.tag.source).toBe("transfer");
    expect(twin.problem.prompt).not.toBe(first.problem.prompt);
  });
});
