import {
  getAncestors,
  getFrontierNodes,
  getNode,
  getNodesByTier,
  KNOWLEDGE_GRAPH,
  TIER_LABELS,
} from "./graph";
import {
  classifyFluency,
  dueAtFromStability,
  MASTERY_THRESHOLD,
} from "./mastery";
import {
  ALL_TIERS,
  MAX_TIER,
  type DeltaMuState,
  type DiagnosticAnswerRecord,
  type DiagnosticResult,
  type MathDomain,
  type MathTier,
  type NodeMastery,
} from "./types";

export const DIAGNOSTIC_MAX_QUESTIONS = 10;
export const DIAGNOSTIC_MIN_EARLY_STOP_QUESTIONS = 5;
export const CREDIT_BELIEF_THRESHOLD = 0.78;
export const CERTAIN_HIGH_THRESHOLD = 0.85;
export const CERTAIN_LOW_THRESHOLD = 0.15;
export const EARLY_STOP_AVG_ENTROPY_BITS = 0.24;
export const EARLY_STOP_MIN_EIG_BITS = 0.38;

const PROB_MIN = 0.01;
const PROB_MAX = 0.99;

export interface DiagnosticEngineState {
  currentTier: MathTier;
  askedNodeIds: string[];
  records: DiagnosticAnswerRecord[];
  done: boolean;
  /** Posterior mastery probability P(mastered) in [0.01, 0.99] for all 90 DAG nodes. */
  beliefs: Record<string, number>;
  /** Total remaining Shannon entropy in bits across the entire 90-node DAG. */
  entropyBits: number;
  /** Number of nodes currently resolved with high certainty (>= 0.85 or <= 0.15). */
  certainNodeCount: number;
}

// ============================================================================
// PRECOMPUTED 90-NODE DAG STRUCTURES (NO HARDCODED NODE LISTS)
// ============================================================================

const ALL_NODES = KNOWLEDGE_GRAPH;
const NODE_IDS = ALL_NODES.map((n) => n.id);

function buildTopologicalOrder(): string[] {
  const inDegree = new Map<string, number>();
  const children = new Map<string, string[]>();

  for (const node of ALL_NODES) {
    inDegree.set(node.id, node.prerequisites.length);
    if (!children.has(node.id)) children.set(node.id, []);
    for (const pid of node.prerequisites) {
      const list = children.get(pid);
      if (list) list.push(node.id);
      else children.set(pid, [node.id]);
    }
  }

  const ready = ALL_NODES.filter((n) => (inDegree.get(n.id) ?? 0) === 0).sort(
    (a, b) => a.tier - b.tier || a.id.localeCompare(b.id),
  );
  const order: string[] = [];

  while (ready.length > 0) {
    const current = ready.shift()!;
    order.push(current.id);
    for (const cid of children.get(current.id) ?? []) {
      const deg = (inDegree.get(cid) ?? 1) - 1;
      inDegree.set(cid, deg);
      if (deg === 0) {
        const childNode = getNode(cid);
        if (childNode) {
          ready.push(childNode);
          ready.sort((a, b) => a.tier - b.tier || a.id.localeCompare(b.id));
        }
      }
    }
  }

  // Fallback safeguard if any node was not visited
  if (order.length < ALL_NODES.length) {
    const seen = new Set(order);
    for (const node of ALL_NODES) {
      if (!seen.has(node.id)) order.push(node.id);
    }
  }

  return order;
}

const TOPO_ORDER: readonly string[] = buildTopologicalOrder();
const REVERSE_TOPO_ORDER: readonly string[] = [...TOPO_ORDER].reverse();

const ANCESTORS_BY_NODE = new Map<string, ReadonlyArray<{ nodeId: string; depth: number }>>(
  ALL_NODES.map((n) => [n.id, getAncestors(n.id)]),
);

function buildDescendantsMap(): Map<string, ReadonlyArray<{ nodeId: string; depth: number }>> {
  const raw = new Map<string, Map<string, number>>();
  for (const id of NODE_IDS) raw.set(id, new Map());

  for (const node of ALL_NODES) {
    for (const anc of ANCESTORS_BY_NODE.get(node.id) ?? []) {
      const descMap = raw.get(anc.nodeId);
      if (!descMap) continue;
      const prev = descMap.get(node.id);
      if (prev === undefined || anc.depth < prev) {
        descMap.set(node.id, anc.depth);
      }
    }
  }

  const out = new Map<string, ReadonlyArray<{ nodeId: string; depth: number }>>();
  for (const [id, descMap] of raw.entries()) {
    out.set(
      id,
      Array.from(descMap.entries())
        .map(([nodeId, depth]) => ({ nodeId, depth }))
        .sort((a, b) => a.depth - b.depth || a.nodeId.localeCompare(b.nodeId)),
    );
  }
  return out;
}

const DESCENDANTS_BY_NODE = buildDescendantsMap();

// ============================================================================
// INFORMATION THEORY & BAYESIAN DAG BELIEF PROPAGATION
// ============================================================================

function clampProb(p: number): number {
  if (!Number.isFinite(p)) return 0.5;
  return Math.min(PROB_MAX, Math.max(PROB_MIN, p));
}

export function binaryEntropy(p: number): number {
  const clamped = Math.min(1, Math.max(0, p));
  if (clamped <= 1e-12 || clamped >= 1 - 1e-12) return 0;
  return -(clamped * Math.log2(clamped) + (1 - clamped) * Math.log2(1 - clamped));
}

export function computeGraphEntropy(beliefs: Record<string, number>): number {
  let total = 0;
  for (const id of NODE_IDS) {
    total += binaryEntropy(beliefs[id] ?? 0.5);
  }
  return Number(total.toFixed(4));
}

export function countCertainNodes(beliefs: Record<string, number>): number {
  let count = 0;
  for (const id of NODE_IDS) {
    const p = beliefs[id] ?? 0.5;
    if (p >= CERTAIN_HIGH_THRESHOLD || p <= CERTAIN_LOW_THRESHOLD) {
      count += 1;
    }
  }
  return count;
}

export function createInitialBeliefs(): Record<string, number> {
  const beliefs: Record<string, number> = {};
  for (const node of ALL_NODES) {
    // Smooth tier prior centered around Tier 5–6 (~0.50) so initial EIG probes the middle of the DAG.
    const prior = 0.84 - 0.075 * (node.tier - 1);
    beliefs[node.id] = Number(clampProb(prior).toFixed(4));
  }
  return beliefs;
}

function enforceDagMonotonicity(
  beliefs: Record<string, number>,
  hardFailed: ReadonlySet<string>,
): void {
  // 1. Upward pass: non-failed prerequisites must be at least as likely mastered as their non-failed children.
  for (const id of REVERSE_TOPO_ORDER) {
    if (hardFailed.has(id)) continue;
    const node = getNode(id);
    if (!node) continue;
    const childP = beliefs[id] ?? 0.5;
    for (const pid of node.prerequisites) {
      if (hardFailed.has(pid)) continue;
      if ((beliefs[pid] ?? 0.5) < childP) {
        beliefs[pid] = childP;
      }
    }
  }

  // 2. Downward pass: strictly enforce P(child) <= min_{p in prereqs} P(p) across all 90 nodes.
  for (const id of TOPO_ORDER) {
    const node = getNode(id);
    if (!node || node.prerequisites.length === 0) continue;
    let maxAllowed = beliefs[id] ?? 0.5;
    for (const pid of node.prerequisites) {
      const parentP = beliefs[pid] ?? 0.5;
      if (parentP < maxAllowed) {
        maxAllowed = parentP;
      }
    }
    beliefs[id] = maxAllowed;
  }
}

function applyObservationToBeliefs(
  base: Record<string, number>,
  nodeId: string,
  outcome: DiagnosticAnswerRecord["outcome"],
  hardPassed: ReadonlySet<string>,
  hardFailed: ReadonlySet<string>,
): Record<string, number> {
  const next: Record<string, number> = { ...base };
  const target = getNode(nodeId);
  if (!target) return next;

  const isPass = outcome === "correct-fast" || outcome === "correct-slow";
  const nextPassed = new Set(hardPassed);
  const nextFailed = new Set(hardFailed);
  if (isPass) nextPassed.add(nodeId);
  else nextFailed.add(nodeId);

  if (isPass) {
    const isFast = outcome === "correct-fast";
    const passStrength = isFast ? 1.0 : 0.74;
    const directFloor = isFast ? 0.96 : 0.86;
    next[nodeId] = clampProb(Math.max(next[nodeId] ?? 0.5, directFloor));

    // Upward DAG propagation to transitive prerequisites
    const ancestorIds = new Set<string>();
    for (const anc of ANCESTORS_BY_NODE.get(nodeId) ?? []) {
      ancestorIds.add(anc.nodeId);
      if (nextFailed.has(anc.nodeId)) continue;
      const lift = passStrength * 0.94 * Math.pow(0.97, anc.depth - 1);
      const prev = next[anc.nodeId] ?? 0.5;
      next[anc.nodeId] = clampProb(1 - (1 - prev) * (1 - lift));
    }

    // Mild upward optimism onto descendants (passing a prerequisite raises readiness above)
    for (const desc of DESCENDANTS_BY_NODE.get(nodeId) ?? []) {
      if (nextFailed.has(desc.nodeId)) continue;
      const lift = (isFast ? 0.3 : 0.14) * Math.pow(0.76, desc.depth - 1);
      const prev = next[desc.nodeId] ?? 0.5;
      next[desc.nodeId] = clampProb(prev + (1 - prev) * lift);
    }

    // Latent-ability IRT calibration: passing Tier T lifts lower-tier priors and raises upper-tier readiness
    for (const other of ALL_NODES) {
      if (other.id === nodeId || ancestorIds.has(other.id) || nextFailed.has(other.id)) continue;
      const prev = next[other.id] ?? 0.5;
      if (other.tier < target.tier) {
        const gap = target.tier - other.tier;
        const lateralLift = passStrength * (gap >= 2 ? 0.52 : 0.22);
        next[other.id] = clampProb(1 - (1 - prev) * (1 - lateralLift));
      } else if (other.tier > target.tier && isFast) {
        const gap = other.tier - target.tier;
        const upwardShift = 0.24 * Math.pow(0.84, gap - 1);
        next[other.id] = clampProb(prev + (1 - prev) * upwardShift);
      }
    }
  } else {
    const isSkip = outcome === "skipped";
    const failStrength = isSkip ? 0.96 : 0.88;
    const directCeiling = isSkip ? 0.03 : 0.07;
    next[nodeId] = clampProb(Math.min(next[nodeId] ?? 0.5, directCeiling));

    // Downward DAG propagation to all transitive dependents
    const descendantIds = new Set<string>();
    for (const desc of DESCENDANTS_BY_NODE.get(nodeId) ?? []) {
      descendantIds.add(desc.nodeId);
      const drop = failStrength * 0.96 * Math.pow(0.98, desc.depth - 1);
      const prev = next[desc.nodeId] ?? 0.5;
      next[desc.nodeId] = clampProb(prev * (1 - drop));
    }

    // Mild downward caution on direct unpassed prerequisites
    for (const pid of target.prerequisites) {
      if (nextPassed.has(pid)) continue;
      const prev = next[pid] ?? 0.5;
      next[pid] = clampProb(prev * (isSkip ? 0.72 : 0.82));
    }

    // Latent-ability attenuation across higher tiers and gentle calibration on unpassed lower tiers
    for (const other of ALL_NODES) {
      if (other.id === nodeId || descendantIds.has(other.id) || nextPassed.has(other.id)) continue;
      const prev = next[other.id] ?? 0.5;
      if (other.tier > target.tier) {
        const gap = other.tier - target.tier;
        const att = Math.pow(isSkip ? 0.25 : 0.4, Math.min(gap, 4));
        next[other.id] = clampProb(prev * att);
      } else if (other.tier === target.tier) {
        next[other.id] = clampProb(prev * (isSkip ? 0.68 : 0.8));
      } else if (target.tier - other.tier <= 2) {
        next[other.id] = clampProb(prev * (isSkip ? 0.84 : 0.92));
      }
    }
  }

  enforceDagMonotonicity(next, nextFailed);

  for (const id of NODE_IDS) {
    next[id] = Number(clampProb(next[id] ?? 0.5).toFixed(4));
  }
  return next;
}

/**
 * Recompute posterior mastery beliefs across all 90 nodes from scratch
 * using the full diagnostic record sequence.
 */
export function propagateDiagnosticBeliefs(
  records: readonly DiagnosticAnswerRecord[],
): Record<string, number> {
  let beliefs = createInitialBeliefs();
  const hardPassed = new Set<string>();
  const hardFailed = new Set<string>();

  for (const rec of records) {
    beliefs = applyObservationToBeliefs(beliefs, rec.nodeId, rec.outcome, hardPassed, hardFailed);
    if (rec.outcome === "correct-fast" || rec.outcome === "correct-slow") {
      hardPassed.add(rec.nodeId);
    } else {
      hardFailed.add(rec.nodeId);
    }
  }

  return beliefs;
}

/**
 * Expected Shannon information gain (in bits) from probing `nodeId`
 * given the current 90-node belief distribution.
 */
export function expectedInformationGain(
  beliefs: Record<string, number>,
  nodeId: string,
  hardPassed: ReadonlySet<string> = new Set(),
  hardFailed: ReadonlySet<string> = new Set(),
): number {
  const p = clampProb(beliefs[nodeId] ?? 0.5);
  const currentEntropy = computeGraphEntropy(beliefs);
  const passBeliefs = applyObservationToBeliefs(
    beliefs,
    nodeId,
    "correct-fast",
    hardPassed,
    hardFailed,
  );
  const failBeliefs = applyObservationToBeliefs(
    beliefs,
    nodeId,
    "incorrect",
    hardPassed,
    hardFailed,
  );
  const expectedAfter =
    p * computeGraphEntropy(passBeliefs) + (1 - p) * computeGraphEntropy(failBeliefs);
  return Number(Math.max(0, currentEntropy - expectedAfter).toFixed(4));
}

function selectBestCandidate(
  beliefs: Record<string, number>,
  askedNodeIds: readonly string[],
  records: readonly DiagnosticAnswerRecord[],
): { nodeId: string; eig: number; score: number } | null {
  const asked = new Set(askedNodeIds);
  const hardPassed = new Set(
    records
      .filter((r) => r.outcome === "correct-fast" || r.outcome === "correct-slow")
      .map((r) => r.nodeId),
  );
  const hardFailed = new Set(
    records
      .filter((r) => r.outcome === "incorrect" || r.outcome === "skipped")
      .map((r) => r.nodeId),
  );

  const domainCounts = new Map<MathDomain, number>();
  for (const id of askedNodeIds) {
    const n = getNode(id);
    if (!n) continue;
    domainCounts.set(n.domain, (domainCounts.get(n.domain) ?? 0) + 1);
  }
  const lastAskedId = askedNodeIds[askedNodeIds.length - 1];
  const lastDomain = lastAskedId ? getNode(lastAskedId)?.domain : undefined;

  let best: {
    nodeId: string;
    eig: number;
    score: number;
    distFromHalf: number;
    reach: number;
  } | null = null;

  const hasUncertainPool = ALL_NODES.some((n) => {
    if (asked.has(n.id)) return false;
    const p = beliefs[n.id] ?? 0.5;
    return p >= 0.12 && p <= 0.88;
  });

  for (const node of ALL_NODES) {
    if (asked.has(node.id)) continue;
    const pNode = beliefs[node.id] ?? 0.5;
    if (hasUncertainPool && (pNode < 0.12 || pNode > 0.88)) continue;
    const eig = expectedInformationGain(beliefs, node.id, hardPassed, hardFailed);
    const domainCount = domainCounts.get(node.domain) ?? 0;
    const diversityBonus = domainCount === 0 ? 1.08 : 1 / (1 + 0.16 * domainCount);
    const repeatPenalty = lastDomain && lastDomain === node.domain ? 0.9 : 1;
    const score = eig * diversityBonus * repeatPenalty;
    const p = beliefs[node.id] ?? 0.5;
    const distFromHalf = Math.abs(p - 0.5);
    const reach =
      (ANCESTORS_BY_NODE.get(node.id)?.length ?? 0) +
      (DESCENDANTS_BY_NODE.get(node.id)?.length ?? 0);

    if (
      !best ||
      score > best.score + 1e-6 ||
      (Math.abs(score - best.score) <= 1e-6 &&
        (distFromHalf < best.distFromHalf - 1e-6 ||
          (Math.abs(distFromHalf - best.distFromHalf) <= 1e-6 &&
            (reach > best.reach ||
              (reach === best.reach && node.id.localeCompare(best.nodeId) < 0)))))
    ) {
      best = { nodeId: node.id, eig, score, distFromHalf, reach };
    }
  }

  return best ? { nodeId: best.nodeId, eig: best.eig, score: best.score } : null;
}

function estimateFrontierTier(beliefs: Record<string, number>): MathTier {
  let bestTier: MathTier = 1;
  for (const tier of ALL_TIERS) {
    const tierNodes = ALL_NODES.filter((n) => n.tier === tier);
    const avg =
      tierNodes.reduce((sum, n) => sum + (beliefs[n.id] ?? 0.5), 0) /
      Math.max(1, tierNodes.length);
    if (avg >= 0.55) {
      bestTier = Math.min(MAX_TIER, tier + 1) as MathTier;
    }
  }
  return bestTier;
}

// ============================================================================
// PUBLIC ENGINE API (COMPATIBLE WITH DiagnosticClient & FogOfWarReveal)
// ============================================================================

export function createDiagnosticSession(): DiagnosticEngineState {
  const beliefs = createInitialBeliefs();
  const first = selectBestCandidate(beliefs, [], []);
  const firstTier = (first ? getNode(first.nodeId)?.tier : undefined) ?? 5;
  return {
    currentTier: firstTier,
    askedNodeIds: [],
    records: [],
    done: false,
    beliefs,
    entropyBits: computeGraphEntropy(beliefs),
    certainNodeCount: countCertainNodes(beliefs),
  };
}

export function pickNextDiagnosticNodeId(
  engine: DiagnosticEngineState,
): string | null {
  if (engine.done || engine.records.length >= DIAGNOSTIC_MAX_QUESTIONS) {
    return null;
  }
  const candidate = selectBestCandidate(
    engine.beliefs,
    engine.askedNodeIds,
    engine.records,
  );
  return candidate?.nodeId ?? null;
}

export function advanceDiagnostic(
  engine: DiagnosticEngineState,
  nodeId: string,
  params: { correct: boolean; skipped?: boolean; responseMs: number },
): DiagnosticEngineState {
  const node = getNode(nodeId);
  const tier = node?.tier ?? engine.currentTier;
  const targetSec = node?.targetSeconds ?? 24;

  let outcome: DiagnosticAnswerRecord["outcome"];
  if (params.skipped) {
    outcome = "skipped";
  } else if (params.correct) {
    const fluency = classifyFluency(params.responseMs, targetSec);
    outcome = fluency === "slow" ? "correct-slow" : "correct-fast";
  } else {
    outcome = "incorrect";
  }

  const nextRecords: DiagnosticAnswerRecord[] = [
    ...engine.records,
    { nodeId, tier, outcome, responseMs: params.responseMs },
  ];
  const nextAsked = [...engine.askedNodeIds, nodeId];

  const hardPassed = new Set(
    engine.records
      .filter((r) => r.outcome === "correct-fast" || r.outcome === "correct-slow")
      .map((r) => r.nodeId),
  );
  const hardFailed = new Set(
    engine.records
      .filter((r) => r.outcome === "incorrect" || r.outcome === "skipped")
      .map((r) => r.nodeId),
  );

  const nextBeliefs = applyObservationToBeliefs(
    engine.beliefs,
    nodeId,
    outcome,
    hardPassed,
    hardFailed,
  );
  const entropyBits = computeGraphEntropy(nextBeliefs);
  const certainNodeCount = countCertainNodes(nextBeliefs);
  const avgEntropy = entropyBits / Math.max(1, ALL_NODES.length);

  const nextBest = selectBestCandidate(nextBeliefs, nextAsked, nextRecords);

  const zeroPasses = nextRecords.every(
    (r) => r.outcome === "incorrect" || r.outcome === "skipped",
  );
  const floorCollapsed =
    nextRecords.length >= DIAGNOSTIC_MIN_EARLY_STOP_QUESTIONS &&
    zeroPasses &&
    nextRecords
      .slice(-2)
      .every((r) => r.tier <= 2 && (r.outcome === "incorrect" || r.outcome === "skipped"));

  const informationConverged =
    nextRecords.length >= DIAGNOSTIC_MIN_EARLY_STOP_QUESTIONS &&
    (avgEntropy <= EARLY_STOP_AVG_ENTROPY_BITS ||
      (nextBest !== null && nextBest.eig < EARLY_STOP_MIN_EIG_BITS));

  const done =
    nextRecords.length >= DIAGNOSTIC_MAX_QUESTIONS ||
    nextBest === null ||
    floorCollapsed ||
    informationConverged;

  const nextTier: MathTier = done
    ? estimateFrontierTier(nextBeliefs)
    : (getNode(nextBest.nodeId)?.tier ?? estimateFrontierTier(nextBeliefs));

  return {
    currentTier: nextTier,
    askedNodeIds: nextAsked,
    records: nextRecords,
    done,
    beliefs: nextBeliefs,
    entropyBits,
    certainNodeCount,
  };
}

function initialStabilityForCreditedNode(
  nodeId: string,
  directRecord: DiagnosticAnswerRecord | undefined,
  posteriorBelief: number,
  allPassesSlow: boolean,
): number {
  const node = getNode(nodeId);
  const targetSec = node?.targetSeconds ?? 24;

  if (directRecord) {
    if (directRecord.outcome === "correct-slow") return 3;
    const fluency = classifyFluency(directRecord.responseMs, targetSec);
    if (fluency === "fast") return 9;
    if (fluency === "steady") return 6;
    return 3;
  }

  // Inferred ancestor / propagated credit: smoothly scale in [3, 6] by posterior certainty.
  const normalized = Math.min(1, Math.max(0, (posteriorBelief - 0.75) / 0.24));
  const scaled = 3 + normalized * (allPassesSlow ? 1 : 3);
  return Number((Math.round(scaled * 2) / 2).toFixed(1));
}

/**
 * Translate diagnostic responses into Knowledge Graph mastery via 90-node DAG belief propagation:
 * - Passed nodes, their unfailed transitive ancestors, and high-posterior nodes at or below
 *   the highest proven tier receive mastery credit.
 * - Explicitly failed/skipped nodes and their dependents are never auto-credited.
 * - Strict prerequisite closure guarantees no credited node has an unmastered prerequisite.
 * - Initial `stabilityDays` scales with recall fluency (`fast` > `steady` > `slow`, and inferred <= direct fast).
 */
export function applyDiagnosticToState(
  state: DeltaMuState,
  records: DiagnosticAnswerRecord[],
  now = Date.now(),
): { state: DeltaMuState; result: DiagnosticResult } {
  const failedOrSkipped = new Set(
    records
      .filter((r) => r.outcome === "incorrect" || r.outcome === "skipped")
      .map((r) => r.nodeId),
  );
  const passedRecords = records.filter(
    (r) => r.outcome === "correct-fast" || r.outcome === "correct-slow",
  );
  const passed = new Set(passedRecords.map((r) => r.nodeId));
  const allPassesSlow =
    passedRecords.length > 0 && passedRecords.every((r) => r.outcome === "correct-slow");

  const beliefs = propagateDiagnosticBeliefs(records);

  const maxPassedTier = Math.max(0, ...passedRecords.map((r) => r.tier));
  const failedTiers = records
    .filter((r) => r.outcome === "incorrect" || r.outcome === "skipped")
    .map((r) => r.tier);
  const minFailedTier = failedTiers.length > 0 ? Math.min(...failedTiers) : MAX_TIER + 1;

  // 1. Direct passes + transitive ancestors (unless directly failed/skipped)
  const credited = new Set<string>();
  for (const id of passed) {
    if (failedOrSkipped.has(id)) continue;
    credited.add(id);
    for (const anc of ANCESTORS_BY_NODE.get(id) ?? []) {
      if (!failedOrSkipped.has(anc.nodeId)) {
        credited.add(anc.nodeId);
      }
    }
  }

  // 2. High-confidence DAG belief propagation credit at or below the proven tier ceiling
  if (maxPassedTier > 0) {
    for (const node of ALL_NODES) {
      if (failedOrSkipped.has(node.id)) continue;
      if (node.tier > maxPassedTier) continue;
      const p = beliefs[node.id] ?? 0;
      if (p >= CREDIT_BELIEF_THRESHOLD || node.tier < minFailedTier) {
        credited.add(node.id);
      }
    }
  }

  // 3. Enforce strict prerequisite closure: every prerequisite of a credited node must be credited
  //    (or already mastered in prior state and not failed in this diagnostic).
  let changed = true;
  while (changed) {
    changed = false;
    for (const id of [...credited]) {
      const node = getNode(id);
      if (!node) continue;
      const missingPrereq = node.prerequisites.some((pid) => {
        if (credited.has(pid)) return false;
        const priorMastered =
          state.mastery[pid]?.status === "mastered" && !failedOrSkipped.has(pid);
        return !priorMastered;
      });
      if (missingPrereq) {
        credited.delete(id);
        changed = true;
      }
    }
  }

  const recordByNode = new Map(records.map((r) => [r.nodeId, r]));
  const nextMastery: Record<string, NodeMastery> = { ...state.mastery };
  for (const id of credited) {
    const existing = nextMastery[id];
    if (existing?.status === "mastered") continue;
    const directRecord = recordByNode.get(id);
    const stabilityDays = initialStabilityForCreditedNode(
      id,
      directRecord,
      beliefs[id] ?? CREDIT_BELIEF_THRESHOLD,
      allPassesSlow,
    );
    nextMastery[id] = {
      nodeId: id,
      status: "mastered",
      masteryScore: MASTERY_THRESHOLD,
      stabilityDays,
      reps: Math.max(1, existing?.reps ?? 1),
      lapses: existing?.lapses ?? 0,
      lastReviewedAt: now,
      dueAt: dueAtFromStability(now, stabilityDays),
      avgResponseMs: directRecord?.responseMs ?? existing?.avgResponseMs ?? null,
      updatedAt: now,
      everMastered: true,
    };
  }

  // Mark explicitly failed/skipped mastered items as learning (80%) for review rather than erasing history
  for (const id of failedOrSkipped) {
    const existing = nextMastery[id];
    if (existing?.status === "mastered") {
      nextMastery[id] = {
        ...existing,
        status: "learning",
        masteryScore: 80,
        stabilityDays: 1,
        dueAt: now,
        updatedAt: now,
        everMastered: true,
      };
    }
  }

  const frontierNodes = getFrontierNodes(nextMastery);
  const masteredNodeIds = KNOWLEDGE_GRAPH.filter(
    (n) => nextMastery[n.id]?.status === "mastered",
  ).map((n) => n.id);

  const firstAward = state.diagnosticCompletedAt === null;
  const diagnosticXp = firstAward ? 25 : 0;
  const diagnosticAnchorNode =
    records[records.length - 1]?.nodeId ?? frontierNodes[0]?.id ?? "place-value";
  const diagnosticEvent =
    diagnosticXp > 0
      ? {
          id: `ev-diag-${now.toString(36)}`,
          nodeId: diagnosticAnchorNode,
          kind: "diagnostic" as const,
          correct: true,
          responseMs: Math.round(
            records.reduce((sum, r) => sum + r.responseMs, 0) / Math.max(1, records.length),
          ),
          fluency: "steady" as const,
          xpEarned: diagnosticXp,
          createdAt: now,
        }
      : null;
  const prevEventsXp = state.events.reduce((sum, ev) => sum + ev.xpEarned, 0);
  const nextLifetimeXp = Math.max(state.lifetimeXp ?? 0, prevEventsXp) + diagnosticXp;

  const nextState: DeltaMuState = {
    ...state,
    diagnosticCompletedAt: now,
    mastery: nextMastery,
    events: diagnosticEvent
      ? [diagnosticEvent, ...state.events].slice(0, 500)
      : state.events,
    lifetimeXp: nextLifetimeXp,
    earnedBadges: {
      ...(state.earnedBadges ?? {}),
      "diagnostic-calibrated": state.earnedBadges?.["diagnostic-calibrated"] ?? now,
    },
    updatedAt: now,
  };

  return {
    state: nextState,
    result: {
      completedAt: now,
      masteredNodeIds,
      frontierNodeIds: frontierNodes.map((n) => n.id),
      records,
    },
  };
}

export interface PlacementTierRow {
  tier: MathTier;
  label: string;
  creditedCount: number;
  totalCount: number;
}

export interface PlacementFrontierItem {
  id: string;
  title: string;
  tier: MathTier;
}

export interface PlacementSummary {
  answeredCount: number;
  correctCount: number;
  maxQuestions: number;
  totalNodes: number;
  creditedCount: number;
  tiers: PlacementTierRow[];
  frontier: PlacementFrontierItem[];
}

/** Short tier name from `TIER_LABELS`, so a row can read "Tier 1 · Foundations". */
function placementTierLabel(tier: MathTier): string {
  const title = TIER_LABELS[tier].title;
  const prefix = `Tier ${tier} · `;
  return title.startsWith(prefix) ? title.slice(prefix.length) : title;
}

export function summarizePlacement(result: DiagnosticResult): PlacementSummary {
  const answeredCount = result.records.length;
  const correctCount = result.records.filter(
    (r) => r.outcome === "correct-fast" || r.outcome === "correct-slow",
  ).length;
  const masteredSet = new Set(result.masteredNodeIds);
  const byTier = getNodesByTier();
  const tiers = ALL_TIERS.map((tier) => {
    const nodes = byTier[tier];
    const creditedCount = nodes.filter((n) => masteredSet.has(n.id)).length;
    return {
      tier,
      label: placementTierLabel(tier),
      creditedCount,
      totalCount: nodes.length,
    };
  });
  const creditedCount = tiers.reduce((sum, row) => sum + row.creditedCount, 0);

  const seen = new Set<string>();
  const frontier: PlacementFrontierItem[] = [];
  for (const id of result.frontierNodeIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    const node = getNode(id);
    if (!node) continue;
    frontier.push({ id: node.id, title: node.title, tier: node.tier });
  }
  frontier.sort((a, b) => a.tier - b.tier);

  return {
    answeredCount,
    correctCount,
    maxQuestions: DIAGNOSTIC_MAX_QUESTIONS,
    totalNodes: KNOWLEDGE_GRAPH.length,
    creditedCount,
    tiers,
    frontier,
  };
}
