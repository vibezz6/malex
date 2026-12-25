import { hasConceptLab } from "./conceptLabRegistry";
import { getFrontierNodes, getNode, KNOWLEDGE_GRAPH } from "./graph";
import { retrievability } from "./mastery";
import type { DeltaMuState, MathTier } from "./types";

const STRONG_RETENTION_THRESHOLD = 0.75;

export interface RecurringMisconceptionItem {
  key: string;
  nodeId: string;
  patternId: string;
  nodeTitle: string;
  tier: MathTier;
  diagnosis: string;
  totalCount: number;
  repairedCount: number;
  openCount: number;
  lastSeenAt: number;
  hasLab: boolean;
  labHref: string | null;
  repairHref: string;
}

export interface RecurringMisconceptionSummary {
  items: RecurringMisconceptionItem[];
  totalOpenCount: number;
  totalPatternsOpen: number;
  totalRepairedCount: number;
}

/**
 * Groups `state.mistakeHistory` by `(nodeId, patternId)` and surfaces the highest-priority
 * recurring open misconceptions with 1-click repair drill and Concept Lab links.
 */
export function summarizeRecurringMisconceptions(
  state: DeltaMuState,
  limit = 4,
): RecurringMisconceptionSummary {
  const cap = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : 4;
  const grouped = new Map<
    string,
    {
      nodeId: string;
      patternId: string;
      diagnosis: string;
      totalCount: number;
      repairedCount: number;
      lastSeenAt: number;
    }
  >();

  for (const slip of state.mistakeHistory ?? []) {
    if (!slip || typeof slip.nodeId !== "string" || typeof slip.patternId !== "string") continue;
    const nodeId = slip.nodeId.trim();
    const patternId = slip.patternId.trim();
    if (!nodeId || !patternId) continue;

    const count = Math.max(0, Math.floor(Number(slip.count) || 0));
    const repaired = Math.min(count, Math.max(0, Math.floor(Number(slip.repaired) || 0)));
    const lastSeenAt = Number.isFinite(slip.lastSeenAt) ? slip.lastSeenAt : 0;
    const diagnosis = typeof slip.diagnosis === "string" ? slip.diagnosis.trim() : "";

    const key = `${nodeId}::${patternId}`;
    const prev = grouped.get(key);
    if (!prev) {
      grouped.set(key, {
        nodeId,
        patternId,
        diagnosis,
        totalCount: count,
        repairedCount: repaired,
        lastSeenAt,
      });
    } else {
      prev.totalCount += count;
      prev.repairedCount = Math.min(prev.totalCount, prev.repairedCount + repaired);
      if (lastSeenAt >= prev.lastSeenAt) {
        prev.lastSeenAt = lastSeenAt;
        if (diagnosis) prev.diagnosis = diagnosis;
      } else if (!prev.diagnosis && diagnosis) {
        prev.diagnosis = diagnosis;
      }
    }
  }

  let totalOpenCount = 0;
  let totalRepairedCount = 0;
  const openItems: RecurringMisconceptionItem[] = [];

  for (const [key, entry] of grouped) {
    totalRepairedCount += entry.repairedCount;
    const openCount = Math.max(0, entry.totalCount - entry.repairedCount);
    if (openCount <= 0) continue;

    totalOpenCount += openCount;
    const node = getNode(entry.nodeId);
    const lab = hasConceptLab(entry.nodeId);

    openItems.push({
      key,
      nodeId: entry.nodeId,
      patternId: entry.patternId,
      nodeTitle: node?.shortTitle ?? entry.nodeId,
      tier: node?.tier ?? 1,
      diagnosis:
        entry.diagnosis ||
        `Review the core rule in ${node?.shortTitle ?? entry.nodeId} before simplifying.`,
      totalCount: entry.totalCount,
      repairedCount: entry.repairedCount,
      openCount,
      lastSeenAt: entry.lastSeenAt,
      hasLab: lab,
      labHref: lab ? `/labs?lab=${encodeURIComponent(entry.nodeId)}` : null,
      repairHref: `/session/${encodeURIComponent(entry.nodeId)}`,
    });
  }

  openItems.sort(
    (a, b) =>
      b.openCount - a.openCount ||
      b.totalCount - a.totalCount ||
      b.lastSeenAt - a.lastSeenAt ||
      a.nodeId.localeCompare(b.nodeId) ||
      a.patternId.localeCompare(b.patternId),
  );

  return {
    items: openItems.slice(0, cap),
    totalOpenCount,
    totalPatternsOpen: openItems.length,
    totalRepairedCount,
  };
}

export interface PrerequisiteWeakSpot {
  nodeId: string;
  title: string;
  href: string;
  reason: string;
}

export interface PrerequisiteMasteryHealth {
  status: "starting" | "strong" | "steady" | "needs-refresh";
  statusLabel: string;
  healthPct: number;
  strongCount: number;
  decayingCount: number;
  gapCount: number;
  totalPrereqs: number;
  weakestPrereq: PrerequisiteWeakSpot | null;
}

/**
 * Measures prerequisite mastery & FIRe retention health across the learner's active frontier
 * and mastered topics, identifying the highest-leverage foundational node to strengthen next.
 */
export function computePrerequisiteMasteryHealth(
  state: DeltaMuState,
  now = Date.now(),
): PrerequisiteMasteryHealth {
  const frontier = getFrontierNodes(state.mastery);
  const touchedIds = new Set<string>();

  for (const rec of Object.values(state.mastery)) {
    if (rec.status === "mastered" || rec.status === "learning") {
      touchedIds.add(rec.nodeId);
    }
  }
  for (const node of frontier) {
    touchedIds.add(node.id);
  }

  const prereqIdSet = new Set<string>();
  for (const id of touchedIds) {
    const node = getNode(id);
    if (!node) continue;
    for (const prereqId of node.prerequisites) {
      if (getNode(prereqId)) prereqIdSet.add(prereqId);
    }
  }

  // Day-0 / root-only state: measure Tier 1 foundational base directly
  const hasAnyMastered = Object.values(state.mastery).some((r) => r.status === "mastered");
  if (!hasAnyMastered && prereqIdSet.size === 0) {
    const tier1Nodes = KNOWLEDGE_GRAPH.filter((n) => n.tier === 1);
    const firstRoot = frontier[0] ?? tier1Nodes[0];
    return {
      status: "starting",
      statusLabel: "Foundations Ready",
      healthPct: 0,
      strongCount: 0,
      decayingCount: 0,
      gapCount: tier1Nodes.length,
      totalPrereqs: tier1Nodes.length,
      weakestPrereq: firstRoot
        ? {
            nodeId: firstRoot.id,
            title: firstRoot.shortTitle,
            href: `/session/${firstRoot.id}`,
            reason: "Begin Tier I base",
          }
        : null,
    };
  }

  // If only root nodes (no prereqs) are mastered, evaluate mastered root nodes themselves
  const evalIds =
    prereqIdSet.size > 0
      ? Array.from(prereqIdSet)
      : Object.values(state.mastery)
          .filter((r) => r.status === "mastered")
          .map((r) => r.nodeId);

  let strongCount = 0;
  let decayingCount = 0;
  let gapCount = 0;

  let weakestGap: PrerequisiteWeakSpot | null = null;
  let weakestDecay: { spot: PrerequisiteWeakSpot; score: number } | null = null;

  for (const id of evalIds) {
    const node = getNode(id);
    if (!node) continue;
    const rec = state.mastery[id];
    if (!rec || rec.status !== "mastered") {
      gapCount += 1;
      if (!weakestGap) {
        weakestGap = {
          nodeId: node.id,
          title: node.shortTitle,
          href: `/session/${node.id}`,
          reason: "Unmastered prerequisite",
        };
      }
      continue;
    }

    const ret = retrievability(rec, now);
    const retPct = Math.round(ret * 100);
    if (rec.needsRepair || ret < STRONG_RETENTION_THRESHOLD) {
      decayingCount += 1;
      const score = rec.needsRepair ? -1 : ret;
      if (!weakestDecay || score < weakestDecay.score) {
        weakestDecay = {
          score,
          spot: {
            nodeId: node.id,
            title: node.shortTitle,
            href: `/session/${node.id}?mode=review`,
            reason: rec.needsRepair
              ? "Lapsed · clean rep restores stability"
              : `${retPct}% FIRe retention`,
          },
        };
      }
    } else {
      strongCount += 1;
    }
  }

  const totalPrereqs = strongCount + decayingCount + gapCount;
  const healthPct = totalPrereqs > 0 ? Math.round((strongCount / totalPrereqs) * 100) : 100;

  const status: PrerequisiteMasteryHealth["status"] =
    gapCount === 0 && healthPct >= 85
      ? "strong"
      : healthPct >= 60
        ? "steady"
        : "needs-refresh";

  const statusLabel =
    status === "strong" ? "Solid" : status === "steady" ? "Steady" : "Refresh Due";

  return {
    status,
    statusLabel,
    healthPct,
    strongCount,
    decayingCount,
    gapCount,
    totalPrereqs,
    weakestPrereq: weakestGap ?? weakestDecay?.spot ?? null,
  };
}
