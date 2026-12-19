import { describe, expect, it } from "vitest";
import { KNOWLEDGE_GRAPH } from "./graph";
import { createInitialState } from "./mastery";
import {
  bankWarmupHookXp,
  buildCalibrationPulse,
  buildFogOfWarConstellation,
  WARMUP_HOOK_EVENT_ID,
  WARMUP_HOOK_XP,
} from "./fogOfWar";

describe("P1.6 Fog-of-War & Warm-up Hook engine", () => {
  it("banks +5 XP idempotently for the landing warm-up hook without double-awarding", () => {
    const init = createInitialState(1_000);
    const first = bankWarmupHookXp(init, 2_000);
    expect(first.awarded).toBe(true);
    expect(first.state.lifetimeXp).toBe(WARMUP_HOOK_XP);
    expect(first.state.events[0]?.id).toBe(WARMUP_HOOK_EVENT_ID);
    expect(first.state.events[0]?.xpEarned).toBe(5);

    const second = bankWarmupHookXp(first.state, 3_000);
    expect(second.awarded).toBe(false);
    expect(second.state.lifetimeXp).toBe(WARMUP_HOOK_XP);
    expect(second.state.events).toHaveLength(1);
  });

  it("builds distinct calm calibration pulses for fast, slow, skipped, and missed answers", () => {
    expect(buildCalibrationPulse(3, 4, "correct-fast")).toMatchObject({
      tone: "ok",
      label: "Tier 4 ↑",
    });
    expect(buildCalibrationPulse(10, 10, "correct-fast")).toMatchObject({
      tone: "ok",
      label: "Tier 10 ✓",
    });
    expect(buildCalibrationPulse(3, 3, "correct-slow")).toMatchObject({
      tone: "accent",
    });
    expect(buildCalibrationPulse(3, 2, "skipped")).toMatchObject({
      tone: "neutral",
      label: "Frontier signal",
    });
    expect(buildCalibrationPulse(2, 1, "incorrect")).toMatchObject({
      tone: "neutral",
      label: "Frontier edge",
    });
  });

  it("maps every knowledge graph node into valid constellation coordinates for Day-0 learners", () => {
    const constellation = buildFogOfWarConstellation({
      completedAt: 1000,
      masteredNodeIds: [],
      frontierNodeIds: ["place-value"],
      records: [],
    });

    expect(constellation.nodes).toHaveLength(KNOWLEDGE_GRAPH.length);
    expect(constellation.creditedCount).toBe(0);
    expect(constellation.frontierCount).toBe(1);
    expect(constellation.unchartedCount).toBe(KNOWLEDGE_GRAPH.length - 1);
    expect(constellation.breachTier).toBe(1);

    for (const star of constellation.nodes) {
      expect(Number.isFinite(star.x)).toBe(true);
      expect(Number.isFinite(star.y)).toBe(true);
      expect(star.x).toBeGreaterThan(0);
      expect(star.x).toBeLessThan(constellation.width);
      expect(star.y).toBeGreaterThan(0);
      expect(star.y).toBeLessThan(constellation.height);
    }
  });

  it("illuminates credited paths and breach filaments for mid-progression placement", () => {
    const constellation = buildFogOfWarConstellation({
      completedAt: 2000,
      masteredNodeIds: ["place-value", "multi-digit-ops", "order-of-ops"],
      frontierNodeIds: ["factors-multiples", "integers-negatives"],
      records: [],
    });

    expect(constellation.creditedCount).toBe(3);
    expect(constellation.frontierCount).toBe(2);
    expect(constellation.filaments.some((f) => f.kind === "lit")).toBe(true);
    expect(constellation.filaments.some((f) => f.kind === "breach")).toBe(true);
    expect(constellation.filaments.some((f) => f.kind === "fog")).toBe(true);
  });
});
