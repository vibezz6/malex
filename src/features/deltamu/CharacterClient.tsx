"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  computeOperativeProfile,
  getAttributeRecommendation,
  type OperativeAttribute,
} from "./operative";
import { getTotalLabMissionProgress } from "./labMissionRegistry";
import { computeMasterySpine, type SpineTier } from "./masterySpine";
import { computePrerequisiteMasteryHealth } from "./misconceptionSummary";
import { computeTransferBridgeSummary } from "./transferRegistry";
import { ScoreboardCard } from "./ScoreboardCard";
import { useOptionalDeltaMuContext } from "./DeltaMuContext";
import { useDeltaMuState } from "./useDeltaMuState";

const ATTRIBUTE_NOTES: Record<string, string> = {
  "algebraic-fluency": "Share of algebra topics already mastered.",
  "analytical-speed": "Correct answers that landed in the fast or steady band.",
  "retention-stability": "Average FIRe retrievability across mastered topics.",
  "geometric-trig-insight": "Share of geometry and trigonometry topics mastered.",
  "calculus-readiness": "Portion of the calculus track already mastered.",
};

const RADAR_LABELS = ["Fluency", "Speed", "FIRe", "Geometry", "Calculus"] as const;

const ACTION =
  "inline-flex min-h-10 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 text-sm text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] focus-visible:shadow-[var(--focus-ring)]";

export function CharacterClient() {
  const context = useOptionalDeltaMuContext();
  const local = useDeltaMuState();
  const source = context ?? local;
  const { state, ready, syncMode } = source;
  const now = ready ? Date.now() : 0;
  const [telemetry, setTelemetry] = useState<"cloud" | "local">("local");
  const [selectedAttributeId, setSelectedAttributeId] = useState<string | null>(null);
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
  const weakestAttribute = profile.attributes.reduce(
    (lowest, current) => (current.value < lowest.value ? current : lowest),
    profile.attributes[0],
  );
  const activeAttributeId = selectedAttributeId ?? weakestAttribute?.id ?? "algebraic-fluency";
  const isWeakestSelected = activeAttributeId === weakestAttribute?.id;
  const recommendation = getAttributeRecommendation(state, activeAttributeId, now);
  const labMissions = getTotalLabMissionProgress(state);
  const labMissionsPct =
    labMissions.total > 0 ? Math.round((labMissions.completed / labMissions.total) * 100) : 0;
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
  const displayedSpineTiers = spineActiveOnly
    ? masterySpine.tiers.filter((row) => row.state !== "locked" || row.tier === activeSpineTierId)
    : masterySpine.tiers;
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
    <div className="mx-auto w-full min-w-0 max-w-4xl space-y-4">
      {/* Clean White Identity Header with Smooth Pink XP Bar */}
      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] px-5 py-4 shadow-[var(--sheet-shadow)]">
        <div className="flex min-w-0 items-center gap-3.5">
          <OperativeCrest />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="os-kicker text-[var(--muted)]">
                OPERATIVE // LVL <span className="tabular text-[var(--ink)]">{profile.level}</span>
              </p>
              <span className="text-[var(--hairline)]" aria-hidden>
                ·
              </span>
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--ok)]" aria-hidden />
                {telemetry}
              </p>
            </div>
            <h1 className="atelier-serif mt-0.5 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
              {profile.rankTitle}
            </h1>
          </div>
        </div>

        <div className="w-full min-w-0 sm:w-72 lg:w-80">
          <div className="mb-1.5 flex items-baseline justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
            <span>Experience</span>
            <span className="tabular text-[var(--ink)]">
              {profile.xpIntoLevel} / {profile.xpForNextLevel} XP
            </span>
          </div>
          <ExperienceBar pct={profile.levelProgressPct} label="Experience toward next level" />
        </div>
      </header>

      {/* 14-Day Orbit Pulse (Swarm P1.5: surfaces computed orbitPulse14d rhythm) */}
      <section
        aria-label="14-day study orbit"
        data-testid="character-orbit-pulse-14d"
        className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] px-5 py-3 shadow-[var(--sheet-shadow)]"
      >
        <div className="flex items-baseline gap-2.5">
          <h2 className="os-kicker text-[var(--muted)]">14-Day Orbit Pulse</h2>
          <span className="tabular font-mono text-xs text-[var(--ink)]">
            {profile.orbitPulse14d.filter((d) => d.intensity > 0).length}/14 active days
          </span>
        </div>
        <ol className="flex items-center gap-1.5" aria-label="Daily study intensity over the past 14 days">
          {profile.orbitPulse14d.map((day) => {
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
                key={day.dateKey}
                title={`${day.dateKey} · ${day.xp} XP · ${day.events} ${day.events === 1 ? "rep" : "reps"}`}
                aria-label={`${day.dateKey}: ${day.xp} XP, ${day.events} reps`}
                data-intensity={day.intensity}
                className={`h-3.5 w-3.5 rounded-[3px] border border-[var(--hairline)] transition-colors ${toneClass}`}
              />
            );
          })}
        </ol>
      </section>

      {/* Competency Radar & Attributes */}
      <div className="grid min-w-0 items-stretch gap-4 lg:grid-cols-[minmax(0,44fr)_minmax(0,56fr)]">
        <div className="flex min-w-0 flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4 shadow-[var(--sheet-shadow)]">
          <div className="flex items-baseline justify-between gap-2">
            <span className="os-kicker text-[var(--muted)]">Competency Radar</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
              5 Axes
            </span>
          </div>

          <div className="my-1 flex items-center justify-center">
            <AttributeRadar
              attributes={profile.attributes}
              selectedId={activeAttributeId}
              onSelect={setSelectedAttributeId}
            />
          </div>

          <dl className="grid grid-cols-3 divide-x divide-[var(--hairline)] rounded-[var(--radius)] bg-[var(--surface-2)] py-2 text-center">
            <div className="min-w-0 px-1">
              <dt className="sr-only">Streak</dt>
              <dd className="tabular font-mono text-xs font-medium text-[var(--ink)]">
                {profile.streakDays}d Streak
              </dd>
            </div>
            <div className="min-w-0 px-1">
              <dt className="sr-only">Topics mastered</dt>
              <dd className="tabular font-mono text-xs font-medium text-[var(--ink)]">
                {profile.masteredCount}/{profile.totalNodes} Mastered
              </dd>
            </div>
            <div className="min-w-0 px-1">
              <dt className="sr-only">Retention stability</dt>
              <dd className="tabular font-mono text-xs font-medium text-[var(--ink)]">
                {profile.avgRetentionPct}% Stability
              </dd>
            </div>
          </dl>
        </div>

        <section
          aria-label="Mathematical attributes"
          className="flex min-w-0 flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4 shadow-[var(--sheet-shadow)]"
        >
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="os-kicker text-[var(--muted)]">Attributes</h2>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                Index 0–100
              </span>
            </div>
            <ul className="mt-2.5 space-y-1">
              {profile.attributes.map((attribute) => {
                const selected = attribute.id === activeAttributeId;
                return (
                  <li key={attribute.id} title={ATTRIBUTE_NOTES[attribute.id]}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      aria-label={`${attribute.label}, ${attribute.value}`}
                      onClick={() => setSelectedAttributeId(attribute.id)}
                      className={`w-full min-w-0 rounded-[var(--radius)] border-l-2 px-3 py-1.5 text-left outline-none transition-colors focus-visible:shadow-[var(--focus-ring)] ${
                        selected
                          ? "border-[var(--accent)] bg-[var(--surface-2)]"
                          : "border-transparent hover:bg-[var(--surface-2)]/70"
                      }`}
                    >
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="text-sm font-medium text-[var(--ink)]">
                          {attribute.label}
                        </span>
                        <span className="tabular font-mono text-sm font-medium text-[var(--ink)]">
                          {attribute.value}
                        </span>
                      </span>
                      <span
                        className="mt-1 block h-1.5 w-full overflow-hidden rounded-full bg-[var(--sunken)]"
                        aria-hidden
                      >
                        <span
                          className="block h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                          style={{ width: `${Math.max(0, Math.min(100, attribute.value))}%` }}
                        />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {recommendation ? (
            <div
              role="region"
              aria-label="Training recommendation"
              className="mt-3 flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-text)]">
                  Training recommendation · {recommendation.attributeLabel}
                </p>
                <p className="atelier-serif mt-0.5 min-w-0 break-words text-lg font-normal leading-snug text-[var(--ink)]">
                  {recommendation.nodeTitle}
                </p>
                <p className="tabular font-mono text-[11px] text-[var(--muted)]">
                  {recommendation.reason}
                </p>
              </div>
              <Link
                href={recommendation.href}
                className="inline-flex min-h-10 shrink-0 items-center rounded-[var(--radius)] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] outline-none transition-colors hover:bg-[var(--accent-hover)] focus-visible:shadow-[var(--focus-ring)]"
              >
                {isWeakestSelected ? "Train Weakest Skill →" : "Train Skill →"}
              </Link>
            </div>
          ) : null}
        </section>
      </div>

      {/* Intuition Lab Missions & Prerequisite Mastery Health */}
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <section
          aria-label="Intuition Lab Missions"
          data-testid="character-lab-missions"
          className="flex min-w-0 flex-col justify-between gap-2.5 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4 shadow-[var(--sheet-shadow)]"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="os-kicker text-[var(--muted)]">Intuition Lab Missions</h2>
            <span className="tabular font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
              {labMissions.completedLabs}/{labMissions.totalLabs} Labs
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="atelier-serif tabular text-2xl font-normal tracking-tight text-[var(--ink)]">
              {labMissions.completed} / {labMissions.total}
              <span className="ml-1.5 font-mono text-xs text-[var(--muted)]">Missions</span>
            </p>
            <span className="tabular font-mono text-xs text-[var(--muted)]">{labMissionsPct}%</span>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--sunken)]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={labMissionsPct}
            aria-label="Intuition Lab Missions progress"
          >
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
              style={{ width: `${labMissionsPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
            <span className="text-[var(--muted)]">
              {labMissions.remaining === 0
                ? "All visual missions cleared"
                : `${labMissions.remaining} visual missions open`}
            </span>
            <Link
              href="/labs"
              className="font-medium text-[var(--accent-text)] underline-offset-4 hover:underline"
            >
              Open Labs →
            </Link>
          </div>
        </section>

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
                ? "Master Tier I nodes to anchor your base"
                : `${prereqHealth.decayingCount} refresh due · ${prereqHealth.gapCount} gap${prereqHealth.gapCount === 1 ? "" : "s"}`}
            </span>
            {prereqHealth.weakestPrereq ? (
              <Link
                href={prereqHealth.weakestPrereq.href}
                className="font-medium text-[var(--accent-text)] underline-offset-4 hover:underline"
              >
                Strengthen {prereqHealth.weakestPrereq.title} →
              </Link>
            ) : (
              <Link
                href="/map?view=tree"
                className="font-medium text-[var(--accent-text)] underline-offset-4 hover:underline"
              >
                View Skill Tree →
              </Link>
            )}
          </div>
        </section>
      </div>

      {/* Foundations → Calculus 1 Mastery Spine (Tiers I–IX) */}
      <section
        aria-label="Foundations to Calculus 1 Mastery Spine"
        data-testid="character-mastery-spine"
        className="rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4 shadow-[var(--sheet-shadow)]"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 className="os-kicker text-[var(--muted)]">Foundations → Calculus 1 Spine</h2>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent-text)]">
              Tiers I–IX
            </span>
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
                  ? "inline-flex min-h-7 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--accent-text)] outline-none focus-visible:shadow-[var(--focus-ring)]"
                  : "inline-flex min-h-7 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-2.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted)] outline-none hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
              }
            >
              {spineActiveOnly ? "Active Tiers" : "All I–IX"}
            </button>
          </div>
        </div>

        <div
          className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--sunken)]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={masterySpine.pct}
          aria-label="Foundations to Calculus 1 Spine mastery"
        >
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${masterySpine.pct}%` }}
          />
        </div>

        <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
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
                  className={`w-full min-w-0 rounded-[var(--radius)] border px-3 py-2 text-left outline-none transition-colors focus-visible:shadow-[var(--focus-ring)] ${
                    selected
                      ? "border-[var(--accent)] bg-[var(--surface-2)]"
                      : "border-[var(--hairline)] bg-[var(--bg)] hover:border-[var(--accent)]/60"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-mono text-[11px] font-medium text-[var(--ink)]">
                      {row.roman} · {row.shortLabel}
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
          className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-2.5"
        >
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--accent-text)]">
              Focused Tier · {focusedSpineRow.title} · {focusedSpineRow.pct}%
              {focusedTierDepth.transferCount > 0
                ? ` · ${focusedTierDepth.completedTransferCount}/${focusedTierDepth.transferCount} Transfer`
                : ""}
              {focusedTierDepth.bridgeCount > 0
                ? ` · ${focusedTierDepth.completedBridgeCount}/${focusedTierDepth.bridgeCount} ${focusedTierDepth.bridgeCount === 1 ? "Bridge" : "Bridges"}`
                : ""}
            </p>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              {focusedSpineRow.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {focusedSpineRow.nextNodeId && focusedSpineRow.nextNodeTitle ? (
              <Link
                href={`/session/${focusedSpineRow.nextNodeId}`}
                className="inline-flex min-h-9 shrink-0 items-center rounded-[var(--radius)] bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--accent-fg)] outline-none transition-colors hover:bg-[var(--accent-hover)] focus-visible:shadow-[var(--focus-ring)]"
              >
                Study {focusedSpineRow.nextNodeTitle} →
              </Link>
            ) : null}
            <Link
              href={`/map?view=tree&spine=1&tier=${focusedSpineRow.tier}`}
              className="inline-flex min-h-9 shrink-0 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] focus-visible:shadow-[var(--focus-ring)]"
            >
              Open Tier {focusedSpineRow.roman} on Map →
            </Link>
          </div>
        </div>

        <p className="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[var(--muted)]">
          <span>
            {masterySpine.completedTiers} / {masterySpine.totalTiers} spine tiers complete
          </span>
          <span className="tabular">
            Bonus Depth (Tier X · Linear Algebra): {masterySpine.bonusMasteredCount}/
            {masterySpine.bonusNodesCount} mastered
          </span>
        </p>
      </section>

      {/* Structural Transfer Hubs & Calculus 1 Bridges */}
      <div
        data-testid="character-transfer-bridges"
        className="grid min-w-0 gap-4 sm:grid-cols-2"
      >
        <section
          aria-label="Structural Transfer Hubs"
          data-testid="character-transfer-hubs"
          className="flex min-w-0 flex-col justify-between gap-2.5 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4 shadow-[var(--sheet-shadow)]"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="os-kicker text-[var(--muted)]">Structural Transfer Hubs</h2>
            <span className="tabular font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent-text)]">
              {transferSummary.masteredTransferHubs > 0
                ? `${transferSummary.masteredTransferHubs} Mastered · ${transferSummary.unlockedTransferHubs} Unlocked`
                : `${transferSummary.unlockedTransferHubs} Unlocked`}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="atelier-serif tabular text-2xl font-normal tracking-tight text-[var(--ink)]">
              {transferSummary.completedTransferHubs} / {transferSummary.totalTransferHubs}
              <span className="ml-1.5 font-mono text-xs text-[var(--muted)]">Cleared</span>
            </p>
            <span className="tabular font-mono text-xs text-[var(--muted)]">{transferPct}%</span>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--sunken)]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={transferPct}
            aria-label="Structural Transfer Hubs cleared"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${transferPct === 100 ? "bg-[var(--ok)]" : "bg-[var(--accent)]"}`}
              style={{ width: `${transferPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
            <Link
              href="/map?view=tree&filter=has-transfer"
              className="text-[var(--muted)] underline-offset-4 hover:text-[var(--ink)] hover:underline"
            >
              Browse {transferSummary.totalTransferHubs} Hubs on Map
            </Link>
            {transferSummary.recommendedTransfer ? (
              <Link
                href={transferSummary.recommendedTransfer.href}
                data-testid="character-transfer-cta"
                className="font-medium text-[var(--accent-text)] underline-offset-4 hover:underline"
              >
                {transferSummary.recommendedTransfer.completed ? "Revisit" : "Drill"}{" "}
                {transferSummary.recommendedTransfer.shortTitle} →
              </Link>
            ) : null}
          </div>
        </section>

        <section
          aria-label="Calculus 1 Bridges"
          data-testid="character-calc-bridges"
          className="flex min-w-0 flex-col justify-between gap-2.5 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4 shadow-[var(--sheet-shadow)]"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="os-kicker text-[var(--muted)]">Calculus 1 Bridges</h2>
            <span className="tabular font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent-text)]">
              {transferSummary.readyBridges}/{transferSummary.totalBridges} Ready
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex items-baseline justify-between gap-2">
              <p className="atelier-serif tabular text-2xl font-normal tracking-tight text-[var(--ink)]">
                {transferSummary.completedBridges} / {transferSummary.totalBridges}
                <span className="ml-1.5 font-mono text-xs text-[var(--muted)]">Cleared</span>
              </p>
              <span className="tabular font-mono text-xs text-[var(--muted)]">{bridgePct}%</span>
            </div>
            {transferSummary.recommendedBridge ? (
              <p
                className="mt-0.5 truncate text-xs text-[var(--muted)]"
                title={transferSummary.recommendedBridge.title}
              >
                {transferSummary.recommendedBridge.title}
              </p>
            ) : null}
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--sunken)]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={bridgePct}
            aria-label="Calculus 1 Bridges cleared"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${bridgePct === 100 ? "bg-[var(--ok)]" : "bg-[var(--accent)]"}`}
              style={{ width: `${bridgePct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
            <Link
              href="/map?view=tree&filter=has-bridge"
              className="text-[var(--muted)] underline-offset-4 hover:text-[var(--ink)] hover:underline"
            >
              Filter {transferSummary.totalBridges} Bridges
            </Link>
            {transferSummary.recommendedBridge ? (
              <Link
                href={transferSummary.recommendedBridge.href}
                data-testid="character-bridge-cta"
                className="font-medium text-[var(--accent-text)] underline-offset-4 hover:underline"
              >
                {transferSummary.recommendedBridge.completed ? "Revisit Bridge →" : "Try Bridge →"}
              </Link>
            ) : null}
          </div>
        </section>
      </div>

      {/* Mastery Badges & Weekly Standings */}
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,62fr)_minmax(0,38fr)]">
        <section aria-label="Mastery badges" className="min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="os-kicker text-[var(--muted)]">Mastery badges</h2>
            <span className="tabular font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
              {profile.badges.filter((b) => b.earned).length}/{profile.badges.length} earned
            </span>
          </div>
          <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {profile.badges.map((badge) => (
              <li
                key={badge.id}
                className="min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2 shadow-[var(--sheet-shadow)]"
              >
                <div className="flex min-w-0 items-baseline justify-between gap-2">
                  <span className="min-w-0 break-words text-xs font-medium text-[var(--ink)]">
                    {badge.label}
                  </span>
                  <span
                    className={
                      badge.earned
                        ? "shrink-0 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ok)]"
                        : "tabular shrink-0 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--muted)]"
                    }
                  >
                    {badge.earned ? "Earned" : badge.progressLabel}
                  </span>
                </div>
                <p className="mt-0.5 min-w-0 truncate text-[11px] text-[var(--muted)]" title={badge.detail}>
                  {badge.detail}
                </p>
                <div
                  className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[var(--sunken)]"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.max(0, Math.min(100, badge.progressPct))}
                  aria-label={`${badge.label} progress`}
                >
                  <div
                    className={
                      badge.earned
                        ? "h-full rounded-full bg-[var(--ok)] transition-all"
                        : "h-full rounded-full bg-[var(--accent)] transition-all"
                    }
                    style={{
                      width: `${Math.max(0, Math.min(100, badge.progressPct))}%`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="min-w-0">
          <div className="rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-3.5 shadow-[var(--sheet-shadow)]">
            <ScoreboardCard syncMode={syncMode} refreshKey={state.updatedAt} embedded />
          </div>
        </div>
      </div>

      {/* Quiet Navigation Actions */}
      <div className="flex flex-wrap gap-2 pt-1">
        <Link href="/diagnostic" className={ACTION}>
          Calibrate via Diagnostic
        </Link>
        <Link href="/today" className={ACTION}>
          Return to Command Center
        </Link>
        <Link href="/map?view=universe" className={ACTION}>
          Open Full Universe
        </Link>
      </div>
    </div>
  );
}

function AttributeRadar({
  attributes,
  selectedId,
  onSelect,
}: {
  attributes: OperativeAttribute[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const cx = 180;
  const cy = 148;
  const radius = 92;
  const labelRadius = 114;
  const rings = [0.25, 0.5, 0.75, 1];

  const at = (index: number, distance: number) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / 5;
    return [cx + distance * Math.cos(angle), cy + distance * Math.sin(angle)] as const;
  };
  const ring = (scale: number) =>
    Array.from({ length: 5 }, (_, index) => {
      const [x, y] = at(index, radius * scale);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" ");
  const valueRing = attributes
    .map((attribute, index) => {
      const [x, y] = at(index, radius * (Math.max(0, Math.min(100, attribute.value)) / 100));
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox="0 0 360 282"
      className="mx-auto h-auto w-full max-w-[300px] overflow-visible lg:max-w-[276px]"
      role="group"
      aria-label="Attribute radar"
    >
      {rings.map((scale) => (
        <polygon key={scale} points={ring(scale)} fill="none" stroke="var(--hairline)" strokeWidth="1" />
      ))}
      {Array.from({ length: 5 }, (_, index) => {
        const [x, y] = at(index, radius);
        return <line key={index} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--hairline)" />;
      })}
      <polygon points={valueRing} fill="var(--accent)" opacity="0.2" stroke="none" />
      <polygon points={valueRing} fill="none" stroke="var(--accent)" strokeWidth="2" />
      {attributes.map((attribute, index) => {
        const [x, y] = at(index, radius * (Math.max(0, Math.min(100, attribute.value)) / 100));
        const [hx, hy] = at(index, labelRadius);
        const [lx, ly] = at(index, labelRadius);
        const anchor = index === 0 ? "middle" : index < 3 ? "start" : "end";
        const selected = attribute.id === selectedId;
        const focused = attribute.id === focusedId;
        return (
          <g
            key={attribute.id}
            role="button"
            tabIndex={0}
            aria-pressed={selected}
            aria-label={`${RADAR_LABELS[index]} — ${attribute.label}`}
            style={{ cursor: "pointer" }}
            className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            onClick={() => onSelect(attribute.id)}
            onFocus={() => setFocusedId(attribute.id)}
            onBlur={() => setFocusedId(null)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelect(attribute.id);
              }
            }}
          >
            <circle cx={hx} cy={hy} r="18" fill="transparent" />
            {focused ? (
              <circle
                cx={x}
                cy={y}
                r="12"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="1.75"
                strokeDasharray="3 2"
                data-testid="radar-axis-focus-ring"
              />
            ) : null}
            {selected || focused ? (
              <circle
                cx={x}
                cy={y}
                r="8.5"
                fill="var(--accent-soft)"
                stroke="var(--accent)"
                strokeWidth="1.5"
              />
            ) : null}
            <circle
              cx={x}
              cy={y}
              r={selected ? "4.5" : "3.5"}
              fill="var(--accent)"
              stroke="var(--surface)"
              strokeWidth="1.5"
            />
            <text
              x={lx}
              y={ly}
              textAnchor={anchor}
              dominantBaseline="middle"
              fill={selected ? "var(--accent-text)" : "var(--ink)"}
              fontSize="11"
              fontFamily="ui-monospace, monospace"
              fontWeight={selected ? "700" : "500"}
            >
              {RADAR_LABELS[index]} {attribute.value}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function ExperienceBar({ pct, label }: { pct: number; label: string }) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div
      className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--sunken)]"
      role="img"
      aria-label={label}
    >
      <div
        className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

function OperativeCrest() {
  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0 lg:h-11 lg:w-11" aria-hidden>
      <polygon
        points="32,4 58,18 58,46 32,60 6,46 6,18"
        fill="var(--surface-2)"
        stroke="var(--hairline)"
        strokeWidth="1.5"
      />
      <polygon
        points="32,14 48,23 48,41 32,50 16,41 16,23"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1.25"
      />
      <circle cx="32" cy="32" r="4.5" fill="var(--accent)" />
      <path d="M32 8 V16 M32 48 V56 M10 32 H18 M46 32 H54" fill="none" stroke="var(--hairline)" strokeWidth="1.25" />
    </svg>
  );
}
