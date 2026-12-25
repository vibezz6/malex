import type { DifficultyLevel } from "./difficulty";
import { generatePinned as pinProblem } from "./generators";
import type { GeneratedProblem } from "./types";

export { LESSON_TRANSFER_PATTERNS } from "./lessonTransferPatterns";

export function generatePinned(
  nodeId: string,
  seed: number,
  difficulty: DifficultyLevel,
  patternId: string,
): GeneratedProblem {
  return pinProblem(nodeId, seed, difficulty, patternId);
}
