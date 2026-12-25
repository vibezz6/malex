import { createRng, SENTINEL_GENERATOR_TOOLS } from "./generatorTools";
import { getMultistepCatalogBySlug, resolveMultistepTask } from "./multistepRegistry";
import type { GeneratedMultistepTask } from "./multistepTypes";

export type MultistepWaveId = "seeds" | "wave13" | "wave14";

const loadedWaves = new Set<MultistepWaveId>();
const inflightWaves = new Map<MultistepWaveId, Promise<void>>();

export function getMultistepWaveForSlug(slug: string): MultistepWaveId | null {
  const item = getMultistepCatalogBySlug(slug);
  if (!item) return null;
  if (slug.startsWith("multistep-")) return "seeds";
  if (item.tier <= 3) return "wave14";
  return "wave13";
}

async function ensureWaveLoaded(wave: MultistepWaveId): Promise<void> {
  if (loadedWaves.has(wave)) return;
  const inflight = inflightWaves.get(wave);
  if (inflight) return inflight;

  const task = (async () => {
    if (wave === "seeds") {
      const mod = await import("./multistepSeeds");
      mod.registerMultistepSeedTasks();
    } else if (wave === "wave14") {
      const mod = await import("./wave14Multistep");
      mod.registerWave14MultistepTasks();
    } else {
      const mod = await import("./wave13Multistep");
      mod.registerWave13MultistepTasks();
    }
    loadedWaves.add(wave);
  })().finally(() => {
    inflightWaves.delete(wave);
  });

  inflightWaves.set(wave, task);
  return task;
}

export function preloadMultistepSlug(slug: string): void {
  const wave = getMultistepWaveForSlug(slug);
  if (!wave || loadedWaves.has(wave)) return;
  void ensureWaveLoaded(wave).catch(() => {});
}

export function tryGenerateLoadedMultistepTask(
  slug: string,
  seed: number,
): GeneratedMultistepTask | null {
  const wave = getMultistepWaveForSlug(slug);
  if (!wave || !loadedWaves.has(wave)) return null;
  return resolveMultistepTask({
    slug,
    seed,
    tools: SENTINEL_GENERATOR_TOOLS,
    createRng,
  });
}

export async function loadMultistepTaskAsync(
  slug: string,
  seed: number,
): Promise<GeneratedMultistepTask | null> {
  const wave = getMultistepWaveForSlug(slug);
  if (!wave) return null;
  await ensureWaveLoaded(wave);
  return resolveMultistepTask({
    slug,
    seed,
    tools: SENTINEL_GENERATOR_TOOLS,
    createRng,
  });
}

export function tryGenerateLoadedFreshMultistepVariation(
  currentTask: GeneratedMultistepTask,
  seed: number,
): GeneratedMultistepTask | null {
  const wave = getMultistepWaveForSlug(currentTask.slug);
  if (!wave || !loadedWaves.has(wave)) return null;
  const base = (seed >>> 0) || 1;
  for (let i = 1; i <= 40; i += 1) {
    const candidate = resolveMultistepTask({
      slug: currentTask.slug,
      seed: (base + i * 7919) >>> 0,
      tools: SENTINEL_GENERATOR_TOOLS,
      createRng,
    });
    if (
      candidate &&
      (candidate.setup !== currentTask.setup ||
        candidate.parts[0].answer !== currentTask.parts[0].answer)
    ) {
      return candidate;
    }
  }
  return (
    resolveMultistepTask({
      slug: currentTask.slug,
      seed: (base + 104729) >>> 0,
      tools: SENTINEL_GENERATOR_TOOLS,
      createRng,
    }) ?? currentTask
  );
}

export async function loadFreshMultistepVariationAsync(
  currentTask: GeneratedMultistepTask,
  seed: number,
): Promise<GeneratedMultistepTask> {
  const base = (seed >>> 0) || 1;
  const wave = getMultistepWaveForSlug(currentTask.slug);
  if (!wave) return currentTask;
  await ensureWaveLoaded(wave);

  for (let i = 1; i <= 40; i += 1) {
    const candidate = resolveMultistepTask({
      slug: currentTask.slug,
      seed: (base + i * 7919) >>> 0,
      tools: SENTINEL_GENERATOR_TOOLS,
      createRng,
    });
    if (
      candidate &&
      (candidate.setup !== currentTask.setup ||
        candidate.parts[0].answer !== currentTask.parts[0].answer)
    ) {
      return candidate;
    }
  }
  return (
    resolveMultistepTask({
      slug: currentTask.slug,
      seed: (base + 104729) >>> 0,
      tools: SENTINEL_GENERATOR_TOOLS,
      createRng,
    }) ?? currentTask
  );
}
