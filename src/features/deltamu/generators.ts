import { createCalcExpansionGenerators } from "./calcExpansionGenerators";
import {
  CORE_FOUNDATIONS_GENERATORS,
  FORCED_FOUNDATION_DRAFTS,
} from "./coreFoundationsGenerators";
import { createDepthGenerators } from "./depthGenerators";
import type { DifficultyLevel } from "./difficulty";
import {
  createRng,
  finishProblem,
  FORCED_PATTERN_NODE,
  formatLinear,
  formatQuotient,
  makeChoices,
  SENTINEL_GENERATOR_TOOLS,
  type GeneratorFn,
} from "./generatorTools";
import type { GeneratedProblem } from "./types";
import {
  buildBothBoundsIntegral,
  buildCanceledLimit,
  buildDifferenceQuotient,
  buildIntervalExtremum,
  createUpperGenerators,
} from "./upperGenerators";
import { createWave4Generators } from "./wave4Generators";

export {
  createRng,
  FORCED_PATTERN_NODE,
  formatLinear,
  formatQuotient,
  makeChoices,
  SENTINEL_GENERATOR_TOOLS,
};

const GENERATORS: Record<string, GeneratorFn> = {
  ...CORE_FOUNDATIONS_GENERATORS,
  ...createDepthGenerators(SENTINEL_GENERATOR_TOOLS),
  ...createUpperGenerators(SENTINEL_GENERATOR_TOOLS),
  ...createCalcExpansionGenerators(SENTINEL_GENERATOR_TOOLS),
  ...createWave4Generators(SENTINEL_GENERATOR_TOOLS),
};

function generateUnfiltered(
  nodeId: string,
  seed: number,
  difficulty?: DifficultyLevel,
): GeneratedProblem {
  const fn = GENERATORS[nodeId];
  if (!fn) {
    throw new Error(`No generator registered for node "${nodeId}"`);
  }
  return finishProblem(nodeId, seed, difficulty, fn(createRng(seed), difficulty));
}

function generateForced(
  nodeId: string,
  seed: number,
  difficulty: DifficultyLevel | undefined,
  patternId: string,
): GeneratedProblem | null {
  if (FORCED_PATTERN_NODE[patternId] !== nodeId) return null;
  if (patternId === "difference-quotient") {
    return finishProblem(nodeId, seed, difficulty, buildDifferenceQuotient(createRng(seed)));
  }
  if (patternId === "canceled-limit") {
    return finishProblem(nodeId, seed, difficulty, buildCanceledLimit(createRng(seed)));
  }
  if (patternId === "ftc-both-bounds") {
    return finishProblem(nodeId, seed, difficulty, buildBothBoundsIntegral(createRng(seed)));
  }
  if (patternId === "interval-extremum") {
    return finishProblem(nodeId, seed, difficulty, buildIntervalExtremum(createRng(seed)));
  }
  const build = FORCED_FOUNDATION_DRAFTS[patternId as keyof typeof FORCED_FOUNDATION_DRAFTS];
  if (!build) return null;
  return finishProblem(nodeId, seed, difficulty, build(createRng(seed)));
}

/**
 * Walk up to 48 seeds at the requested difficulty until `patternId` appears.
 * Forced families are checked only after that walk misses. A still-unmatched
 * id returns the unfiltered problem.
 */
export function generatePinned(
  nodeId: string,
  seed: number,
  difficulty: DifficultyLevel | undefined,
  patternId: string,
): GeneratedProblem {
  const base = seed >>> 0;
  for (let i = 0; i < 48; i += 1) {
    const nextSeed = (base + i * 7919) >>> 0;
    const problem = generateUnfiltered(nodeId, nextSeed, difficulty);
    if (problem.patternId === patternId) return problem;
  }
  return generateForced(nodeId, base, difficulty, patternId) ?? generateUnfiltered(nodeId, base, difficulty);
}

export function generateProblem(
  nodeId: string,
  seed?: number,
  difficulty?: DifficultyLevel,
  patternId?: string,
): GeneratedProblem {
  const actualSeed = seed ?? Math.floor(Math.random() * 0xffffffff);
  if (patternId) return generatePinned(nodeId, actualSeed, difficulty, patternId);
  return generateUnfiltered(nodeId, actualSeed, difficulty);
}

export function generateProblemBatch(
  nodeId: string,
  count: number,
  seed?: number,
  difficulty?: DifficultyLevel,
): GeneratedProblem[] {
  const baseSeed = seed ?? Math.floor(Math.random() * 0xffffffff);
  const results: GeneratedProblem[] = [];
  const seenPrompts = new Set<string>();
  let offset = 0;

  while (results.length < count && offset < count * 8) {
    const p = generateProblem(nodeId, (baseSeed + offset * 7919) >>> 0, difficulty);
    offset++;
    if (!seenPrompts.has(p.prompt)) {
      seenPrompts.add(p.prompt);
      results.push(p);
    }
  }
  while (results.length < count) {
    results.push(generateProblem(nodeId, (baseSeed + offset * 104729) >>> 0, difficulty));
    offset++;
  }
  return results;
}

export function getRegisteredGeneratorIds(): string[] {
  return Object.keys(GENERATORS);
}
