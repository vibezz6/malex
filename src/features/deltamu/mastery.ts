import {
  getTransitiveEncompassing,
  REVIEW_MINUTES_PER_NODE,
} from "./encompassing";
import { getAncestors, getNode } from "./graph";
import type {
  DeltaMuState,
  FireCreditDetail,
  FluencyBand,
  NodeMastery,
  StudyEvent,
} from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

export const MASTERY_THRESHOLD = 100;
export const DEFAULT_DAILY_GOAL_XP = 50;
export const RECLAIM_RECOVERY_XP = 4;
/** Single unified retention floor shared by mastery scheduling, due queues, and FireHorizon. */
export const REVIEW_RETRIEVABILITY_FLOOR = 0.75;

/** Compute exact `dueAt` timestamp where `R(t) = exp(-t / S)` crosses `REVIEW_RETRIEVABILITY_FLOOR`. */
export function dueAtFromStability(lastReviewedAt: number, stabilityDays: number): number {
  const daysUntilDue = -Math.max(1, stabilityDays) * Math.log(REVIEW_RETRIEVABILITY_FLOOR);
  return Math.round(lastReviewedAt + Math.max(0.25, daysUntilDue) * DAY_MS);
}

/** KP soft floor for learning drills: never drop backward across an unlocked Knowledge Point boundary. */
export function softFloorForScore(score: number): number {
  if (score >= 75) return 75;
  if (score >= 35) return 35;
  return 0;
}

export function createInitialState(now = Date.now()): DeltaMuState {
  return {
    version: 1,
    dailyGoalXp: DEFAULT_DAILY_GOAL_XP,
    diagnosticCompletedAt: null,
    mastery: {},
    events: [],
    mistakeHistory: [],
    lifetimeXp: 0,
    earnedBadges: {},
    completedTransfers: {},
    completedBridges: {},
    completedMultisteps: {},
    completedClinics: {},
    updatedAt: now,
  };
}

export function classifyFluency(
  responseMs: number,
  targetSeconds: number,
): FluencyBand {
  const targetMs = Math.max(5, targetSeconds) * 1000;
  if (responseMs <= targetMs) return "fast";
  if (responseMs <= targetMs * 1.8) return "steady";
  return "slow";
}

/**
 * Exponential forgetting curve retrievability R in [0, 1].
 * R = exp(-elapsedDays / max(1, stabilityDays)).
 */
export function retrievability(
  node: NodeMastery | undefined,
  now = Date.now(),
): number {
  if (!node || !node.lastReviewedAt || node.status !== "mastered") return 1;
  const elapsedDays = Math.max(0, (now - node.lastReviewedAt) / DAY_MS);
  const stability = Math.max(1, node.stabilityDays);
  return Math.exp(-elapsedDays / stability);
}

export interface FireLeverageSummary {
  nodeId: string;
  score: number;
  dueAncestorsCovered: string[];
  estimatedMinutesSaved: number;
}

/**
 * Score how much decaying review debt a single clean review of `nodeId`
 * implicitly rescues via weighted transitive FIRe.
 */
export function computeFireLeverage(
  state: DeltaMuState,
  nodeId: string,
  now = Date.now(),
): FireLeverageSummary {
  const ancestors = getTransitiveEncompassing(nodeId);
  const dueAncestorsCovered: string[] = [];
  let score = 0;

  for (const anc of ancestors) {
    const rec = state.mastery[anc.nodeId];
    if (!rec || rec.status !== "mastered") continue;
    const r = retrievability(rec, now);
    const isDue =
      (rec.dueAt !== null && rec.dueAt <= now) ||
      r < REVIEW_RETRIEVABILITY_FLOOR ||
      Boolean(rec.needsRepair);
    if (isDue) {
      dueAncestorsCovered.push(anc.nodeId);
      score += anc.weight * (1 + (1 - r));
    } else if (r < 0.9) {
      score += anc.weight * 0.25;
    }
  }

  return {
    nodeId,
    score: Number(score.toFixed(3)),
    dueAncestorsCovered,
    estimatedMinutesSaved: Math.round(
      dueAncestorsCovered.length * REVIEW_MINUTES_PER_NODE * 0.65,
    ),
  };
}

/**
 * FIRe (Fractional Implicit Repetition):
 * Mastering or reviewing a downstream skill gives weighted transitive memory
 * reinforcement across the encompassing graph (no hop-2 cutoff).
 * Advances `lastReviewedAt` fractionally so deeply decayed ancestors get genuine lift
 * without snapping blindly to 100%, and returns structured details for the FIRe Cascade.
 */
export function applyFireCredit(
  masteryMap: Record<string, NodeMastery>,
  nodeId: string,
  now = Date.now(),
  creditWeight = 1,
): {
  mastery: Record<string, NodeMastery>;
  creditedNodeIds: string[];
  fireDetails: FireCreditDetail[];
} {
  const weight = Math.min(1, Math.max(0.1, creditWeight));
  const ancestors = getTransitiveEncompassing(nodeId);
  const next = { ...masteryMap };
  const creditedNodeIds: string[] = [];
  const fireDetails: FireCreditDetail[] = [];

  for (const { nodeId: ancId, weight: ancWeight } of ancestors) {
    const rec = next[ancId];
    if (!rec || rec.status !== "mastered") continue;

    const rBefore = retrievability(rec, now);
    const wasDueBefore =
      (rec.dueAt !== null && rec.dueAt <= now) ||
      rBefore < REVIEW_RETRIEVABILITY_FLOOR ||
      Boolean(rec.needsRepair);

    const stabilityBefore = Math.max(1, rec.stabilityDays);
    const factor = 1 + 0.55 * ancWeight * weight;
    const newStability = Number(Math.min(180, stabilityBefore * factor).toFixed(2));

    const prevReviewed = rec.lastReviewedAt ?? now;
    const elapsed = Math.max(0, now - prevReviewed);
    const refreshFraction = Math.min(0.85, 0.9 * ancWeight * weight);
    const nextLastReviewedAt =
      elapsed > 0 ? Math.round(prevReviewed + elapsed * refreshFraction) : now;
    const computedDue = dueAtFromStability(nextLastReviewedAt, newStability);
    const currentDue = rec.dueAt ?? now;
    const nextDue = Math.max(currentDue, computedDue);

    const updatedRec: NodeMastery = {
      ...rec,
      stabilityDays: newStability,
      lastReviewedAt: nextLastReviewedAt,
      dueAt: nextDue,
      updatedAt: now,
    };
    const rAfter = retrievability(updatedRec, now);
    const clearedFromDue =
      wasDueBefore &&
      !rec.needsRepair &&
      nextDue > now &&
      rAfter >= REVIEW_RETRIEVABILITY_FLOOR;

    next[ancId] = updatedRec;
    creditedNodeIds.push(ancId);
    fireDetails.push({
      nodeId: ancId,
      title: getNode(ancId)?.shortTitle ?? ancId,
      weight: ancWeight,
      stabilityBefore: Number(stabilityBefore.toFixed(1)),
      stabilityAfter: Number(newStability.toFixed(1)),
      deltaDays: Number((newStability - stabilityBefore).toFixed(1)),
      wasDueBefore,
      clearedFromDue,
      savedReviewMinutes: clearedFromDue
        ? REVIEW_MINUTES_PER_NODE
        : Number((REVIEW_MINUTES_PER_NODE * Math.min(0.8, ancWeight * weight)).toFixed(1)),
    });
  }

  return { mastery: next, creditedNodeIds, fireDetails };
}

export interface AttemptOutcome {
  state: DeltaMuState;
  updatedNode: NodeMastery;
  newlyMastered: boolean;
  fluency: FluencyBand;
  xpEarned: number;
  fireCreditedNodeIds: string[];
  fireDetails: FireCreditDetail[];
  /** Direct prerequisites pulled due after an unassisted lapse. Empty otherwise. */
  rescuedNodeIds: string[];
  /** True when an unassisted Fresh Twin solve earned the +4 XP Recovery reclaim bonus. */
  reclaimed?: boolean;
}

export function recordAttempt(
  state: DeltaMuState,
  nodeId: string,
  params: {
    correct: boolean;
    responseMs: number;
    kind: StudyEvent["kind"];
    now?: number;
    /** Guided walkthrough. A correct assisted solve cannot reach mastery or extend a review. */
    assisted?: boolean;
    /** Weight for multi-question single-node reviews (e.g. 1/3) so stability doesn't explode 13.8x in 45s. */
    reviewWeight?: number;
    /** Protect KP stage floor (0 / 35 / 75) on an unassisted lesson miss. */
    softFloor?: boolean;
    /** Award +4 XP Recovery bonus when reclaiming a missed problem via an unassisted Fresh Twin. */
    reclaimBonus?: boolean;
    /** Optional Flow Combo XP bonus calibrated from unassisted streak multiplier. */
    flowBonusXp?: number;
    /** True when repeated unassisted misses confirm a real gap (not a single isolated typo). */
    confirmedWeakness?: boolean;
    /** Optional adaptive per-KP target mastery score (0..100) for learning lessons. */
    nextMasteryScoreOverride?: number;
  },
): AttemptOutcome {
  const now = params.now ?? Date.now();
  const assisted = params.assisted === true;
  const reviewWeight = Math.min(1, Math.max(0.2, params.reviewWeight ?? 1));
  const nodeDef = getNode(nodeId);
  const targetSec = nodeDef?.targetSeconds ?? 24;
  const fluency = classifyFluency(params.responseMs, targetSec);

  const prevRecord = state.mastery[nodeId];
  const wasMastered = prevRecord?.status === "mastered";
  const prev: NodeMastery = prevRecord ?? {
    nodeId,
    status: "learning",
    masteryScore: 0,
    stabilityDays: 1,
    reps: 0,
    lapses: 0,
    lastReviewedAt: null,
    dueAt: null,
    avgResponseMs: null,
    updatedAt: now,
  };

  let masteryScore = prev.masteryScore;
  let stabilityDays = prev.stabilityDays;
  let reps = prev.reps;
  let lapses = prev.lapses;
  let needsRepair = prev.needsRepair ?? false;

  // Mastered lapse during timed quiz OR spaced review stays mastered (so downstream
  // frontier never re-locks!) while marking needsRepair and pulling it due immediately.
  const preserveMasteredLapse =
    (params.kind === "quiz" || params.kind === "review") &&
    !params.correct &&
    wasMastered;

  const hasOverride =
    !wasMastered &&
    typeof params.nextMasteryScoreOverride === "number" &&
    Number.isFinite(params.nextMasteryScoreOverride);

  if (params.correct) {
    reps += 1;
    if (assisted) {
      // Guided practice: never reaches mastery (hard cap 99). Stability is untouched.
      if (!wasMastered) {
        masteryScore = hasOverride
          ? Math.max(0, Math.min(MASTERY_THRESHOLD - 1, Math.round(params.nextMasteryScoreOverride!)))
          : Math.min(MASTERY_THRESHOLD - 1, masteryScore + 10);
      }
    } else if (wasMastered) {
      // Spacing-aware review reinforcement: prevent 13.8x explosion across multi-Q single-node reviews
      // and throttle spam reviews when memory is still near 100%.
      const rBefore = retrievability(prev, now);
      const baseMult = fluency === "fast" ? 2.4 : fluency === "steady" ? 1.8 : 1.35;
      const spacingScale = rBefore >= 0.98 && !prev.needsRepair ? 0.15 : 1;
      const effectiveMult = Math.pow(1 + (baseMult - 1) * spacingScale, reviewWeight);
      stabilityDays = Number(
        Math.min(180, Math.max(1, stabilityDays) * effectiveMult).toFixed(2),
      );
      masteryScore = MASTERY_THRESHOLD;
      needsRepair = false;
    } else {
      // Adaptive KP-gated lessons pass an exact target score; legacy callers use fluency delta
      const delta = fluency === "fast" ? 25 : fluency === "steady" ? 20 : 15;
      masteryScore = hasOverride
        ? Math.max(0, Math.min(MASTERY_THRESHOLD, Math.round(params.nextMasteryScoreOverride!)))
        : Math.min(MASTERY_THRESHOLD, masteryScore + delta);
      if (masteryScore >= MASTERY_THRESHOLD) {
        stabilityDays = fluency === "fast" ? 3 : fluency === "steady" ? 2 : 1.5;
        needsRepair = false;
      }
    }
  } else if (preserveMasteredLapse) {
    lapses += 1;
    stabilityDays = Number(Math.max(1, stabilityDays * 0.4).toFixed(2));
    masteryScore = MASTERY_THRESHOLD;
    needsRepair = true;
  } else {
    lapses += 1;
    if (wasMastered) {
      stabilityDays = 1;
      masteryScore = 80;
    } else if (hasOverride) {
      masteryScore = Math.max(0, Math.min(MASTERY_THRESHOLD - 1, Math.round(params.nextMasteryScoreOverride!)));
    } else {
      const floor = params.softFloor && !assisted ? softFloorForScore(masteryScore) : 0;
      masteryScore = Math.max(floor, masteryScore - 15);
    }
  }

  const nowMastered = masteryScore >= MASTERY_THRESHOLD;
  const status: NodeMastery["status"] = nowMastered ? "mastered" : "learning";
  const newlyMastered = !wasMastered && nowMastered;
  const everMastered = Boolean(prev.everMastered || nowMastered);
  // A guided correct review must not push the next due date forward.
  const freezeSchedule = assisted && params.correct && wasMastered;

  const avgResponseMs = freezeSchedule
    ? prev.avgResponseMs
    : prev.avgResponseMs === null
      ? Math.round(params.responseMs)
      : Math.round(prev.avgResponseMs * 0.7 + params.responseMs * 0.3);

  const lastReviewedAt = freezeSchedule
    ? prev.lastReviewedAt
    : preserveMasteredLapse
      ? now - 2 * DAY_MS
      : now;

  const dueAt = freezeSchedule
    ? prev.dueAt
    : preserveMasteredLapse
      ? now
      : nowMastered
        ? dueAtFromStability(now, stabilityDays)
        : Math.round(now + DAY_MS);

  const updatedNode: NodeMastery = {
    nodeId,
    status,
    masteryScore,
    stabilityDays,
    reps,
    lapses,
    lastReviewedAt,
    dueAt,
    avgResponseMs,
    updatedAt: now,
    everMastered,
    ...(needsRepair ? { needsRepair: true } : {}),
  };

  let nextMastery: Record<string, NodeMastery> = {
    ...state.mastery,
    [nodeId]: updatedNode,
  };

  let fireCreditedNodeIds: string[] = [];
  let fireDetails: FireCreditDetail[] = [];
  if (params.correct && !assisted && (newlyMastered || wasMastered)) {
    const fire = applyFireCredit(nextMastery, nodeId, now, reviewWeight);
    nextMastery = fire.mastery;
    fireCreditedNodeIds = fire.creditedNodeIds;
    fireDetails = fire.fireDetails;
  }

  // Confirmed unassisted weakness (repeat lapse while already flagged needsRepair,
  // or explicit confirmedWeakness from >= 2 consecutive unassisted misses):
  // gently pull fresh direct prerequisites due without dropping mastery or letting a single typo halve parents.
  const rescuedNodeIds: string[] = [];
  const shouldRescueParents =
    wasMastered &&
    !params.correct &&
    !assisted &&
    (prev.needsRepair === true || params.confirmedWeakness === true);
  if (shouldRescueParents) {
    for (const { nodeId: parentId, depth } of getAncestors(nodeId, 1)) {
      if (depth !== 1) continue;
      const rec = nextMastery[parentId];
      if (!rec || rec.status !== "mastered") continue;
      const notAlreadyDue =
        (rec.dueAt === null || rec.dueAt > now) &&
        retrievability(rec, now) >= REVIEW_RETRIEVABILITY_FLOOR;
      if (!notAlreadyDue) continue;
      nextMastery = {
        ...nextMastery,
        [parentId]: {
          ...rec,
          stabilityDays: Number(Math.max(1, rec.stabilityDays * 0.75).toFixed(2)),
          lastReviewedAt: now - 2 * DAY_MS,
          dueAt: now,
          updatedAt: now,
        },
      };
      rescuedNodeIds.push(parentId);
    }
  }

  const reclaimed = Boolean(params.correct && !assisted && params.reclaimBonus);
  let xpEarned = 0;
  if (params.correct) {
    if (assisted) {
      xpEarned = 2;
    } else {
      xpEarned = params.kind === "review" ? 6 : 4;
      if (fluency === "fast") xpEarned += 1;
      if (newlyMastered && !prev.everMastered) {
        xpEarned += nodeDef?.xpValue ?? 15;
      }
      if (reclaimed) {
        xpEarned += RECLAIM_RECOVERY_XP;
      }
      if (params.flowBonusXp && params.flowBonusXp > 0) {
        xpEarned += Math.min(6, Math.round(params.flowBonusXp));
      }
    }
  }

  const event: StudyEvent = {
    id: `ev-${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    nodeId,
    kind: params.kind,
    correct: params.correct,
    responseMs: Math.round(params.responseMs),
    fluency,
    xpEarned,
    createdAt: now,
  };

  const eventsXpSum = state.events.reduce((sum, ev) => sum + ev.xpEarned, 0);
  const lifetimeXp = Math.max(state.lifetimeXp ?? 0, eventsXpSum) + xpEarned;

  const nextState: DeltaMuState = {
    ...state,
    mastery: nextMastery,
    events: [event, ...state.events].slice(0, 500),
    lifetimeXp,
    earnedBadges: state.earnedBadges ? { ...state.earnedBadges } : {},
    updatedAt: now,
  };

  return {
    state: nextState,
    updatedNode,
    newlyMastered,
    fluency,
    xpEarned,
    fireCreditedNodeIds,
    fireDetails,
    rescuedNodeIds,
    ...(reclaimed ? { reclaimed: true } : {}),
  };
}

export interface MultistepSynthesisOutcome {
  state: DeltaMuState;
  xpEarned: number;
  fluency: FluencyBand;
  fireCreditedNodeIds: string[];
  fireDetails: FireCreditDetail[];
  event: StudyEvent;
}

function mergeFireDetailLists(
  existing: FireCreditDetail[],
  incoming: FireCreditDetail[],
): FireCreditDetail[] {
  const map = new Map<string, FireCreditDetail>();
  for (const item of existing) {
    map.set(item.nodeId, item);
  }
  for (const item of incoming) {
    const prev = map.get(item.nodeId);
    if (!prev) {
      map.set(item.nodeId, item);
    } else {
      map.set(item.nodeId, {
        ...item,
        weight: Math.max(prev.weight, item.weight),
        stabilityBefore: prev.stabilityBefore,
        deltaDays: Number((item.stabilityAfter - prev.stabilityBefore).toFixed(1)),
        wasDueBefore: prev.wasDueBefore || item.wasDueBefore,
        clearedFromDue: prev.clearedFromDue || item.clearedFromDue,
        savedReviewMinutes: Number(
          Math.max(prev.savedReviewMinutes, item.savedReviewMinutes).toFixed(1),
        ),
      });
    }
  }
  return Array.from(map.values());
}

/**
 * Records a completed 3-part (a -> b -> c) Multistep synthesis task:
 * - Reinforces the primary anchor node via a review attempt (compatible with dm_study_events).
 * - When solved unassisted, cascades weighted FIRe memory reinforcement across EVERY mastered
 *   synthesized node and all of their transitive encompassing prerequisites.
 * - Awards calibrated synthesis XP (capped <= 60 per event to match storage/sync bounds).
 */
export function recordMultistepSynthesis(
  state: DeltaMuState,
  params: {
    primaryNodeId: string;
    synthesizedNodeIds: readonly string[];
    xpReward: number;
    totalResponseMs: number;
    assisted?: boolean;
    now?: number;
  },
): MultistepSynthesisOutcome {
  const now = params.now ?? Date.now();
  const assisted = params.assisted === true;
  const perPartMs = Math.max(400, Math.round(params.totalResponseMs / 3));

  const baseOutcome = recordAttempt(state, params.primaryNodeId, {
    correct: true,
    responseMs: perPartMs,
    kind: "review",
    assisted,
    reviewWeight: 1,
    now,
  });

  const targetXp = assisted
    ? Math.min(20, Math.max(6, Math.round(params.xpReward * 0.4)))
    : Math.min(60, Math.max(baseOutcome.xpEarned, Math.round(params.xpReward)));
  const xpDelta = Math.max(0, targetXp - baseOutcome.xpEarned);

  let nextMastery = { ...baseOutcome.state.mastery };
  let fireDetails: FireCreditDetail[] = [...baseOutcome.fireDetails];
  const creditedSet = new Set<string>(baseOutcome.fireCreditedNodeIds);

  if (!assisted) {
    const distinctNodes = Array.from(new Set(params.synthesizedNodeIds));
    for (const nodeId of distinctNodes) {
      if (nodeId === params.primaryNodeId) continue;
      const rec = nextMastery[nodeId];
      if (!rec || rec.status !== "mastered") continue;

      const rBefore = retrievability(rec, now);
      const wasDueBefore =
        (rec.dueAt !== null && rec.dueAt <= now) ||
        rBefore < REVIEW_RETRIEVABILITY_FLOOR ||
        Boolean(rec.needsRepair);
      const stabilityBefore = Math.max(1, rec.stabilityDays);
      const newStability = Number(Math.min(180, stabilityBefore * 1.45).toFixed(2));
      const computedDue = dueAtFromStability(now, newStability);
      const nextDue = Math.max(rec.dueAt ?? now, computedDue);

      const updatedRec: NodeMastery = {
        ...rec,
        stabilityDays: newStability,
        lastReviewedAt: now,
        dueAt: nextDue,
        reps: rec.reps + 1,
        updatedAt: now,
        ...(rec.needsRepair ? { needsRepair: false } : {}),
      };
      // Remove false needsRepair key cleanly to match recordAttempt shape
      delete updatedRec.needsRepair;
      nextMastery[nodeId] = updatedRec;

      const rAfter = retrievability(updatedRec, now);
      const clearedFromDue =
        wasDueBefore && nextDue > now && rAfter >= REVIEW_RETRIEVABILITY_FLOOR;

      creditedSet.add(nodeId);
      fireDetails = mergeFireDetailLists(fireDetails, [
        {
          nodeId,
          title: getNode(nodeId)?.shortTitle ?? nodeId,
          weight: 1,
          stabilityBefore: Number(stabilityBefore.toFixed(1)),
          stabilityAfter: Number(newStability.toFixed(1)),
          deltaDays: Number((newStability - stabilityBefore).toFixed(1)),
          wasDueBefore,
          clearedFromDue,
          savedReviewMinutes: clearedFromDue ? REVIEW_MINUTES_PER_NODE : 2.5,
        },
      ]);

      const cascade = applyFireCredit(nextMastery, nodeId, now, 0.7);
      nextMastery = cascade.mastery;
      for (const id of cascade.creditedNodeIds) creditedSet.add(id);
      fireDetails = mergeFireDetailLists(fireDetails, cascade.fireDetails);
    }
  }

  const baseEvent = baseOutcome.state.events[0]!;
  const adjustedEvent: StudyEvent = {
    ...baseEvent,
    xpEarned: targetXp,
  };
  const nextEvents = [adjustedEvent, ...baseOutcome.state.events.slice(1)];
  const nextLifetimeXp = (baseOutcome.state.lifetimeXp ?? 0) + xpDelta;

  const nextState: DeltaMuState = {
    ...baseOutcome.state,
    mastery: nextMastery,
    events: nextEvents,
    lifetimeXp: nextLifetimeXp,
    updatedAt: now,
  };

  return {
    state: nextState,
    xpEarned: targetXp,
    fluency: baseOutcome.fluency,
    fireCreditedNodeIds: Array.from(creditedSet),
    fireDetails,
    event: adjustedEvent,
  };
}

export interface ClinicRepairOutcome {
  state: DeltaMuState;
  xpEarned: number;
  fireCreditedNodeIds: string[];
  fireDetails: FireCreditDetail[];
  event: StudyEvent;
}

/**
 * Records a completed Algebraic Flaw Clinic (Stage 1 Spot + Stage 2 Repair):
 * - When the anchored node is already mastered and both stages are clean unassisted,
 *   reinforces memory stability and cascades transitive FIRe credit via recordAttempt.
 * - When the anchored node is still available/learning (or assisted), records XP and a
 *   `kind: "review"` StudyEvent (obeying Postgres CHECK constraint) without bypassing lesson mastery.
 */
export function recordClinicRepair(
  state: DeltaMuState,
  params: {
    nodeId: string;
    xpReward: number;
    totalResponseMs: number;
    spottedClean: boolean;
    repairedClean: boolean;
    now?: number;
  },
): ClinicRepairOutcome {
  const now = params.now ?? Date.now();
  const assisted = !params.spottedClean || !params.repairedClean;
  const targetXp = assisted
    ? Math.min(18, Math.max(6, Math.round(params.xpReward * 0.5)))
    : Math.min(60, Math.max(10, Math.round(params.xpReward)));

  const existing = state.mastery[params.nodeId];
  if (existing?.status === "mastered" && !assisted) {
    const baseOutcome = recordAttempt(state, params.nodeId, {
      kind: "review",
      correct: true,
      responseMs: Math.max(1_000, Math.round(params.totalResponseMs)),
      assisted: false,
      reviewWeight: 0.9,
      now,
    });
    const xpDelta = Math.max(0, targetXp - baseOutcome.xpEarned);
    const baseEvent = baseOutcome.state.events[0]!;
    const adjustedEvent: StudyEvent = { ...baseEvent, xpEarned: targetXp };
    const nextState: DeltaMuState = {
      ...baseOutcome.state,
      events: [adjustedEvent, ...baseOutcome.state.events.slice(1)],
      lifetimeXp: (baseOutcome.state.lifetimeXp ?? 0) + xpDelta,
      updatedAt: now,
    };
    return {
      state: nextState,
      xpEarned: targetXp,
      fireCreditedNodeIds: baseOutcome.fireCreditedNodeIds,
      fireDetails: baseOutcome.fireDetails,
      event: adjustedEvent,
    };
  }

  const event: StudyEvent = {
    id: `clinic-${params.nodeId}-${now.toString(36)}`,
    nodeId: params.nodeId,
    kind: "review",
    correct: true,
    responseMs: Math.max(1_000, Math.round(params.totalResponseMs)),
    fluency: assisted ? "slow" : "steady",
    xpEarned: targetXp,
    createdAt: now,
  };
  const nextState: DeltaMuState = {
    ...state,
    events: [event, ...state.events].slice(0, 500),
    lifetimeXp: (state.lifetimeXp ?? 0) + targetXp,
    updatedAt: now,
  };
  return {
    state: nextState,
    xpEarned: targetXp,
    fireCreditedNodeIds: [],
    fireDetails: [],
    event,
  };
}

/**
 * Lightweight due-review count selector matching `getDueReviewNodes(state, now).length`
 * without allocating sorted arrays or pulling `operative.ts` / `taskFeed.ts` into AppShell.
 */
export function selectDueReviewCount(state: DeltaMuState, now = Date.now()): number {
  const latestByNode = new Map<string, StudyEvent>();
  for (const event of state.events) {
    const prev = latestByNode.get(event.nodeId);
    if (!prev || event.createdAt > prev.createdAt) {
      latestByNode.set(event.nodeId, event);
    }
  }

  let count = 0;
  for (const [nodeId, rec] of Object.entries(state.mastery)) {
    if (!rec || rec.status !== "mastered") continue;
    if (!getNode(nodeId)) continue;
    const latest = latestByNode.get(nodeId);
    const quizMissed = Boolean(latest && latest.kind === "quiz" && latest.correct === false);
    const needsRepair = Boolean(rec.needsRepair || quizMissed);
    const isDueByTime = rec.dueAt !== null && rec.dueAt <= now;
    if (needsRepair || isDueByTime || retrievability(rec, now) < REVIEW_RETRIEVABILITY_FLOOR) {
      count += 1;
    }
  }
  return count;
}
