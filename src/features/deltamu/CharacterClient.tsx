"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getNodeStatus } from "./graph";
import { getTotalLabMissionProgress } from "./labMissionRegistry";
import { computeMasterySpine, type SpineTier } from "./masterySpine";
import { computePrerequisiteMasteryHealth } from "./misconceptionSummary";
import {
  computeOperativeProfile,
  getNextProgressRecommendation,
} from "./operative";
import { buildReviewForecastSummary } from "./reviewTransparency";
import { ScoreboardCard } from "./ScoreboardCard";
import { computeCourseProgressAndEta } from "./taskFeed";
import { computeClinicSummary } from "./clinicRegistry";
import { computeMultistepSummary } from "./multistepRegistry";
import { computeTransferBridgeSummary } from "./transferRegistry";
import { useOptionalDeltaMuContext } from "./DeltaMuContext";
import { useDeltaMuState } from "./useDeltaMuState";

const ROMAN_TO_NUM: Record<string, string> = {
  I: "1",
  II: "2",
  III: "3",
  IV: "4",
  V: "5",
  VI: "6",
  VII: "7",
  VIII: "8",
  IX: "9",
  X: "10",
};

function toPlainUnitTitle(label: string): string {
  return label.replace(
    /\bUnit\s+(IX|IV|VIII|VII|VI|V|III|II|I|X)\b/g,
    (_, roman: string) => `Unit ${ROMAN_TO_NUM[roman] ?? roman}`,
  );
}

export function CharacterClient() {
  const context = useOptionalDeltaMuContext();
  const local = useDeltaMuState();
  const source = context ?? local;
  const { state, ready, syncMode } = source;
  const now = ready ? Date.now() : 0;
  const [telemetry, setTelemetry] = useState<"cloud" | "local">("local");
  const [focusedSpineTier, setFocusedSpineTier] = useState<SpineTier | null>(null);
  const [spineActiveOnly, setSpineActiveOnly] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/telemetry")
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { source?: string; authenticated?: boolean } | null) => {
        if (cancelled || !body) return;
        setTelemetry(body.source === "supabase" && body.authenticated ? "cloud" : "local");
      })
      .catch(() => {
        if (!cancelled) setTelemetry("local");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) {
    return <div className="min-h-[50vh]" aria-busy="true" />;
  }

  const profile = computeOperativeProfile(state, now);
  const eta = computeCourseProgressAndEta(state, now);
  const reviewForecast = buildReviewForecastSummary(state, now);
  const nextStep = getNextProgressRecommendation(state, now);
  const labChecks = getTotalLabMissionProgress(state);
  const labChecksPct =
    labChecks.total > 0 ? Math.round((labChecks.completed / labChecks.total) * 100) : 0;
  const prereqHealth = computePrerequisiteMasteryHealth(state, now);
  const masterySpine = computeMasterySpine(state);
  const transferSummary = computeTransferBridgeSummary(state);
  const transferPct =
    transferSummary.totalTransferHubs > 0
      ? Math.round((transferSummary.completedTransferHubs / transferSummary.totalTransferHubs) * 100)
      : 0;
  const bridgePct =
    transferSummary.totalBridges > 0
      ? Math.round((transferSummary.completedBridges / transferSummary.totalBridges) * 100)
      : 0;
  const multistepSummary = computeMultistepSummary(state);
  const multistepPct =
    multistepSummary.totalMultisteps > 0
      ? Math.round((multistepSummary.completedMultisteps / multistepSummary.totalMultisteps) * 100)
      : 0;
  const clinicSummary = computeClinicSummary(state);
  const clinicPct =
    clinicSummary.totalClinics > 0
      ? Math.round((clinicSummary.completedClinics / clinicSummary.totalClinics) * 100)
      : 0;

  const activeSpineTierId: SpineTier =
    focusedSpineTier ?? masterySpine.activeTier?.tier ?? 1;
  const focusedSpineRow =
    masterySpine.tiers.find((row) => row.tier === activeSpineTierId) ?? masterySpine.tiers[0]!;
  const focusedTierDepth = transferSummary.byTier[focusedSpineRow.tier] ?? {
    transferCount: 0,
    completedTransferCount: 0,
    bridgeCount: 0,
    completedBridgeCount: 0,
  };
  const focusedTierMultistep = multistepSummary.byTier[focusedSpineRow.tier] ?? {
    total: 0,
    unlocked: 0,
    completed: 0,
  };
  const focusedNextUnlocked =
    focusedSpineRow.nextNodeId !== null &&
    getNodeStatus(focusedSpineRow.nextNodeId, state.mastery) !== "locked";

  const displayedSpineTiers = spineActiveOnly
    ? masterySpine.tiers.filter((row) => row.state !== "locked" || row.tier === activeSpineTierId)
    : masterySpine.tiers;

  const activeDays14d = profile.orbitPulse14d.filter((d) => d.intensity > 0).length;
  const totalXp14d = profile.orbitPulse14d.reduce((sum, d) => sum + d.xp, 0);
  const hideFarFutureEta = eta.estimatedDaysRemaining > 210 && eta.masteredTopics < 5;
  const showEta = (eta.masteredTopics > 0 || !eta.usingGoalPace) && !hideFarFutureEta;
  const plainCurrentUnit = toPlainUnitTitle(eta.currentUnitTitle);
  const plainNextUnit = toPlainUnitTitle(nextStep.unitLabel);

  const hasUpperUnits = masterySpine.tiers.some((row) => row.tier >= 7 && row.mastered > 0);
  const showCalcPreviews =
    transferSummary.completedBridges > 0 ||
    hasUpperUnits;

  const hasAnyExtraProgress =
    transferSummary.completedTransferHubs > 0 ||
    multistepSummary.completedMultisteps > 0 ||
    clinicSummary.completedClinics > 0 ||
    transferSummary.completedBridges > 0 ||
    labChecks.completed > 0;
  const showExtraDirectly = hasAnyExtraProgress || profile.masteredCount >= 5;

  const prereqToneClass =
    prereqHealth.status === "strong"
      ? "text-[var(--ok)]"
      : prereqHealth.status === "needs-refresh"
        ? "text-[var(--warn)]"
        : prereqHealth.status === "steady"
          ? "text-[var(--accent-text)]"
          : "text-[var(--muted)]";
  const prereqBarClass =
    prereqHealth.status === "strong"
      ? "bg-[var(--ok)]"
      : prereqHealth.status === "needs-refresh"
        ? "bg-[var(--warn)]"
        : "bg-[var(--progress-fill)]";

  const extraPracticeContent = (
    <div className="grid min-w-0 items-stretch gap-4 sm:grid-cols-2">
      <section
        aria-label="Extra practice"
        data-testid="character-transfer-bridges"
        className="atelier-ledger flex min-w-0 flex-col justify-between gap-3.5 p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="os-kicker text-[var(--muted)]">Extra Practice</h2>
        </div>

        <dl className="space-y-2.5 text-xs">
          <div data-testid="character-transfer-hubs">
            <div className="flex items-baseline justify-between gap-2">
              <dt className="font-medium text-[var(--ink)]">Extra Challenges</dt>
              <dd className="tabular font-mono text-[11px] text-[var(--muted)]">
                {transferSummary.completedTransferHubs} / {transferSummary.totalTransferHubs} Cleared
              </dd>
            </div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--sunken)]">
              <div
                className="h-full rounded-full bg-[var(--progress-fill)] transition-all duration-300"
                style={{ width: `${transferPct}%` }}
              />
            </div>
          </div>

          <div data-testid="character-multistep-synthesis">
            <div className="flex items-baseline justify-between gap-2">
              <dt className="font-medium text-[var(--ink)]">Multi-Step Problems</dt>
              <dd className="tabular font-mono text-[11px] text-[var(--muted)]">
                {multistepSummary.completedMultisteps} / {multistepSummary.totalMultisteps} Cleared
              </dd>
            </div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--sunken)]">
              <div
                className="h-full rounded-full bg-[var(--progress-fill)] transition-all duration-300"
                style={{ width: `${multistepPct}%` }}
              />
            </div>
          </div>

          <div data-testid="character-flaw-clinics">
            <div className="flex items-baseline justify-between gap-2">
              <dt className="font-medium text-[var(--ink)]">Spot the Mistake</dt>
              <dd className="tabular font-mono text-[11px] text-[var(--muted)]">
                {clinicSummary.completedClinics} / {clinicSummary.totalClinics} Cleared
              </dd>
            </div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--sunken)]">
              <div
                className="h-full rounded-full bg-[var(--progress-fill)] transition-all duration-300"
                style={{ width: `${clinicPct}%` }}
              />
            </div>
          </div>

          {showCalcPreviews ? (
            <div data-testid="character-calc-bridges">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="font-medium text-[var(--ink)]">Calculus Previews</dt>
                <dd className="tabular font-mono text-[11px] text-[var(--muted)]">
                  {transferSummary.completedBridges} / {transferSummary.totalBridges} Cleared
                </dd>
              </div>
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--sunken)]">
                <div
                  className="h-full rounded-full bg-[var(--progress-fill)] transition-all duration-300"
                  style={{ width: `${bridgePct}%` }}
                />
              </div>
            </div>
          ) : null}

          <div data-testid="character-lab-missions">
            <div className="flex items-baseline justify-between gap-2">
              <dt className="font-medium text-[var(--ink)]">Interactive Visuals</dt>
              <dd className="tabular font-mono text-[11px] text-[var(--muted)]">
                {labChecks.completed} / {labChecks.total} Done
              </dd>
            </div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--sunken)]">
              <div
                className="h-full rounded-full bg-[var(--progress-fill)] transition-all duration-300"
                style={{ width: `${labChecksPct}%` }}
              />
            </div>
          </div>
        </dl>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/map?view=tree&filter=has-transfer"
              className="inline-flex min-h-11 items-center text-[var(--muted)] underline-offset-4 outline-none hover:text-[var(--ink)] hover:underline focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
            >
              Extra Challenges
            </Link>
            <Link
              href="/map?view=tree&filter=has-multistep"
              data-testid="character-browse-multistep-link"
              className="inline-flex min-h-11 items-center text-[var(--muted)] underline-offset-4 outline-none hover:text-[var(--ink)] hover:underline focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
            >
              Multi-Step
            </Link>
            <Link
              href="/session/clinic"
              data-testid="character-browse-clinics-link"
              className="inline-flex min-h-11 items-center text-[var(--muted)] underline-offset-4 outline-none hover:text-[var(--ink)] hover:underline focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
            >
              Spot the Mistake
            </Link>
          </div>
          <Link
            href="/labs"
            className="inline-flex min-h-11 items-center font-medium text-[var(--accent-text)] underline-offset-4 outline-none hover:underline focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
          >
            Visuals →
          </Link>
        </div>
      </section>

      <section
        aria-label="Foundation health"
        data-testid="character-prereq-health"
        className="atelier-shelf flex min-w-0 flex-col justify-between gap-4 p-5"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="os-kicker text-[var(--muted)]">Foundation Health</h2>
          <span
            className={`font-mono text-[10px] font-medium uppercase tracking-[0.12em] ${prereqToneClass}`}
          >
            {prereqHealth.statusLabel}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <p className="atelier-serif tabular text-2xl font-normal tracking-tight text-[var(--ink)]">
            {prereqHealth.status === "starting" ? (
              <>
                0 / {prereqHealth.totalPrereqs}
                <span className="ml-1.5 font-mono text-xs text-[var(--muted)]">Foundations</span>
              </>
            ) : (
              <>
                {prereqHealth.healthPct}%
                <span className="ml-1.5 font-mono text-xs text-[var(--muted)]">Solid</span>
              </>
            )}
          </p>
          {prereqHealth.status !== "starting" ? (
            <span className="tabular font-mono text-[11px] text-[var(--muted)]">
              {prereqHealth.strongCount}/{prereqHealth.totalPrereqs} strong
            </span>
          ) : null}
        </div>
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--sunken)]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={prereqHealth.healthPct}
          aria-label="Foundation health"
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${prereqBarClass}`}
            style={{ width: `${prereqHealth.healthPct}%` }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
          <span className="tabular text-[var(--muted)]">
            {prereqHealth.status === "starting"
              ? "Master Unit 1 foundations to build your base"
              : `${prereqHealth.decayingCount} due for review · ${prereqHealth.gapCount} gap${prereqHealth.gapCount === 1 ? "" : "s"}`}
          </span>
          {prereqHealth.weakestPrereq &&
          getNodeStatus(prereqHealth.weakestPrereq.nodeId, state.mastery) !== "locked" ? (
            <Link
              href={prereqHealth.weakestPrereq.href}
              className="inline-flex min-h-11 items-center font-medium text-[var(--accent-text)] underline-offset-4 outline-none hover:underline focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
            >
              Review {prereqHealth.weakestPrereq.title} →
            </Link>
          ) : (
            <Link
              href="/map?view=tree"
              className="inline-flex min-h-11 items-center font-medium text-[var(--accent-text)] underline-offset-4 outline-none hover:underline focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
            >
              View Map →
            </Link>
          )}
        </div>
      </section>
    </div>
  );

  return (
    <div className="mx-auto w-full min-w-0 max-w-4xl space-y-5 pb-20 sm:pb-10">
      {/* Editorial Masthead directly on stationery canvas */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--hairline)] pb-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="os-kicker text-[var(--muted)]">Units 1–9 · Calculus Track</p>
            <span className="text-[var(--hairline)]" aria-hidden>
              ·
            </span>
            <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--ok)]" aria-hidden />
              {telemetry === "cloud" ? "Cloud synced" : "Local device"}
            </p>
          </div>
          <h1 className="atelier-serif mt-1 text-3xl font-normal tracking-tight text-[var(--ink)] sm:text-[2.25rem]">
            Progress
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Current unit: <span className="font-medium text-[var(--ink)]">{plainCurrentUnit}</span>
          </p>
        </div>

        <Link
          href="/diagnostic"
          className="atelier-press inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] shadow-[var(--sheet-shadow)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] sm:min-h-9"
        >
          Placement Check
        </Link>
      </header>

      {/* Block 1: Unified Mastery Folio Sheet (replaces 4-box analytics grid) */}
      <section
        aria-label="Mastery overview"
        data-testid="character-folio-ledger"
        className="atelier-hero-sheet overflow-hidden border-t-2 border-t-[color-mix(in_srgb,var(--accent)_58%,var(--hairline))] p-5 sm:p-7"
      >
        <dl
          className={`grid grid-cols-2 gap-y-4 sm:gap-y-0 sm:divide-x sm:divide-[var(--hairline)] ${showEta ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}
        >
          <div className="min-w-0 pr-3 sm:pl-0 sm:pr-5">
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
              Topics Mastered
            </dt>
            <dd className="atelier-serif tabular mt-1 whitespace-nowrap text-[1.2rem] leading-tight font-normal text-[var(--ink)] sm:text-[1.65rem]">
              {eta.masteredTopics} / {eta.totalTopics}
            </dd>
            <p className="tabular mt-0.5 font-mono text-[10px] text-[var(--muted)]">
              {eta.pct}% · Calculus Track
            </p>
          </div>

          <div className="min-w-0 border-l border-[var(--hairline)] pl-3.5 sm:px-5">
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
              Daily Pace
            </dt>
            <dd className="atelier-serif tabular mt-1 whitespace-nowrap text-[1.2rem] leading-tight font-normal text-[var(--ink)] sm:text-[1.65rem]">
              {eta.paceXpPerDay} XP/day
            </dd>
            <p className="tabular mt-0.5 font-mono text-[10px] text-[var(--muted)]">
              {eta.usingGoalPace ? "Daily goal" : "14-day average"}
            </p>
          </div>

          <div
            className={`min-w-0 pt-3 border-t border-[var(--hairline)] sm:border-t-0 sm:pt-0 sm:px-5 ${showEta ? "pr-3" : "col-span-2 sm:col-span-1 sm:pr-0"}`}
          >
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
              Active Streak
            </dt>
            <dd className="atelier-serif tabular mt-1 whitespace-nowrap text-[1.2rem] leading-tight font-normal text-[var(--ink)] sm:text-[1.65rem]">
              {profile.streakDays} {profile.streakDays === 1 ? "day" : "days"}
            </dd>
            <p className="tabular mt-0.5 font-mono text-[10px] text-[var(--muted)]">
              {profile.dueReviewCount > 0
                ? `${profile.dueReviewCount} ${profile.dueReviewCount === 1 ? "review" : "reviews"} due`
                : profile.streakDays > 0
                  ? "Active today"
                  : "Start a daily rhythm"}
            </p>
          </div>

          {showEta ? (
            <div
              data-testid="progress-calculus-eta"
              className="min-w-0 border-l border-t border-[var(--hairline)] pl-3.5 pt-3 sm:border-t-0 sm:pl-5 sm:pt-0"
            >
              <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                Est. Completion
              </dt>
              <dd className="atelier-serif tabular mt-1 whitespace-nowrap text-[1.2rem] leading-tight font-normal text-[var(--ink)] sm:text-[1.65rem]">
                {eta.estimatedCompletionLabel}
              </dd>
              <p className="tabular mt-0.5 font-mono text-[10px] text-[var(--muted)]">
                {eta.remainingTopics === 0
                  ? "Course complete"
                  : `${eta.remainingTopics} topics left`}
              </p>
            </div>
          ) : null}
        </dl>

        <div
          className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--sunken)]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={eta.pct}
          aria-label="Course mastery progress"
        >
          <div
            className="malex-progress-glide h-full rounded-full bg-[var(--progress-fill)]"
            style={{ width: `${eta.pct}%` }}
          />
        </div>

        {/* Compact 14-Day Study Activity */}
        <div
          aria-label="14-day study activity"
          data-testid="character-orbit-pulse-14d"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-4"
        >
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h2 className="os-kicker text-[var(--muted)]">14-Day Study Activity</h2>
            <span className="tabular font-mono text-xs text-[var(--ink)]">
              {activeDays14d}/14 active days
            </span>
            {totalXp14d > 0 ? (
              <span className="tabular font-mono text-xs text-[var(--muted)]">
                · {totalXp14d} XP
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden font-mono text-[10px] text-[var(--muted)] sm:inline">
              14d ago
            </span>
            <ol
              className="flex items-center gap-1.5"
              aria-label="Daily study intensity over the past 14 days"
            >
              {profile.orbitPulse14d.map((day, idx) => {
                const toneClass =
                  day.intensity === 3
                    ? "border-[var(--accent)] bg-[var(--accent)]"
                    : day.intensity === 2
                      ? "border-[color-mix(in_srgb,var(--accent)_55%,var(--hairline))] bg-[color-mix(in_srgb,var(--accent)_62%,var(--surface-2))]"
                      : day.intensity === 1
                        ? "border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] bg-[color-mix(in_srgb,var(--accent)_30%,var(--surface-2))]"
                        : "border-[var(--hairline)] bg-[var(--sunken)]";
                return (
                  <li
                    key={day.dateKey || `day-${idx}`}
                    title={`${day.dateKey} · ${day.xp} XP · ${day.events} ${day.events === 1 ? "problem" : "problems"}`}
                    aria-label={`${day.dateKey}: ${day.xp} XP, ${day.events} problems`}
                    data-intensity={day.intensity}
                    className={`h-3.5 w-3.5 rounded-[4px] border transition-colors ${toneClass}`}
                  />
                );
              })}
            </ol>
            <span className="hidden font-mono text-[10px] text-[var(--muted)] sm:inline">
              Today
            </span>
          </div>
        </div>

        {/* Upcoming Review Forecast Strip (only once at least 1 topic is mastered) */}
        {reviewForecast.masteredCount > 0 ? (
          <div
            aria-label="Upcoming review forecast"
            data-testid="character-review-forecast"
            className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[var(--hairline)] pt-4"
          >
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <h2 className="os-kicker text-[var(--muted)]">Review Schedule</h2>
                <span className="text-xs font-medium text-[var(--ink)]">
                  {reviewForecast.headline}
                </span>
              </div>
              {reviewForecast.subline ? (
                <p className="text-[11px] leading-relaxed text-[var(--muted)]">
                  {reviewForecast.subline}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-3 text-xs">
              <span className="tabular hidden font-mono text-[11px] text-[var(--muted)] sm:inline">
                {reviewForecast.dueNext7DaysCount} next 7d · {reviewForecast.steadyBeyond14DaysCount} steady 14d+
              </span>
              <Link
                href="/review"
                className="inline-flex min-h-11 items-center font-medium text-[var(--accent-text)] underline-offset-4 outline-none hover:underline focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
              >
                Smart Review →
              </Link>
            </div>
          </div>
        ) : null}

        {/* Up Next Continuation Shelf */}
        <div
          aria-label="Up next"
          data-testid="progress-next-step"
          className="mt-5 flex flex-col items-stretch justify-between gap-3.5 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_28%,var(--hairline))] bg-[var(--shelf)] px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4"
        >
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-text)]">
              Up next · {plainNextUnit}
            </p>
            <h2 className="atelier-serif mt-0.5 break-words text-lg font-normal text-[var(--ink)] sm:text-xl">
              {nextStep.title}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">{nextStep.reason}</p>
          </div>
          <Link
            href={nextStep.href}
            className="atelier-press inline-flex min-h-11 w-full shrink-0 items-center justify-center rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] outline-none transition-colors hover:bg-[var(--accent-hover)] focus-visible:shadow-[var(--focus-ring)] sm:w-auto"
          >
            {nextStep.ctaLabel}
          </Link>
        </div>
      </section>

      {/* Block 2: Units 1–9 Roadmap */}
      <section
        aria-label="Units 1 to 9 roadmap"
        data-testid="character-mastery-spine"
        className="atelier-ledger p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="os-kicker text-[var(--muted)]">Units 1–9 Roadmap</h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="tabular font-mono text-xs font-medium text-[var(--ink)]">
              {masterySpine.masteredNodes} / {masterySpine.totalNodes} Mastered ({masterySpine.pct}%)
            </span>
            <button
              type="button"
              aria-pressed={spineActiveOnly}
              data-testid="character-spine-filter-toggle"
              onClick={() => setSpineActiveOnly((prev) => !prev)}
              className={
                spineActiveOnly
                  ? "inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-3 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--accent-text)] outline-none focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
                  : "inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted)] outline-none hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
              }
            >
              {spineActiveOnly ? "Active Units" : "All Units 1–9"}
            </button>
          </div>
        </div>

        <ul className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {displayedSpineTiers.map((row) => {
            const selected = row.tier === activeSpineTierId;
            const barTone =
              row.state === "complete"
                ? "bg-[var(--ok)]"
                : row.state === "active"
                  ? "bg-[var(--progress-fill)]"
                  : "bg-[var(--hairline)]";
            return (
              <li key={row.tier}>
                <button
                  type="button"
                  aria-pressed={selected}
                  data-testid={`character-spine-tier-${row.tier}`}
                  onClick={() => setFocusedSpineTier(row.tier)}
                  className={`w-full min-w-0 rounded-[var(--radius)] border px-3 py-2.5 text-left outline-none transition-colors focus-visible:shadow-[var(--focus-ring)] ${
                    selected
                      ? "atelier-press border-[var(--accent)] bg-[var(--accent-soft)]/55 shadow-[var(--sheet-shadow)]"
                      : row.state === "complete"
                        ? "atelier-press border-[color-mix(in_srgb,var(--ok)_30%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_4%,var(--surface))] hover:border-[var(--accent)]/60"
                        : "atelier-press border-[var(--hairline)] bg-[var(--shelf)] hover:border-[var(--accent)]/60"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-mono text-[11px] font-medium text-[var(--ink)]">
                      Unit {row.tier} · {row.shortLabel}
                    </span>
                    <span
                      className={`tabular shrink-0 font-mono text-[10px] ${
                        row.state === "complete"
                          ? "font-semibold text-[var(--ok)]"
                          : row.state === "active"
                            ? "text-[var(--accent-text)]"
                            : "text-[var(--muted)]"
                      }`}
                    >
                      {row.mastered}/{row.total}
                      {row.state === "complete" ? " ✓" : ""}
                    </span>
                  </div>
                  <span
                    className="mt-1.5 block h-1 w-full overflow-hidden rounded-full bg-[var(--sunken)]"
                    aria-hidden
                  >
                    <span
                      className={`block h-full rounded-full transition-all duration-300 ${barTone}`}
                      style={{ width: `${row.pct}%` }}
                    />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div
          key={`spine-detail-${focusedSpineRow.tier}`}
          data-testid="character-spine-focus-detail"
          className="malex-step-spotlight mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--shelf)] px-4 py-3.5"
        >
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-text)]">
              Unit {focusedSpineRow.tier} · {focusedSpineRow.shortLabel} · {focusedSpineRow.pct}%
              {focusedSpineRow.sentinelCleared ? " · Unit Check Passed ✓" : ""}
              {focusedTierDepth.completedTransferCount > 0
                ? ` · ${focusedTierDepth.completedTransferCount}/${focusedTierDepth.transferCount} Extra Challenges`
                : ""}
              {focusedTierMultistep.completed > 0
                ? ` · ${focusedTierMultistep.completed}/${focusedTierMultistep.total} Multi-Step`
                : ""}
              {focusedSpineRow.tier >= 7 && focusedTierDepth.completedBridgeCount > 0
                ? ` · ${focusedTierDepth.completedBridgeCount}/${focusedTierDepth.bridgeCount} Calculus ${focusedTierDepth.bridgeCount === 1 ? "Preview" : "Previews"}`
                : ""}
            </p>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              {focusedSpineRow.subtitle}
              {!focusedNextUnlocked && focusedSpineRow.state === "locked"
                ? " · Unlocks after earlier units."
                : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {focusedNextUnlocked && focusedSpineRow.nextNodeId && focusedSpineRow.nextNodeTitle ? (
              <Link
                href={`/session/${focusedSpineRow.nextNodeId}`}
                className="inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius)] bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-fg)] outline-none transition-colors hover:bg-[var(--accent-hover)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9 sm:px-3"
              >
                Study {focusedSpineRow.nextNodeTitle} →
              </Link>
            ) : null}
            <Link
              href={`/map?view=tree&spine=1&tier=${focusedSpineRow.tier}`}
              className="inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9 sm:px-3"
            >
              Open Unit {focusedSpineRow.tier} on Map →
            </Link>
          </div>
        </div>

        <p
          data-testid="character-track-breakdown"
          className="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[var(--muted)]"
        >
          <span>
            {masterySpine.completedTiers} / {masterySpine.totalTiers} Calculus Track units complete ({masterySpine.totalNodes} core topics)
          </span>
          <span className="tabular">
            +{masterySpine.bonusNodesCount} optional Unit 10 Linear Algebra ({masterySpine.totalNodes + masterySpine.bonusNodesCount} total
            {masterySpine.bonusMasteredCount > 0 ? ` · ${masterySpine.bonusMasteredCount}/${masterySpine.bonusNodesCount} mastered` : ""})
          </span>
        </p>
      </section>

      {/* Block 3: Extra Practice (progressive disclosure when all zero) */}
      {showExtraDirectly ? (
        extraPracticeContent
      ) : (
        <details
          data-testid="character-more-stats"
          className="group rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] shadow-[var(--sheet-shadow)]"
        >
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]">
            <span className="flex items-center gap-2">
              <span className="text-[var(--ink)]">More stats</span>
              <span className="text-[var(--muted)]">· Extra practice &amp; foundation health</span>
            </span>
            <span
              aria-hidden
              className="font-mono text-[11px] transition-transform group-open:rotate-180"
            >
              ▾
            </span>
          </summary>
          <div className="border-t border-[var(--hairline)] p-4 sm:p-5">{extraPracticeContent}</div>
        </details>
      )}

      {/* Study Partner Standings (only shown when cloud-synced) */}
      {syncMode === "cloud" ? (
        <div className="rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-3.5 shadow-[var(--sheet-shadow)]">
          <ScoreboardCard syncMode={syncMode} refreshKey={state.updatedAt} embedded />
        </div>
      ) : null}
    </div>
  );
}
