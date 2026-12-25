import { generateProblem } from "./generators";
import type { GeneratedProblem } from "./types";

export {
  detectFormatOnlyMismatch,
  diagnoseMistake,
  diagnoseMistakeOrFallback,
  type MistakeDiagnosis,
} from "./mistakeDiagnosis";

/**
 * A new problem of the same node and, when tagged, the same pattern.
 * Numbers and prompt change so the learner can lock the fix in.
 */
export function generateFreshTwin(
  problem: GeneratedProblem,
  seed: number,
): GeneratedProblem {
  const base = seed >>> 0;
  let differentPrompt: GeneratedProblem | null = null;

  for (let i = 1; i <= 80; i++) {
    const next = generateProblem(
      problem.nodeId,
      (base + i * 7919) >>> 0,
      problem.difficulty,
      problem.patternId,
    );
    if (next.prompt === problem.prompt) continue;
    if (!problem.patternId || next.patternId === problem.patternId) return next;
    if (!differentPrompt) differentPrompt = next;
  }

  return (
    differentPrompt ??
    generateProblem(
      problem.nodeId,
      (base + 104729) >>> 0,
      problem.difficulty,
      problem.patternId,
    )
  );
}
