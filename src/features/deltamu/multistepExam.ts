import { createRng, SENTINEL_GENERATOR_TOOLS } from "./generatorTools";
import { resolveMultistepTask } from "./multistepRegistry";
import { registerMultistepSeedTasks } from "./multistepSeeds";
import type { GeneratedMultistepTask } from "./multistepTypes";
import { registerWave13MultistepTasks } from "./wave13Multistep";
import { registerWave14MultistepTasks } from "./wave14Multistep";

// Register all Multistep synthesis generators (6 Tiers IV–IX seeds + Wave 13 Colab pack)
// strictly inside `multistepExam.ts` (never `multistepRegistry.ts`) so /today, /map,
// /review, and /character remain completely free of generator bundles.
registerMultistepSeedTasks();
registerWave13MultistepTasks();
registerWave14MultistepTasks();

export { registerMultistepSeedTasks, registerWave13MultistepTasks, registerWave14MultistepTasks };

/** Generates a deterministic seeded Multistep (Part a -> b -> c) synthesis task. */
export function generateMultistepTask(
  slug: string,
  seed: number,
): GeneratedMultistepTask | null {
  return resolveMultistepTask({
    slug,
    seed,
    tools: SENTINEL_GENERATOR_TOOLS,
    createRng,
  });
}

/**
 * Generates a fresh Multistep variation with strictly different numbers/setup when a learner
 * clicks "Try a Fresh Variation" during recovery.
 */
export function generateFreshMultistepVariation(
  currentTask: GeneratedMultistepTask,
  seed: number,
): GeneratedMultistepTask {
  const base = (seed >>> 0) || 1;
  for (let i = 1; i <= 40; i += 1) {
    const candidate = generateMultistepTask(currentTask.slug, (base + i * 7919) >>> 0);
    if (
      candidate &&
      (candidate.setup !== currentTask.setup ||
        candidate.parts[0].answer !== currentTask.parts[0].answer)
    ) {
      return candidate;
    }
  }
  return (
    generateMultistepTask(currentTask.slug, (base + 104729) >>> 0) ?? currentTask
  );
}
