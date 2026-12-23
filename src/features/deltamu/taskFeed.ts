import {
  CALCULUS_TRACK_TIERS,
  DOMAIN_LABELS,
  getFrontierNodes,
  getNode,
  getNodeStatus,
  KNOWLEDGE_GRAPH,
  TIER_LABELS,
} from "./graph";
import {
  computeFireLeverage,
  DEFAULT_DAILY_GOAL_XP,
  REVIEW_RETRIEVABILITY_FLOOR,
  retrievability,
} from "./mastery";
import { pickScheduledMultistepTask } from "./multistepRegistry";
import { activeMistakeSlips } from "./storage";
import type {
  DeltaMuState,
  FluencyBand,
  KnowledgeNode,
  MathTier,
  StudyEvent,
  TaskItem,
} from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
const REVIEW_ITEM_MINUTES = 3;
const UPCOMING_REVIEW_LIMIT = 3;
const QUIZ_CLUSTER_WINDOW_MS = 30 * 60 * 1000;
const QUIZ_CLUSTER_LIMIT = 10;

export type QuizDiagnosticBand = "fast" | "steady" | "needs-repair";

export interface QuizTopicDiagnostic {
  nodeId: string;
  title: string;
  tier: MathTier;
  attempts: number;
  correct: number;
  avgResponseMs: number;
  band: QuizDiagnosticBand;
  href: string;
}

export interface QuizBreakdown {
  completedAt: number;
  totalQuestions: number;
  correctCount: number;
  totalXp: number;
  totalResponseMs: number;
  topics: QuizTopicDiagnostic[];
}

const BAND_RANK: Record<QuizDiagnosticBand, number> = {
  "needs-repair": 0,
  steady: 1,
  fast: 2,
};

export interface DueReviewNode {
  node: KnowledgeNode;
  retrievability: number;
  overdueDays: number;
  needsRepair: boolean;
}

/** Latest study event per topic. Events are stored newest-first; equal timestamps keep that order. */
function latestEventByNode(state: DeltaMuState): Map<string, StudyEvent> {
  const latest = new Map<string, StudyEvent>();
  for (const event of state.events) {
    const prev = latest.get(event.nodeId);
    if (!prev || event.createdAt > prev.createdAt) latest.set(event.nodeId, event);
  }
  return latest;
}

/**
 * Topics whose newest study event is a missed quiz question.
 * Any later correct lesson, review, quiz, or diagnostic on that topic drops it.
 */
export function getRecentQuizMissedNodeIds(state: DeltaMuState): string[] {
  const missed: StudyEvent[] = [];
  for (const event of latestEventByNode(state).values()) {
    if (event.kind === "quiz" && event.correct === false) missed.push(event);
  }
  missed.sort((a, b) => b.createdAt - a.createdAt || (a.nodeId < b.nodeId ? -1 : 1));
  return missed.map((event) => event.nodeId);
}

export function aggregateQuizDiagnostics(
  outcomes: Array<{ nodeId: string; correct: boolean; responseMs: number; fluency: FluencyBand }>,
): QuizTopicDiagnostic[] {
  const order: string[] = [];
  const groups = new Map<string, typeof outcomes>();
  for (const outcome of outcomes) {
    const rows = groups.get(outcome.nodeId);
    if (!rows) {
      groups.set(outcome.nodeId, [outcome]);
      order.push(outcome.nodeId);
    } else {
      rows.push(outcome);
    }
  }

  const topics: QuizTopicDiagnostic[] = [];
  for (const nodeId of order) {
    const rows = groups.get(nodeId)!;
    const node = getNode(nodeId);
    const attempts = rows.length;
    const correct = rows.filter((row) => row.correct).length;
    const avgResponseMs = Math.round(
      rows.reduce((sum, row) => sum + row.responseMs, 0) / Math.max(1, attempts),
    );
    let band: QuizDiagnosticBand = "steady";
    if (correct < attempts) band = "needs-repair";
    else if (rows.every((row) => row.fluency === "fast")) band = "fast";
    topics.push({
      nodeId,
      title: node?.title ?? nodeId,
      tier: node?.tier ?? 1,
      attempts,
      correct,
      avgResponseMs,
      band,
      href: band === "needs-repair" ? `/session/${nodeId}?mode=review` : `/session/${nodeId}`,
    });
  }

  return topics.sort((a, b) => {
    const rank = BAND_RANK[a.band] - BAND_RANK[b.band];
    if (rank !== 0) return rank;
    return order.indexOf(a.nodeId) - order.indexOf(b.nodeId);
  });
}

/** Most recent quiz cluster: quiz events inside 30 minutes of the latest one, capped at 10. */
export function getLatestQuizBreakdown(state: DeltaMuState): QuizBreakdown | null {
  const quizEvents = state.events.filter((event) => event.kind === "quiz");
  if (quizEvents.length === 0) return null;
  const completedAt = quizEvents.reduce((latest, event) => Math.max(latest, event.createdAt), 0);
  const cluster = quizEvents
    .filter((event) => event.createdAt >= completedAt - QUIZ_CLUSTER_WINDOW_MS && event.createdAt <= completedAt)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, QUIZ_CLUSTER_LIMIT)
    .reverse();
  return {
    completedAt,
    totalQuestions: cluster.length,
    correctCount: cluster.filter((event) => event.correct).length,
    totalXp: cluster.reduce((sum, event) => sum + event.xpEarned, 0),
    totalResponseMs: cluster.reduce((sum, event) => sum + event.responseMs, 0),
    topics: aggregateQuizDiagnostics(cluster),
  };
}

export function formatFireCreditSummary(refreshedCount: number): string | null {
  if (!Number.isFinite(refreshedCount) || refreshedCount <= 0) return null;
  const count = Math.floor(refreshedCount);
  if (count <= 0) return null;
  if (count === 1) return "Also refreshed 1 prerequisite topic via FIRe";
  return `Also refreshed ${count} prerequisite topics via FIRe`;
}

export function getDueReviewNodes(
  state: DeltaMuState,
  now = Date.now(),
): DueReviewNode[] {
  const repairIds = getRecentQuizMissedNodeIds(state);
  const repairSet = new Set(repairIds);
  const due: DueReviewNode[] = [];
  for (const node of KNOWLEDGE_GRAPH) {
    const rec = state.mastery[node.id];
    if (!rec || rec.status !== "mastered") continue;
    const r = retrievability(rec, now);
    const isDueByTime = rec.dueAt !== null && rec.dueAt <= now;
    const needsRepair = Boolean(rec.needsRepair || repairSet.has(node.id));
    if (isDueByTime || r < REVIEW_RETRIEVABILITY_FLOOR || needsRepair) {
      const overdueDays = rec.dueAt ? Math.max(0, (now - rec.dueAt) / DAY_MS) : 0;
      due.push({
        node,
        retrievability: r,
        overdueDays,
        needsRepair,
      });
    }
  }
  return due.sort((a, b) => {
    if (a.needsRepair !== b.needsRepair) return a.needsRepair ? -1 : 1;
    if (a.needsRepair && b.needsRepair) {
      const aIdx = repairIds.indexOf(a.node.id);
      const bIdx = repairIds.indexOf(b.node.id);
      if (aIdx !== bIdx) {
        if (aIdx === -1) return 1;
        if (bIdx === -1) return -1;
        return aIdx - bIdx;
      }
    }
    return a.retrievability - b.retrievability;
  });
}

const INTERLEAVED_REVIEW_CAP = 5;

export const CUMULATIVE_QUIZ_MIN_MASTERED = 3;
export const CUMULATIVE_QUIZ_TOPIC_CADENCE = 4;
export const CUMULATIVE_QUIZ_XP_CADENCE = 120;

export interface CompressedReviewPlan {
  /** High-leverage topics selected by greedy FIRe set-cover. */
  nodeIds: string[];
  /** Total due topics before FIRe compression. */
  totalDueCount: number;
  /** Distinct due/decaying topics refreshed by this sitting (selected + implicitly covered ancestors). */
  totalSkillsRefreshed: number;
  /** Number of due topics compressed away via implicit FIRe coverage. */
  compressedCount: number;
  estMinutes: number;
}

/**
 * Shared greedy FIRe set-cover selector used on normal study days AND comeback resets.
 * - Explicit `needsRepair` lapses are always pinned first and never skipped via implicit coverage.
 * - Remaining due items are covered greedily by picking the highest-leverage topic whose
 *   transitively encompassed ancestors eliminate the most uncovered due debt at once.
 */
function pickFireSetCover(
  state: DeltaMuState,
  due: DueReviewNode[],
  maxProblems: number,
  now: number,
): { nodeIds: string[]; totalSkillsRefreshed: number } {
  if (due.length === 0 || maxProblems <= 0) {
    return { nodeIds: [], totalSkillsRefreshed: 0 };
  }

  const dueIdSet = new Set(due.map((item) => item.node.id));
  const repairIdSet = new Set(due.filter((item) => item.needsRepair).map((item) => item.node.id));
  const covered = new Set<string>();
  const refreshed = new Set<string>();
  const picked: string[] = [];

  const remaining = new Map(
    due.map((item) => [
      item.node.id,
      {
        item,
        leverage: computeFireLeverage(state, item.node.id, now),
      },
    ]),
  );

  const selectNode = (id: string) => {
    const chosen = remaining.get(id);
    if (!chosen) return;
    picked.push(id);
    covered.add(id);
    refreshed.add(id);
    for (const ancId of chosen.leverage.dueAncestorsCovered) {
      refreshed.add(ancId);
      // Implicit FIRe covers normal decaying due ancestors; explicit repair lapses stay directly required.
      if (!repairIdSet.has(ancId)) {
        covered.add(ancId);
      }
    }
    remaining.delete(id);
  };

  // 1. Pin explicit repair items first (ordered by existing getDueReviewNodes priority).
  for (const item of due) {
    if (picked.length >= maxProblems) break;
    if (!item.needsRepair) continue;
    selectNode(item.node.id);
  }

  // 2. Greedily cover all remaining uncovered due topics via transitive FIRe leverage.
  while (picked.length < maxProblems && remaining.size > 0) {
    let bestId: string | null = null;
    let bestDirectCover = 0;
    let bestGain = -1;
    let bestTier = -1;
    let bestR = 2;

    for (const [id, entry] of remaining) {
      const newlyCoveredAncestors = entry.leverage.dueAncestorsCovered.filter(
        (ancId) => dueIdSet.has(ancId) && !covered.has(ancId) && !repairIdSet.has(ancId),
      ).length;
      const selfUncovered = covered.has(id) ? 0 : 1;
      const directCover = selfUncovered + newlyCoveredAncestors;
      if (directCover === 0) continue;

      const gain = directCover + entry.leverage.score * 0.25;
      const tier = entry.item.node.tier;
      const r = entry.item.retrievability;

      if (
        gain > bestGain ||
        (gain === bestGain && tier > bestTier) ||
        (gain === bestGain && tier === bestTier && r < bestR)
      ) {
        bestId = id;
        bestDirectCover = directCover;
        bestGain = gain;
        bestTier = tier;
        bestR = r;
      }
    }

    if (!bestId || bestDirectCover <= 0) break;
    selectNode(bestId);
  }

  return { nodeIds: picked, totalSkillsRefreshed: refreshed.size };
}

/**
 * Always-on greedy FIRe set-cover review plan for normal days.
 * Compresses overlapping due topics so solving higher-level skills implicitly refreshes
 * due prerequisites without redundant review busywork.
 */
export function buildCompressedReviewPlan(
  state: DeltaMuState,
  now = Date.now(),
  maxProblems = INTERLEAVED_REVIEW_CAP,
): CompressedReviewPlan | null {
  const due = getDueReviewNodes(state, now);
  if (due.length === 0) return null;

  const { nodeIds, totalSkillsRefreshed } = pickFireSetCover(state, due, maxProblems, now);
  if (nodeIds.length === 0) return null;

  return {
    nodeIds,
    totalDueCount: due.length,
    totalSkillsRefreshed: Math.max(nodeIds.length, totalSkillsRefreshed),
    compressedCount: Math.max(0, due.length - nodeIds.length),
    estMinutes: Math.max(2, nodeIds.length * 2),
  };
}

/**
 * Queue for /session/review.
 * When topics are due, always runs greedy FIRe set-cover compression (capped at 5 problems)
 * so overlapping prerequisites are refreshed implicitly on normal days too.
 * When nothing is due (voluntary early review), fills 5 slots from the weakest mastered topics.
 */
export function pickInterleavedReviewNodeIds(
  state: DeltaMuState,
  now = Date.now(),
): string[] {
  const mastered = KNOWLEDGE_GRAPH.filter(
    (node) => state.mastery[node.id]?.status === "mastered",
  );
  if (mastered.length === 0) return [];

  const compressed = buildCompressedReviewPlan(state, now, INTERLEAVED_REVIEW_CAP);
  if (compressed && compressed.nodeIds.length > 0) {
    return compressed.nodeIds;
  }

  const fillers = mastered
    .map((node) => {
      const record = state.mastery[node.id]!;
      return {
        id: node.id,
        retrievability: retrievability(record, now),
        lastReviewedAt: record.lastReviewedAt ?? 0,
      };
    })
    .sort((a, b) => {
      if (a.retrievability !== b.retrievability) return a.retrievability - b.retrievability;
      return b.lastReviewedAt - a.lastReviewedAt;
    });

  const distinct = fillers.slice(0, INTERLEAVED_REVIEW_CAP).map((item) => item.id);
  if (distinct.length === 0) return [];
  if (distinct.length >= INTERLEAVED_REVIEW_CAP) return distinct;

  const queue: string[] = [];
  for (let index = 0; index < INTERLEAVED_REVIEW_CAP; index += 1) {
    queue.push(distinct[index % distinct.length]!);
  }
  return queue;
}

export interface CumulativeQuizStatus {
  eligible: boolean;
  due: boolean;
  masteredCount: number;
  lastQuizAt: number | null;
  xpSinceLastQuiz: number;
  topicsMasteredSinceLastQuiz: number;
  xpUntilNextQuiz: number;
  topicsUntilNextQuiz: number;
}

/**
 * Auto-schedules a Cumulative Quiz every ~4 newly mastered topics or ~120 non-quiz XP
 * earned since the most recent quiz (once at least 3 topics are mastered).
 */
export function getCumulativeQuizStatus(state: DeltaMuState): CumulativeQuizStatus {
  const masteredNodes = KNOWLEDGE_GRAPH.filter(
    (n) => state.mastery[n.id]?.status === "mastered",
  );
  const masteredCount = masteredNodes.length;
  const eligible = masteredCount >= CUMULATIVE_QUIZ_MIN_MASTERED;

  const lastQuizAt = state.events.reduce<number | null>((latest, ev) => {
    if (ev.kind !== "quiz") return latest;
    return latest === null || ev.createdAt > latest ? ev.createdAt : latest;
  }, null);

  let xpSinceLastQuiz = 0;
  for (const ev of state.events) {
    if (ev.kind === "quiz") continue;
    if (lastQuizAt === null || ev.createdAt > lastQuizAt) {
      xpSinceLastQuiz += ev.xpEarned;
    }
  }
  if (lastQuizAt === null && state.events.length === 0 && (state.lifetimeXp ?? 0) > 0) {
    xpSinceLastQuiz = state.lifetimeXp ?? 0;
  }

  const topicsMasteredSinceLastQuiz =
    lastQuizAt === null
      ? masteredCount
      : masteredNodes.filter((n) => (state.mastery[n.id]?.updatedAt ?? 0) > lastQuizAt).length;

  const due =
    eligible &&
    (xpSinceLastQuiz >= CUMULATIVE_QUIZ_XP_CADENCE ||
      topicsMasteredSinceLastQuiz >= CUMULATIVE_QUIZ_TOPIC_CADENCE);

  return {
    eligible,
    due,
    masteredCount,
    lastQuizAt,
    xpSinceLastQuiz,
    topicsMasteredSinceLastQuiz,
    xpUntilNextQuiz: due ? 0 : Math.max(0, CUMULATIVE_QUIZ_XP_CADENCE - xpSinceLastQuiz),
    topicsUntilNextQuiz: due
      ? 0
      : Math.max(0, CUMULATIVE_QUIZ_TOPIC_CADENCE - topicsMasteredSinceLastQuiz),
  };
}

export function buildTaskFeed(
  state: DeltaMuState,
  now = Date.now(),
): TaskItem[] {
  const tasks: TaskItem[] = [];
  const masteredCount = KNOWLEDGE_GRAPH.filter(
    (n) => state.mastery[n.id]?.status === "mastered",
  ).length;

  // 1. Placement diagnostic if never taken and early in progression
  if (!state.diagnosticCompletedAt && masteredCount < 3) {
    tasks.push({
      id: "task-diagnostic",
      kind: "diagnostic",
      title: "5-Minute Placement Diagnostic",
      subtitle: "Skip what you already know and jump straight to your exact Knowledge Frontier.",
      href: "/diagnostic",
      estMinutes: 5,
      xpReward: 25,
      priorityScore: 100,
      badge: "Start Here",
    });
  }

  // 2. Quiz repairs first, then spaced review (up to 2), plus one mixed sitting
  const dueNodes = getDueReviewNodes(state, now);
  const repairNodes = dueNodes.filter((item) => item.needsRepair);
  const spacedNodes = dueNodes.filter((item) => !item.needsRepair);
  repairNodes.forEach((item, index) => {
    tasks.push({
      id: `task-repair-${item.node.id}`,
      kind: "review",
      title: `Repair: ${item.node.title}`,
      subtitle: `Missed on the latest mastery quiz · ${DOMAIN_LABELS[item.node.domain]}`,
      href: `/session/${item.node.id}?mode=review`,
      nodeId: item.node.id,
      estMinutes: 3,
      xpReward: 12,
      priorityScore: 120 - index * 0.01,
      badge: "Needs Repair",
    });
  });
  const compressedReview = buildCompressedReviewPlan(state, now);
  if (dueNodes.length >= 2 && compressedReview) {
    const isCompressed = compressedReview.compressedCount > 0;
    const problemCount = compressedReview.nodeIds.length;
    tasks.push({
      id: "task-interleaved-review",
      kind: "review",
      title: isCompressed ? "FIRe-Compressed Review" : "Interleaved Review",
      subtitle: isCompressed
        ? `${problemCount} high-leverage ${problemCount === 1 ? "problem refreshes" : "problems refresh"} ${compressedReview.totalSkillsRefreshed} due topics.`
        : "Mix the topics that are due, weakest memory first.",
      href: "/session/review",
      estMinutes: compressedReview.estMinutes,
      xpReward: 30,
      priorityScore: 98,
      badge: isCompressed ? "FIRe Compressed" : "Interleaved",
    });
  }
  for (const item of spacedNodes.slice(0, 2)) {
    const pct = Math.round(item.retrievability * 100);
    tasks.push({
      id: `task-review-${item.node.id}`,
      kind: "review",
      title: `Review: ${item.node.title}`,
      subtitle: `Memory retention ~${pct}% · ${DOMAIN_LABELS[item.node.domain]}`,
      href: `/session/${item.node.id}?mode=review`,
      nodeId: item.node.id,
      estMinutes: 3,
      xpReward: 12,
      priorityScore: 95 - pct / 10,
      badge: "Spaced Review",
    });
  }

  // 3. Frontier lessons (up to 3 unlocked lessons, prioritizing in-progress)
  const frontier = getFrontierNodes(state.mastery);
  for (const node of frontier.slice(0, 3)) {
    const rec = state.mastery[node.id];
    const progress = rec?.status === "learning" ? rec.masteryScore : 0;
    tasks.push({
      id: `task-lesson-${node.id}`,
      kind: "lesson",
      title: node.title,
      subtitle:
        progress > 0
          ? `${progress}% mastered · ${DOMAIN_LABELS[node.domain]} (Tier ${node.tier})`
          : `New topic · ${DOMAIN_LABELS[node.domain]} (Tier ${node.tier})`,
      href: `/session/${node.id}`,
      nodeId: node.id,
      estMinutes: 6,
      xpReward: node.xpValue + 16,
      priorityScore: progress > 0 ? 88 : 80 - node.tier,
      badge: progress > 0 ? `${progress}% In Progress` : `Tier ${node.tier} Ready`,
    });
  }

  // 3b. Unlocked Multistep (Part a -> b -> c) synthesis task (Tiers IV–IX)
  const scheduledMultistep = pickScheduledMultistepTask(state, now);
  if (scheduledMultistep) {
    tasks.push({
      id: `task-multistep-${scheduledMultistep.task.slug}`,
      kind: "multistep",
      title: scheduledMultistep.task.title,
      subtitle: `${scheduledMultistep.task.subtitle} · ${scheduledMultistep.prereqLabels.join(" · ")}`,
      href: scheduledMultistep.href,
      nodeId: scheduledMultistep.task.primaryNodeId,
      estMinutes: scheduledMultistep.task.estMinutes,
      xpReward: scheduledMultistep.task.xpReward,
      priorityScore: scheduledMultistep.reason === "new" ? 86 : 78,
      badge: scheduledMultistep.reason === "new" ? "Multistep · a→b→c" : "Multistep Refresh",
    });
  }

  // 4. Auto-scheduled Cumulative Quiz (~every 4 mastered lessons or ~120 XP)
  const quizStatus = getCumulativeQuizStatus(state);
  if (quizStatus.eligible) {
    tasks.push({
      id: "task-quiz",
      kind: "quiz",
      title: "Cumulative Quiz (5 Problems)",
      subtitle: quizStatus.due
        ? `Scheduled recall check across your ${masteredCount} mastered topics.`
        : `Mixed recall check across your ${masteredCount} mastered topics · next scheduled in ${quizStatus.xpUntilNextQuiz} XP.`,
      href: "/session/quiz",
      estMinutes: 6,
      xpReward: quizStatus.due ? 30 : 25,
      priorityScore: quizStatus.due ? 90 : 70,
      badge: quizStatus.due ? "Scheduled Quiz" : "Cumulative Quiz",
    });
  }

  return tasks.sort((a, b) => b.priorityScore - a.priorityScore);
}

function localDayKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export interface DailyStats {
  todayXp: number;
  dailyGoalXp: number;
  totalXp: number;
  masteredCount: number;
  totalNodes: number;
  dueReviewCount: number;
  streakDays: number;
  last14Days: Array<{ key: string; xp: number; active: boolean }>;
}

export function getDailyStats(
  state: DeltaMuState,
  now = Date.now(),
): DailyStats {
  const todayKey = localDayKey(now);
  const xpByDay = new Map<string, number>();
  let totalXp = 0;

  for (const ev of state.events) {
    totalXp += ev.xpEarned;
    const k = localDayKey(ev.createdAt);
    xpByDay.set(k, (xpByDay.get(k) ?? 0) + ev.xpEarned);
  }

  const todayXp = xpByDay.get(todayKey) ?? 0;

  const last14Days: Array<{ key: string; xp: number; active: boolean }> = [];
  for (let i = 13; i >= 0; i--) {
    const k = localDayKey(now - i * DAY_MS);
    const xp = xpByDay.get(k) ?? 0;
    last14Days.push({ key: k, xp, active: xp > 0 });
  }

  // Consecutive active days ending today or yesterday
  let streakDays = 0;
  let offset = (xpByDay.get(todayKey) ?? 0) > 0 ? 0 : 1;
  while (offset < 365) {
    const k = localDayKey(now - offset * DAY_MS);
    if ((xpByDay.get(k) ?? 0) > 0) {
      streakDays += 1;
      offset += 1;
    } else {
      break;
    }
  }

  const masteredCount = KNOWLEDGE_GRAPH.filter(
    (n) => state.mastery[n.id]?.status === "mastered",
  ).length;

  const eventsTotalXp = totalXp;
  totalXp = Math.max(state.lifetimeXp ?? 0, eventsTotalXp);

  return {
    todayXp,
    dailyGoalXp: state.dailyGoalXp || DEFAULT_DAILY_GOAL_XP,
    totalXp,
    masteredCount,
    totalNodes: KNOWLEDGE_GRAPH.length,
    dueReviewCount: getDueReviewNodes(state, now).length,
    streakDays,
    last14Days,
  };
}

export interface CalculusTierStat {
  tier: (typeof CALCULUS_TRACK_TIERS)[number];
  title: string;
  total: number;
  mastered: number;
}

export interface CalculusTrackStats {
  tiers: CalculusTierStat[];
  total: number;
  mastered: number;
  readinessPct: number;
  bottleneck: CalculusTierStat | null;
}

/** Mastery across Tiers 1–9. Tier 10 does not move the readiness percentage. */
export function calculusTrackStats(state: DeltaMuState): CalculusTrackStats {
  const tiers: CalculusTierStat[] = CALCULUS_TRACK_TIERS.map((tier) => {
    const nodes = KNOWLEDGE_GRAPH.filter((node) => node.tier === tier);
    const mastered = nodes.filter((node) => state.mastery[node.id]?.status === "mastered").length;
    return {
      tier,
      title: TIER_LABELS[tier].title,
      total: nodes.length,
      mastered,
    };
  });
  const mastered = tiers.reduce((sum, tier) => sum + tier.mastered, 0);
  const total = tiers.reduce((sum, tier) => sum + tier.total, 0);
  return {
    tiers,
    total,
    mastered,
    readinessPct: total > 0 ? Math.round((mastered / total) * 100) : 0,
    bottleneck: tiers.find((tier) => tier.mastered < tier.total) ?? null,
  };
}

export function formatCalculusReadiness(stats: CalculusTrackStats): string {
  const next = stats.bottleneck ? `Next: ${stats.bottleneck.title}` : "Next: Calculus ready";
  return `0 → Calculus readiness · ${stats.readinessPct}% · ${stats.mastered} / ${stats.total} topics · ${next}`;
}

export type DeskFocus =
  | "diagnostic"
  | "slip-repair"
  | "spaced-review"
  | "frontier-lesson"
  | "mixed-check";

export interface UpcomingReview {
  nodeId: string;
  title: string;
  dueAt: number;
  href: string;
}

export interface QueueCheckpoint {
  tier: number;
  href: string;
}

export interface DailyQueueSummary {
  queueMinutes: number;
  queueXp: number;
  taskCount: number;
  dueReviewCount: number;
  openSlipCount: number;
  todayXp: number;
  dailyGoalXp: number;
  xpProgressPct: number;
  goalMet: boolean;
  focus: DeskFocus;
  sittingMinutes: number;
  nextCheckpoint: QueueCheckpoint | null;
  upcomingReviews: UpcomingReview[];
}

/** Diagnostic, then open slips, then due reviews, then the frontier, then a mixed check. */
function deskFocus(tasks: TaskItem[], openSlipCount: number, dueReviewCount: number): DeskFocus {
  if (tasks.some((task) => task.kind === "diagnostic")) return "diagnostic";
  if (openSlipCount > 0) return "slip-repair";
  if (dueReviewCount > 0) return "spaced-review";
  if (tasks.some((task) => task.kind === "lesson")) return "frontier-lesson";
  return "mixed-check";
}

function nextCheckpointFor(state: DeltaMuState): QueueCheckpoint | null {
  const bottleneck = calculusTrackStats(state).bottleneck;
  if (!bottleneck || bottleneck.tier < 1 || bottleneck.tier > 9) return null;
  return {
    tier: bottleneck.tier,
    href: `/session/quiz?tier=${bottleneck.tier}`,
  };
}

function upcomingReviewsFor(state: DeltaMuState, now: number): UpcomingReview[] {
  const dueIds = new Set(getDueReviewNodes(state, now).map((item) => item.node.id));
  const upcoming: UpcomingReview[] = [];
  for (const node of KNOWLEDGE_GRAPH) {
    const record = state.mastery[node.id];
    if (!record || record.status !== "mastered") continue;
    if (record.dueAt === null || record.dueAt <= now) continue;
    if (dueIds.has(node.id)) continue;
    upcoming.push({
      nodeId: node.id,
      title: node.title,
      dueAt: record.dueAt,
      href: `/session/${node.id}?mode=review`,
    });
  }
  upcoming.sort((a, b) => {
    if (a.dueAt !== b.dueAt) return a.dueAt - b.dueAt;
    if (a.nodeId < b.nodeId) return -1;
    if (a.nodeId > b.nodeId) return 1;
    return 0;
  });
  return upcoming.slice(0, UPCOMING_REVIEW_LIMIT);
}

export function formatQueueMinutes(n: number): string {
  const minutes = Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
  return `~${minutes} min`;
}

export function formatXpGain(n: number): string {
  const xp = Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
  return `+${xp} XP`;
}

export function summarizeDailyQueue(state: DeltaMuState, now = Date.now()): DailyQueueSummary {
  const tasks = buildTaskFeed(state, now);
  const stats = getDailyStats(state, now);
  const openSlipCount = activeMistakeSlips(state).length;
  const dueReviewCount = stats.dueReviewCount;
  const xpProgressPct =
    stats.dailyGoalXp > 0
      ? Math.min(100, Math.round((stats.todayXp / stats.dailyGoalXp) * 100))
      : 0;

  return {
    queueMinutes: tasks.reduce((sum, task) => sum + task.estMinutes, 0),
    queueXp: tasks.reduce((sum, task) => sum + task.xpReward, 0),
    taskCount: tasks.length,
    dueReviewCount,
    openSlipCount,
    todayXp: stats.todayXp,
    dailyGoalXp: stats.dailyGoalXp,
    xpProgressPct,
    goalMet: stats.todayXp >= stats.dailyGoalXp,
    focus: deskFocus(tasks, openSlipCount, dueReviewCount),
    sittingMinutes: dueReviewCount * REVIEW_ITEM_MINUTES,
    nextCheckpoint: nextCheckpointFor(state),
    upcomingReviews: upcomingReviewsFor(state, now),
  };
}

function isQuizTierFilter(value: number | undefined): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 10;
}

/**
 * Mixed quiz ids.
 * An omitted or invalid tier keeps today's behavior: weakest mastered topics,
 * or the three-node fallback when nothing is mastered.
 * A tier 1–10 filter orders due mastered (weakest retrievability), learning,
 * available, other mastered, then locked, and round-robins up to `count`.
 */
export function pickMixedQuizNodeIds(
  state: DeltaMuState,
  count = 5,
  tierFilter?: number,
  now = Date.now(),
): string[] {
  if (!isQuizTierFilter(tierFilter)) {
    const mastered = KNOWLEDGE_GRAPH.filter(
      (n) => state.mastery[n.id]?.status === "mastered",
    ).map((n) => ({
      id: n.id,
      r: retrievability(state.mastery[n.id], now),
    }));

    mastered.sort((a, b) => a.r - b.r);
    const chosen = mastered.slice(0, count).map((m) => m.id);
    if (chosen.length === 0) return ["place-value", "multi-digit-ops", "order-of-ops"];
    return chosen;
  }

  const nodes = KNOWLEDGE_GRAPH.filter((node) => node.tier === tierFilter);
  const dueIds = new Set(
    getDueReviewNodes(state, now)
      .filter((item) => item.node.tier === tierFilter)
      .map((item) => item.node.id),
  );
  const dueMastered: Array<{ id: string; r: number }> = [];
  const learning: string[] = [];
  const available: string[] = [];
  const otherMastered: Array<{ id: string; r: number }> = [];
  const locked: string[] = [];

  for (const node of nodes) {
    const status = getNodeStatus(node.id, state.mastery);
    if (status === "mastered" && dueIds.has(node.id)) {
      dueMastered.push({ id: node.id, r: retrievability(state.mastery[node.id], now) });
    } else if (status === "learning") {
      learning.push(node.id);
    } else if (status === "available") {
      available.push(node.id);
    } else if (status === "mastered") {
      otherMastered.push({ id: node.id, r: retrievability(state.mastery[node.id], now) });
    } else {
      locked.push(node.id);
    }
  }

  dueMastered.sort((a, b) => a.r - b.r);
  otherMastered.sort((a, b) => a.r - b.r);
  // Never sample locked/unlearned nodes when the learner has mastered, learning, or available nodes in this tier.
  const unlockedOrdered = [
    ...dueMastered.map((item) => item.id),
    ...otherMastered.map((item) => item.id),
    ...learning,
    ...available,
  ];
  const ordered = unlockedOrdered.length > 0 ? unlockedOrdered : locked;
  if (ordered.length === 0) return ordered;
  if (ordered.length >= count) return ordered.slice(0, count);

  const queue: string[] = [];
  for (let index = 0; index < count; index += 1) {
    queue.push(ordered[index % ordered.length]!);
  }
  return queue;
}

export function summarizeEventsAccuracy(events: StudyEvent[]): {
  attempts: number;
  accuracyPct: number;
} {
  if (events.length === 0) return { attempts: 0, accuracyPct: 0 };
  const correct = events.filter((e) => e.correct).length;
  return {
    attempts: events.length,
    accuracyPct: Math.round((correct / events.length) * 100),
  };
}

export interface ComebackPlan {
  active: boolean;
  daysAway: number;
  dueCount: number;
  /** Up to 3 highest-FIRe-leverage due topics for a fast Comeback Reset. */
  nodeIds: string[];
  /** Total distinct decaying skills refreshed by those 3 problems (selected + encompassed ancestors). */
  totalSkillsRefreshed: number;
  estMinutes: number;
}

const COMEBACK_RESET_CAP = 3;

/**
 * Pick up to 3 highest-FIRe-leverage due topics for a zero-guilt 2-minute Comeback Reset.
 * Uses greedy set-cover over due ancestors so 3 high-leverage problems clear 6-9+ decaying skills.
 */
export function pickComebackReviewNodeIds(
  state: DeltaMuState,
  now = Date.now(),
): string[] {
  const due = getDueReviewNodes(state, now);
  if (due.length === 0) return [];
  return pickFireSetCover(state, due, COMEBACK_RESET_CAP, now).nodeIds;
}

/**
 * Zero-Guilt Comeback Protocol:
 * Activates calmly when a returning learner has been away >= 3 days OR faces >= 6 due reviews
 * (with at least 3 mastered topics), offering a 3-problem FIRe Reset instead of backlog dread.
 */
export function buildComebackPlan(
  state: DeltaMuState,
  now = Date.now(),
): ComebackPlan | null {
  const masteredCount = KNOWLEDGE_GRAPH.filter(
    (node) => state.mastery[node.id]?.status === "mastered",
  ).length;
  if (masteredCount < 3) return null;

  const due = getDueReviewNodes(state, now);
  if (due.length === 0) return null;

  const latestEventAt = state.events.reduce((max, ev) => Math.max(max, ev.createdAt), 0);
  const daysAway = latestEventAt > 0 ? Math.floor(Math.max(0, now - latestEventAt) / DAY_MS) : 0;

  if (daysAway < 3 && due.length < 6) return null;

  const nodeIds = pickComebackReviewNodeIds(state, now);
  if (nodeIds.length === 0) return null;

  const refreshed = new Set<string>(nodeIds);
  for (const id of nodeIds) {
    const lev = computeFireLeverage(state, id, now);
    for (const ancId of lev.dueAncestorsCovered) {
      refreshed.add(ancId);
    }
  }

  return {
    active: true,
    daysAway,
    dueCount: due.length,
    nodeIds,
    totalSkillsRefreshed: refreshed.size,
    estMinutes: Math.max(2, nodeIds.length),
  };
}


export interface CourseProgressEta {
  courseTitle: string;
  masteredTopics: number;
  totalTopics: number;
  remainingTopics: number;
  pct: number;
  currentUnitRoman: string | null;
  currentUnitTitle: string;
  dailyGoalXp: number;
  observedDailyXp: number;
  paceXpPerDay: number;
  usingGoalPace: boolean;
  remainingXpEstimate: number;
  estimatedDaysRemaining: number;
  estimatedCompletionAt: number | null;
  estimatedCompletionLabel: string;
}

const SPINE_ROMAN: Record<number, string> = {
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

const COURSE_REVIEW_QUIZ_OVERHEAD = 1.25;

/**
 * Deterministic Course Progress & Estimated Calculus I Completion Date
 * across the 82-topic Foundations → Calculus I track (Units I–IX).
 * Uses observed 14-day study pace once >= 3 active study days exist,
 * and falls back cleanly to the learner's Daily XP Goal before then.
 */
export function computeCourseProgressAndEta(
  state: DeltaMuState,
  now = Date.now(),
): CourseProgressEta {
  const track = calculusTrackStats(state);
  const stats = getDailyStats(state, now);
  const dailyGoalXp = Math.max(15, stats.dailyGoalXp || DEFAULT_DAILY_GOAL_XP);

  let rawRemainingLessonXp = 0;
  for (const node of KNOWLEDGE_GRAPH) {
    if (!(CALCULUS_TRACK_TIERS as readonly number[]).includes(node.tier)) continue;
    const rec = state.mastery[node.id];
    if (rec?.status === "mastered") continue;
    const fullLessonXp = node.xpValue + 16;
    const partialFactor =
      rec?.status === "learning"
        ? Math.max(0.15, 1 - Math.min(99, Math.max(0, rec.masteryScore)) / 100)
        : 1;
    rawRemainingLessonXp += fullLessonXp * partialFactor;
  }
  const remainingTopics = Math.max(0, track.total - track.mastered);
  const remainingXpEstimate =
    remainingTopics === 0 ? 0 : Math.round(rawRemainingLessonXp * COURSE_REVIEW_QUIZ_OVERHEAD);

  const active14dIndices: number[] = [];
  let sum14dXp = 0;
  stats.last14Days.forEach((day, idx) => {
    if (day.xp > 0) {
      active14dIndices.push(idx);
      sum14dXp += day.xp;
    }
  });

  const hasObservedPace = now > 0 && active14dIndices.length >= 3 && sum14dXp > 0;
  const activeSpanDays = hasObservedPace
    ? Math.max(3, stats.last14Days.length - active14dIndices[0]!)
    : 0;
  const observedDailyXp = hasObservedPace
    ? Math.max(10, Math.round(sum14dXp / activeSpanDays))
    : 0;
  const usingGoalPace = !hasObservedPace;
  const paceXpPerDay = usingGoalPace ? dailyGoalXp : observedDailyXp;

  const estimatedDaysRemaining =
    remainingTopics === 0 ? 0 : Math.max(1, Math.ceil(remainingXpEstimate / Math.max(10, paceXpPerDay)));
  const estimatedCompletionAt =
    remainingTopics === 0 || now <= 0 ? null : now + estimatedDaysRemaining * DAY_MS;

  let estimatedCompletionLabel = "—";
  if (remainingTopics === 0) {
    estimatedCompletionLabel = "Completed";
  } else if (estimatedCompletionAt !== null) {
    estimatedCompletionLabel = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(estimatedCompletionAt));
  }

  const bottleneck = track.bottleneck;
  const currentUnitRoman = bottleneck ? (SPINE_ROMAN[bottleneck.tier] ?? String(bottleneck.tier)) : null;
  const unitPlainName = bottleneck
    ? (bottleneck.title.split("·")[1]?.trim() ?? bottleneck.title)
    : "Calculus I Complete";
  const currentUnitTitle = currentUnitRoman ? `Unit ${currentUnitRoman} · ${unitPlainName}` : unitPlainName;

  return {
    courseTitle: "Foundations → Calculus I",
    masteredTopics: track.mastered,
    totalTopics: track.total,
    remainingTopics,
    pct: track.readinessPct,
    currentUnitRoman,
    currentUnitTitle,
    dailyGoalXp,
    observedDailyXp,
    paceXpPerDay,
    usingGoalPace,
    remainingXpEstimate,
    estimatedDaysRemaining,
    estimatedCompletionAt,
    estimatedCompletionLabel,
  };
}
