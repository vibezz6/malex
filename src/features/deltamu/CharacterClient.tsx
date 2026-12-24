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
import { ScoreboardCard } from "./ScoreboardCard";
import { computeCourseProgressAndEta } from "./taskFeed";
import { computeClinicSummary } from "./clinicRegistry";
import { computeMultistepSummary } from "./multistepRegistry";
import { computeTransferBridgeSummary } from "./transferRegistry";
import { useOptionalDeltaMuContext } from "./DeltaMuContext";
import { useDeltaMuState } from "./useDeltaMuState";

const ACTION =
  "inline-flex min-h-11 sm:min-h-10 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 text-sm text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] focus-visible:shadow-[var(--focus-ring)]";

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
        : "bg-[var(--accent)]";

  return (
    <div className="mx-auto w-full min-w-0 max-w-4xl space-y-5 pb-10">
      {/* Course Progress Overview */}
      <header className="rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="os-kicker text-[var(--muted)]">Foundations → Calculus I</p>
              <span className="text-[var(--hairline)]" aria-hidden>
                ·
              </span>
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--ok)]" aria-hidden />
                {telemetry === "cloud" ? "Cloud synced" : "Local device"}
              </p>
            </div>
            <h1 className="atelier-serif mt-1 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
              Progress
            </h1>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Current focus: <span className="font-medium text-[var(--ink)]">{eta.currentUnitTitle}</span>
            </p>
          </div>

          <Link
            href="/today"
            className="inline-flex min-h-11 sm:min-h-10 shrink-0 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
          >
            Back to Today
          </Link>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-2.5">
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
              Course Mastery
            </dt>
            <dd className="atelier-serif tabular mt-1 text-xl font-normal text-[var(--ink)]">
              {eta.masteredTopics} / {eta.totalTopics}
            </dd>
            <p className="tabular font-mono text-[10px] text-[var(--muted)]">{eta.pct}% complete</p>
          </div>

          <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-2.5">
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
              Daily Pace
            </dt>
            <dd className="atelier-serif tabular mt-1 text-xl font-normal text-[var(--ink)]">
              {eta.paceXpPerDay} XP/day
            </dd>
            <p className="tabular font-mono text-[10px] text-[var(--muted)]">
              {eta.usingGoalPace ? `Goal: ${eta.dailyGoalXp} XP/day` : "14-day average"}
            </p>
          </div>

          <div
            data-testid="progress-calculus-eta"
            className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-2.5"
          >
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
              Est. Calculus I
            </dt>
            <dd className="atelier-serif mt-1 text-xl font-normal text-[var(--ink)]">
              {eta.estimatedCompletionLabel}
            </dd>
            <p className="tabular font-mono text-[10px] text-[var(--muted)]">
              {eta.remainingTopics === 0
                ? "Course completed"
                : `${eta.remainingTopics} topics left`}
            </p>
          </div>

          <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-2.5">
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
              Retention
            </dt>
            <dd className="atelier-serif tabular mt-1 text-xl font-normal text-[var(--ink)]">
              {profile.masteredCount > 0 ? `${profile.avgRetentionPct}%` : "—"}
            </dd>
            <p className="tabular font-mono text-[10px] text-[var(--muted)]">
              {profile.dueReviewCount} due · {profile.streakDays}d streak
            </p>
          </div>
        </dl>

        <div
          className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--sunken)]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={eta.pct}
          aria-label="Foundations to Calculus I mastery progress"
        >
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${eta.pct}%` }}
          />
        </div>
      </header>

      {/* Recommended Next Study Step (strictly unlocked-only) */}
      <section
        aria-label="Recommended next step"
        data-testid="progress-next-step"
        className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] bg-[var(--surface)] px-5 py-4 shadow-[var(--sheet-shadow)]"
      >
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-text)]">
            Recommended Next · {nextStep.unitLabel}
          </p>
          <h2 className="atelier-serif mt-0.5 break-words text-xl font-normal text-[var(--ink)]">
            {nextStep.title}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">{nextStep.reason}</p>
        </div>
        <Link
          href={nextStep.href}
          className="inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-fg)] outline-none transition-colors hover:bg-[var(--accent-hover)] focus-visible:shadow-[var(--focus-ring)]"
        >
          {nextStep.ctaLabel}
        </Link>
      </section>

      {/* 14-Day Study Activity */}
      <section
        aria-label="14-day study activity"
        data-testid="character-orbit-pulse-14d"
        className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] px-5 py-3.5 shadow-[var(--sheet-shadow)]"
      >
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h2 className="os-kicker text-[var(--muted)]">14-Day Study Activity</h2>
          <span className="tabular font-mono text-xs text-[var(--ink)]">
            {activeDays14d}/14 active days
          </span>
          <span className="tabular font-mono text-xs text-[var(--muted)]">
            · {totalXp14d} XP
          </span>
        </div>
        <ol className="flex items-center gap-1.5" aria-label="Daily study intensity over the past 14 days">
          {profile.orbitPulse14d.map((day, idx) => {
            const toneClass =
              day.intensity === 3
                ? "bg-[var(--accent)]"
                : day.intensity === 2
                  ? "bg-[color-mix(in_srgb,var(--accent)_62%,var(--surface-2))]"
                  : day.intensity === 1
                    ? "bg-[color-mix(in_srgb,var(--accent)_32%,var(--surface-2))]"
                    : "bg-[var(--sunken)]";
            return (
              <li
                key={day.dateKey || `day-${idx}`}
                title={`${day.dateKey} · ${day.xp} XP · ${day.events} ${day.events === 1 ? "problem" : "problems"}`}
                aria-label={`${day.dateKey}: ${day.xp} XP, ${day.events} problems`}
                data-intensity={day.intensity}
                className={`h-3.5 w-3.5 rounded-[3px] border border-[var(--hairline)] transition-colors ${toneClass}`}
              />
            );
          })}
        </ol>
      </section>

      {/* Unit-by-Unit Mastery (Units I–IX · Foundations → Calculus I) */}
      <section
        aria-label="Unit mastery across Foundations to Calculus I"
        data-testid="character-mastery-spine"
        className="rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)]"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 className="os-kicker text-[var(--muted)]">Units I–IX · Foundations → Calculus I</h2>
          </div>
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
              {spineActiveOnly ? "Active Units" : "All Units I–IX"}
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
                  ? "bg-[var(--accent)]"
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
                      ? "border-[var(--accent)] bg-[var(--surface-2)]"
                      : "border-[var(--hairline)] bg-[var(--bg)] hover:border-[var(--accent)]/60"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-mono text-[11px] font-medium text-[var(--ink)]">
                      Unit {row.roman} · {row.shortLabel}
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
          data-testid="character-spine-focus-detail"
          className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-3"
        >
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-text)]">
              Unit {focusedSpineRow.roman} · {focusedSpineRow.shortLabel} · {focusedSpineRow.pct}%
              {focusedSpineRow.sentinelCleared ? " · Exam Passed ✓" : ""}
              {focusedTierDepth.transferCount > 0
                ? ` · ${focusedTierDepth.completedTransferCount}/${focusedTierDepth.transferCount} Transfer`
                : ""}
              {focusedTierMultistep.total > 0
                ? ` · ${focusedTierMultistep.completed}/${focusedTierMultistep.total} Multistep`
                : ""}
              {focusedTierDepth.bridgeCount > 0
                ? ` · ${focusedTierDepth.completedBridgeCount}/${focusedTierDepth.bridgeCount} ${focusedTierDepth.bridgeCount === 1 ? "Bridge" : "Bridges"}`
                : ""}
            </p>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              {focusedSpineRow.subtitle}
              {!focusedNextUnlocked && focusedSpineRow.state === "locked"
                ? " · Unlocks after earlier prerequisites."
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
              Open Unit {focusedSpineRow.roman} on Map →
            </Link>
          </div>
        </div>

        <p className="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[var(--muted)]">
          <span>
            {masterySpine.completedTiers} / {masterySpine.totalTiers} units complete
          </span>
          <span className="tabular">
            Optional Extension (Unit X · Linear Algebra): {masterySpine.bonusMasteredCount}/
            {masterySpine.bonusNodesCount} mastered
          </span>
        </p>
      </section>

      {/* Prerequisite Health & Practice Depth */}
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <section
          aria-label="Prerequisite mastery health"
          data-testid="character-prereq-health"
          className="flex min-w-0 flex-col justify-between gap-2.5 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4 shadow-[var(--sheet-shadow)]"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="os-kicker text-[var(--muted)]">Prerequisite Mastery Health</h2>
            <span className={`font-mono text-[10px] font-medium uppercase tracking-[0.12em] ${prereqToneClass}`}>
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
            aria-label="Prerequisite mastery health"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${prereqBarClass}`}
              style={{ width: `${prereqHealth.healthPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
            <span className="tabular text-[var(--muted)]">
              {prereqHealth.status === "starting"
                ? "Master Unit I foundations to anchor your base"
                : `${prereqHealth.decayingCount} refresh due · ${prereqHealth.gapCount} gap${prereqHealth.gapCount === 1 ? "" : "s"}`}
            </span>
            {prereqHealth.weakestPrereq &&
            getNodeStatus(prereqHealth.weakestPrereq.nodeId, state.mastery) !== "locked" ? (
              <Link
                href={prereqHealth.weakestPrereq.href}
                className="inline-flex min-h-11 sm:min-h-9 items-center font-medium text-[var(--accent-text)] underline-offset-4 outline-none hover:underline focus-visible:shadow-[var(--focus-ring)]"
              >
                Review {prereqHealth.weakestPrereq.title} →
              </Link>
            ) : (
              <Link
                href="/map?view=tree"
                className="inline-flex min-h-11 sm:min-h-9 items-center font-medium text-[var(--accent-text)] underline-offset-4 outline-none hover:underline focus-visible:shadow-[var(--focus-ring)]"
              >
                View Map →
              </Link>
            )}
          </div>
        </section>

        <section
          aria-label="Mastery depth"
          data-testid="character-transfer-bridges"
          className="flex min-w-0 flex-col justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4 shadow-[var(--sheet-shadow)]"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="os-kicker text-[var(--muted)]">Mastery Depth</h2>
            <span className="tabular font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
              Transfers · Multistep · Clinics · Bridges · Labs
            </span>
          </div>

          <dl className="space-y-2.5 text-xs">
            <div data-testid="character-transfer-hubs">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="font-medium text-[var(--ink)]">Structural Transfer Hubs</dt>
                <dd className="tabular font-mono text-[11px] text-[var(--muted)]">
                  {transferSummary.completedTransferHubs} / {transferSummary.totalTransferHubs} Cleared
                </dd>
              </div>
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--sunken)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)]"
                  style={{ width: `${transferPct}%` }}
                />
              </div>
            </div>

            <div data-testid="character-multistep-synthesis">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="font-medium text-[var(--ink)]">Multistep Synthesis</dt>
                <dd className="tabular font-mono text-[11px] text-[var(--muted)]">
                  {multistepSummary.completedMultisteps} / {multistepSummary.totalMultisteps} Cleared
                </dd>
              </div>
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--sunken)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)]"
                  style={{ width: `${multistepPct}%` }}
                />
              </div>
            </div>

            <div data-testid="character-flaw-clinics">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="font-medium text-[var(--ink)]">Algebraic Flaw Clinics</dt>
                <dd className="tabular font-mono text-[11px] text-[var(--muted)]">
                  {clinicSummary.completedClinics} / {clinicSummary.totalClinics} Cleared
                </dd>
              </div>
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--sunken)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)]"
                  style={{ width: `${clinicPct}%` }}
                />
              </div>
            </div>

            <div data-testid="character-calc-bridges">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="font-medium text-[var(--ink)]">Calculus I Bridges</dt>
                <dd className="tabular font-mono text-[11px] text-[var(--muted)]">
                  {transferSummary.completedBridges} / {transferSummary.totalBridges} Cleared
                </dd>
              </div>
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--sunken)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)]"
                  style={{ width: `${bridgePct}%` }}
                />
              </div>
            </div>

            <div data-testid="character-lab-missions">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="font-medium text-[var(--ink)]">Visual Lab Checks</dt>
                <dd className="tabular font-mono text-[11px] text-[var(--muted)]">
                  {labChecks.completed} / {labChecks.total} Completed
                </dd>
              </div>
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--sunken)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)]"
                  style={{ width: `${labChecksPct}%` }}
                />
              </div>
            </div>
          </dl>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/map?view=tree&filter=has-transfer"
                className="inline-flex min-h-11 sm:min-h-9 items-center text-[var(--muted)] underline-offset-4 outline-none hover:text-[var(--ink)] hover:underline focus-visible:shadow-[var(--focus-ring)]"
              >
                Browse Depth on Map
              </Link>
              <Link
                href="/map?view=tree&filter=has-multistep"
                data-testid="character-browse-multistep-link"
                className="inline-flex min-h-11 sm:min-h-9 items-center text-[var(--muted)] underline-offset-4 outline-none hover:text-[var(--ink)] hover:underline focus-visible:shadow-[var(--focus-ring)]"
              >
                Multisteps on Map
              </Link>
              <Link
                href="/session/clinic"
                data-testid="character-browse-clinics-link"
                className="inline-flex min-h-11 sm:min-h-9 items-center text-[var(--muted)] underline-offset-4 outline-none hover:text-[var(--ink)] hover:underline focus-visible:shadow-[var(--focus-ring)]"
              >
                Flaw Clinics
              </Link>
            </div>
            <Link
              href="/labs"
              className="inline-flex min-h-11 sm:min-h-9 items-center font-medium text-[var(--accent-text)] underline-offset-4 outline-none hover:underline focus-visible:shadow-[var(--focus-ring)]"
            >
              Open Labs →
            </Link>
          </div>
        </section>
      </div>

      {/* Study Partner Standings (only shown when cloud-synced) */}
      {syncMode === "cloud" ? (
        <div className="rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-3.5 shadow-[var(--sheet-shadow)]">
          <ScoreboardCard syncMode={syncMode} refreshKey={state.updatedAt} embedded />
        </div>
      ) : null}

      {/* Quiet Navigation Actions */}
      <div className="flex flex-wrap gap-2 pt-1">
        <Link href="/diagnostic" className={ACTION}>
          Placement Diagnostic
        </Link>
        <Link href="/today" className={ACTION}>
          Today&rsquo;s Study
        </Link>
        <Link href="/map?view=tree" className={ACTION}>
          Knowledge Map
        </Link>
      </div>
    </div>
  );
}
