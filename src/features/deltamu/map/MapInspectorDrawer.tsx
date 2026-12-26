"use client";

import Link from "next/link";
import { ArrowRight, Award, CheckCircle2, ChevronDown, Lock, X } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { FormulaClauses } from "../FormulaClauses";
import type { LabMissionProgress } from "../labMissionRegistry";
import type { MultistepCatalogItem } from "../multistepTypes";
import {
  getMissingMultistepPrereqs,
  getMultistepCompletion,
  isMultistepUnlocked,
} from "../multistepRegistry";
import type { ResolvedTierSentinel, TierSentinelProgress } from "../sentinels";
import {
  getBridgeCompletion,
  type CalculusBridgeCatalogItem,
  type TransferCatalogItem,
} from "../transferRegistry";
import type {
  DeltaMuState,
  DepthCompletionRecord,
  KnowledgeNode,
  MasteryStatus,
  MathTier,
  NodeMastery,
} from "../types";

export interface MapInspectorDrawerProps {
  selected: KnowledgeNode;
  selectedStatus: MasteryStatus;
  selectedRec: NodeMastery | undefined;
  statusMap: Map<string, MasteryStatus>;
  dueSet: Set<string>;
  slipIds: Set<string>;
  prereqs: readonly KnowledgeNode[];
  dependents: readonly KnowledgeNode[];
  firstMissingPrereq: KnowledgeNode | undefined;
  unitName: (tier: MathTier) => string;
  selectedFreshness: string | null;
  selectedRetention: number | null;
  selectedTransitiveFireCount: number;
  selectedSentinelCluster: ResolvedTierSentinel | null;
  selectedTierSentinel: TierSentinelProgress | null;
  selectedLabProgress: LabMissionProgress | null;
  selectedLabHref: string | null;
  selectedTransfer: TransferCatalogItem | null;
  selectedTransferCompletion: DepthCompletionRecord | null;
  selectedMultisteps: readonly MultistepCatalogItem[];
  selectedBridges: readonly CalculusBridgeCatalogItem[];
  state: DeltaMuState;
  ready: boolean;
  onSelectNode: (id: string, openInspector?: boolean) => void;
  onClose: () => void;
}

export function MapInspectorDrawer({
  selected,
  selectedStatus,
  selectedRec,
  statusMap,
  dueSet,
  slipIds,
  prereqs,
  dependents,
  firstMissingPrereq,
  unitName,
  selectedFreshness,
  selectedRetention,
  selectedTransitiveFireCount,
  selectedSentinelCluster,
  selectedTierSentinel,
  selectedLabProgress,
  selectedLabHref,
  selectedTransfer,
  selectedTransferCompletion,
  selectedMultisteps,
  selectedBridges,
  state,
  ready,
  onSelectNode,
  onClose,
}: MapInspectorDrawerProps) {
  const isDue = dueSet.has(selected.id) || slipIds.has(selected.id);
  const statusLabel = isDue
    ? "Due"
    : selectedStatus === "mastered"
      ? "Mastered"
      : selectedStatus === "learning"
        ? `${selectedRec?.masteryScore ?? 0}% done`
        : selectedStatus === "locked"
          ? "Locked"
          : "Ready";
  const pillTone = isDue
    ? "border-[var(--ochre)]/45 text-[var(--ochre)]"
    : selectedStatus === "mastered"
      ? "border-[var(--ok)]/45 text-[var(--ok)]"
      : selectedStatus === "locked"
        ? "border-[var(--hairline)] text-[var(--muted)]"
        : "border-[var(--accent)]/45 text-[var(--accent-text)]";

  const primaryCta =
    selectedStatus === "locked" && firstMissingPrereq
      ? {
          href: `/session/${firstMissingPrereq.id}`,
          label: `Start ${firstMissingPrereq.shortTitle} First`,
        }
      : selectedStatus === "mastered"
        ? {
            href: `/session/${selected.id}?mode=review`,
            label: isDue ? "Review Topic" : "Practice Again",
          }
        : selectedStatus === "learning"
          ? {
              href: `/session/${selected.id}`,
              label: "Continue Lesson",
            }
          : {
              href: `/session/${selected.id}`,
              label: "Start Lesson",
            };

  return (
    <div
      key={selected.id}
      className="malex-sheet-swap flex flex-col gap-4"
      data-testid="map-topic-drawer"
    >
      {/* Top Meta + Status + Close */}
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-medium text-[var(--muted)]">
          Unit {selected.tier} · {unitName(selected.tier)}
        </span>
        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`rounded-full border bg-[var(--bg)] px-2.5 py-0.5 text-[11px] font-medium ${pillTone}`}
          >
            {statusLabel}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close topic details"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] sm:h-10 sm:w-10"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>

      {/* Title & Formula */}
      <div>
        <h2 className="atelier-serif text-2xl leading-tight text-[var(--ink)]">
          {selected.title}
        </h2>
        {selected.formula ? (
          <div className="mt-3 min-w-0 max-w-full overflow-x-auto rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--shelf)] px-4 py-3.5 text-center">
            <FormulaClauses
              formula={selected.formula}
              display
              className="flex min-w-0 flex-wrap items-baseline justify-center gap-x-5 gap-y-2 text-base text-[var(--ink)]"
            />
          </div>
        ) : null}
      </div>

      {/* Primary CTA — Always immediately visible above the fold */}
      <div className="space-y-2">
        <Link
          href={primaryCta.href}
          data-testid="map-drawer-primary-cta"
          className="atelier-press flex min-h-12 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] outline-none transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-color)]"
        >
          <span>{primaryCta.label}</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
        </Link>
        {selectedStatus === "locked" && firstMissingPrereq ? (
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            Finish{" "}
            <span className="font-medium text-[var(--ink)]">{firstMissingPrereq.shortTitle}</span>{" "}
            first to unlock this lesson.
          </p>
        ) : null}
      </div>

      {/* Core Idea */}
      <div className="border-t border-[var(--hairline)] pt-3.5">
        <p className="text-sm leading-relaxed text-[var(--ink)]">
          <MathText text={selected.idea} />
        </p>
        {selected.tier >= 7 && selected.calculusBridge ? (
          <p className="mt-2.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/60 px-3 py-2 text-xs leading-relaxed text-[var(--muted)]">
            <span className="mr-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink)]">
              Calculus connection
            </span>
            <MathText text={selected.calculusBridge} />
          </p>
        ) : null}
      </div>

      {/* Secondary Plain-English Actions */}
      <div className="space-y-2 border-t border-[var(--hairline)] pt-3.5">
        {selectedLabProgress && selectedLabHref ? (
          <Link
            href={selectedLabHref}
            data-testid="map-folio-visual-link"
            className="flex min-h-11 w-full items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-2 text-sm font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)]"
          >
            <span>Visual →</span>
            {selectedLabProgress.completed > 0 ? (
              <span className="tabular font-mono text-[11px] text-[var(--ok)]">
                {selectedLabProgress.completed}/{selectedLabProgress.total} done
              </span>
            ) : (
              <span className="text-xs text-[var(--muted)]">Interactive</span>
            )}
          </Link>
        ) : null}

        {selectedTransfer && selectedStatus !== "locked" ? (
          <Link
            href={`/session/${encodeURIComponent(selected.id)}?mode=review&transfer=1`}
            data-testid="map-folio-transfer-link"
            data-completed={selectedTransferCompletion ? "true" : "false"}
            title={selectedTransfer.title}
            className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-[var(--radius)] border px-3.5 py-2 text-sm font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] ${
              selectedTransferCompletion
                ? "border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_5%,var(--surface-2))]"
                : "border-[var(--hairline)] bg-[var(--surface-2)]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              {selectedTransferCompletion ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--ok)]" aria-hidden />
              ) : null}
              <span className="min-w-0 truncate">Extra Challenge →</span>
            </span>
            {selectedTransferCompletion ? (
              <span className="tabular shrink-0 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ok)]">
                Cleared · {selectedTransferCompletion.bestAccuracyPct}%
              </span>
            ) : null}
          </Link>
        ) : null}

        {selectedStatus !== "locked"
          ? selectedMultisteps.map((ms, idx) => {
              const msCompletion = ready ? getMultistepCompletion(state, ms.slug) : null;
              const msUnlocked = ready ? isMultistepUnlocked(ms, state) : false;
              const msMissing = ready
                ? getMissingMultistepPrereqs(ms, state).length
                : ms.requiredNodeIds.length;
              const msReadyCount = ms.requiredNodeIds.length - msMissing;
              return (
                <Link
                  key={ms.slug}
                  href={`/session/multistep/${encodeURIComponent(ms.slug)}`}
                  data-testid={
                    idx === 0 ? "map-folio-multistep-link" : `map-folio-multistep-link-${idx}`
                  }
                  data-completed={msCompletion ? "true" : "false"}
                  data-unlocked={msUnlocked ? "true" : "false"}
                  title={ms.title}
                  className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-[var(--radius)] border px-3.5 py-2 text-sm font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] ${
                    msCompletion
                      ? "border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_5%,var(--surface-2))]"
                      : "border-[var(--hairline)] bg-[var(--surface-2)]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    {msCompletion ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--ok)]" aria-hidden />
                    ) : !msUnlocked ? (
                      <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" aria-hidden />
                    ) : null}
                    <span className="min-w-0 line-clamp-2 leading-snug">{ms.title} →</span>
                  </span>
                  <span
                    className={`tabular shrink-0 font-mono text-[10px] uppercase tracking-[0.08em] ${
                      msCompletion
                        ? "text-[var(--ok)]"
                        : msUnlocked
                          ? "text-[var(--accent-text)]"
                          : "text-[var(--muted)]"
                    }`}
                  >
                    {msCompletion
                      ? `Cleared · ${msCompletion.bestAccuracyPct}%`
                      : msUnlocked
                        ? "Multi-Step"
                        : `${msReadyCount}/${ms.requiredNodeIds.length} ready`}
                  </span>
                </Link>
              );
            })
          : null}

        {selectedStatus !== "locked" && selected.tier >= 7
          ? selectedBridges.map((bridge, idx) => {
              const bridgeCompletion = ready ? getBridgeCompletion(state, bridge.slug) : null;
              return (
                <Link
                  key={bridge.slug}
                  href={`/session/${encodeURIComponent(bridge.calcNodeId)}?mode=review&bridge=${encodeURIComponent(bridge.slug)}`}
                  data-testid={idx === 0 ? "map-folio-bridge-link" : `map-folio-bridge-link-${idx}`}
                  data-completed={bridgeCompletion ? "true" : "false"}
                  title={bridge.title}
                  className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-[var(--radius)] border px-3.5 py-2 text-sm font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] ${
                    bridgeCompletion
                      ? "border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_5%,var(--surface-2))]"
                      : "border-[var(--hairline)] bg-[var(--surface-2)]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    {bridgeCompletion ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--ok)]" aria-hidden />
                    ) : null}
                    <span className="min-w-0 truncate">{bridge.title} →</span>
                  </span>
                  <span
                    className={`tabular shrink-0 font-mono text-[10px] uppercase tracking-[0.08em] ${
                      bridgeCompletion ? "text-[var(--ok)]" : "text-[var(--accent-text)]"
                    }`}
                  >
                    {bridgeCompletion
                      ? `Cleared · ${bridgeCompletion.bestAccuracyPct}%`
                      : "Calculus Preview"}
                  </span>
                </Link>
              );
            })
          : null}

        <Link
          href={`/notebook?node=${selected.id}`}
          className="flex min-h-11 w-full items-center justify-between rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)]"
        >
          <span>Notes</span>
          <span className="text-xs text-[var(--muted)]">Guide &amp; notes →</span>
        </Link>
      </div>

      {/* Builds on */}
      <div className="border-t border-[var(--hairline)] pt-3.5">
        <p className="text-xs font-medium text-[var(--muted)]">
          Builds on{prereqs.length > 0 ? ` (${prereqs.length})` : ""}
        </p>
        {prereqs.length === 0 ? (
          <p className="mt-1.5 text-xs text-[var(--muted)]">
            Starting topic — no earlier lessons needed.
          </p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {prereqs.map((p) => {
              const done = statusMap.get(p.id) === "mastered";
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectNode(p.id, true)}
                  className={[
                    "inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border px-2.5 py-1 text-xs transition-colors sm:min-h-9",
                    done
                      ? "border-[var(--ok)]/40 bg-[var(--bg)] text-[var(--ok)]"
                      : "border-[var(--hairline)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--accent)]",
                  ].join(" ")}
                >
                  {done ? (
                    <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden />
                  ) : (
                    <Lock className="h-3 w-3 shrink-0 text-[var(--muted)]" aria-hidden />
                  )}
                  <span>{p.shortTitle}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Unlocks */}
      {dependents.length > 0 ? (
        <div className="border-t border-[var(--hairline)] pt-3.5">
          <p className="text-xs font-medium text-[var(--muted)]">Unlocks ({dependents.length})</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {dependents.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onSelectNode(d.id, true)}
                className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] sm:min-h-9"
              >
                {d.shortTitle}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Smart Review Reach + Unit Check */}
      {selectedTransitiveFireCount > 0 || (selectedSentinelCluster && selectedTierSentinel) ? (
        <div className="space-y-2.5 border-t border-[var(--hairline)] pt-3.5">
          {selectedTransitiveFireCount > 0 ? (
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              Also refreshes {selectedTransitiveFireCount} earlier{" "}
              {selectedTransitiveFireCount === 1 ? "skill" : "skills"} automatically.
            </p>
          ) : null}

          {selectedSentinelCluster && selectedTierSentinel ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ochre)_35%,var(--hairline))] bg-[var(--surface-2)] px-3 py-2.5">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ochre)]">
                  <Award className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span>Unit {selectedSentinelCluster.tier} Mastery Check</span>
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  {selectedSentinelCluster.shortTitle}
                </p>
              </div>
              {selectedTierSentinel.status === "ready" ? (
                <Link
                  href={selectedTierSentinel.href}
                  className="inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius)] bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] sm:min-h-9"
                >
                  Start Check →
                </Link>
              ) : selectedTierSentinel.status === "cleared" ? (
                <span className="font-mono text-[11px] font-semibold text-[var(--ok)]">
                  Passed ✓
                </span>
              ) : (
                <span className="tabular font-mono text-[11px] text-[var(--muted)]">
                  {selectedTierSentinel.pct}% ready
                </span>
              )}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Progress stats (only shown once practiced) */}
      {selectedRec ? (
        <div className="border-t border-[var(--hairline)] pt-3.5">
          <div className="tabular grid grid-cols-3 gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-2.5 text-center font-mono text-xs">
            <div>
              <div className="text-[10px] text-[var(--muted)]">Solved</div>
              <div className="font-semibold text-[var(--ink)]">{selectedRec.reps}</div>
            </div>
            <div>
              <div className="text-[10px] text-[var(--muted)]">Memory</div>
              <div className="font-semibold text-[var(--ink)]">
                {selectedRetention === null ? "—" : `${selectedRetention}%`}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[var(--muted)]">Avg Pace</div>
              <div className="font-semibold text-[var(--ink)]">
                {selectedRec.avgResponseMs
                  ? `${(selectedRec.avgResponseMs / 1000).toFixed(1)}s`
                  : `${selected.targetSeconds}s`}
              </div>
            </div>
          </div>
          {selectedFreshness ? (
            <p className="mt-1.5 text-center text-xs text-[var(--muted)]">{selectedFreshness}</p>
          ) : null}
        </div>
      ) : null}

      {/* Optional Collapsible Worked Examples */}
      {selected.workedExamples.length > 0 ? (
        <details className="group border-t border-[var(--hairline)] pt-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-[var(--radius)] text-xs font-medium text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9 [&::-webkit-details-marker]:hidden">
            <span>Worked examples ({selected.workedExamples.length})</span>
            <ChevronDown
              className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
              aria-hidden
            />
          </summary>
          <ol className="mt-2.5 space-y-3">
            {selected.workedExamples.map((example) => (
              <li key={example.title} className="min-w-0">
                <p className="text-xs font-semibold text-[var(--ink)]">{example.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                  <MathText text={example.prompt} />
                </p>
                <ol className="mt-1 list-decimal space-y-1 pl-4 text-xs leading-relaxed text-[var(--muted)]">
                  {example.steps.map((step, index) => (
                    <li key={`${example.title}-${index}`} className="min-w-0">
                      <MathText text={step} />
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ol>
        </details>
      ) : null}
    </div>
  );
}
