import type { DifficultyLevel } from "./difficulty";
import { createRng, generateProblem, SENTINEL_GENERATOR_TOOLS } from "./generators";
import {
  resolveSentinelBossProblem,
  type SentinelBossProblemResult,
  type SentinelBossSlot,
} from "./sentinels";
import type { MathTier } from "./types";
import { registerWave7Sentinels } from "./wave7Sentinels";

// Register all 9 Foundations -> Calculus 1 (Tiers 1-9) synthesis boss generators
// strictly inside `sentinelExam.ts` (never `sentinels.ts`) so `/character`, `/map`,
// and `/today` stay lean while `/session/quiz?tier=<1-9>&boss=1` uses live synthesis.
registerWave7Sentinels();

export { registerWave7Sentinels };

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
