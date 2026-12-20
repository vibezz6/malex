import { getEncompassingLinks } from "./curriculumEnrichment";
import {
  getAncestors,
  getNode,
  getNodeStatus,
  getPrerequisites,
} from "./graph";
import {
  classifyFluency,
  dueAtFromStability,
  retrievability,
} from "./mastery";
import { getMissingPrereqs } from "./unlocks";
import type {
  DeltaMuState,
  KnowledgeNode,
  NodeMastery,
  StudyEvent,
} from "./types";

export const PREREQ_RESCUE_TRIGGER_MISSES = 2;
export const PREREQ_RESCUE_QUESTIONS = 2;
export const PREREQ_RESCUE_XP = 8;

export interface PrereqRescueTarget {
  targetNode: KnowledgeNode;
  parentNode: KnowledgeNode;
  weight: number;
  retrievability: number;
  reason: string;
}

export interface PrereqRescueCompletionResult {
  state: DeltaMuState;
  xpAwarded: number;
  updatedPrereq: NodeMastery | null;
  event: StudyEvent;
}

export interface UnlockPathSummary {
  isLocked: boolean;
  directMissing: KnowledgeNode[];
  /** Ordered from the 1-click unlocked frontier step up to the direct missing prerequisite. */
  shortestChain: KnowledgeNode[];
  /** First actionable unlocked topic along the shortest path toward this node. */
  nextActionableNode: KnowledgeNode | null;
  /** Total count of unmastered transitive prerequisites standing in the way. */
  totalRemainingPrereqs: number;
}

/**
 * Pick the single highest-leverage direct prerequisite to rescue during a
 * 60s inline side-quest: favors decayed / repair-flagged prerequisites first,
 * breaking ties by highest FIRe encompassing weight.
 */
export function selectPrereqRescueTarget(
  nodeId: string,
  state: DeltaMuState,
  now = Date.now(),
): PrereqRescueTarget | null {
  const parentNode = getNode(nodeId);
  if (!parentNode) return null;

  const directPrereqs = getPrerequisites(nodeId);
  if (directPrereqs.length === 0) return null;

  const weightById = new Map(
    getEncompassingLinks(nodeId).map((link) => [link.targetNodeId, link.weight]),
  );

  let best: {
    node: KnowledgeNode;
    weight: number;
    r: number;
    urgency: number;
    needsRepair: boolean;
  } | null = null;

  for (const prereq of directPrereqs) {
    const rec = state.mastery[prereq.id];
    const weight = weightById.get(prereq.id) ?? 0.72;
    const r = rec?.status === "mastered" ? retrievability(rec, now) : 0.4;
    const needsRepair = Boolean(rec?.needsRepair);
    const stabilityPenalty = rec ? 1 / Math.max(1, rec.stabilityDays) : 1;
    const urgency = (needsRepair ? 1.5 : 0) + (1 - r) * 2 + weight * 0.8 + stabilityPenalty * 0.25;

    if (
      !best ||
      urgency > best.urgency + 1e-6 ||
      (Math.abs(urgency - best.urgency) <= 1e-6 && prereq.id.localeCompare(best.node.id) < 0)
    ) {
      best = { node: prereq, weight, r, urgency, needsRepair };
    }
  }

  if (!best) return null;

  const reason = best.needsRepair
    ? `${best.node.shortTitle} is flagged for repair and directly powers ${parentNode.shortTitle}.`
    : best.r < 0.82
      ? `${best.node.shortTitle} has started to fade — 2 quick reps will sharpen it for ${parentNode.shortTitle}.`
      : `${best.node.shortTitle} is the core foundation underneath ${parentNode.shortTitle}.`;

  return {
    targetNode: best.node,
    parentNode,
    weight: best.weight,
    retrievability: Number(best.r.toFixed(3)),
    reason,
  };
}

/**
 * Decide whether an inline 2-Q 60s Prereq Rescue Side-Quest should trigger.
 * Fires exclusively on >= 2 consecutive unassisted lesson misses when the
 * active node has at least one direct prerequisite.
 */
export function shouldTriggerPrereqRescue(params: {
  mode: "lesson" | "review" | "quiz" | "slips";
  correct: boolean;
  assisted: boolean;
  consecutiveUnassistedMisses: number;
  nodeId: string;
  state: DeltaMuState;
  now?: number;
}): PrereqRescueTarget | null {
  if (params.mode !== "lesson") return null;
  if (params.correct || params.assisted) return null;
  if (params.consecutiveUnassistedMisses < PREREQ_RESCUE_TRIGGER_MISSES) return null;
  return selectPrereqRescueTarget(params.nodeId, params.state, params.now);
}

/**
 * Commit completion of the 2-Q 60s Prereq Rescue Side-Quest:
 * - Refreshes the rescued prerequisite's stability and dueAt without lowering mastery.
 * - Awards +8 XP Rescue monotonically into lifetimeXp and logs a valid review StudyEvent.
 */
export function applyPrereqRescueCompletion(
  state: DeltaMuState,
  params: {
    prereqNodeId: string;
    totalResponseMs: number;
    now?: number;
  },
): PrereqRescueCompletionResult {
  const now = params.now ?? Date.now();
  const prereqNode = getNode(params.prereqNodeId);
  const targetSec = prereqNode?.targetSeconds ?? 24;
  const avgMs = Math.max(500, Math.round(params.totalResponseMs / PREREQ_RESCUE_QUESTIONS));
  const fluency = classifyFluency(avgMs, targetSec);

  const prev = state.mastery[params.prereqNodeId];
  let updatedPrereq: NodeMastery | null = null;
  const nextMastery = { ...state.mastery };

  if (prev) {
    const nextStability = Number(
      Math.min(180, Math.max(3, Math.max(1, prev.stabilityDays) * 1.25)).toFixed(2),
    );
    updatedPrereq = {
      ...prev,
      stabilityDays: nextStability,
      reps: prev.reps + PREREQ_RESCUE_QUESTIONS,
      lastReviewedAt: now,
      dueAt:
        prev.status === "mastered"
          ? dueAtFromStability(now, nextStability)
          : prev.dueAt,
      avgResponseMs:
        prev.avgResponseMs === null
          ? avgMs
          : Math.round(prev.avgResponseMs * 0.7 + avgMs * 0.3),
      updatedAt: now,
    };
    delete updatedPrereq.needsRepair;
    nextMastery[params.prereqNodeId] = updatedPrereq;
  }

  const event: StudyEvent = {
    id: `ev-rescue-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    nodeId: params.prereqNodeId,
    kind: "review",
    correct: true,
    responseMs: avgMs,
    fluency,
    xpEarned: PREREQ_RESCUE_XP,
    createdAt: now,
  };

  const prevEventsXp = state.events.reduce((sum, ev) => sum + ev.xpEarned, 0);
  const lifetimeXp = Math.max(state.lifetimeXp ?? 0, prevEventsXp) + PREREQ_RESCUE_XP;

  const nextState: DeltaMuState = {
    ...state,
    mastery: nextMastery,
    events: [event, ...state.events].slice(0, 500),
    lifetimeXp,
    updatedAt: now,
  };

  return {
    state: nextState,
    xpAwarded: PREREQ_RESCUE_XP,
    updatedPrereq,
    event,
  };
}

/**
 * Compute the Locked Sector Gate metadata for a direct `/session/[nodeId]` URL:
 * - Lists direct unmastered prerequisites.
 * - Walks upward via BFS to find the shortest prerequisite path from an already-unlocked
 *   frontier node to `nodeId`, providing a 1-click entry point.
 */
export function computeUnlockPath(
  nodeId: string,
  mastery: DeltaMuState["mastery"],
): UnlockPathSummary {
  const status = getNodeStatus(nodeId, mastery);
  if (status !== "locked") {
    return {
      isLocked: false,
      directMissing: [],
      shortestChain: [],
      nextActionableNode: null,
      totalRemainingPrereqs: 0,
    };
  }

  const directMissing = getMissingPrereqs(nodeId, mastery);
  const totalRemainingPrereqs = getAncestors(nodeId).filter(
    (anc) => getNodeStatus(anc.nodeId, mastery) !== "mastered",
  ).length;

  // BFS backward through unmastered prerequisites to reach the nearest unlocked (available/learning) node.
  const queue: Array<{ id: string; trail: string[] }> = [];
  const visited = new Set<string>([nodeId]);

  for (const prereq of directMissing) {
    visited.add(prereq.id);
    queue.push({ id: prereq.id, trail: [prereq.id] });
  }

  let foundTrail: string[] = [];
  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentStatus = getNodeStatus(current.id, mastery);
    if (currentStatus === "available" || currentStatus === "learning") {
      foundTrail = [...current.trail].reverse();
      break;
    }
    const missingParents = getMissingPrereqs(current.id, mastery);
    for (const parent of missingParents) {
      if (visited.has(parent.id)) continue;
      visited.add(parent.id);
      queue.push({ id: parent.id, trail: [...current.trail, parent.id] });
    }
  }

  const shortestChain = foundTrail
    .map((id) => getNode(id))
    .filter((n): n is KnowledgeNode => Boolean(n));

  return {
    isLocked: true,
    directMissing,
    shortestChain,
    nextActionableNode: shortestChain[0] ?? directMissing[0] ?? null,
    totalRemainingPrereqs,
  };
}
