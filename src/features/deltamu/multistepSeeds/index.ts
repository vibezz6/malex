import { MULTISTEP_SEED_CATALOG, registerMultistepTask } from "../multistepRegistry";
import type { MultistepGeneratorFactory, RegisteredMultistepTask } from "../multistepTypes";
import { createT4ExponentChainGenerator } from "./t4ExponentChain";
import { createT5LinearInterceptsGenerator } from "./t5LinearIntercepts";
import { createT6CoordinateTriangleGenerator } from "./t6CoordinateTriangle";
import { createT7QuadraticVertexGenerator } from "./t7QuadraticVertex";
import { createT8TrigCompositionGenerator } from "./t8TrigComposition";
import { createT9TangentExtremaGenerator } from "./t9TangentExtrema";

const SEED_FACTORY_BY_SLUG: Record<string, MultistepGeneratorFactory> = {
  "multistep-t4-exponent-power-chain": createT4ExponentChainGenerator,
  "multistep-t5-linear-model-intersection": createT5LinearInterceptsGenerator,
  "multistep-t6-coordinate-right-triangle": createT6CoordinateTriangleGenerator,
  "multistep-t7-quadratic-vertex-roots": createT7QuadraticVertexGenerator,
  "multistep-t8-trig-composition-chain": createT8TrigCompositionGenerator,
  "multistep-t9-cubic-tangent-extrema": createT9TangentExtremaGenerator,
};

export const MULTISTEP_SEED_ENTRIES: readonly RegisteredMultistepTask[] =
  MULTISTEP_SEED_CATALOG.map((meta) => ({
    ...meta,
    createGenerator: SEED_FACTORY_BY_SLUG[meta.slug]!,
  }));

/** Registers all 6 locally built-in Tiers IV–IX Multistep synthesis generators (idempotent). */
export function registerMultistepSeedTasks(): void {
  for (const entry of MULTISTEP_SEED_ENTRIES) {
    registerMultistepTask(entry);
  }
}
