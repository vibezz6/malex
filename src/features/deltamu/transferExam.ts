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

// Register all Reverse-Transfer hubs (Waves 8A + 9 + 10 + 11 = 71) and all Foundations → Calculus 1
// Bridges (Waves 8B + 10B = 9) strictly inside `transferExam.ts` (never `transferRegistry.ts`)
// so `/map`, `/character`, and `/today` stay free of heavy generator bundles.
registerWave8TransferPacks();
registerWave9TransferPacks();
registerWave10TransferPacks();
registerWave11TransferPacks();
registerWave8Bridges();
registerWave10Bridges();

export {
  registerWave8Bridges,
  registerWave8TransferPacks,
  registerWave9TransferPacks,
  registerWave10Bridges,
  registerWave10TransferPacks,
  registerWave11TransferPacks,
};

/**
 * Generates a Reverse-Transfer (Waves 8A/9/10/11) or Foundations → Calculus 1 Bridge (Waves 8B/10B)
 * problem when registered, gracefully falling back to the node's core generator otherwise.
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
