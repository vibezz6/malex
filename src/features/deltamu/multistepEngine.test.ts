import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createInitialState, recordMultistepSynthesis, retrievability } from "./mastery";
import {
  getMissingMultistepPrereqs,
  isMultistepUnlocked,
  listUnlockedMultistepTasks,
  MULTISTEP_SEED_CATALOG,
  pickScheduledMultistepTask,
} from "./multistepRegistry";
import {
  mergeDeltaMuStates,
  parseDeltaMuBackupJson,
  recordMultistepCompletion,
  sanitizeCompletedMultisteps,
} from "./storage";
import { buildTaskFeed } from "./taskFeed";
import type { NodeMastery } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

function makeMastered(
  nodeId: string,
  now: number,
  overrides: Partial<NodeMastery> = {},
): NodeMastery {
  return {
    nodeId,
    status: "mastered",
    masteryScore: 100,
    stabilityDays: 6,
    reps: 4,
    lapses: 0,
    lastReviewedAt: now - DAY_MS,
    dueAt: now + 5 * DAY_MS,
    avgResponseMs: 8000,
    updatedAt: now - DAY_MS,
    everMastered: true,
    ...overrides,
  };
}

describe("Multistep Unlocking, Scheduling, FIRe Credit, Persistence & Bundle Isolation", () => {
  it("unlocks a Multistep task strictly when all requiredNodeIds are mastered and keeps beginners uncluttered", () => {
    const now = 1_750_000_000_000;
    const beginner = createInitialState(now);
    beginner.diagnosticCompletedAt = now;
    beginner.mastery["place-value"] = makeMastered("place-value", now);
    beginner.mastery["order-of-ops"] = makeMastered("order-of-ops", now);

    expect(listUnlockedMultistepTasks(beginner)).toEqual([]);
    expect(pickScheduledMultistepTask(beginner, now)).toBeNull();
    expect(buildTaskFeed(beginner, now).some((t) => t.kind === "multistep")).toBe(false);

    // Partial Tier IV mastery stays locked
    const t4Task = MULTISTEP_SEED_CATALOG[0]!;
    beginner.mastery["algebra-expressions"] = makeMastered("algebra-expressions", now);
    beginner.mastery["integer-exponents"] = makeMastered("integer-exponents", now);
    expect(isMultistepUnlocked(t4Task, beginner)).toBe(false);
    expect(getMissingMultistepPrereqs(t4Task, beginner)).toEqual(["like-terms-distributive"]);

    // Mastering the final prerequisite unlocks Tier IV Multistep tasks and schedules one on /today
    beginner.mastery["like-terms-distributive"] = makeMastered("like-terms-distributive", now);
    expect(isMultistepUnlocked(t4Task, beginner)).toBe(true);
    const unlockedSlugs = listUnlockedMultistepTasks(beginner).map((t) => t.slug);
    expect(unlockedSlugs).toContain(t4Task.slug);
    expect(unlockedSlugs).toContain("ms-t4-distributive-eval-chain");
    const picked = pickScheduledMultistepTask(beginner, now);
    expect(picked).not.toBeNull();
    expect(unlockedSlugs).toContain(picked!.task.slug);
    const feed = buildTaskFeed(beginner, now);
    const msTask = feed.find((t) => t.kind === "multistep");
    expect(msTask?.href).toBe(`/session/multistep/${picked!.task.slug}`);
  });

  it("prioritizes highest unlocked uncompleted tier and only resurfaces completed tasks when decayed after 7 days", () => {
    const now = 1_750_000_000_000;
    let state = createInitialState(now);
    state.diagnosticCompletedAt = now;

    // Master both Tier IV and Tier V Multistep prerequisites
    for (const id of [
      "algebra-expressions",
      "like-terms-distributive",
      "integer-exponents",
      "two-step-equations",
      "slope-intercept",
      "graphing-lines",
    ]) {
      state.mastery[id] = makeMastered(id, now);
    }

    // Highest unlocked uncompleted tier (Tier V) is picked first (both Wave 13 & Seed unlocked)
    const firstPick = pickScheduledMultistepTask(state, now);
    expect(firstPick?.task.tier).toBe(5);
    expect(firstPick?.task.slug).toBe("ms-t5-parallel-line-construction");

    // Completing first Tier V task advances to the remaining Tier V task
    state = recordMultistepCompletion(state, "ms-t5-parallel-line-construction", 100, now);
    expect(pickScheduledMultistepTask(state, now)?.task.slug).toBe(
      "multistep-t5-linear-model-intersection",
    );

    // After completing all unlocked Tier V tasks, Tier IV uncompleted is scheduled next
    state = recordMultistepCompletion(state, "multistep-t5-linear-model-intersection", 100, now);
    expect(pickScheduledMultistepTask(state, now)?.task.tier).toBe(4);

    // After completing every unlocked task recently, nothing is spammed
    for (const unlocked of listUnlockedMultistepTasks(state)) {
      state = recordMultistepCompletion(state, unlocked.slug, 100, now);
    }
    expect(pickScheduledMultistepTask(state, now + 2 * DAY_MS)).toBeNull();

    // 10 days later when memory has decayed (R < 0.88), resurfaces as a refresh
    const later = now + 10 * DAY_MS;
    const refresh = pickScheduledMultistepTask(state, later);
    expect(refresh?.reason).toBe("refresh");
    expect(refresh?.task.slug).toBeTruthy();
  });

  it("cascades FIRe stability credit across primary node, all synthesized nodes, and transitive prerequisites", () => {
    const now = 1_750_000_000_000;
    const stale = now - 6 * DAY_MS;
    const state = createInitialState(now);

    // Make Tier V nodes + Tier I/IV ancestors overdue
    for (const id of [
      "place-value",
      "order-of-ops",
      "integers-negatives",
      "one-step-equations",
      "two-step-equations",
      "slope-intercept",
      "graphing-lines",
    ]) {
      state.mastery[id] = makeMastered(id, now, {
        stabilityDays: 3,
        lastReviewedAt: stale,
        dueAt: now - DAY_MS,
      });
    }

    const rGraphBefore = retrievability(state.mastery["graphing-lines"], now);
    const rTwoStepBefore = retrievability(state.mastery["two-step-equations"], now);
    expect(rGraphBefore).toBeLessThan(0.75);
    expect(rTwoStepBefore).toBeLessThan(0.75);

    const outcome = recordMultistepSynthesis(state, {
      primaryNodeId: "slope-intercept",
      synthesizedNodeIds: ["two-step-equations", "slope-intercept", "graphing-lines"],
      xpReward: 26,
      totalResponseMs: 36_000,
      assisted: false,
      now,
    });

    expect(outcome.xpEarned).toBe(26);
    expect(outcome.event.kind).toBe("review");
    expect(outcome.event.xpEarned).toBe(26);
    expect(outcome.fireCreditedNodeIds).toContain("two-step-equations");
    expect(outcome.fireCreditedNodeIds).toContain("graphing-lines");
    expect(outcome.fireDetails.length).toBeGreaterThanOrEqual(2);
    expect(outcome.state.mastery["graphing-lines"]!.stabilityDays).toBeGreaterThan(3);
    expect(outcome.state.mastery["two-step-equations"]!.stabilityDays).toBeGreaterThan(3);
    expect(retrievability(outcome.state.mastery["graphing-lines"], now)).toBeGreaterThan(
      rGraphBefore,
    );

    // Assisted completion caps XP and skips unassisted FIRe boost
    const assistedOutcome = recordMultistepSynthesis(state, {
      primaryNodeId: "slope-intercept",
      synthesizedNodeIds: ["two-step-equations", "slope-intercept", "graphing-lines"],
      xpReward: 26,
      totalResponseMs: 36_000,
      assisted: true,
      now,
    });
    expect(assistedOutcome.xpEarned).toBeLessThan(26);
    expect(assistedOutcome.fireCreditedNodeIds).toEqual([]);
  });

  it("persists, sanitizes, backs up, and merges completedMultisteps cleanly with older backups", () => {
    const now = 1_750_000_000_000;
    let local = createInitialState(now);
    local = recordMultistepCompletion(local, "multistep-t4-exponent-power-chain", 67, now);
    local = recordMultistepCompletion(local, "multistep-t4-exponent-power-chain", 100, now + 5000);
    expect(local.completedMultisteps?.["multistep-t4-exponent-power-chain"]).toEqual({
      completions: 2,
      lastCompletedAt: now + 5000,
      bestAccuracyPct: 100,
    });

    // Reject invalid slugs cleanly
    expect(sanitizeCompletedMultisteps({ "BAD SLUG!": { completions: 1, lastCompletedAt: now, bestAccuracyPct: 100 } })).toEqual({});

    // Round-trip through backup parser
    const parsed = parseDeltaMuBackupJson(local);
    expect(parsed?.completedMultisteps?.["multistep-t4-exponent-power-chain"]?.completions).toBe(2);

    // Backward-compatible with legacy backup lacking completedMultisteps
    const legacy = { ...local };
    delete legacy.completedMultisteps;
    expect(parseDeltaMuBackupJson(legacy)?.completedMultisteps).toEqual({});

    // Merge keeps max completions & accuracy across devices
    const remote = recordMultistepCompletion(
      createInitialState(now),
      "multistep-t5-linear-model-intersection",
      100,
      now + 10_000,
    );
    const merged = mergeDeltaMuStates(local, remote);
    expect(merged.completedMultisteps?.["multistep-t4-exponent-power-chain"]?.completions).toBe(2);
    expect(merged.completedMultisteps?.["multistep-t5-linear-model-intersection"]?.completions).toBe(1);
  });

  it("strictly isolates generator bundles from /today, /map, /review, /character, and pure registries", () => {
    const root = process.cwd();
    const isolatedFiles = [
      "src/features/deltamu/TodayFeedClient.tsx",
      "src/features/deltamu/KnowledgeMapClient.tsx",
      "src/features/deltamu/SkillTreeCanvas.tsx",
      "src/features/deltamu/ReviewQueueClient.tsx",
      "src/features/deltamu/CharacterClient.tsx",
      "src/features/deltamu/taskFeed.ts",
      "src/features/deltamu/multistepRegistry.ts",
      "src/features/deltamu/wave13Multistep/catalog.ts",
      "src/features/deltamu/wave14Multistep/catalog.ts",
    ];
    const forbiddenImportRe =
      /from\s+["'][^"']*(?:\/generators|\.\/generators|multistepExam|multistepSeeds|transferExam|sentinelExam)["']/;

    for (const rel of isolatedFiles) {
      const src = readFileSync(join(root, rel), "utf8");
      expect(forbiddenImportRe.test(src), `${rel} must never import generator bundles`).toBe(false);
    }
  });
});
