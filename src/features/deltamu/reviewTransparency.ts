import { getNode, KNOWLEDGE_GRAPH } from "./graph";
import { REVIEW_RETRIEVABILITY_FLOOR, retrievability } from "./mastery";
import {
  buildCompressedReviewPlan,
  getDueReviewNodes,
  getRecentQuizMissedNodeIds,
} from "./taskFeed";
import type { DeltaMuState, NodeMastery } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
const LN_FLOOR = -Math.log(REVIEW_RETRIEVABILITY_FLOOR);

export type ReviewReasonCategory =
  | "quiz-repair"
  | "practice-repair"
  | "overdue"
  | "fading"
  | "upcoming";

export interface ReviewDueExplanation {
  category: ReviewReasonCategory;
  headline: string;
  implicitRefreshNote: string | null;
}

export interface ReviewUpcomingWindow {
  daysUntil: number;
  count: number;
  sampleTitles: string[];
}

export interface ReviewForecastSummary {
  masteredCount: number;
  dueNowCount: number;
  repairCount: number;
  dueNext24hCount: number;
  dueNext7DaysCount: number;
  dueDays8To14Count: number;
  steadyBeyond14DaysCount: number;
  avgSpacingDays: number;
  implicitRefreshSavedCount: number;
  selectedCompressedCount: number;
  nextUpcoming: ReviewUpcomingWindow | null;
  headline: string;
  subline: string | null;
}

/**
 * Expected days between clean reviews before memory reaches the 75% review threshold.
 * Matches `dueAtFromStability` (`t = -S * ln(0.75)`).
 */
export function expectedReviewSpacingDays(stabilityDays: number): number {
  const safeStability = Math.max(1, Number.isFinite(stabilityDays) ? stabilityDays : 1);
  return Math.max(1, Math.round(safeStability * LN_FLOOR));
}

function formatSkillList(nodeIds: readonly string[]): string | null {
  const titles: string[] = [];
  for (const id of nodeIds) {
    const title = getNode(id)?.shortTitle.trim();
    if (!title || titles.includes(title)) continue;
    titles.push(title);
  }
  if (titles.length === 0) return null;
  if (titles.length === 1) return `Also refreshes ${titles[0]} automatically`;
  if (titles.length === 2) return `Also refreshes ${titles[0]} and ${titles[1]} automatically`;
  const extra = titles.length - 2;
  return `Also refreshes ${titles[0]}, ${titles[1]}, and ${extra} more automatically`;
}

/**
 * Build a plain-English "Why this is due" explanation for a due or forecasted review row.
 * Uses memory spacing, overdue decay, repair flags, and implicit prerequisite refresh data
 * without exposing internal algorithm jargon.
 */
export function explainWhyReviewDue(params: {
  record: NodeMastery | undefined;
  needsRepair: boolean;
  missedOnRecentQuiz: boolean;
  retrievabilityValue: number;
  overdueDays: number;
  coveredAncestorIds?: readonly string[];
  forecastDays?: number;
  now?: number;
}): ReviewDueExplanation {
  const {
    record,
    needsRepair,
    missedOnRecentQuiz,
    retrievabilityValue,
    overdueDays,
    coveredAncestorIds = [],
    forecastDays = 0,
    now = Date.now(),
  } = params;

  const implicitRefreshNote = formatSkillList(coveredAncestorIds);

  if (forecastDays > 0) {
    const nextStability = Math.min(180, Math.max(1, record?.stabilityDays ?? 3) * 1.8);
    const nextInterval = expectedReviewSpacingDays(nextStability);
    const dayWord = forecastDays === 1 ? "day" : "days";
    const spanWord = nextInterval === 1 ? "day" : "days";
    return {
      category: "upcoming",
      headline: `Likely to dip within ${forecastDays} ${dayWord} — a quick refresh extends it to ~${nextInterval} ${spanWord}`,
      implicitRefreshNote,
    };
  }

  if (needsRepair && missedOnRecentQuiz) {
    return {
      category: "quiz-repair",
      headline: "Missed on a recent check — a quick redo locks it back in",
      implicitRefreshNote,
    };
  }

  if (needsRepair) {
    return {
      category: "practice-repair",
      headline: "Slipped in recent practice — a quick review steadies it",
      implicitRefreshNote,
    };
  }

  const pct = Math.min(100, Math.max(0, Math.round(retrievabilityValue * 100)));
  const elapsedDays =
    record?.lastReviewedAt !== null && record?.lastReviewedAt !== undefined
      ? Math.max(0, Math.round((now - record.lastReviewedAt) / DAY_MS))
      : 0;

  if (overdueDays >= 1) {
    const overdueRounded = Math.max(1, Math.round(overdueDays));
    const headline =
      elapsedDays >= 2
        ? `Last practiced ${elapsedDays} days ago (${overdueRounded}d past due) — memory dipped to ${pct}%`
        : `${overdueRounded} ${overdueRounded === 1 ? "day" : "days"} past due — memory dipped to ${pct}%`;
    return {
      category: "overdue",
      headline,
      implicitRefreshNote,
    };
  }

  const headline =
    elapsedDays >= 2
      ? `Last practiced ${elapsedDays} days ago — right before it fades`
      : elapsedDays === 1
        ? "Last practiced yesterday — ready for a quick refresher"
        : "Ready for a quick refresher to extend memory longer";

  return {
    category: "fading",
    headline,
    implicitRefreshNote,
  };
}

function daysUntilDueForHeldNode(record: NodeMastery, now: number): number {
  const fromDueAt =
    record.dueAt !== null ? Math.max(0, (record.dueAt - now) / DAY_MS) : Number.POSITIVE_INFINITY;
  const elapsedDays = record.lastReviewedAt
    ? Math.max(0, (now - record.lastReviewedAt) / DAY_MS)
    : 0;
  const thresholdDays = Math.max(1, record.stabilityDays) * LN_FLOOR;
  const fromDecay = Math.max(0, thresholdDays - elapsedDays);
  const rawDays = Math.min(fromDueAt, fromDecay);
  return Number.isFinite(rawDays) ? Math.max(1, Math.ceil(rawDays)) : 30;
}

/**
 * Compute a plain-English upcoming review forecast summary across all mastered topics.
 * Used on both `/review` and `/character` with consistent definitions and zero jargon.
 */
export function buildReviewForecastSummary(
  state: DeltaMuState,
  now = Date.now(),
): ReviewForecastSummary {
  const dueNodes = getDueReviewNodes(state, now);
  const dueIdSet = new Set(dueNodes.map((item) => item.node.id));
  const repairCount = dueNodes.filter((item) => item.needsRepair).length;
  const compressedPlan = buildCompressedReviewPlan(state, now);

  let masteredCount = 0;
  let spacingSum = 0;
  let dueNext24hCount = 0;
  let dueNext7DaysCount = 0;
  let dueDays8To14Count = 0;
  let steadyBeyond14DaysCount = 0;

  const upcomingEntries: Array<{ daysUntil: number; title: string }> = [];

  for (const node of KNOWLEDGE_GRAPH) {
    const rec = state.mastery[node.id];
    if (!rec || rec.status !== "mastered") continue;
    masteredCount += 1;
    spacingSum += expectedReviewSpacingDays(rec.stabilityDays);

    if (dueIdSet.has(node.id)) continue;

    // Project retention across +1d, +7d, +14d alongside dueAt so forecast always agrees with due checks.
    const daysUntil = daysUntilDueForHeldNode(rec, now);
    const rAt1d = retrievability(rec, now + DAY_MS);
    const rAt7d = retrievability(rec, now + 7 * DAY_MS);
    const rAt14d = retrievability(rec, now + 14 * DAY_MS);

    const dueWithin1d =
      daysUntil <= 1 || rAt1d < REVIEW_RETRIEVABILITY_FLOOR;
    const dueWithin7d =
      daysUntil <= 7 || rAt7d < REVIEW_RETRIEVABILITY_FLOOR;
    const dueWithin14d =
      daysUntil <= 14 || rAt14d < REVIEW_RETRIEVABILITY_FLOOR;

    if (dueWithin1d) dueNext24hCount += 1;
    if (dueWithin7d) {
      dueNext7DaysCount += 1;
      upcomingEntries.push({ daysUntil: Math.min(7, daysUntil), title: node.shortTitle });
    } else if (dueWithin14d) {
      dueDays8To14Count += 1;
      upcomingEntries.push({ daysUntil: Math.min(14, Math.max(8, daysUntil)), title: node.shortTitle });
    } else {
      steadyBeyond14DaysCount += 1;
    }
  }

  upcomingEntries.sort((a, b) => a.daysUntil - b.daysUntil || a.title.localeCompare(b.title));
  let nextUpcoming: ReviewUpcomingWindow | null = null;
  if (upcomingEntries.length > 0) {
    const earliestDay = upcomingEntries[0]!.daysUntil;
    const sameDayEntries = upcomingEntries.filter((entry) => entry.daysUntil === earliestDay);
    nextUpcoming = {
      daysUntil: earliestDay,
      count: sameDayEntries.length,
      sampleTitles: sameDayEntries.slice(0, 2).map((entry) => entry.title),
    };
  }

  const dueNowCount = dueNodes.length;
  const avgSpacingDays = masteredCount > 0 ? Math.max(1, Math.round(spacingSum / masteredCount)) : 0;
  const implicitRefreshSavedCount = compressedPlan ? compressedPlan.compressedCount : 0;
  const selectedCompressedCount = compressedPlan ? compressedPlan.nodeIds.length : 0;

  let headline: string;
  if (masteredCount === 0) {
    headline = "Finish your first lesson to start your review schedule.";
  } else if (dueNowCount > 0 && dueNext7DaysCount > 0) {
    headline = `${dueNowCount} due now · ${dueNext7DaysCount} more coming up this week`;
  } else if (dueNowCount > 0) {
    headline =
      masteredCount === dueNowCount
        ? `${dueNowCount} ${dueNowCount === 1 ? "topic" : "topics"} ready for a quick refresh`
        : `${dueNowCount} due now · all other topics steady this week`;
  } else if (dueNext7DaysCount > 0 && nextUpcoming) {
    const nextPhrase =
      nextUpcoming.daysUntil === 1
        ? "next review tomorrow"
        : `next review in ${nextUpcoming.daysUntil} days`;
    headline = `All caught up · ${nextPhrase} (${dueNext7DaysCount} this week)`;
  } else if (dueDays8To14Count > 0 && nextUpcoming) {
    headline = `All caught up · next review in ${nextUpcoming.daysUntil} days`;
  } else {
    headline = `All ${masteredCount} mastered ${masteredCount === 1 ? "topic" : "topics"} holding steady for 14+ days`;
  }

  let subline: string | null = null;
  if (implicitRefreshSavedCount > 0 && selectedCompressedCount > 0) {
    subline = `Reviewing ${selectedCompressedCount} key ${selectedCompressedCount === 1 ? "topic" : "topics"} automatically refreshes ${implicitRefreshSavedCount} earlier ${implicitRefreshSavedCount === 1 ? "skill" : "skills"}.`;
  } else if (avgSpacingDays > 0) {
    subline = `Average review spacing: ~${avgSpacingDays} ${avgSpacingDays === 1 ? "day" : "days"} between refreshers.`;
  }

  return {
    masteredCount,
    dueNowCount,
    repairCount,
    dueNext24hCount,
    dueNext7DaysCount,
    dueDays8To14Count,
    steadyBeyond14DaysCount,
    avgSpacingDays,
    implicitRefreshSavedCount,
    selectedCompressedCount,
    nextUpcoming,
    headline,
    subline,
  };
}

/** Convenience helper exposing recent quiz miss IDs for due-row attribution. */
export function getRecentQuizMissSet(state: DeltaMuState): Set<string> {
  return new Set(getRecentQuizMissedNodeIds(state));
}
