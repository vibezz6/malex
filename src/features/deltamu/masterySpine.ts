import {
  CALCULUS_TRACK_TIERS,
  getNodeStatus,
  KNOWLEDGE_GRAPH,
  TIER_LABELS,
} from "./graph";
import { sentinelBadgeId } from "./sentinels";
import type { DeltaMuState, KnowledgeNode, MathTier } from "./types";

export type SpineTier = (typeof CALCULUS_TRACK_TIERS)[number];

export const SPINE_TIERS: readonly SpineTier[] = CALCULUS_TRACK_TIERS;

export const SPINE_TIER_ROMAN: Record<SpineTier, string> = {
  1: "I",
  2: "II",
  3: "III",
  4: "IV",
  5: "V",
  6: "VI",
  7: "VII",
  8: "VIII",
  9: "IX",
};

export const SPINE_TIER_SHORT_LABELS: Record<SpineTier, string> = {
  1: "Foundations",
  2: "Fractions",
  3: "Ratios",
  4: "Pre-Algebra",
  5: "Linear",
  6: "Geometry",
  7: "Algebra II",
  8: "Trig & Precalc",
  9: "Calculus I",
};

export function isSpineTier(tier: number): tier is SpineTier {
  return Number.isInteger(tier) && tier >= 1 && tier <= 9;
}

export const SPINE_NODES: readonly KnowledgeNode[] = KNOWLEDGE_GRAPH.filter((node) =>
  isSpineTier(node.tier),
);

export const BONUS_NODES: readonly KnowledgeNode[] = KNOWLEDGE_GRAPH.filter(
  (node) => !isSpineTier(node.tier),
);

export interface SpineTierSummary {
  tier: SpineTier;
  roman: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  mastered: number;
  learning: number;
  total: number;
  pct: number;
  state: "complete" | "active" | "locked";
  sentinelCleared: boolean;
  nextNodeId: string | null;
  nextNodeTitle: string | null;
}

export interface MasterySpineSummary {
  tiers: SpineTierSummary[];
  masteredNodes: number;
  totalNodes: number;
  pct: number;
  completedTiers: number;
  totalTiers: number;
  activeTier: SpineTierSummary | null;
  bonusNodesCount: number;
  bonusMasteredCount: number;
}

/**
 * Computes tier-by-tier mastery across the Foundations → Calculus 1 Spine (Tiers I–IX)
 * while leaving Tier X bonus depth intact and non-destructively accounted for.
 */
export function computeMasterySpine(state: DeltaMuState): MasterySpineSummary {
  const baseRows = SPINE_TIERS.map((tier) => {
    const tierNodes = SPINE_NODES.filter((node) => node.tier === tier);
    let mastered = 0;
    let learning = 0;
    let firstReady: KnowledgeNode | null = null;
    let firstUnmastered: KnowledgeNode | null = null;

    for (const node of tierNodes) {
      const status = getNodeStatus(node.id, state.mastery);
      if (status === "mastered") {
        mastered += 1;
        continue;
      }
      if (!firstUnmastered) firstUnmastered = node;
      if (status === "learning") {
        learning += 1;
        if (!firstReady) firstReady = node;
      } else if (status === "available" && !firstReady) {
        firstReady = node;
      }
    }

    const total = tierNodes.length;
    const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;
    const complete = total > 0 && mastered === total;
    const nextNode = complete ? null : (firstReady ?? firstUnmastered);

    return {
      tier,
      roman: SPINE_TIER_ROMAN[tier],
      shortLabel: SPINE_TIER_SHORT_LABELS[tier],
      title: TIER_LABELS[tier].title,
      subtitle: TIER_LABELS[tier].subtitle,
      mastered,
      learning,
      total,
      pct,
      complete,
      sentinelCleared: Boolean(state.earnedBadges?.[sentinelBadgeId(tier as MathTier)]),
      nextNodeId: nextNode?.id ?? null,
      nextNodeTitle: nextNode?.shortTitle ?? null,
    };
  });

  const earliestIncomplete = baseRows.findIndex((row) => !row.complete);

  const tiers: SpineTierSummary[] = baseRows.map((row, idx) => {
    const stateLabel: SpineTierSummary["state"] = row.complete
      ? "complete"
      : row.mastered > 0 || row.learning > 0 || idx === earliestIncomplete
        ? "active"
        : "locked";
    return {
      tier: row.tier,
      roman: row.roman,
      shortLabel: row.shortLabel,
      title: row.title,
      subtitle: row.subtitle,
      mastered: row.mastered,
      learning: row.learning,
      total: row.total,
      pct: row.pct,
      state: stateLabel,
      sentinelCleared: row.sentinelCleared,
      nextNodeId: row.nextNodeId,
      nextNodeTitle: row.nextNodeTitle,
    };
  });

  const totalNodes = tiers.reduce((sum, row) => sum + row.total, 0);
  const masteredNodes = tiers.reduce((sum, row) => sum + row.mastered, 0);
  const pct = totalNodes > 0 ? Math.round((masteredNodes / totalNodes) * 100) : 0;
  const completedTiers = tiers.filter((row) => row.state === "complete").length;
  const activeTier =
    tiers.find((row) => row.state === "active") ??
    tiers.find((row) => row.state !== "complete") ??
    null;

  const bonusNodesCount = BONUS_NODES.length;
  const bonusMasteredCount = BONUS_NODES.filter(
    (node) => state.mastery[node.id]?.status === "mastered",
  ).length;

  return {
    tiers,
    masteredNodes,
    totalNodes,
    pct,
    completedTiers,
    totalTiers: SPINE_TIERS.length,
    activeTier,
    bonusNodesCount,
    bonusMasteredCount,
  };
}
