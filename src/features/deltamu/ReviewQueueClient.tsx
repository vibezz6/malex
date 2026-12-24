"use client";

import { useState } from "react";
import Link from "next/link";
import { MathText } from "@/features/stem/desk/StemMath";
import { FireHorizon, projectRetention, type RetentionPoint } from "./FireHorizon";
import { getNode, KNOWLEDGE_GRAPH } from "./graph";
import { hasConceptLab } from "./conceptLabMath";
import { computeFireLeverage, retrievability } from "./mastery";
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

export function ReviewQueueClient() {
  const { state, ready } = useDeltaMuState();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [forecastDays, setForecastDays] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedTab, setSelectedTab] = useState<QueueTab | null>(null);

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

  const dueIds = new Set(due.map((item) => item.node.id));
  const repairIds = new Set(due.filter((item) => item.needsRepair).map((item) => item.node.id));

  const points: RetentionPoint[] = [];
  let stabilitySum = 0;
  for (const node of KNOWLEDGE_GRAPH) {
    const record = state.mastery[node.id];
    if (!record || record.status !== "mastered") continue;
    const elapsedDays = record.lastReviewedAt
      ? Math.max(0, (now - record.lastReviewedAt) / DAY_MS)
      : 0;
    const kind = repairIds.has(node.id) ? "repair" : dueIds.has(node.id) ? "due" : "held";
    stabilitySum += record.stabilityDays;
    points.push({
      id: node.id,
      title: node.title,
      label: node.shortTitle,
      elapsedDays,
      retrievability: retrievability(record, now),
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
    diagnosis?: string;
    href: string;
  }

  const fireCoveredUnion = new Set<string>();
  const dueNowRows: DueRow[] = due.map((item) => {
    const point = pointById.get(item.node.id);
    const projectedR = point ? projectRetention(point, forecastDays) : item.retrievability;
    const slip = item.needsRepair
      ? slips.find((entry) => entry.nodeId === item.node.id)
      : undefined;
    const leverage = computeFireLeverage(state, item.node.id, now);
    for (const anc of leverage.dueAncestorsCovered) fireCoveredUnion.add(anc);
    return {
      id: item.node.id,
      title: item.node.title,
      projectedR,
      dueNow: true,
      repair: item.needsRepair,
      fireCoveredCount: leverage.dueAncestorsCovered.length,
      diagnosis: slip?.diagnosis,
      href: `/session/${item.node.id}?mode=review`,
    };
  });

  const forecastRows: DueRow[] =
    forecastDays > 0
      ? points
          .filter((point) => point.kind === "held" && projectRetention(point, forecastDays) < 0.7)
          .sort((a, b) => projectRetention(a, forecastDays) - projectRetention(b, forecastDays))
          .map((point) => ({
            id: point.id,
            title: point.title,
            projectedR: projectRetention(point, forecastDays),
            dueNow: false,
            repair: false,
            fireCoveredCount: 0,
            href: `/session/${point.id}?mode=review`,
          }))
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
          : { href: "/session/quiz", label: "Start Mixed Check →" };

  const reviewMinutes = compressedPlan ? compressedPlan.estMinutes : Math.max(3, summary.sittingMinutes || due.length * 3);
  const slipMinutes = Math.max(3, slips.length * 3);

  const summaryHeading =
    due.length > 0
      ? `${due.length} quick ${due.length === 1 ? "review" : "reviews"} ready`
      : "All caught up";

  const fireSubtitleNote =
    fireCoveredUnion.size > 0
      ? ` · FIRe refreshes ${fireCoveredUnion.size} due ${fireCoveredUnion.size === 1 ? "prereq" : "prereqs"} automatically`
      : "";
  const summarySubtitle =
    due.length > 0
      ? compressedPlan && compressedPlan.compressedCount > 0
        ? `${formatQueueMinutes(reviewMinutes)} · ${compressedPlan.nodeIds.length} high-leverage ${compressedPlan.nodeIds.length === 1 ? "review refreshes" : "reviews refresh"} ${compressedPlan.totalSkillsRefreshed} due topics${fireSubtitleNote}`
        : `${formatQueueMinutes(reviewMinutes)} · Keep your mastered topics sharp${fireSubtitleNote}`
      : slips.length > 0
        ? `${formatQueueMinutes(slipMinutes)} · ${slips.length} open ${slips.length === 1 ? "mistake" : "mistakes"} ready to repair`
        : "No mastered topics are due right now · Take a quick mixed check anytime";

  return (
    <div className="mx-auto w-full max-w-3xl min-w-0 space-y-5 pb-12">
      <section
        aria-labelledby="deltamu-review-heading"
        className="flex min-w-0 flex-col gap-5 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:flex-row sm:items-center sm:justify-between sm:p-7"
      >
        <div className="min-w-0">
          <h1
            id="deltamu-review-heading"
            className="atelier-serif text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl"
          >
            {summaryHeading}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{summarySubtitle}</p>
        </div>

        <Link
          href={primaryCta.href}
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-[var(--radius)] bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          {primaryCta.label}
        </Link>
      </section>

      <section
        aria-label="Memory retention curve"
        className="min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)] sm:p-6"
      >
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="atelier-serif text-lg font-normal text-[var(--ink)]">Memory curve</h2>
          <p className="text-xs italic text-[var(--muted)]">
            <MathText text="$R(t) = e^{-t/S}$" />
          </p>
        </div>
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
      </section>

      <section
        aria-label="Review queue"
        className="min-w-0 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] shadow-[var(--sheet-shadow)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] px-5 py-3.5">
          <div
            role="tablist"
            aria-label="Review queue filter"
            className="inline-flex items-center gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-1"
          >
            <button
              id="review-tab-due"
              type="button"
              role="tab"
              aria-selected={activeTab === "due"}
              aria-controls="review-panel-due"
              onClick={() => setSelectedTab("due")}
              className={
                activeTab === "due"
                  ? "inline-flex min-h-11 items-center rounded-[6px] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] shadow-2xs outline-none sm:min-h-8"
                  : "inline-flex min-h-11 items-center rounded-[6px] px-3.5 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:text-[var(--ink)] sm:min-h-8"
              }
            >
              Due ({visibleDueRows.length})
            </button>
            <button
              id="review-tab-mistakes"
              type="button"
              role="tab"
              aria-selected={activeTab === "mistakes"}
              aria-controls="review-panel-mistakes"
              onClick={() => setSelectedTab("mistakes")}
              className={
                activeTab === "mistakes"
                  ? "inline-flex min-h-11 items-center rounded-[6px] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] shadow-2xs outline-none sm:min-h-8"
                  : "inline-flex min-h-11 items-center rounded-[6px] px-3.5 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:text-[var(--ink)] sm:min-h-8"
              }
            >
              Mistakes ({slips.length})
            </button>
          </div>

          <Link
            href="/today"
            className="inline-flex min-h-11 items-center text-xs font-medium text-[var(--muted)] underline-offset-4 outline-none transition-colors hover:text-[var(--ink)] hover:underline focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
          >
            Back to Today
          </Link>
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
                        className="group flex min-h-14 items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-[var(--surface-2)]/70"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-medium text-[var(--ink)]">
                              {row.title}
                            </span>
                            {row.repair ? (
                              <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] text-[var(--warn)]">
                                Needs repair
                              </span>
                            ) : !row.dueNow ? (
                              <span className="rounded-full bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] text-[var(--ochre)]">
                                +{forecastDays}d
                              </span>
                            ) : null}
                            {row.fireCoveredCount > 0 ? (
                              <span
                                data-testid="review-fire-badge"
                                title="Implicitly refreshes decaying prerequisites via FIRe"
                                className="tabular rounded-full border border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] text-[var(--accent-text)]"
                              >
                                FIRe +{row.fireCoveredCount}
                              </span>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-3">
                            <div
                              aria-hidden="true"
                              className="relative h-1.5 w-full max-w-[180px] overflow-hidden rounded-full bg-[var(--sunken)]"
                            >
                              <div
                                className="h-full rounded-full transition-all"
                                style={{ width: `${pct}%`, backgroundColor: barColor }}
                              />
                            </div>
                            <span className="tabular font-mono text-[11px] text-[var(--muted)]">
                              {pct}% held
                              {row.dueNow ? ` · ${formatQueueMinutes(3)}` : ""}
                            </span>
                          </div>

                          {row.diagnosis ? (
                            <p className="truncate text-xs text-[var(--muted)]">
                              <MathText text={row.diagnosis} />
                            </p>
                          ) : null}
                        </div>

                        <span className="shrink-0 text-xs font-medium text-[var(--accent-text)] transition-transform group-hover:translate-x-0.5">
                          Review →
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="px-6 py-10 text-center">
                <p className="text-sm font-medium text-[var(--ink)]">Nothing due right now</p>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-[var(--muted)]">
                  Your mastered topics are holding steady. Continue a new lesson or run a quick
                  mixed check.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs font-medium">
                  <Link
                    href="/today"
                    className="inline-flex min-h-11 sm:min-h-9 items-center text-[var(--accent-text)] underline-offset-4 outline-none hover:underline focus-visible:shadow-[var(--focus-ring)]"
                  >
                    Go to Today →
                  </Link>
                  <Link
                    href="/session/quiz"
                    className="inline-flex min-h-11 sm:min-h-9 items-center text-[var(--muted)] underline-offset-4 outline-none hover:text-[var(--ink)] hover:underline focus-visible:shadow-[var(--focus-ring)]"
                  >
                    Mixed Check
                  </Link>
                  {transferSummary.recommendedTransfer ? (
                    <Link
                      href={transferSummary.recommendedTransfer.href}
                      className="inline-flex min-h-11 sm:min-h-9 items-center text-[var(--muted)] underline-offset-4 outline-none hover:text-[var(--ink)] hover:underline focus-visible:shadow-[var(--focus-ring)]"
                    >
                      Transfer: {transferSummary.recommendedTransfer.shortTitle}
                    </Link>
                  ) : null}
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
                            {repaired}/{slip.count} verified
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        {slipHasLab ? (
                          <Link
                            href={`/labs?lab=${encodeURIComponent(slip.nodeId)}`}
                            data-testid="review-mistake-lab-link"
                            className="inline-flex min-h-11 sm:min-h-9 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 sm:px-2.5 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
                          >
                            Lab
                          </Link>
                        ) : null}
                        <Link
                          href="/session/slips"
                          className="inline-flex min-h-11 sm:min-h-9 items-center text-xs font-medium text-[var(--accent-text)] hover:underline"
                        >
                          Practice →
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="px-6 py-10 text-center">
                <p className="text-sm font-medium text-[var(--ink)]">No open mistakes</p>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-[var(--muted)]">
                  Every recurring slip has been verified unassisted. A quick mixed check keeps
                  accuracy sharp.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
                  <Link
                    href="/session/quiz"
                    className="inline-flex min-h-9 items-center text-xs font-medium text-[var(--accent-text)] underline-offset-4 outline-none hover:underline focus-visible:shadow-[var(--focus-ring)]"
                  >
                    Mixed Check →
                  </Link>
                  <Link
                    href="/session/clinic"
                    className="inline-flex min-h-9 items-center text-xs font-medium text-[var(--muted)] underline-offset-4 outline-none hover:text-[var(--ink)] hover:underline focus-visible:shadow-[var(--focus-ring)]"
                  >
                    Algebraic Flaw Clinics →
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
                {resolvedSlips.length === 1 ? "mistake" : "mistakes"} already repaired
              </div>
            ) : null}
          </div>
        )}
      </section>

      {transferSummary.recommendedTransfer || multistepSummary.recommendedMultistep || clinicSummary.recommendedClinic || transferSummary.recommendedBridge ? (
        <section
          aria-label="Deepen mastery"
          data-testid="review-depth-suggestions"
          className="min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] px-5 py-4 shadow-[var(--sheet-shadow)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="os-kicker text-[var(--muted)]">Deepen mastery</h2>
            <div className="tabular flex flex-wrap items-center gap-y-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
              <span>
                {transferSummary.completedTransferHubs}/{transferSummary.totalTransferHubs} Transfers
              </span>
              <span aria-hidden>{" · "}</span>
              <span>
                {transferSummary.completedBridges}/{transferSummary.totalBridges} Bridges
              </span>
              {multistepSummary.unlockedMultisteps > 0 || multistepSummary.completedMultisteps > 0 ? (
                <>
                  <span aria-hidden>{" · "}</span>
                  <Link
                    href="/map?view=tree&filter=has-multistep"
                    className="underline-offset-4 hover:text-[var(--ink)] hover:underline"
                  >
                    {multistepSummary.completedMultisteps}/{multistepSummary.totalMultisteps} Multistep
                  </Link>
                </>
              ) : null}
              {clinicSummary.unlockedClinics > 0 || clinicSummary.completedClinics > 0 ? (
                <>
                  <span aria-hidden>{" · "}</span>
                  <Link
                    href="/session/clinic"
                    className="underline-offset-4 hover:text-[var(--ink)] hover:underline"
                  >
                    {clinicSummary.completedClinics}/{clinicSummary.totalClinics} Clinics
                  </Link>
                </>
              ) : null}
            </div>
          </div>
          <ul className="mt-2 divide-y divide-[var(--hairline)]">
            {transferSummary.recommendedTransfer ? (
              <li>
                <Link
                  href={transferSummary.recommendedTransfer.href}
                  data-testid="review-transfer-suggestion"
                  className="group flex min-h-11 items-center justify-between gap-3 py-2 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent-text)]">
                      Transfer
                    </span>
                    <span className="min-w-0 truncate text-[var(--ink)]">
                      {transferSummary.recommendedTransfer.completed ? "✓ " : ""}
                      {transferSummary.recommendedTransfer.shortTitle}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-medium text-[var(--muted)] transition-colors group-hover:text-[var(--accent-text)]">
                    {transferSummary.recommendedTransfer.completed ? "Revisit →" : "Drill →"}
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
                    <span className="shrink-0 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent-text)]">
                      Multistep
                    </span>
                    <span className="min-w-0 truncate text-[var(--ink)]">
                      {multistepSummary.recommendedMultistep.completed ? "✓ " : ""}
                      {multistepSummary.recommendedMultistep.title}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-medium text-[var(--muted)] transition-colors group-hover:text-[var(--accent-text)]">
                    {multistepSummary.recommendedMultistep.completed ? "Revisit →" : "Synthesize →"}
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
                    <span className="shrink-0 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent-text)]">
                      Flaw Clinic
                    </span>
                    <span className="min-w-0 truncate text-[var(--ink)]">
                      {clinicSummary.recommendedClinic.completed ? "✓ " : ""}
                      {clinicSummary.recommendedClinic.title}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-medium text-[var(--muted)] transition-colors group-hover:text-[var(--accent-text)]">
                    {clinicSummary.recommendedClinic.completed ? "Revisit →" : "Inspect →"}
                  </span>
                </Link>
              </li>
            ) : null}
            {transferSummary.recommendedBridge ? (
              <li>
                <Link
                  href={transferSummary.recommendedBridge.href}
                  data-testid="review-bridge-suggestion"
                  className="group flex min-h-11 items-center justify-between gap-3 py-2 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent-text)]">
                      Calc I Bridge
                    </span>
                    <span className="min-w-0 truncate text-[var(--ink)]">
                      {transferSummary.recommendedBridge.completed ? "✓ " : ""}
                      {transferSummary.recommendedBridge.title}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-medium text-[var(--muted)] transition-colors group-hover:text-[var(--accent-text)]">
                    {transferSummary.recommendedBridge.completed ? "Revisit →" : "Try →"}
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
          className="min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] px-5 py-4"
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
