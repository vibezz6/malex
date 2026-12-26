"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Sparkles } from "lucide-react";
import { handleTabListKeyDown } from "@/lib/a11y/tabKeyNav";
import { MathText } from "@/features/stem/desk/StemMath";
import { FireHorizon, projectRetention, type RetentionPoint } from "./FireHorizon";
import { getFrontierNodes, getNode, KNOWLEDGE_GRAPH } from "./graph";
import { hasConceptLab } from "./conceptLabRegistry";
import { computeFireLeverage, retrievability } from "./mastery";
import {
  buildReviewForecastSummary,
  explainWhyReviewDue,
  getRecentQuizMissSet,
} from "./reviewTransparency";
import { computeOperativeProfile } from "./operative";
import { activeMistakeSlips } from "./storage";
import {
  buildCompressedReviewPlan,
  formatQueueMinutes,
  getDueReviewNodes,
  summarizeDailyQueue,
} from "./taskFeed";
import { computeClinicSummary } from "./clinicRegistry";
import { computeMultistepSummary } from "./multistepRegistry";
import { computeTransferBridgeSummary } from "./transferRegistry";
import type { MistakeSlip } from "./types";
import { useDeltaMuState } from "./useDeltaMuState";

const DAY_MS = 24 * 60 * 60 * 1000;

type QueueTab = "due" | "mistakes";

function slipKey(slip: MistakeSlip): string {
  return `${slip.patternId}:${slip.nodeId}:${slip.lastSeenAt}`;
}

function strengthLabel(pct: number, dueNow: boolean): "Strong" | "Fading" | "Due now" {
  if (dueNow) return "Due now";
  if (pct < 75) return "Fading";
  return "Strong";
}

export function ReviewQueueClient() {
  const { state, ready } = useDeltaMuState();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [forecastDays, setForecastDays] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedTab, setSelectedTab] = useState<QueueTab | null>(null);
  const [showCurve, setShowCurve] = useState(false);

  const now = ready ? Date.now() : 0;
  if (!ready) {
    return <div className="mx-auto min-h-[70vh] max-w-3xl" aria-busy="true" />;
  }

  const due = getDueReviewNodes(state, now);
  const compressedPlan = buildCompressedReviewPlan(state, now);
  const summary = summarizeDailyQueue(state, now);
  const profile = computeOperativeProfile(state, now);
  const transferSummary = computeTransferBridgeSummary(state);
  const multistepSummary = computeMultistepSummary(state);
  const clinicSummary = computeClinicSummary(state);
  const slips = activeMistakeSlips(state);
  const resolvedSlips = (state.mistakeHistory ?? []).filter(
    (slip) => slip.count > 0 && (slip.repaired ?? 0) >= slip.count,
  );
  const firstReadyNode = getFrontierNodes(state.mastery)[0] ?? KNOWLEDGE_GRAPH[0]!;

  const hasCompletedExtra =
    transferSummary.completedTransferHubs > 0 ||
    multistepSummary.completedMultisteps > 0 ||
    clinicSummary.completedClinics > 0 ||
    transferSummary.completedBridges > 0;

  const isFreshEmpty =
    profile.masteredCount === 0 && slips.length === 0 && !hasCompletedExtra;

  if (isFreshEmpty) {
    return (
      <div className="mx-auto w-full max-w-2xl min-w-0 py-4 pb-12">
        <section
          aria-labelledby="deltamu-review-heading"
          data-testid="review-empty-state"
          className="rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] px-6 py-10 text-center shadow-[var(--sheet-shadow)] sm:px-10 sm:py-12"
        >
          <p className="os-kicker text-[var(--accent-text)]">Smart Review</p>
          <h1
            id="deltamu-review-heading"
            className="atelier-serif mt-2 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl"
          >
            Nothing to review yet
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[var(--muted)]">
            Finish your first lesson and Malex will bring it back right before it fades.
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              href={`/session/${firstReadyNode.id}`}
              className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius)] bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-color)]"
            >
              Start {firstReadyNode.shortTitle} →
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const dueIds = new Set(due.map((item) => item.node.id));
  const repairIds = new Set(due.filter((item) => item.needsRepair).map((item) => item.node.id));
  const recentQuizMissIds = getRecentQuizMissSet(state);
  const forecastSummary = buildReviewForecastSummary(state, now);

  const points: RetentionPoint[] = [];
  let stabilitySum = 0;
  let strongCount = 0;
  let fadingCount = 0;
  for (const node of KNOWLEDGE_GRAPH) {
    const record = state.mastery[node.id];
    if (!record || record.status !== "mastered") continue;
    const elapsedDays = record.lastReviewedAt
      ? Math.max(0, (now - record.lastReviewedAt) / DAY_MS)
      : 0;
    const ret = retrievability(record, now);
    const kind = repairIds.has(node.id) ? "repair" : dueIds.has(node.id) ? "due" : "held";
    if (kind === "held") {
      if (ret >= 0.75) strongCount += 1;
      else fadingCount += 1;
    }
    stabilitySum += record.stabilityDays;
    points.push({
      id: node.id,
      title: node.title,
      label: node.shortTitle,
      elapsedDays,
      retrievability: ret,
      stabilityDays: record.stabilityDays,
      kind,
      href: dueIds.has(node.id) ? `/session/${node.id}?mode=review` : `/session/${node.id}`,
    });
  }

  const horizonDays =
    points.length === 0 ? 0 : Math.max(0, Math.round(stabilitySum / points.length));
  const modelStability = points.length === 0 ? 14 : Math.max(1, horizonDays);
  const activeId = points.some((point) => point.id === selectedId)
    ? selectedId
    : (points[0]?.id ?? null);

  const pointById = new Map(points.map((point) => [point.id, point]));

  interface DueRow {
    id: string;
    title: string;
    projectedR: number;
    dueNow: boolean;
    repair: boolean;
    fireCoveredCount: number;
    recommendedFirst: boolean;
    refreshesTotal: number;
    whyDue: string;
    implicitRefreshNote: string | null;
    diagnosis?: string;
    href: string;
  }

  const compressedRootSet = new Set(
    compressedPlan && compressedPlan.compressedCount > 0 ? compressedPlan.nodeIds : [],
  );
  const fireCoveredUnion = new Set<string>();
  const dueNowRowsRaw: DueRow[] = due.map((item) => {
    const point = pointById.get(item.node.id);
    const projectedR = point ? projectRetention(point, forecastDays) : item.retrievability;
    const slip = item.needsRepair
      ? slips.find((entry) => entry.nodeId === item.node.id)
      : undefined;
    const leverage = computeFireLeverage(state, item.node.id, now);
    for (const anc of leverage.dueAncestorsCovered) fireCoveredUnion.add(anc);
    const explanation = explainWhyReviewDue({
      record: state.mastery[item.node.id],
      needsRepair: item.needsRepair,
      missedOnRecentQuiz: recentQuizMissIds.has(item.node.id),
      retrievabilityValue: item.retrievability,
      overdueDays: item.overdueDays,
      coveredAncestorIds: leverage.dueAncestorsCovered,
      now,
    });
    const coveredCount = leverage.dueAncestorsCovered.length;
    const isRecommended = compressedRootSet.has(item.node.id) && coveredCount > 0;
    return {
      id: item.node.id,
      title: item.node.title,
      projectedR,
      dueNow: true,
      repair: item.needsRepair,
      fireCoveredCount: coveredCount,
      recommendedFirst: isRecommended,
      refreshesTotal: coveredCount > 0 ? coveredCount + 1 : 1,
      whyDue: explanation.headline,
      implicitRefreshNote: explanation.implicitRefreshNote,
      diagnosis: slip?.diagnosis,
      href: `/session/${item.node.id}?mode=review`,
    };
  });

  // Surface high-leverage compressed review roots first so the header summary maps 1-to-1 to the due queue.
  const dueNowRows: DueRow[] = [...dueNowRowsRaw].sort((a, b) => {
    if (a.recommendedFirst !== b.recommendedFirst) return a.recommendedFirst ? -1 : 1;
    if (a.recommendedFirst && b.recommendedFirst && a.refreshesTotal !== b.refreshesTotal) {
      return b.refreshesTotal - a.refreshesTotal;
    }
    return 0;
  });

  const forecastRows: DueRow[] =
    forecastDays > 0
      ? points
          .filter((point) => point.kind === "held" && projectRetention(point, forecastDays) < 0.7)
          .sort((a, b) => projectRetention(a, forecastDays) - projectRetention(b, forecastDays))
          .map((point) => {
            const projectedR = projectRetention(point, forecastDays);
            const explanation = explainWhyReviewDue({
              record: state.mastery[point.id],
              needsRepair: false,
              missedOnRecentQuiz: false,
              retrievabilityValue: projectedR,
              overdueDays: 0,
              forecastDays,
              now,
            });
            return {
              id: point.id,
              title: point.title,
              projectedR,
              dueNow: false,
              repair: false,
              fireCoveredCount: 0,
              recommendedFirst: false,
              refreshesTotal: 1,
              whyDue: explanation.headline,
              implicitRefreshNote: null,
              href: `/session/${point.id}?mode=review`,
            };
          })
      : [];

  const visibleDueRows = [...dueNowRows, ...forecastRows];

  const defaultTab: QueueTab =
    due.length > 0 ? "due" : slips.length > 0 ? "mistakes" : "due";
  const activeTab: QueueTab = selectedTab ?? defaultTab;

  const primaryCta =
    due.length >= 2
      ? { href: "/session/review", label: "Start Review →" }
      : due.length === 1
        ? { href: `/session/${due[0]!.node.id}?mode=review`, label: "Start Review →" }
        : slips.length > 0
          ? { href: "/session/slips", label: "Practice Mistakes →" }
          : profile.masteredCount === 0
            ? { href: `/session/${firstReadyNode.id}`, label: `Start ${firstReadyNode.shortTitle} →` }
            : { href: "/session/quiz", label: "Start Mixed Check →" };

  const reviewMinutes = compressedPlan
    ? compressedPlan.estMinutes
    : Math.max(3, summary.sittingMinutes || due.length * 3);
  const slipMinutes = Math.max(3, slips.length * 3);

  const summaryHeading =
    due.length > 0
      ? `${due.length} quick ${due.length === 1 ? "review" : "reviews"} ready`
      : profile.masteredCount === 0 && slips.length === 0
        ? "Nothing to review yet"
        : "All caught up";

  const refreshSubtitleNote =
    fireCoveredUnion.size > 0
      ? ` · Also refreshes ${fireCoveredUnion.size} earlier ${fireCoveredUnion.size === 1 ? "skill" : "skills"}`
      : "";
  const summarySubtitle =
    due.length > 0
      ? compressedPlan && compressedPlan.compressedCount > 0
        ? `${formatQueueMinutes(reviewMinutes)} · ${compressedPlan.nodeIds.length} quick ${compressedPlan.nodeIds.length === 1 ? "review" : "reviews"}${refreshSubtitleNote || ` refreshes ${compressedPlan.totalSkillsRefreshed} due topics`}`
        : `${formatQueueMinutes(reviewMinutes)} · Keep your mastered topics sharp${refreshSubtitleNote}`
      : slips.length > 0
        ? `${formatQueueMinutes(slipMinutes)} · ${slips.length} open ${slips.length === 1 ? "mistake" : "mistakes"} ready to practice`
        : profile.masteredCount === 0
          ? "Finish your first lesson and Malex will bring it back right before it fades."
          : "All mastered topics are holding steady · Take a quick mixed check anytime";

  // Gate Calculus Previews strictly away from early-unit learners
  const hasReachedUpperUnits = KNOWLEDGE_GRAPH.some(
    (node) => node.tier >= 7 && state.mastery[node.id]?.status === "mastered",
  );
  const eligibleTransfer =
    profile.masteredCount > 0 || transferSummary.completedTransferHubs > 0
      ? transferSummary.recommendedTransfer
      : null;
  const eligibleBridge =
    transferSummary.recommendedBridge &&
    (transferSummary.completedBridges > 0 || hasReachedUpperUnits)
      ? transferSummary.recommendedBridge
      : null;
  const hasExtraSuggestions = Boolean(
    eligibleTransfer ||
      multistepSummary.recommendedMultistep ||
      clinicSummary.recommendedClinic ||
      eligibleBridge,
  );

  const completedHeaderBadges: Array<{ key: string; label: string; href?: string }> = [];
  if (transferSummary.completedTransferHubs > 0) {
    completedHeaderBadges.push({
      key: "transfers",
      label: `${transferSummary.completedTransferHubs}/${transferSummary.totalTransferHubs} Extra Challenges`,
      href: "/map?view=tree&filter=has-transfer",
    });
  }
  if (multistepSummary.completedMultisteps > 0) {
    completedHeaderBadges.push({
      key: "multistep",
      label: `${multistepSummary.completedMultisteps}/${multistepSummary.totalMultisteps} Multi-Step`,
      href: "/map?view=tree&filter=has-multistep",
    });
  }
  if (clinicSummary.completedClinics > 0) {
    completedHeaderBadges.push({
      key: "clinics",
      label: `${clinicSummary.completedClinics}/${clinicSummary.totalClinics} Spot the Mistake`,
      href: "/session/clinic",
    });
  }
  if (transferSummary.completedBridges > 0) {
    completedHeaderBadges.push({
      key: "bridges",
      label: `${transferSummary.completedBridges}/${transferSummary.totalBridges} Calculus Previews`,
    });
  }

  const totalTracked = Math.max(1, strongCount + fadingCount + due.length);
  const strongPct = Math.round((strongCount / totalTracked) * 100);
  const fadingPct = Math.round((fadingCount / totalTracked) * 100);
  const duePct = Math.max(0, 100 - strongPct - fadingPct);

  return (
    <div className="mx-auto w-full max-w-3xl min-w-0 space-y-6 pb-16 sm:pb-12">
      {/* Unboxed Editorial Review Masthead directly on stationery canvas */}
      <header
        aria-labelledby="deltamu-review-heading"
        className="flex min-w-0 flex-col gap-4 border-b border-[var(--hairline)] pb-5 sm:flex-row sm:items-end sm:justify-between"
      >
        <div className="min-w-0">
          <p className="os-kicker text-[var(--muted)]">Smart Review</p>
          <h1
            id="deltamu-review-heading"
            className="atelier-serif mt-1 text-3xl font-normal tracking-tight text-[var(--ink)] sm:text-[2.25rem]"
          >
            {summaryHeading}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{summarySubtitle}</p>
        </div>

        <Link
          href={primaryCta.href}
          className="atelier-press inline-flex min-h-12 shrink-0 items-center justify-center rounded-[var(--radius)] bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-color)]"
        >
          {primaryCta.label}
        </Link>
      </header>

      {/* Cohesive Review Studio Hero Sheet: Memory Strength + Queue united */}
      {profile.masteredCount > 0 || slips.length > 0 ? (
        <section
          aria-label="Review queue"
          className="atelier-hero-sheet min-w-0 overflow-hidden border-t-2 border-t-[color-mix(in_srgb,var(--accent)_52%,var(--hairline))]"
        >
          {profile.masteredCount > 0 ? (
            <div
              aria-label="Memory strength"
              data-testid="review-memory-strength"
              className="border-b border-[var(--hairline)] bg-[var(--shelf)]/75 px-5 py-4 sm:px-6 sm:py-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="atelier-serif text-lg font-normal text-[var(--ink)]">
                    Memory Strength
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[var(--ok)]" aria-hidden />
                      <span className="tabular font-medium text-[var(--ink)]">{strongCount}</span> Strong
                    </span>
                    {fadingCount > 0 ? (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[var(--ochre)]" aria-hidden />
                        <span className="tabular font-medium text-[var(--ink)]">{fadingCount}</span> Fading
                      </span>
                    ) : null}
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={`h-2 w-2 rounded-full ${due.length > 0 ? "bg-[var(--warn)]" : "bg-[var(--hairline)]"}`}
                        aria-hidden
                      />
                      <span className="tabular font-medium text-[var(--ink)]">{due.length}</span> Due now
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="review-toggle-curve"
                  aria-expanded={showCurve}
                  onClick={() => setShowCurve((open) => !open)}
                  className="atelier-press inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
                >
                  {showCurve ? "Hide retention curve" : "Show retention curve"}
                </button>
              </div>

              {/* Proportional 3-segment Memory Health Bar */}
              <div
                data-testid="review-memory-bar"
                aria-hidden="true"
                className="mt-3.5 flex h-2 w-full overflow-hidden rounded-full bg-[var(--sunken)]"
              >
                {strongCount > 0 ? (
                  <div
                    className="malex-progress-glide h-full bg-[var(--ok)]"
                    style={{ width: `${strongPct}%` }}
                  />
                ) : null}
                {fadingCount > 0 ? (
                  <div
                    className="malex-progress-glide h-full bg-[var(--ochre)]"
                    style={{ width: `${fadingPct}%` }}
                  />
                ) : null}
                {due.length > 0 ? (
                  <div
                    className="malex-progress-glide h-full bg-[var(--warn)]"
                    style={{ width: `${duePct}%` }}
                  />
                ) : null}
              </div>

              {/* Plain-English Upcoming Review Forecast Strip */}
              <div
                data-testid="review-forecast-strip"
                className="mt-3.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5 border-t border-[var(--hairline)] pt-3 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="font-medium text-[var(--ink)]">{forecastSummary.headline}</p>
                  {forecastSummary.subline ? (
                    <p className="text-[11px] leading-relaxed text-[var(--muted)]">
                      {forecastSummary.subline}
                    </p>
                  ) : null}
                </div>
                <div className="tabular flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[var(--muted)]">
                  <span>{forecastSummary.dueNext7DaysCount} next 7d</span>
                  <span aria-hidden>·</span>
                  <span>{forecastSummary.steadyBeyond14DaysCount} steady 14d+</span>
                </div>
              </div>

              {showCurve ? (
                <div className="malex-step-spotlight mt-4 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] p-4">
                  <FireHorizon
                    compact
                    points={points}
                    modelStability={modelStability}
                    masteredCount={profile.masteredCount}
                    totalNodes={profile.totalNodes}
                    selectedId={activeId}
                    onSelect={setSelectedId}
                    forecastDays={forecastDays}
                    onForecastDaysChange={setForecastDays}
                    hoveredId={hoveredId}
                    onHoverChange={setHoveredId}
                  />
                </div>
              ) : null}
            </div>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] px-5 py-3.5">
            <div
              role="tablist"
              aria-label="Review queue filter"
              onKeyDown={(event) =>
                handleTabListKeyDown(
                  event,
                  [{ id: "due" }, { id: "mistakes" }],
                  activeTab,
                  setSelectedTab,
                  "review-tab",
                )
              }
              className="inline-flex items-center gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-1"
            >
              <button
                id="review-tab-due"
                type="button"
                role="tab"
                tabIndex={activeTab === "due" ? 0 : -1}
                aria-selected={activeTab === "due"}
                aria-controls="review-panel-due"
                onClick={() => setSelectedTab("due")}
                className={
                  activeTab === "due"
                    ? "inline-flex min-h-11 items-center rounded-[6px] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] shadow-2xs outline-none focus-visible:shadow-[var(--focus-ring)] sm:min-h-8"
                    : "inline-flex min-h-11 items-center rounded-[6px] px-3.5 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-8"
                }
              >
                Due ({visibleDueRows.length})
              </button>
              <button
                id="review-tab-mistakes"
                type="button"
                role="tab"
                tabIndex={activeTab === "mistakes" ? 0 : -1}
                aria-selected={activeTab === "mistakes"}
                aria-controls="review-panel-mistakes"
                onClick={() => setSelectedTab("mistakes")}
                className={
                  activeTab === "mistakes"
                    ? "inline-flex min-h-11 items-center rounded-[6px] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] shadow-2xs outline-none focus-visible:shadow-[var(--focus-ring)] sm:min-h-8"
                    : "inline-flex min-h-11 items-center rounded-[6px] px-3.5 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-8"
                }
              >
                Mistakes ({slips.length})
              </button>
            </div>
          </div>

          {activeTab === "due" ? (
            <div id="review-panel-due" role="tabpanel" aria-labelledby="review-tab-due">
              {visibleDueRows.length > 0 ? (
                <ul className="divide-y divide-[var(--hairline)]">
                  {visibleDueRows.map((row) => {
                    const pct = Math.min(100, Math.max(0, Math.round(row.projectedR * 100)));
                    const barColor = row.repair
                      ? "var(--warn)"
                      : pct < 70
                        ? "var(--ochre)"
                        : "var(--accent)";
                    const highlighted = row.id === hoveredId;
                    const label = strengthLabel(pct, row.dueNow);

                    return (
                      <li
                        key={row.id}
                        onMouseEnter={() => setHoveredId(row.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        className="transition-colors"
                        style={{
                          backgroundColor: highlighted ? "var(--surface-2)" : undefined,
                        }}
                      >
                        <Link
                          href={row.href}
                          data-testid="review-due-row"
                          data-recommended-first={row.recommendedFirst ? "true" : undefined}
                          className={`group flex min-h-14 items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[var(--surface-2)]/70 sm:gap-4 sm:px-5 sm:py-3.5 ${
                            row.recommendedFirst ? "bg-[color-mix(in_srgb,var(--accent)_4%,var(--surface))]" : ""
                          }`}
                        >
                          <div className="min-w-0 flex-1 space-y-1.5">
                            {row.recommendedFirst ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  data-testid="review-recommended-first-badge"
                                  className="tabular inline-flex items-center gap-1 rounded-full border border-[color-mix(in_srgb,var(--accent)_40%,var(--hairline))] bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-text)]"
                                >
                                  <Sparkles className="h-3 w-3 shrink-0" aria-hidden />
                                  <span>
                                    Recommended first · refreshes {row.refreshesTotal} skills
                                  </span>
                                </span>
                              </div>
                            ) : null}

                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                              <span className="min-w-0 truncate text-sm font-medium text-[var(--ink)]">
                                {row.title}
                              </span>
                              {row.repair ? (
                                <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] text-[var(--warn)]">
                                  Needs practice
                                </span>
                              ) : !row.dueNow ? (
                                <span className="shrink-0 rounded-full bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] text-[var(--ochre)]">
                                  +{forecastDays}d
                                </span>
                              ) : null}
                              {row.fireCoveredCount > 0 ? (
                                <span
                                  data-testid="review-fire-badge"
                                  title="Also refreshes earlier skills automatically"
                                  className="tabular shrink-0 rounded-full border border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] text-[var(--accent-text)]"
                                >
                                  +{row.fireCoveredCount} earlier{" "}
                                  {row.fireCoveredCount === 1 ? "skill" : "skills"}
                                </span>
                              ) : null}
                            </div>

                            <div
                              data-testid="review-row-strength"
                              className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3"
                            >
                              <div
                                aria-hidden="true"
                                className="relative h-1.5 w-full max-w-[200px] overflow-hidden rounded-full bg-[var(--sunken)] sm:max-w-[160px]"
                              >
                                <div
                                  className="h-full rounded-full transition-all"
                                  style={{ width: `${pct}%`, backgroundColor: barColor }}
                                />
                              </div>
                              <span className="tabular truncate font-mono text-[11px] text-[var(--muted)]">
                                {label} · {pct}%
                                {row.dueNow ? ` · ${formatQueueMinutes(2)}` : ""}
                              </span>
                            </div>

                            <p
                              data-testid="review-due-reason"
                              className="text-xs leading-relaxed text-[var(--muted)]"
                            >
                              {row.whyDue}
                            </p>

                            {row.implicitRefreshNote ? (
                              <p
                                data-testid="review-implicit-refresh-note"
                                className="text-[11px] leading-relaxed text-[var(--accent-text)]"
                              >
                                {row.implicitRefreshNote}
                              </p>
                            ) : null}

                            {row.diagnosis ? (
                              <p className="truncate text-xs text-[var(--muted)]">
                                <MathText text={row.diagnosis} />
                              </p>
                            ) : null}
                          </div>

                          <ChevronRight
                            className="h-4 w-4 shrink-0 text-[var(--muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent-text)] sm:hidden"
                            aria-hidden
                          />
                          <span className="hidden shrink-0 text-xs font-medium text-[var(--accent-text)] transition-transform group-hover:translate-x-0.5 sm:inline">
                            Review →
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="px-6 py-9 text-center">
                  <p className="text-sm font-medium text-[var(--ink)]">Nothing due right now</p>
                  <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-[var(--muted)]">
                    Your mastered topics are holding steady. Start a new lesson or take a quick
                    mixed check.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs font-medium">
                    <Link
                      href="/today"
                      className="inline-flex min-h-11 items-center text-[var(--accent-text)] underline-offset-4 outline-none hover:underline focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
                    >
                      Go to Today →
                    </Link>
                    <Link
                      href="/session/quiz"
                      className="inline-flex min-h-11 items-center text-[var(--muted)] underline-offset-4 outline-none hover:text-[var(--ink)] hover:underline focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
                    >
                      Mixed Check
                    </Link>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div id="review-panel-mistakes" role="tabpanel" aria-labelledby="review-tab-mistakes">
              {slips.length > 0 ? (
                <ul className="divide-y divide-[var(--hairline)]">
                  {slips.map((slip) => {
                    const node = getNode(slip.nodeId);
                    const repaired = slip.repaired ?? 0;
                    const openCount = Math.max(1, slip.count - repaired);
                    const repairPct = Math.min(
                      100,
                      Math.max(0, Math.round((repaired / Math.max(1, slip.count)) * 100)),
                    );

                    const slipHasLab = hasConceptLab(slip.nodeId);
                    return (
                      <li
                        key={slipKey(slip)}
                        className="flex min-h-14 flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[var(--surface-2)]/70 sm:flex-nowrap"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-medium text-[var(--ink)]">
                              {node?.title ?? slip.nodeId}
                            </span>
                            <span className="tabular rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] text-[var(--warn)]">
                              {openCount} open
                            </span>
                          </div>

                          <p className="text-xs leading-relaxed text-[var(--muted)]">
                            <MathText text={slip.diagnosis} />
                          </p>

                          <div className="flex items-center gap-3">
                            <div
                              aria-hidden="true"
                              className="h-1.5 w-full max-w-[140px] overflow-hidden rounded-full bg-[var(--sunken)]"
                            >
                              <div
                                className="h-full rounded-full bg-[var(--ok)] transition-all"
                                style={{ width: `${repairPct}%` }}
                              />
                            </div>
                            <span className="tabular font-mono text-[11px] text-[var(--muted)]">
                              {repaired}/{slip.count} fixed
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          {slipHasLab ? (
                            <Link
                              href={`/labs?lab=${encodeURIComponent(slip.nodeId)}`}
                              data-testid="review-mistake-lab-link"
                              className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] sm:min-h-9 sm:px-2.5"
                            >
                              Visual
                            </Link>
                          ) : null}
                          <Link
                            href="/session/slips"
                            className="inline-flex min-h-11 items-center text-xs font-medium text-[var(--accent-text)] hover:underline sm:min-h-9"
                          >
                            Practice →
                          </Link>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="px-6 py-9 text-center">
                  <p className="text-sm font-medium text-[var(--ink)]">No open mistakes</p>
                  <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-[var(--muted)]">
                    Every recent mistake has been fixed. Try a quick mixed check or spot-the-mistake
                    drill anytime.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
                    <Link
                      href="/session/quiz"
                      className="inline-flex min-h-11 items-center text-xs font-medium text-[var(--accent-text)] underline-offset-4 outline-none hover:underline focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
                    >
                      Mixed Check →
                    </Link>
                    <Link
                      href="/session/clinic"
                      className="inline-flex min-h-11 items-center text-xs font-medium text-[var(--muted)] underline-offset-4 outline-none hover:text-[var(--ink)] hover:underline focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
                    >
                      Spot the Mistake →
                    </Link>
                  </div>
                </div>
              )}

              {resolvedSlips.length > 0 ? (
                <div className="border-t border-[var(--hairline)] bg-[var(--surface-2)]/50 px-5 py-2.5 text-xs text-[var(--muted)]">
                  <span className="mr-1.5 text-[var(--ok)]" aria-hidden="true">
                    ✓
                  </span>
                  {resolvedSlips.length}{" "}
                  {resolvedSlips.length === 1 ? "mistake" : "mistakes"} already fixed
                </div>
              ) : null}
            </div>
          )}
        </section>
      ) : null}

      {hasExtraSuggestions ? (
        <section
          aria-label="Extra practice"
          data-testid="review-depth-suggestions"
          className="atelier-ledger min-w-0 px-5 py-4 sm:px-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="os-kicker text-[var(--muted)]">Extra Practice</h2>
            {completedHeaderBadges.length > 0 ? (
              <div className="tabular flex flex-wrap items-center gap-y-1 font-mono text-[10px] tracking-[0.06em] text-[var(--muted)]">
                {completedHeaderBadges.map((badge, idx) => (
                  <span key={badge.key} className="inline-flex items-center">
                    {idx > 0 ? (
                      <span aria-hidden className="px-1.5">
                        ·
                      </span>
                    ) : null}
                    {badge.href ? (
                      <Link
                        href={badge.href}
                        className="inline-flex min-h-11 items-center underline-offset-4 hover:text-[var(--ink)] hover:underline sm:min-h-8"
                      >
                        {badge.label}
                      </Link>
                    ) : (
                      <span>{badge.label}</span>
                    )}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
          <ul className="mt-2 divide-y divide-[var(--hairline)]">
            {eligibleTransfer ? (
              <li>
                <Link
                  href={eligibleTransfer.href}
                  data-testid="review-transfer-suggestion"
                  className="group flex min-h-11 items-center justify-between gap-3 py-2 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] tracking-[0.04em] text-[var(--accent-text)]">
                      Extra Challenge
                    </span>
                    <span className="min-w-0 truncate text-[var(--ink)]">
                      {eligibleTransfer.completed ? "✓ " : ""}
                      {eligibleTransfer.shortTitle}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-medium text-[var(--muted)] transition-colors group-hover:text-[var(--accent-text)]">
                    {eligibleTransfer.completed ? "Practice Again →" : "Start →"}
                  </span>
                </Link>
              </li>
            ) : null}
            {multistepSummary.recommendedMultistep ? (
              <li>
                <Link
                  href={multistepSummary.recommendedMultistep.href}
                  data-testid="review-multistep-suggestion"
                  className="group flex min-h-11 items-center justify-between gap-3 py-2 text-sm outline-none focus-visible:shadow-[var(--focus-ring)]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] tracking-[0.04em] text-[var(--accent-text)]">
                      Multi-Step
                    </span>
                    <span className="min-w-0 truncate text-[var(--ink)]">
                      {multistepSummary.recommendedMultistep.completed ? "✓ " : ""}
                      {multistepSummary.recommendedMultistep.title}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-medium text-[var(--muted)] transition-colors group-hover:text-[var(--accent-text)]">
                    {multistepSummary.recommendedMultistep.completed ? "Practice Again →" : "Start →"}
                  </span>
                </Link>
              </li>
            ) : null}
            {clinicSummary.recommendedClinic ? (
              <li>
                <Link
                  href={clinicSummary.recommendedClinic.href}
                  data-testid="review-clinic-suggestion"
                  className="group flex min-h-11 items-center justify-between gap-3 py-2 text-sm outline-none focus-visible:shadow-[var(--focus-ring)]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] tracking-[0.04em] text-[var(--accent-text)]">
                      Spot the Mistake
                    </span>
                    <span className="min-w-0 truncate text-[var(--ink)]">
                      {clinicSummary.recommendedClinic.completed ? "✓ " : ""}
                      {clinicSummary.recommendedClinic.title}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-medium text-[var(--muted)] transition-colors group-hover:text-[var(--accent-text)]">
                    {clinicSummary.recommendedClinic.completed ? "Practice Again →" : "Start →"}
                  </span>
                </Link>
              </li>
            ) : null}
            {eligibleBridge ? (
              <li>
                <Link
                  href={eligibleBridge.href}
                  data-testid="review-bridge-suggestion"
                  className="group flex min-h-11 items-center justify-between gap-3 py-2 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] tracking-[0.04em] text-[var(--accent-text)]">
                      Calculus Preview
                    </span>
                    <span className="min-w-0 truncate text-[var(--ink)]">
                      {eligibleBridge.completed ? "✓ " : ""}
                      {eligibleBridge.title}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-medium text-[var(--muted)] transition-colors group-hover:text-[var(--accent-text)]">
                    {eligibleBridge.completed ? "Practice Again →" : "Start →"}
                  </span>
                </Link>
              </li>
            ) : null}
          </ul>
        </section>
      ) : null}

      {summary.upcomingReviews.length > 0 ? (
        <section
          aria-label="Coming up"
          className="atelier-shelf min-w-0 px-5 py-4 sm:px-6"
        >
          <h2 className="os-kicker text-[var(--muted)]">Coming up</h2>
          <ul className="mt-2 divide-y divide-[var(--hairline)]">
            {summary.upcomingReviews.map((item) => (
              <li key={item.nodeId}>
                <Link
                  href={item.href}
                  className="group flex min-h-11 items-center justify-between gap-3 py-2 text-sm"
                >
                  <span className="min-w-0 truncate text-[var(--ink)]">{item.title}</span>
                  <span className="shrink-0 text-xs font-medium text-[var(--muted)] transition-colors group-hover:text-[var(--accent-text)]">
                    Practice early →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
