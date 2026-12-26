import type { DifficultyLevel } from "./difficulty";
import { preloadKnowledgePoints } from "./enrichmentLoader";
import {
  createRng,
  finishProblem,
  FORCED_PATTERN_NODE,
  SENTINEL_GENERATOR_TOOLS,
  type GeneratorFn,
  type ProblemDraft,
} from "./generatorTools";
import {
  getTierSentinel,
  resolveSentinelBossProblem,
  type SentinelBossProblemResult,
  type SentinelBossSlot,
} from "./sentinels";
import {
  getCalculusBridge,
  getCalculusBridgeCatalogBySlug,
  getTransferPack,
  isCalculusBridgeUnregistered,
  isTransferPackUnregistered,
  resolveTransferOrBridgeProblem,
  type TransferProblemResult,
} from "./transferRegistry";
import type { GeneratedProblem, MathTier } from "./types";

export type GeneratorChunkId =
  | "core"
  | "depth"
  | "upper"
  | "calc"
  | "wave4-a"
  | "wave4-b";

export type TransferWaveId = "wave8" | "wave9" | "wave10" | "wave11" | "wave12";
export type BridgeWaveId = "wave8" | "wave10" | "wave12";

export const NODE_GENERATOR_CHUNK: Readonly<Record<string, GeneratorChunkId>> = {
  // Core (Units 1–6 inline + foundations/algebra/geometry ramps: 32 nodes)
  "place-value": "core",
  "multi-digit-ops": "core",
  "order-of-ops": "core",
  "factors-multiples": "core",
  "integers-negatives": "core",
  "fraction-meaning": "core",
  "fraction-add-sub": "core",
  "fraction-mul-div": "core",
  "decimal-place-ops": "core",
  "fractions-decimals-conv": "core",
  "signed-arithmetic": "core",
  "ratios-rates": "core",
  proportions: "core",
  "percent-basics": "core",
  "percent-change": "core",
  "word-problem-modeling": "core",
  "exponents-roots": "core",
  "scientific-notation": "core",
  "algebra-expressions": "core",
  "like-terms-distributive": "core",
  "integer-exponents": "core",
  "one-step-equations": "core",
  "two-step-equations": "core",
  "multi-step-equations": "core",
  "linear-inequalities": "core",
  "slope-intercept": "core",
  "linear-systems": "core",
  "perimeter-area": "core",
  circles: "core",
  "angles-triangles": "core",
  "pythagorean-theorem": "core",
  "stats-probability": "core",
  // Depth (Units 5–6: 8 nodes)
  "factoring-quadratics": "depth",
  "graphing-lines": "depth",
  "graphing-systems": "depth",
  "distance-midpoint": "depth",
  "parallel-transversals": "depth",
  "similar-triangles": "depth",
  "surface-area-volume": "depth",
  "right-triangle-trig": "depth",
  // Upper (Units 7–10 core: 17 nodes)
  "polynomial-operations": "upper",
  "quadratic-formula": "upper",
  "rational-radical-expressions": "upper",
  "exponentials-logarithms": "upper",
  "complex-numbers": "upper",
  "sequences-series": "upper",
  "unit-circle-radians": "upper",
  "trig-identities-equations": "upper",
  "function-composition-inverses": "upper",
  "vectors-polar-intro": "upper",
  "limits-continuity": "upper",
  "derivatives-power-chain": "upper",
  "derivative-applications": "upper",
  "definite-integrals": "upper",
  "matrix-operations": "upper",
  "determinants-inverses": "upper",
  "eigenvalues-transformations": "upper",
  // Calc Expansion (Units 7–9: 6 nodes)
  "domain-range-asymptotes": "calc",
  "product-quotient-rules": "calc",
  "implicit-logarithmic-diff": "calc",
  "lhopital-indeterminate-limits": "calc",
  "u-substitution-integrals": "calc",
  "related-rates-optimization": "calc",
  // Wave 4A (Units 5–8: 12 nodes)
  "absolute-value-equations": "wave4-a",
  "counting-permutations-combinations": "wave4-a",
  "completing-the-square": "wave4-a",
  "polynomial-division-roots": "wave4-a",
  "binomial-probability-theorem": "wave4-a",
  "conditional-probability-bayes": "wave4-a",
  "conic-sections": "wave4-a",
  "law-of-sines-cosines": "wave4-a",
  "parametric-polar-curves": "wave4-a",
  "expected-value-variance": "wave4-a",
  "logic-sets-proofs": "wave4-a",
  "modular-arithmetic-number-theory": "wave4-a",
  // Wave 4B (Units 9–10: 15 nodes)
  "mean-value-theorem-curve-sketching": "wave4-b",
  "linear-approximation-differentials": "wave4-b",
  "integration-by-parts": "wave4-b",
  "partial-fractions-integration": "wave4-b",
  "trig-integrals-substitution": "wave4-b",
  "improper-integrals": "wave4-b",
  "area-between-curves-volumes": "wave4-b",
  "infinite-series-convergence": "wave4-b",
  "taylor-maclaurin-series": "wave4-b",
  "separable-first-order-odes": "wave4-b",
  "gaussian-elimination-rref": "wave4-b",
  "vector-spaces-span-basis": "wave4-b",
  "orthogonality-projections": "wave4-b",
  "diagonalization-matrix-powers": "wave4-b",
  "partial-derivatives-gradients": "wave4-b",
};

export const TRANSFER_WAVE_BY_NODE: Readonly<Record<string, TransferWaveId>> = {
  // Wave 8 (14)
  "order-of-ops": "wave8",
  "fraction-add-sub": "wave8",
  "signed-arithmetic": "wave8",
  "percent-change": "wave8",
  "integer-exponents": "wave8",
  "like-terms-distributive": "wave8",
  "slope-intercept": "wave8",
  "linear-systems": "wave8",
  "factoring-quadratics": "wave8",
  "right-triangle-trig": "wave8",
  "quadratic-formula": "wave8",
  "exponentials-logarithms": "wave8",
  "unit-circle-radians": "wave8",
  "function-composition-inverses": "wave8",
  // Wave 9 (20)
  "factors-multiples": "wave9",
  "fraction-mul-div": "wave9",
  proportions: "wave9",
  "exponents-roots": "wave9",
  "two-step-equations": "wave9",
  "linear-inequalities": "wave9",
  "perimeter-area": "wave9",
  "pythagorean-theorem": "wave9",
  "similar-triangles": "wave9",
  "polynomial-operations": "wave9",
  "rational-radical-expressions": "wave9",
  "sequences-series": "wave9",
  "trig-identities-equations": "wave9",
  "domain-range-asymptotes": "wave9",
  "limits-continuity": "wave9",
  "derivatives-power-chain": "wave9",
  "product-quotient-rules": "wave9",
  "derivative-applications": "wave9",
  "definite-integrals": "wave9",
  "u-substitution-integrals": "wave9",
  // Wave 10 (17)
  "place-value": "wave10",
  "multi-digit-ops": "wave10",
  "integers-negatives": "wave10",
  "fraction-meaning": "wave10",
  "decimal-place-ops": "wave10",
  "ratios-rates": "wave10",
  "percent-basics": "wave10",
  "algebra-expressions": "wave10",
  "one-step-equations": "wave10",
  "multi-step-equations": "wave10",
  circles: "wave10",
  "angles-triangles": "wave10",
  "distance-midpoint": "wave10",
  "complex-numbers": "wave10",
  "implicit-logarithmic-diff": "wave10",
  "lhopital-indeterminate-limits": "wave10",
  "related-rates-optimization": "wave10",
  // Wave 11 (20)
  "fractions-decimals-conv": "wave11",
  "word-problem-modeling": "wave11",
  "scientific-notation": "wave11",
  "graphing-lines": "wave11",
  "graphing-systems": "wave11",
  "absolute-value-equations": "wave11",
  "stats-probability": "wave11",
  "parallel-transversals": "wave11",
  "surface-area-volume": "wave11",
  "counting-permutations-combinations": "wave11",
  "completing-the-square": "wave11",
  "polynomial-division-roots": "wave11",
  "binomial-probability-theorem": "wave11",
  "conditional-probability-bayes": "wave11",
  "vectors-polar-intro": "wave11",
  "conic-sections": "wave11",
  "law-of-sines-cosines": "wave11",
  "mean-value-theorem-curve-sketching": "wave11",
  "linear-approximation-differentials": "wave11",
  "area-between-curves-volumes": "wave11",
  // Wave 12 (11)
  "parametric-polar-curves": "wave12",
  "expected-value-variance": "wave12",
  "logic-sets-proofs": "wave12",
  "modular-arithmetic-number-theory": "wave12",
  "integration-by-parts": "wave12",
  "partial-fractions-integration": "wave12",
  "trig-integrals-substitution": "wave12",
  "improper-integrals": "wave12",
  "infinite-series-convergence": "wave12",
  "taylor-maclaurin-series": "wave12",
  "separable-first-order-odes": "wave12",
};

export const BRIDGE_WAVE_BY_SLUG: Readonly<Record<string, BridgeWaveId>> = {
  "bridge-exponents-to-power-rule": "wave8",
  "bridge-factoring-to-limits": "wave8",
  "bridge-composition-to-chain-usub": "wave8",
  "bridge-linear-to-tangent-approx": "wave8",
  "bridge-trig-to-calc-trig": "wave8",
  "bridge-geometry-to-opt-related-rates": "wave8",
  "bridge-algebra-to-product-quotient": "wave10",
  "bridge-logs-to-implicit-log-diff": "wave10",
  "bridge-area-to-definite-integrals": "wave10",
  "bridge-rationals-exp-to-lhopital": "wave12",
  "bridge-quadratics-slope-to-mvt": "wave12",
  "bridge-proportions-linear-to-differentials": "wave12",
  "bridge-geometry-quadratics-to-area-volumes": "wave12",
  "bridge-inequalities-absval-to-sign-charts": "wave12",
  "bridge-domain-asymptotes-to-limits": "wave12",
};

const loadedGenerators = new Map<string, GeneratorFn>();
const loadedForcedDrafts = new Map<string, (rng: () => number) => ProblemDraft>();
const loadedChunks = new Set<GeneratorChunkId>();
const inflightChunks = new Map<GeneratorChunkId, Promise<void>>();

const loadedTransferWaves = new Set<TransferWaveId>();
const inflightTransferWaves = new Map<TransferWaveId, Promise<void>>();

const loadedBridgeWaves = new Set<BridgeWaveId>();
const inflightBridgeWaves = new Map<BridgeWaveId, Promise<void>>();

let sentinelsLoaded = false;
let sentinelsInflight: Promise<void> | null = null;

async function ensureGeneratorChunkLoaded(chunk: GeneratorChunkId): Promise<void> {
  if (loadedChunks.has(chunk)) return;
  const inflight = inflightChunks.get(chunk);
  if (inflight) return inflight;

  const task = (async () => {
    if (chunk === "core") {
      const mod = await import("./coreFoundationsGenerators");
      for (const [id, fn] of Object.entries(mod.CORE_FOUNDATIONS_GENERATORS)) {
        loadedGenerators.set(id, fn);
      }
      for (const [patternId, fn] of Object.entries(mod.FORCED_FOUNDATION_DRAFTS)) {
        loadedForcedDrafts.set(patternId, fn);
      }
    } else if (chunk === "depth") {
      const mod = await import("./depthGenerators");
      for (const [id, fn] of Object.entries(mod.createDepthGenerators(SENTINEL_GENERATOR_TOOLS))) {
        loadedGenerators.set(id, fn);
      }
    } else if (chunk === "upper") {
      const mod = await import("./upperGenerators");
      for (const [id, fn] of Object.entries(mod.createUpperGenerators(SENTINEL_GENERATOR_TOOLS))) {
        loadedGenerators.set(id, fn);
      }
      loadedForcedDrafts.set("difference-quotient", mod.buildDifferenceQuotient);
      loadedForcedDrafts.set("canceled-limit", mod.buildCanceledLimit);
      loadedForcedDrafts.set("ftc-both-bounds", mod.buildBothBoundsIntegral);
      loadedForcedDrafts.set("interval-extremum", mod.buildIntervalExtremum);
    } else if (chunk === "calc") {
      const mod = await import("./calcExpansionGenerators");
      for (const [id, fn] of Object.entries(mod.createCalcExpansionGenerators(SENTINEL_GENERATOR_TOOLS))) {
        loadedGenerators.set(id, fn);
      }
    } else if (chunk === "wave4-a") {
      const mod = await import("./wave4Generators/units4to8");
      for (const [id, fn] of Object.entries(mod.createWave4Units4To8Generators(SENTINEL_GENERATOR_TOOLS))) {
        loadedGenerators.set(id, fn);
      }
    } else if (chunk === "wave4-b") {
      const mod = await import("./wave4Generators/units9to10");
      for (const [id, fn] of Object.entries(mod.createWave4Units9To10Generators(SENTINEL_GENERATOR_TOOLS))) {
        loadedGenerators.set(id, fn);
      }
    }
    loadedChunks.add(chunk);
  })().finally(() => {
    inflightChunks.delete(chunk);
  });

  inflightChunks.set(chunk, task);
  return task;
}

export async function ensureNodeGeneratorLoaded(nodeId: string): Promise<void> {
  const chunk = NODE_GENERATOR_CHUNK[nodeId];
  if (!chunk) return;
  await ensureGeneratorChunkLoaded(chunk);
}

async function ensureTransferWaveLoaded(wave: TransferWaveId): Promise<void> {
  if (loadedTransferWaves.has(wave)) return;
  const inflight = inflightTransferWaves.get(wave);
  if (inflight) return inflight;

  const task = (async () => {
    if (wave === "wave8") {
      (await import("./wave8Transfer")).registerWave8TransferPacks();
    } else if (wave === "wave9") {
      (await import("./wave9Transfer")).registerWave9TransferPacks();
    } else if (wave === "wave10") {
      (await import("./wave10Transfer")).registerWave10TransferPacks();
    } else if (wave === "wave11") {
      (await import("./wave11Transfer")).registerWave11TransferPacks();
    } else {
      (await import("./wave12Transfer")).registerWave12TransferPacks();
    }
    loadedTransferWaves.add(wave);
  })().finally(() => {
    inflightTransferWaves.delete(wave);
  });

  inflightTransferWaves.set(wave, task);
  return task;
}

async function ensureBridgeWaveLoaded(wave: BridgeWaveId): Promise<void> {
  if (loadedBridgeWaves.has(wave)) return;
  const inflight = inflightBridgeWaves.get(wave);
  if (inflight) return inflight;

  const task = (async () => {
    if (wave === "wave8") {
      (await import("./wave8Bridges")).registerWave8Bridges();
    } else if (wave === "wave10") {
      (await import("./wave10Bridges")).registerWave10Bridges();
    } else {
      (await import("./wave12Bridges")).registerWave12Bridges();
    }
    loadedBridgeWaves.add(wave);
  })().finally(() => {
    inflightBridgeWaves.delete(wave);
  });

  inflightBridgeWaves.set(wave, task);
  return task;
}

async function ensureSentinelsLoaded(tier: MathTier): Promise<void> {
  const tasks: Promise<void>[] = [];
  if (!sentinelsLoaded) {
    if (!sentinelsInflight) {
      sentinelsInflight = (async () => {
        (await import("./wave7Sentinels")).registerWave7Sentinels();
        sentinelsLoaded = true;
      })().finally(() => {
        sentinelsInflight = null;
      });
    }
    tasks.push(sentinelsInflight);
  }
  const sentinel = getTierSentinel(tier);
  const chunks = new Set<GeneratorChunkId>();
  for (const id of sentinel.activeBossNodeIds) {
    const chunk = NODE_GENERATOR_CHUNK[id];
    if (chunk) chunks.add(chunk);
  }
  for (const chunk of chunks) {
    tasks.push(ensureGeneratorChunkLoaded(chunk));
  }
  await Promise.all(tasks);
}

function generateFromCacheUnfiltered(
  nodeId: string,
  seed: number,
  difficulty?: DifficultyLevel,
): GeneratedProblem | null {
  const fn = loadedGenerators.get(nodeId);
  if (!fn) return null;
  return finishProblem(nodeId, seed, difficulty, fn(createRng(seed), difficulty));
}

function generateFromCacheForced(
  nodeId: string,
  seed: number,
  difficulty: DifficultyLevel | undefined,
  patternId: string,
): GeneratedProblem | null {
  if (FORCED_PATTERN_NODE[patternId] !== nodeId) return null;
  const build = loadedForcedDrafts.get(patternId);
  if (!build) return null;
  return finishProblem(nodeId, seed, difficulty, build(createRng(seed)));
}

/** Synchronous fast path when the node's generator chunk is already loaded. */
export function tryGenerateLoadedProblem(
  nodeId: string,
  seed: number,
  difficulty?: DifficultyLevel,
  patternId?: string,
): GeneratedProblem | null {
  if (!loadedGenerators.has(nodeId)) return null;
  const actualSeed = seed >>> 0;
  if (!patternId) {
    return generateFromCacheUnfiltered(nodeId, actualSeed, difficulty);
  }
  for (let i = 0; i < 48; i += 1) {
    const nextSeed = (actualSeed + i * 7919) >>> 0;
    const problem = generateFromCacheUnfiltered(nodeId, nextSeed, difficulty);
    if (problem && problem.patternId === patternId) return problem;
  }
  return (
    generateFromCacheForced(nodeId, actualSeed, difficulty, patternId) ??
    generateFromCacheUnfiltered(nodeId, actualSeed, difficulty)
  );
}

/** Lazy async problem generator partitioned by unit/tier chunk. */
export async function loadProblemAsync(
  nodeId: string,
  seed?: number,
  difficulty?: DifficultyLevel,
  patternId?: string,
): Promise<GeneratedProblem> {
  const actualSeed = seed ?? Math.floor(Math.random() * 0xffffffff);
  await ensureNodeGeneratorLoaded(nodeId);
  const generated = tryGenerateLoadedProblem(nodeId, actualSeed, difficulty, patternId);
  if (!generated) {
    throw new Error(`No generator registered for node "${nodeId}"`);
  }
  return generated;
}

/** Synchronous fast-path fresh variation when the node's chunk is already loaded. */
export function tryGenerateLoadedFreshTwin(
  problem: GeneratedProblem,
  seed: number,
): GeneratedProblem | null {
  if (!loadedGenerators.has(problem.nodeId)) return null;
  const base = seed >>> 0;
  let differentPrompt: GeneratedProblem | null = null;

  for (let i = 1; i <= 80; i += 1) {
    const next = tryGenerateLoadedProblem(
      problem.nodeId,
      (base + i * 7919) >>> 0,
      problem.difficulty,
      problem.patternId,
    );
    if (!next || next.prompt === problem.prompt) continue;
    if (!problem.patternId || next.patternId === problem.patternId) return next;
    if (!differentPrompt) differentPrompt = next;
  }

  return (
    differentPrompt ??
    tryGenerateLoadedProblem(
      problem.nodeId,
      (base + 104729) >>> 0,
      problem.difficulty,
      problem.patternId,
    )
  );
}

/** Generate a fresh variation (twin) of the same node & pattern asynchronously. */
export async function loadFreshTwinAsync(
  problem: GeneratedProblem,
  seed: number,
): Promise<GeneratedProblem> {
  await ensureNodeGeneratorLoaded(problem.nodeId);
  const base = seed >>> 0;
  let differentPrompt: GeneratedProblem | null = null;

  for (let i = 1; i <= 80; i += 1) {
    const next = tryGenerateLoadedProblem(
      problem.nodeId,
      (base + i * 7919) >>> 0,
      problem.difficulty,
      problem.patternId,
    );
    if (!next || next.prompt === problem.prompt) continue;
    if (!problem.patternId || next.patternId === problem.patternId) return next;
    if (!differentPrompt) differentPrompt = next;
  }

  return (
    differentPrompt ??
    (await loadProblemAsync(
      problem.nodeId,
      (base + 104729) >>> 0,
      problem.difficulty,
      problem.patternId,
    ))
  );
}

/** Lazy async Reverse-Transfer or Calculus 1 Bridge problem loader (loads only 1 wave). */
export async function loadTransferOrBridgeProblemAsync({
  nodeId,
  seed,
  difficulty,
  patternId,
  transfer,
  bridgeSlug,
}: {
  nodeId: string;
  seed: number;
  difficulty?: DifficultyLevel;
  patternId?: string;
  transfer?: boolean;
  bridgeSlug?: string;
}): Promise<TransferProblemResult> {
  const tasks: Promise<void>[] = [ensureNodeGeneratorLoaded(nodeId)];
  if (bridgeSlug) {
    if (!getCalculusBridge(bridgeSlug) && !isCalculusBridgeUnregistered(bridgeSlug)) {
      const bridgeWave = BRIDGE_WAVE_BY_SLUG[bridgeSlug];
      if (bridgeWave) tasks.push(ensureBridgeWaveLoaded(bridgeWave));
    }
    const bridgeMeta = getCalculusBridgeCatalogBySlug(bridgeSlug);
    if (bridgeMeta) tasks.push(ensureNodeGeneratorLoaded(bridgeMeta.calcNodeId));
  }
  if (transfer) {
    if (!getTransferPack(nodeId) && !isTransferPackUnregistered(nodeId)) {
      const transferWave = TRANSFER_WAVE_BY_NODE[nodeId];
      if (transferWave) tasks.push(ensureTransferWaveLoaded(transferWave));
    }
  }
  await Promise.all(tasks);

  return resolveTransferOrBridgeProblem({
    nodeId,
    seed,
    difficulty,
    patternId,
    transfer,
    bridgeSlug,
    tools: SENTINEL_GENERATOR_TOOLS,
    createRng,
    fallbackGenerate: (id, s, diff, pat) => {
      const p = tryGenerateLoadedProblem(id, s, diff, pat);
      if (!p) throw new Error(`No generator registered for node "${id}"`);
      return p;
    },
  });
}

export async function loadFreshTransferTwinAsync({
  currentPrompt,
  nodeId,
  seed,
  difficulty,
  transfer,
  bridgeSlug,
}: {
  currentPrompt: string;
  nodeId: string;
  seed: number;
  difficulty?: DifficultyLevel;
  transfer?: boolean;
  bridgeSlug?: string;
}): Promise<TransferProblemResult> {
  const base = seed >>> 0;
  for (let i = 1; i <= 40; i += 1) {
    const candidate = await loadTransferOrBridgeProblemAsync({
      nodeId,
      seed: (base + i * 7919) >>> 0,
      difficulty,
      transfer,
      bridgeSlug,
    });
    if (candidate.problem.prompt !== currentPrompt) return candidate;
  }
  return loadTransferOrBridgeProblemAsync({
    nodeId,
    seed: (base + 104729) >>> 0,
    difficulty,
    transfer,
    bridgeSlug,
  });
}

/** Lazy async Tier Sentinel Boss problem loader (only loads wave7Sentinels during boss exams). */
export async function loadSentinelBossProblemAsync({
  tier,
  slot,
  seed,
  difficultyOverride,
}: {
  tier: MathTier;
  slot: SentinelBossSlot;
  seed: number;
  difficultyOverride?: DifficultyLevel;
}): Promise<SentinelBossProblemResult> {
  await ensureSentinelsLoaded(tier);
  return resolveSentinelBossProblem({
    tier,
    slot,
    seed,
    tools: SENTINEL_GENERATOR_TOOLS,
    createRng,
    fallbackGenerate: (id: string, s: number, diff?: DifficultyLevel) => {
      const p = tryGenerateLoadedProblem(id, s, diff);
      if (!p) throw new Error(`No generator registered for node "${id}"`);
      return p;
    },
    difficultyOverride,
  });
}

/** True when a node's lazy generator chunk is already resident in memory (0ms sync fast-path). */
export function isNodeGeneratorWarm(nodeId: string | null | undefined): boolean {
  if (!nodeId) return false;
  return loadedGenerators.has(nodeId);
}

/** Warm the node's Reverse-Transfer pack wave in the background if one exists. */
export function preloadTransferWaveForNode(nodeId: string | null | undefined): void {
  if (!nodeId) return;
  const wave = TRANSFER_WAVE_BY_NODE[nodeId];
  if (!wave || loadedTransferWaves.has(wave)) return;
  if (getTransferPack(nodeId) || isTransferPackUnregistered(nodeId)) return;
  void ensureTransferWaveLoaded(wave).catch(() => {});
}

/** Warm both the generator chunk and KnowledgePoints band for a node ahead of navigation. */
export function preloadNodeBundle(nodeId: string | null | undefined): void {
  if (!nodeId) return;
  const chunk = NODE_GENERATOR_CHUNK[nodeId];
  if (chunk && !loadedChunks.has(chunk)) {
    void ensureGeneratorChunkLoaded(chunk).catch(() => {});
  }
  preloadKnowledgePoints(nodeId);
}
