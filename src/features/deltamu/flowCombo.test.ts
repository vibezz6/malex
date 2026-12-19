import { describe, expect, it } from "vitest";
import {
  advanceFlowCombo,
  computeFlowBonusXp,
  INITIAL_FLOW_COMBO,
  multiplierForStreak,
} from "./flowCombo";

describe("flowCombo (Tactile Flow Multiplier + Flow Shield)", () => {
  it("escalates multiplier across unassisted fast/steady streaks and activates Flow Shield at 4", () => {
    let flow = INITIAL_FLOW_COMBO;
    for (let i = 1; i <= 6; i++) {
      flow = advanceFlowCombo(flow, { correct: true, fluency: i % 2 === 0 ? "steady" : "fast" });
      expect(flow.streak).toBe(i);
      expect(flow.shieldActive).toBe(i >= 4);
      expect(flow.shieldAbsorbed).toBe(false);
    }
    expect(flow.multiplier).toBe(2);
    expect(flow.maxStreak).toBe(6);
  });

  it("holds streak steady on slow or assisted solves without breaking flow", () => {
    let flow = INITIAL_FLOW_COMBO;
    flow = advanceFlowCombo(flow, { correct: true, fluency: "fast" });
    flow = advanceFlowCombo(flow, { correct: true, fluency: "fast" });
    expect(flow.streak).toBe(2);
    expect(flow.multiplier).toBe(1.25);

    flow = advanceFlowCombo(flow, { correct: true, fluency: "slow" });
    expect(flow.streak).toBe(2);
    flow = advanceFlowCombo(flow, { correct: true, fluency: "fast", assisted: true });
    expect(flow.streak).toBe(2);
  });

  it("absorbs first miss with Flow Shield instead of resetting to zero", () => {
    let flow = INITIAL_FLOW_COMBO;
    for (let i = 0; i < 5; i++) {
      flow = advanceFlowCombo(flow, { correct: true, fluency: "fast" });
    }
    expect(flow.shieldActive).toBe(true);

    const absorbed = advanceFlowCombo(flow, { correct: false, fluency: "steady" });
    expect(absorbed.shieldAbsorbed).toBe(true);
    expect(absorbed.streak).toBe(2);
    expect(absorbed.multiplier).toBe(1.25);
    expect(absorbed.shieldActive).toBe(false);

    // Second miss without shield resets cleanly to 0
    const broken = advanceFlowCombo(absorbed, { correct: false, fluency: "steady" });
    expect(broken.streak).toBe(0);
    expect(broken.shieldAbsorbed).toBe(false);
  });

  it("computes conservative calibrated flow XP bonuses", () => {
    expect(multiplierForStreak(0)).toBe(1);
    expect(computeFlowBonusXp(4, 1)).toBe(0);
    expect(computeFlowBonusXp(4, 1.25)).toBe(1);
    expect(computeFlowBonusXp(4, 1.5)).toBe(2);
    expect(computeFlowBonusXp(4, 2)).toBe(4);
  });
});
