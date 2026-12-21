import type { DifficultyLevel } from "./difficulty";
import { createRng, generateProblem, SENTINEL_GENERATOR_TOOLS } from "./generators";
import {
  resolveTransferOrBridgeProblem,
  type TransferProblemResult,
} from "./transferRegistry";

/**
 * Generates a Reverse-Transfer (Wave 8A) or Foundations → Calculus 1 Bridge (Wave 8B)
 * problem when registered, gracefully falling back to the node's core generator otherwise.
 * Isolated from `transferRegistry.ts` so `/map`, `/character`, and `/today` stay bundle-lean.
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
