import type { DifficultyLevel } from "./difficulty";
import { createRng, generateProblem, SENTINEL_GENERATOR_TOOLS } from "./generators";
import {
  resolveSentinelBossProblem,
  type SentinelBossProblemResult,
  type SentinelBossSlot,
} from "./sentinels";
import type { MathTier } from "./types";

/**
 * Generates a closed-book Tier Sentinel Boss problem for a 6-segment exam slot,
 * pulling from the tier's registered multi-concept synthesis generator when available
 * and gracefully falling back to `activeBossNodeIds` otherwise.
 */
export function generateSentinelBossProblem({
  tier,
  slot,
  seed,
  difficultyOverride,
}: {
  tier: MathTier;
  slot: SentinelBossSlot;
  seed: number;
  difficultyOverride?: DifficultyLevel;
}): SentinelBossProblemResult {
  return resolveSentinelBossProblem({
    tier,
    slot,
    seed,
    tools: SENTINEL_GENERATOR_TOOLS,
    createRng,
    fallbackGenerate: generateProblem,
    difficultyOverride,
  });
}
