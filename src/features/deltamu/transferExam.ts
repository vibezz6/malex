import type { DifficultyLevel } from "./difficulty";
import { createRng, generateProblem, SENTINEL_GENERATOR_TOOLS } from "./generators";
import {
  resolveTransferOrBridgeProblem,
  type TransferProblemResult,
} from "./transferRegistry";
import { registerWave8Bridges } from "./wave8Bridges";
import { registerWave8TransferPacks } from "./wave8Transfer";
import { registerWave9TransferPacks } from "./wave9Transfer";
import { registerWave10Bridges } from "./wave10Bridges";
import { registerWave10TransferPacks } from "./wave10Transfer";
import { registerWave11TransferPacks } from "./wave11Transfer";
import { registerWave12Bridges } from "./wave12Bridges";
import { registerWave12TransferPacks } from "./wave12Transfer";

// Register all Reverse-Transfer hubs (Waves 8A + 9 + 10 + 11 + 12 = 82 = 100% Tiers I–IX Spine)
// and all Foundations → Calculus 1 Bridges (Waves 8B + 10B + 12B = 15 = 100% Core Calc 1)
// strictly inside `transferExam.ts` (never `transferRegistry.ts`) so `/map`, `/character`,
// `/review`, and `/today` stay free of heavy generator bundles.
registerWave8TransferPacks();
registerWave9TransferPacks();
registerWave10TransferPacks();
registerWave11TransferPacks();
registerWave12TransferPacks();
registerWave8Bridges();
registerWave10Bridges();
registerWave12Bridges();

export {
  registerWave8Bridges,
  registerWave8TransferPacks,
  registerWave9TransferPacks,
  registerWave10Bridges,
  registerWave10TransferPacks,
  registerWave11TransferPacks,
  registerWave12Bridges,
  registerWave12TransferPacks,
};

/**
 * Generates a Reverse-Transfer (Waves 8A/9/10/11/12) or Foundations → Calculus 1 Bridge
 * (Waves 8B/10B/12B) problem when registered, gracefully falling back to the node's core
 * generator otherwise.
 */
export function generateTransferOrBridgeProblem({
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
}): TransferProblemResult {
  return resolveTransferOrBridgeProblem({
    nodeId,
    seed,
    difficulty,
    patternId,
    transfer,
    bridgeSlug,
    tools: SENTINEL_GENERATOR_TOOLS,
    createRng,
    fallbackGenerate: generateProblem,
  });
}

/**
 * Generates a fresh Reverse-Transfer or Calculus 1 Bridge variation with a different prompt
 * when a learner misses a transfer/bridge problem and clicks "Try a Fresh Variation".
 */
export function generateFreshTransferTwin({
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
}): TransferProblemResult {
  const base = seed >>> 0;
  for (let i = 1; i <= 40; i += 1) {
    const candidate = generateTransferOrBridgeProblem({
      nodeId,
      seed: (base + i * 7919) >>> 0,
      difficulty,
      transfer,
      bridgeSlug,
    });
    if (candidate.problem.prompt !== currentPrompt) return candidate;
  }
  return generateTransferOrBridgeProblem({
    nodeId,
    seed: (base + 104729) >>> 0,
    difficulty,
    transfer,
    bridgeSlug,
  });
}
