import type { DifficultyLevel } from "./difficulty";
import { createRng, generateProblem, SENTINEL_GENERATOR_TOOLS } from "./generators";
import {
  resolveTransferOrBridgeProblem,
  type TransferProblemResult,
} from "./transferRegistry";
import { registerWave8Bridges } from "./wave8Bridges";
import { registerWave8TransferPacks } from "./wave8Transfer";
import { registerWave9TransferPacks } from "./wave9Transfer";

// Register all 14 Wave 8A Reverse-Transfer hubs and all 6 Wave 8B Foundations → Calculus 1
// Bridges strictly inside `transferExam.ts` (never `transferRegistry.ts`) so `/map`,
// `/character`, and `/today` stay free of heavy generator bundles.
registerWave8TransferPacks();
registerWave9TransferPacks();
registerWave8Bridges();

export { registerWave8Bridges, registerWave8TransferPacks, registerWave9TransferPacks };

/**
 * Generates a Reverse-Transfer (Wave 8A) or Foundations → Calculus 1 Bridge (Wave 8B)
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
