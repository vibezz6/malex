"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ChevronDown, Lightbulb, RotateCcw } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { prefetchStudyTopic, scheduleIdlePrefetch } from "./adaptivePrefetch";
import { ConceptLabNodeProvider, useConceptLabNodeId } from "./conceptLabNodeContext";
import { useOptionalDeltaMuContext } from "./DeltaMuContext";
import {
  bankLabMissionXp,
  LAB_MISSION_DEFAULT_XP,
  labMissionBadgeKey,
  labMissionEventId,
  readCompletedLabMissionIds,
  writeCompletedLabMissionIds,
  type LabMission,
} from "./labMission";
import { playMasteryArpeggio } from "./soundEngine";
import { readLocalDeltaMuState, writeLocalDeltaMuState } from "./storage";
import { VAULT_SYNCED_EVENT } from "./vaultSync";

export { ConceptLabNodeProvider, type LabMission };

const ConceptLabCompactContext = createContext(false);
const ConceptLabSidePanelContext = createContext(false);

export function ConceptLabCompactProvider({
  value = true,
  children,
}: {
  value?: boolean;
  children: ReactNode;
}) {
  return (
    <ConceptLabCompactContext.Provider value={value}>
      {children}
    </ConceptLabCompactContext.Provider>
  );
}

/** Side-panel workbench context: stacks visual & controls cleanly and collapses Guided Checks by default. */
export function ConceptLabSidePanelProvider({
  value = true,
  children,
}: {
  value?: boolean;
  children: ReactNode;
}) {
  return (
    <ConceptLabSidePanelContext.Provider value={value}>
      {children}
    </ConceptLabSidePanelContext.Provider>
  );
}

interface ConceptLabShellProps<P = unknown> {
  title: string;
  statusText: string;
  statusTone?: "neutral" | "accent" | "ok" | "warn";
  onReset: () => void;
  visual: ReactNode;
  controls: ReactNode;
  readout: ReactNode;
  /** Optional Wave 5 playable 30s missions for this lab. */
  missions?: readonly LabMission<P>[];
  /** Live lab parameters checked against active mission win condition. */
  params?: P;
  /** Applies a mission's starting parameters back into the host lab controls. */
  onApplyParams?: (next: P) => void;
  /** Optional anchor DeltaMu nodeId used when logging +15 Intuition XP events. */
  missionNodeId?: string;
  /** Optional callback fired when a mission transitions to solved. */
  onMissionComplete?: (mission: LabMission<P>, xpAwarded: number) => void;
}

const TONE_CLASS: Record<NonNullable<ConceptLabShellProps["statusTone"]>, string> = {
  neutral: "text-[var(--muted)]",
  accent: "text-[var(--accent-text)]",
  ok: "text-[var(--ok)]",
  warn: "text-[var(--warn)]",
};

const MISSION_DIFFICULTY_LABEL: Record<1 | 2 | 3, string> = {
  1: "Warm-up",
  2: "Target",
  3: "Mastery",
};

/**
 * Whisper-Clean Atelier container for DeltaMu's interactive Concept Labs.
 * Uses only semantic CSS variables and collapses cleanly down to 375px.
 */
export function ConceptLabShell<P = unknown>({
  title,
  statusText,
  statusTone = "neutral",
  onReset,
  visual,
  controls,
  readout,
  missions,
  params,
  onApplyParams,
  missionNodeId,
  onMissionComplete,
}: ConceptLabShellProps<P>) {
  const compact = useContext(ConceptLabCompactContext);
  const sidePanel = useContext(ConceptLabSidePanelContext);
  const contextNodeId = useConceptLabNodeId();
  const practiceNodeId = missionNodeId ?? contextNodeId;
  const deltaMuCtx = useOptionalDeltaMuContext();
  const hasMissions = Boolean(!compact && missions && missions.length > 0 && params !== undefined);
  const [activeMissionIdx, setActiveMissionIdx] = useState(0);
  const [showMissionHint, setShowMissionHint] = useState(false);
  const [checksOpen, setChecksOpen] = useState(!sidePanel);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const lastWinKeyRef = useRef<string | null>(null);

  const activeMission = hasMissions
    ? missions![Math.min(activeMissionIdx, missions!.length - 1)]
    : undefined;

  useEffect(() => {
    if (!hasMissions) return;
    const refresh = () => {
      const stored = readCompletedLabMissionIds();
      const fromState = new Set(stored);
      if (deltaMuCtx?.state) {
        for (const m of missions!) {
          const evId = labMissionEventId(m.id);
          const badgeKey = labMissionBadgeKey(m.id);
          if (
            deltaMuCtx.state.completedLabMissions?.[m.id] ||
            deltaMuCtx.state.earnedBadges?.[badgeKey] ||
            deltaMuCtx.state.events.some((ev) => ev.id === evId)
          ) {
            fromState.add(m.id);
          }
        }
      }
      setCompletedIds(Array.from(fromState));
    };
    refresh();
    if (typeof window === "undefined") return;
    window.addEventListener(VAULT_SYNCED_EVENT, refresh);
    return () => window.removeEventListener(VAULT_SYNCED_EVENT, refresh);
  }, [deltaMuCtx?.state, hasMissions, missions]);

  const isLiveWin =
    activeMission !== undefined && params !== undefined
      ? Boolean(activeMission.checkWin(params))
      : false;
  const isCompleted = activeMission ? completedIds.includes(activeMission.id) || isLiveWin : false;

  useEffect(() => {
    if (!activeMission || !isLiveWin) {
      lastWinKeyRef.current = null;
      return;
    }
    if (lastWinKeyRef.current === activeMission.id) return;
    lastWinKeyRef.current = activeMission.id;

    const alreadyRecorded = completedIds.includes(activeMission.id);
    if (!alreadyRecorded) {
      const nextIds = Array.from(new Set([...completedIds, activeMission.id]));
      setCompletedIds(nextIds);
      writeCompletedLabMissionIds(nextIds);
    }

    const baseState = deltaMuCtx?.state ?? readLocalDeltaMuState();
    const banked = bankLabMissionXp(baseState, {
      missionId: activeMission.id,
      nodeId: missionNodeId,
      xpBonus: activeMission.xpBonus ?? LAB_MISSION_DEFAULT_XP,
    });

    if (banked.awarded) {
      if (deltaMuCtx) {
        deltaMuCtx.commitState(banked.state, banked.event ? [banked.event] : []);
      } else {
        writeLocalDeltaMuState(banked.state);
      }
      // Recorded quietly without arcade XP banners
    }

    playMasteryArpeggio();
    onMissionComplete?.(activeMission, banked.xpAwarded);
  }, [
    activeMission,
    completedIds,
    deltaMuCtx,
    isLiveWin,
    missionNodeId,
    onMissionComplete,
  ]);

  const selectMission = (idx: number) => {
    if (!missions || idx < 0 || idx >= missions.length) return;
    setActiveMissionIdx(idx);
    setShowMissionHint(false);

    lastWinKeyRef.current = null;
    const chosen = missions[idx];
    if (chosen && onApplyParams) {
      onApplyParams(chosen.initialParams);
    }
  };

  const nextMissionIdx =
    missions && activeMissionIdx + 1 < missions.length ? activeMissionIdx + 1 : null;

  const completedCount = missions
    ? missions.filter((m) => completedIds.includes(m.id) || (activeMission?.id === m.id && isLiveWin)).length
    : 0;
  const allChecksComplete = Boolean(
    hasMissions && missions && missions.length > 0 && completedCount === missions.length,
  );

  useEffect(() => {
    if (!allChecksComplete || !practiceNodeId || sidePanel) return;
    return scheduleIdlePrefetch(
      () => prefetchStudyTopic(practiceNodeId, { includeLab: false }),
      { dwellMs: 300 },
    );
  }, [allChecksComplete, practiceNodeId, sidePanel]);

  return (
    <div
      role="region"
      aria-label={`Interactive lab: ${title}`}
      className={
        sidePanel
          ? "@container min-w-0 max-w-full rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-3.5 sm:p-4"
          : "@container atelier-hero-sheet mt-5 min-w-0 max-w-full p-4 sm:p-6"
      }
    >
      <div className="min-w-0 space-y-1">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="flex min-w-0 flex-wrap items-baseline gap-x-1 font-mono text-[10px] uppercase leading-snug tracking-[0.14em] text-[var(--muted)]">
              <span className="shrink-0">{compact ? "Visual Explorer · " : "Interactive Visual · "}</span>
              <span className="atelier-serif text-sm font-normal normal-case tracking-tight text-[var(--ink)] sm:whitespace-nowrap">
                {title}
              </span>
            </p>
            <p className={`tabular mt-0.5 text-xs font-medium ${TONE_CLASS[statusTone]}`}>
              {statusText}
            </p>
          </div>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {activeMission && missions && sidePanel && !checksOpen ? (
        <button
          type="button"
          aria-expanded={false}
          data-testid="lab-guided-checks-toggle"
          onClick={() => setChecksOpen(true)}
          className="mt-3 flex min-h-11 w-full items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-2 text-left text-xs transition-colors hover:border-[var(--accent)] sm:min-h-9 tablet-touch:min-h-11"
        >
          <span className="font-medium text-[var(--ink)]">
            Guided checks
            <span className="ml-2 font-mono text-[11px] font-normal text-[var(--muted)]">
              {completedCount}/{missions.length} done
            </span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" aria-hidden />
        </button>
      ) : null}

      {activeMission && missions && (!sidePanel || checksOpen) ? (
        <div
          role="region"
          aria-label="Guided visual checks"
          className={[
            "mt-3.5 min-w-0 max-w-full rounded-[var(--radius)] border p-3.5 transition-colors",
            isCompleted
              ? "border-[color-mix(in_srgb,var(--ok)_40%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_6%,var(--surface-2))]"
              : "border-[var(--hairline)] bg-[var(--surface-2)]",
          ].join(" ")}
        >
          {sidePanel ? (
            <div className="mb-2 flex items-center justify-end">
              <button
                type="button"
                aria-expanded={true}
                data-testid="lab-guided-checks-toggle"
                onClick={() => setChecksOpen(false)}
                className="inline-flex min-h-11 items-center gap-1 rounded-[var(--radius)] px-2 text-[11px] font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)] sm:min-h-8 tablet-touch:min-h-11"
              >
                <span>Hide checks</span>
                <ChevronDown className="h-3.5 w-3.5 rotate-180" aria-hidden />
              </button>
            </div>
          ) : null}
          <div className="space-y-2" data-testid="lab-guided-checks-header">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                  Guided Checks
                </span>
                <span
                  data-testid="lab-guided-checks-progress"
                  className="tabular font-mono text-[11px] text-[var(--muted)]"
                >
                  {completedCount}/{missions.length} done
                </span>
              </div>

              <span
                className={[
                  "tabular inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium",
                  isCompleted
                    ? "border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[var(--surface)] text-[var(--ok)]"
                    : "border-[var(--hairline)] bg-[var(--surface)] text-[var(--muted)]",
                ].join(" ")}
              >
                {isCompleted
                  ? "Completed"
                  : `Check ${activeMission.difficulty} of ${missions.length}`}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:items-center">
              {missions.map((m, idx) => {
                const solved = completedIds.includes(m.id) || (activeMission?.id === m.id && isLiveWin);
                const selected = idx === activeMissionIdx;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => selectMission(idx)}
                    className={[
                      "atelier-press inline-flex min-h-11 items-center justify-center gap-1 rounded-[var(--radius)] border px-2 py-0.5 font-mono text-[11px] font-medium transition-colors sm:min-h-8 sm:px-2.5 tablet-touch:min-h-11",
                      selected
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                        : solved
                          ? "border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)]"
                          : "border-[var(--hairline)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]",
                    ].join(" ")}
                  >
                    {solved ? (
                      <CheckCircle2 className="h-3 w-3 shrink-0 text-[var(--ok)]" aria-hidden />
                    ) : null}
                    <span className="truncate">
                      {m.difficulty} · {MISSION_DIFFICULTY_LABEL[m.difficulty]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-2 text-xs font-semibold text-[var(--ink)]">
            <MathText text={activeMission.title} />
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink)]">
            <MathText text={activeMission.prompt} />
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMissionHint((open) => !open)}
              className="inline-flex min-h-11 items-center gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] sm:min-h-8 sm:px-2.5 tablet-touch:min-h-11"
            >
              <Lightbulb className="h-3 w-3" aria-hidden />
              <span>{showMissionHint ? "Hide hint" : "Hint"}</span>
            </button>
            {onApplyParams ? (
              <button
                type="button"
                onClick={() => {
                  lastWinKeyRef.current = null;
                  onApplyParams(activeMission.initialParams);
                }}
                className="inline-flex min-h-11 items-center gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] sm:min-h-8 sm:px-2.5 tablet-touch:min-h-11"
              >
                <span>Reset check</span>
              </button>
            ) : null}
          </div>

          {showMissionHint ? (
            <p className="mt-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 py-2 text-xs leading-relaxed text-[var(--muted)]">
              <MathText text={activeMission.hint} />
            </p>
          ) : null}

          {isCompleted ? (
            <div
              role="status"
              aria-label="Visual check takeaway"
              className="mt-2.5 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[var(--surface)] p-3"
            >
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ok)]">
                Takeaway
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink)]">
                <MathText text={activeMission.insightBridge} />
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {nextMissionIdx !== null ? (
                  <button
                    type="button"
                    onClick={() => selectMission(nextMissionIdx)}
                    className={
                      allChecksComplete && !sidePanel && practiceNodeId
                        ? "atelier-press inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] sm:min-h-9 tablet-touch:min-h-11"
                        : "atelier-press inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] sm:min-h-9 tablet-touch:min-h-11"
                    }
                  >
                    <span>Next check</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </button>
                ) : null}

                {allChecksComplete && !sidePanel && practiceNodeId ? (
                  <Link
                    href={`/session/${practiceNodeId}`}
                    data-testid="lab-practice-topic-cta"
                    data-prefetch-node={practiceNodeId}
                    onPointerEnter={() => prefetchStudyTopic(practiceNodeId, { includeLab: false })}
                    onFocus={() => prefetchStudyTopic(practiceNodeId, { includeLab: false })}
                    className="atelier-press inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-[var(--radius)] bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)] sm:min-h-9 sm:w-auto tablet-touch:min-h-11"
                  >
                    <span>Practice This Topic</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  </Link>
                ) : null}
              </div>

              {allChecksComplete ? (
                <p
                  data-testid="lab-all-checks-complete"
                  className="mt-2 text-[11px] font-medium text-[var(--ok)]"
                >
                  {sidePanel
                    ? `All ${missions.length} checks complete — ready to solve on your own.`
                    : `All ${missions.length} checks complete — jump straight into practice while the visual is fresh.`}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="mt-3.5 grid min-w-0 gap-3.5 @[580px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] @[580px]:items-start">
        <div
          data-testid="concept-lab-visual-stage"
          className={[
            "min-w-0 max-w-full overflow-hidden rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--shelf)] p-3.5",
            !compact && !sidePanel ? "md:[&_svg]:max-h-[340px] xl:[&_svg]:max-h-[380px]" : "",
          ].join(" ")}
        >
          {visual}
        </div>

        <div className="min-w-0 max-w-full space-y-3">
          <div className="@container min-w-0 max-w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-3">
            {readout}
          </div>
          <div className="min-w-0 max-w-full space-y-1">{controls}</div>
        </div>
      </div>
    </div>
  );
}

interface LabSliderProps {
  id: string;
  label: string;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (next: number) => void;
}

export function LabSlider({
  id,
  label,
  valueText,
  min,
  max,
  step,
  value,
  onChange,
}: LabSliderProps) {
  const span = max - min;
  const pct = span > 0 ? Math.max(0, Math.min(100, ((value - min) / span) * 100)) : 0;
  const stepStr = String(step);
  const decimals = stepStr.includes(".") ? stepStr.split(".")[1]!.length : 0;
  const nudge = (delta: number) => {
    const raw = Math.max(min, Math.min(max, value + delta));
    const rounded = decimals > 0 ? Number(raw.toFixed(decimals)) : Math.round(raw);
    if (Number.isFinite(rounded) && rounded !== value) onChange(rounded);
  };

  return (
    <div className="min-w-0 max-w-full">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <label htmlFor={id} className="font-mono text-[11px] font-medium text-[var(--ink)]">
          {label}
        </label>
        <span className="tabular font-mono text-xs font-semibold text-[var(--accent-text)]">
          {valueText}
        </span>
      </div>
      <div className="flex min-w-0 items-center gap-1.5">
        <button
          type="button"
          data-testid="lab-slider-dec"
          aria-label={`Decrease ${label}`}
          disabled={value <= min + 1e-9}
          onClick={() => nudge(-step)}
          className="hidden shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] font-mono text-sm font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40 tablet-touch:inline-flex tablet-touch:min-h-11 tablet-touch:min-w-11 desktop-fine:inline-flex desktop-fine:h-7 desktop-fine:w-7 desktop-fine:text-xs"
        >
          −
        </button>
        <div className="relative flex h-11 min-w-0 flex-1 items-center px-1">
          <div className="pointer-events-none relative h-1.5 w-full rounded-full bg-[var(--sunken)]">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-[var(--progress-fill)]"
              style={{ width: `${pct}%` }}
            />
          </div>
          <input
            id={id}
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            aria-valuetext={valueText}
            onChange={(event) => {
              const parsed = Number(event.target.value);
              if (Number.isFinite(parsed)) onChange(parsed);
            }}
            className="peer touch-pan-y absolute inset-0 h-11 w-full cursor-pointer opacity-0"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--surface)] bg-[var(--progress-fill)] shadow-sm ring-1 ring-[var(--focus-color)] transition-transform peer-active:scale-110 peer-focus-visible:scale-110 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--focus-color)]"
            style={{ left: `${pct}%` }}
          />
        </div>
        <button
          type="button"
          data-testid="lab-slider-inc"
          aria-label={`Increase ${label}`}
          disabled={value >= max - 1e-9}
          onClick={() => nudge(step)}
          className="hidden shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] font-mono text-sm font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40 tablet-touch:inline-flex tablet-touch:min-h-11 tablet-touch:min-w-11 desktop-fine:inline-flex desktop-fine:h-7 desktop-fine:w-7 desktop-fine:text-xs"
        >
          +
        </button>
      </div>
    </div>
  );
}

interface LabPresetButtonProps {
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}

export function LabPresetButton({ active = false, onClick, children }: LabPresetButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={
        active
          ? "atelier-press inline-flex min-h-11 items-center whitespace-nowrap rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-3 font-mono text-xs font-semibold text-[var(--accent-text)] sm:min-h-9 tablet-touch:min-h-11"
          : "atelier-press inline-flex min-h-11 items-center whitespace-nowrap rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-xs text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)] sm:min-h-9 tablet-touch:min-h-11"
      }
    >
      {children}
    </button>
  );
}

interface LabMetricRowProps {
  items: Array<{
    label: string;
    value: ReactNode;
    tone?: "ink" | "accent" | "ok" | "warn";
  }>;
}

export function LabMetricRow({ items }: LabMetricRowProps) {
  return (
    <dl className="mt-2 grid grid-cols-1 gap-x-3 gap-y-2 border-t border-[var(--hairline)] pt-2 @[16rem]:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="whitespace-normal break-words font-mono text-[11px] text-[var(--muted)]">
            {item.label}
          </dt>
          <dd
            className={[
              "tabular mt-0.5 whitespace-normal break-words font-mono text-xs font-semibold",
              item.tone === "accent"
                ? "text-[var(--accent-text)]"
                : item.tone === "ok"
                  ? "text-[var(--ok)]"
                  : item.tone === "warn"
                    ? "text-[var(--warn)]"
                    : "text-[var(--ink)]",
            ].join(" ")}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

interface SvgGridProps {
  width: number;
  height: number;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  xStep?: number;
  yStep?: number;
  xToSvg: (x: number) => number;
  yToSvg: (y: number) => number;
}

export function SvgPlotGrid({
  width,
  height,
  xMin,
  xMax,
  yMin,
  yMax,
  xStep = 1,
  yStep = 1,
  xToSvg,
  yToSvg,
}: SvgGridProps) {
  const xs: number[] = [];
  for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax + 1e-9; x += xStep) {
    xs.push(Math.round(x * 1e4) / 1e4);
  }
  const ys: number[] = [];
  for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax + 1e-9; y += yStep) {
    ys.push(Math.round(y * 1e4) / 1e4);
  }
  const axisX = xToSvg(0);
  const axisY = yToSvg(0);

  return (
    <g>
      {xs.map((x) => (
        <line
          key={`gx-${x}`}
          x1={xToSvg(x).toFixed(1)}
          y1={0}
          x2={xToSvg(x).toFixed(1)}
          y2={height}
          stroke="var(--hairline)"
          strokeWidth={0.8}
        />
      ))}
      {ys.map((y) => (
        <line
          key={`gy-${y}`}
          x1={0}
          y1={yToSvg(y).toFixed(1)}
          x2={width}
          y2={yToSvg(y).toFixed(1)}
          stroke="var(--hairline)"
          strokeWidth={0.8}
        />
      ))}
      {yMin <= 0 && yMax >= 0 ? (
        <line
          x1={0}
          y1={axisY.toFixed(1)}
          x2={width}
          y2={axisY.toFixed(1)}
          stroke="var(--ink)"
          strokeWidth={1.25}
          strokeOpacity={0.7}
        />
      ) : null}
      {xMin <= 0 && xMax >= 0 ? (
        <line
          x1={axisX.toFixed(1)}
          y1={0}
          x2={axisX.toFixed(1)}
          y2={height}
          stroke="var(--ink)"
          strokeWidth={1.25}
          strokeOpacity={0.7}
        />
      ) : null}
    </g>
  );
}
