import { ENCOMPASSING_LINKS } from "./encompassing.generated";
import { getNode, KNOWLEDGE_GRAPH } from "./graph";
import type { EncompassingLink } from "./types";

/** Default weight for a direct prerequisite when explicit encompassing weights are absent. */
const DEFAULT_DIRECT_PREREQ_WEIGHT = 0.72;
/** Default minimum cumulative path weight when walking transitive FIRe ancestors. */
export const DEFAULT_FIRE_MIN_WEIGHT = 0.08;
/** Average review time per due node, used to estimate minutes saved by FIRe. */
export const REVIEW_MINUTES_PER_NODE = 3;

const VALID_NODE_IDS = new Set(KNOWLEDGE_GRAPH.map((n) => n.id));

/**
 * Direct weighted encompassing links for a node.
 * Uses curated encompassing weights when available; otherwise derives
 * clean weights from direct prerequisites in `KNOWLEDGE_GRAPH`.
 */
export function getEncompassingLinks(nodeId: string): EncompassingLink[] {
  const enriched = ENCOMPASSING_LINKS[nodeId];
  if (enriched && enriched.length > 0) {
    const out: EncompassingLink[] = [];
    const seen = new Set<string>();
    for (const link of enriched) {
      if (
        !VALID_NODE_IDS.has(link.targetNodeId) ||
        link.targetNodeId === nodeId ||
        seen.has(link.targetNodeId)
      ) {
        continue;
      }
      const weight = Math.min(1, Math.max(0.08, link.weight));
      seen.add(link.targetNodeId);
      out.push({ targetNodeId: link.targetNodeId, weight });
    }
    return out;
  }

  const node = getNode(nodeId);
  if (!node) return [];
  return node.prerequisites
    .filter((id) => VALID_NODE_IDS.has(id) && id !== nodeId)
    .map((targetNodeId) => ({
      targetNodeId,
      weight: DEFAULT_DIRECT_PREREQ_WEIGHT,
    }));
}

export interface TransitiveEncompassingEntry {
  nodeId: string;
  weight: number;
  minDepth: number;
}

/**
 * True transitive FIRe walk: propagates encompassing weights upstream across
 * arbitrary hop depth, multiplying weights along each path, taking the strongest
 * path to each ancestor, preventing cycles, and pruning paths weaker than `minWeight`.
 */
export function getTransitiveEncompassing(
  startNodeId: string,
  minWeight = DEFAULT_FIRE_MIN_WEIGHT,
): TransitiveEncompassingEntry[] {
  const bestWeight = new Map<string, number>();
  const bestDepth = new Map<string, number>();
  const queue: Array<{ nodeId: string; weight: number; depth: number; path: Set<string> }> = [
    { nodeId: startNodeId, weight: 1, depth: 0, path: new Set([startNodeId]) },
  ];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const links = getEncompassingLinks(current.nodeId);
    for (const link of links) {
      if (current.path.has(link.targetNodeId)) continue;
      const nextWeight = Number((current.weight * link.weight).toFixed(4));
      if (nextWeight < minWeight) continue;

      const prevBest = bestWeight.get(link.targetNodeId) ?? 0;
      const nextDepth = current.depth + 1;
      if (nextWeight > prevBest) {
        bestWeight.set(link.targetNodeId, nextWeight);
        const existingDepth = bestDepth.get(link.targetNodeId);
        bestDepth.set(
          link.targetNodeId,
          existingDepth === undefined ? nextDepth : Math.min(existingDepth, nextDepth),
        );
        const nextPath = new Set(current.path);
        nextPath.add(link.targetNodeId);
        queue.push({
          nodeId: link.targetNodeId,
          weight: nextWeight,
          depth: nextDepth,
          path: nextPath,
        });
      }
    }
  }

  return Array.from(bestWeight.entries())
    .map(([nodeId, weight]) => ({
      nodeId,
      weight: Number(Math.min(1, weight).toFixed(3)),
      minDepth: bestDepth.get(nodeId) ?? 1,
    }))
    .sort((a, b) => b.weight - a.weight || a.minDepth - b.minDepth || a.nodeId.localeCompare(b.nodeId));
}
