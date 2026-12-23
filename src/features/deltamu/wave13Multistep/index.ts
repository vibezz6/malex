import { registerMultistepTask } from "../multistepRegistry";
import type { RegisteredMultistepTask } from "../multistepTypes";

/**
 * Live Wave 13 Colab-generated Multistep synthesis generators (Tiers IV–IX).
 * Auto-populated by `node scripts/colab-factory/verify-wave13-results.mjs --extract`.
 * Imported ONLY by `multistepExam.ts` (never by /today, /map, /review, or /character).
 */
export const WAVE13_MULTISTEP_ENTRIES: readonly RegisteredMultistepTask[] = [];

/** Registers all extracted Wave 13 Multistep synthesis tasks (idempotent). */
export function registerWave13MultistepTasks(): void {
  for (const entry of WAVE13_MULTISTEP_ENTRIES) {
    registerMultistepTask(entry);
  }
}
