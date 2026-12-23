import type { MultistepCatalogItem } from "../multistepTypes";

/**
 * Pure metadata catalog for Wave 13 Colab-generated Multistep synthesis tasks.
 * Auto-populated by `node scripts/colab-factory/verify-wave13-results.mjs --extract`.
 * NEVER imports generator modules so /today, /map, /review, and /character stay bundle-isolated.
 */
export const WAVE13_MULTISTEP_CATALOG: readonly MultistepCatalogItem[] = [];
