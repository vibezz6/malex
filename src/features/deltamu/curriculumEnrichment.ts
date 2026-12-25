import { CURRICULUM_ENRICHMENT } from "./curriculumEnrichment.generated";
import { getNode } from "./graph";
import type { KnowledgeNode, KnowledgePointSpec } from "./types";

export {
  DEFAULT_FIRE_MIN_WEIGHT,
  getEncompassingLinks,
  getTransitiveEncompassing,
  REVIEW_MINUTES_PER_NODE,
  type TransitiveEncompassingEntry,
} from "./encompassing";

export function buildFallbackKnowledgePoints(
  node: KnowledgeNode,
): [KnowledgePointSpec, KnowledgePointSpec, KnowledgePointSpec] {
  const [ex1, ex2] = node.workedExamples;
  const kp1: KnowledgePointSpec = {
    kp: 1,
    label: "Warm-up",
    title: ex1.title,
    intuition: node.idea,
    workedExample: {
      ...ex1,
      revealPrompt:
        ex1.revealPrompt ??
        "Predict the first step in your head before revealing the answer.",
    },
  };

  const kp2: KnowledgePointSpec = {
    kp: 2,
    label: "Core",
    title: ex2.title,
    intuition: "Apply the same core move cleanly on standard multi-step structure.",
    workedExample: {
      ...ex2,
      revealPrompt:
        ex2.revealPrompt ??
        "Spot which operation unlocks this example before stepping through.",
    },
  };

  const kp3: KnowledgePointSpec = {
    kp: 3,
    label: "Mastery",
    title: `${node.shortTitle} · Mastery Check`,
    intuition: node.calculusBridge ?? node.idea,
    workedExample: {
      ...ex2,
      revealPrompt:
        ex2.revealPrompt ??
        "Verify the key invariant here, then prove fluency on fresh mastery problems.",
    },
  };

  return [kp1, kp2, kp3];
}

/**
 * Synchronous 3-KP lookup (server routes & unit tests).
 * Client UI components should use `enrichmentLoader.ts` (`useKnowledgePoints`)
 * so the 415 KB KnowledgePoint corpus is loaded lazily by unit band.
 */
export function getKnowledgePoints(
  nodeId: string,
): [KnowledgePointSpec, KnowledgePointSpec, KnowledgePointSpec] | null {
  const enriched = CURRICULUM_ENRICHMENT[nodeId]?.knowledgePoints;
  if (enriched && enriched.length === 3) {
    return enriched;
  }

  const node: KnowledgeNode | undefined = getNode(nodeId);
  if (!node) return null;
  return buildFallbackKnowledgePoints(node);
}
