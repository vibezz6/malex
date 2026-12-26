"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Award, CheckCircle2, ChevronDown, ChevronRight, Lock, RefreshCw, Sparkles } from "lucide-react";
import { SECTOR_NAME } from "./UniverseAtlas";
import { hasConceptLab } from "./conceptLabRegistry";
import { hasMultistepCatalogForNode } from "./multistepRegistry";
import { hasCalculusBridgeForNode, hasTransferCatalogForNode } from "./transferRegistry";
import { getAncestors, getDependents, getNode, TIER_LABELS } from "./graph";
import { vaultQueryMatches } from "./vaultFocus";
import type { TierSentinelProgress } from "./sentinels";
import { ALL_TIERS, type KnowledgeNode, type MasteryStatus, type MathTier, type NodeMastery } from "./types";
import type { NodeVisibility } from "./unlocks";

const W = 960;
const PAD_X = 20;
const HEADER_H = 38;
const CARD_H = 56;
const SUBROW_GAP = 22;
const TIER_BOTTOM_PAD = 24;
const COLLAPSED_ROW = 46;

export interface SealedTierGate {
  tier: MathTier;
  label: string;
  shortLabel?: string;
  count?: number;
}

interface NodeSpot {
  x: number;
  y: number;
  cardW: number;
  row: number;
  subRows: number;
}

function layoutNodes(
  nodes: readonly KnowledgeNode[],
  displayTiers: readonly MathTier[],
  collapsedTiers: ReadonlySet<MathTier>,
) {
  const pos = new Map<string, NodeSpot>();
  const headerY = new Map<MathTier, number>();
  let cursor = 10;
  const span = W - PAD_X * 2;

  for (const tier of displayTiers) {
    headerY.set(tier, cursor);
    if (collapsedTiers.has(tier)) {
      cursor += COLLAPSED_ROW;
      continue;
    }
    const group = nodes.filter((node) => node.tier === tier);
    const colsPerRow = group.length > 6 ? 5 : Math.max(1, group.length);
    const subRows = Math.max(1, Math.ceil(group.length / colsPerRow));
    const startY = cursor + HEADER_H;

    for (let r = 0; r < subRows; r += 1) {
      const rowNodes = group.slice(r * colsPerRow, (r + 1) * colsPerRow);
      const count = rowNodes.length;
      const maxCols = Math.max(count, Math.min(group.length, colsPerRow));
      const slotW = span / Math.max(1, maxCols);
      const cardW = Math.min(182, Math.max(132, slotW - 14));
      const rowSpan = slotW * count;
      const rowLeft = PAD_X + (span - rowSpan) / 2;
      const y = startY + CARD_H / 2 + r * (CARD_H + SUBROW_GAP);

      rowNodes.forEach((node, idx) => {
        const x = rowLeft + (idx + 0.5) * slotW;
        pos.set(node.id, { x, y, cardW, row: r, subRows });
      });
    }

    cursor = startY + subRows * CARD_H + (subRows - 1) * SUBROW_GAP + TIER_BOTTOM_PAD;
  }
  return { pos, headerY, chartH: Math.max(64, cursor + 12) };
}

/** Signed BFS distance from a focus node: negative upstream, positive downstream. */
export function corridorDistances(focusId: string): Map<string, number> {
  const dist = new Map<string, number>();
  dist.set(focusId, 0);
  for (const ancestor of getAncestors(focusId)) {
    const prev = dist.get(ancestor.nodeId);
    if (prev === undefined || -ancestor.depth > prev) dist.set(ancestor.nodeId, -ancestor.depth);
  }
  const queue: Array<{ id: string; depth: number }> = [{ id: focusId, depth: 0 }];
  const seen = new Set([focusId]);
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const dependent of getDependents(cur.id)) {
      if (seen.has(dependent.id)) continue;
      seen.add(dependent.id);
      dist.set(dependent.id, cur.depth + 1);
      queue.push({ id: dependent.id, depth: cur.depth + 1 });
    }
  }
  return dist;
}

function formatMasteredSummaryLabel(tiers: readonly MathTier[]): string {
  const first = tiers[0];
  const last = tiers[tiers.length - 1];
  if (first === undefined || last === undefined) return "Mastered ✓";
  if (first === last) return `Unit ${first} · Mastered ✓`;
  return `Units ${first}–${last} · Mastered ✓`;
}

export function SkillTreeCanvas({
  nodes,
  statusMap,
  dueSet,
  slipSet,
  selectedId,
  hoveredId,
  query,
  filter,
  tierFilter,
  pathOn,
  onTogglePath,
  onSelect,
  onHover,
  domainLabel,
  fogActive = false,
  visibilityById,
  unlockHint,
  sealedGates = [],
  activeId = null,
  masteryMap,
  sentinelProgressByTier,
  sentinelNodeIds,
  drawerOpen = false,
  nextReadyId = null,
  collapseCommand,
  onAllCollapsedChange,
}: {
  nodes: readonly KnowledgeNode[];
  statusMap: Map<string, MasteryStatus>;
  dueSet: Set<string>;
  slipSet: Set<string>;
  selectedId: string;
  hoveredId: string | null;
  query: string;
  filter: "all" | "ready" | "mastered" | "due" | "has-lab" | "has-transfer" | "has-multistep" | "has-bridge";
  tierFilter: "all" | MathTier;
  pathOn: boolean;
  onTogglePath: () => void;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  domainLabel: (node: KnowledgeNode) => string;
  fogActive?: boolean;
  visibilityById?: Readonly<Record<string, NodeVisibility>>;
  unlockHint?: (nodeId: string) => string;
  sealedGates?: readonly SealedTierGate[];
  /** Hovered or inspector-selected node driving dependency isolation; null keeps edges whisper-subtle. */
  activeId?: string | null;
  masteryMap?: Readonly<Record<string, NodeMastery>>;
  sentinelProgressByTier?: ReadonlyMap<MathTier, TierSentinelProgress>;
  sentinelNodeIds?: ReadonlySet<string>;
  drawerOpen?: boolean;
  /** Primary next-ready topic id for calm frontier pull highlight. */
  nextReadyId?: string | null;
  /** Toolbar expand/collapse command with monotonic nonce. */
  collapseCommand?: { mode: "expand-active" | "collapse-all"; nonce: number } | null;
  /** Reports whether every shown unit is currently collapsed so the toolbar toggle stays synced. */
  onAllCollapsedChange?: (allCollapsed: boolean) => void;
}) {
  const [focusId, setFocusId] = useState<string | null>(null);
  const [userCollapsed, setUserCollapsed] = useState<ReadonlySet<MathTier> | null>(null);
  const [laneFocusTier, setLaneFocusTier] = useState<MathTier | null>(null);
  const sealedTierSet = useMemo(() => new Set(sealedGates.map((gate) => gate.tier)), [sealedGates]);
  const shownTiers = useMemo(() => {
    if (!fogActive) return ALL_TIERS.filter((tier) => nodes.some((node) => node.tier === tier));
    return ALL_TIERS.filter((tier) => {
      if (sealedTierSet.has(tier)) return false;
      return nodes.some((node) => node.tier === tier && visibilityById?.[node.id] !== "sealed");
    });
  }, [sealedTierSet, fogActive, nodes, visibilityById]);

  const isTierMastered = useCallback(
    (tier: MathTier) => {
      const tierNodes = nodes.filter((node) => node.tier === tier);
      return tierNodes.length > 0 && tierNodes.every((node) => statusMap.get(node.id) === "mastered");
    },
    [nodes, statusMap],
  );

  const activeFrontierTier = useMemo(
    () => shownTiers.find((tier) => !isTierMastered(tier)) ?? shownTiers[0],
    [isTierMastered, shownTiers],
  );

  const autoCollapsedTiers = useMemo(() => {
    // Auto-expand all matching units when searching or filtering by unit/status/mode.
    if (tierFilter !== "all" || filter !== "all" || query.trim().length > 0) {
      return new Set<MathTier>();
    }
    // Keep the learner's current working unit (Unit 1 on Day 0) open by default so the map feels immediately alive.
    const collapsed = new Set<MathTier>(shownTiers);
    if (activeFrontierTier !== undefined) {
      collapsed.delete(activeFrontierTier);
    }
    return collapsed;
  }, [activeFrontierTier, filter, query, shownTiers, tierFilter]);

  const collapsedTiers = userCollapsed ?? autoCollapsedTiers;
  const setCollapsedTiers = useCallback(
    (
      updater:
        | ReadonlySet<MathTier>
        | ((current: ReadonlySet<MathTier>) => ReadonlySet<MathTier>),
    ) => {
      setUserCollapsed((prev) => {
        const current = prev ?? autoCollapsedTiers;
        return typeof updater === "function" ? updater(current) : updater;
      });
    },
    [autoCollapsedTiers],
  );

  // Group leading collapsed mastered tiers into one slim summary bar for zero mental fog.
  const leadingMasteredCollapsed = useMemo(() => {
    const grouped: MathTier[] = [];
    for (const tier of shownTiers) {
      if (collapsedTiers.has(tier) && isTierMastered(tier)) {
        grouped.push(tier);
      } else {
        break;
      }
    }
    return grouped;
  }, [collapsedTiers, isTierMastered, shownTiers]);

  const leadingGroupedSet = useMemo(
    () => new Set<MathTier>(leadingMasteredCollapsed),
    [leadingMasteredCollapsed],
  );

  const leadingMasteredNodeCount = useMemo(
    () => nodes.filter((node) => leadingGroupedSet.has(node.tier)).length,
    [leadingGroupedSet, nodes],
  );

  const displayTiers = useMemo(
    () => shownTiers.filter((tier) => !leadingGroupedSet.has(tier)),
    [leadingGroupedSet, shownTiers],
  );

  const visibleNodes = useMemo(
    () =>
      nodes.filter((node) => {
        if (!displayTiers.includes(node.tier)) return false;
        if (collapsedTiers.has(node.tier)) return false;
        if (fogActive && visibilityById?.[node.id] === "sealed") return false;
        return true;
      }),
    [collapsedTiers, displayTiers, fogActive, nodes, visibilityById],
  );

  const { pos, headerY, chartH } = useMemo(
    () => layoutNodes(visibleNodes, displayTiers, collapsedTiers),
    [collapsedTiers, displayTiers, visibleNodes],
  );
  const tierY = (tier: MathTier) => headerY.get(tier) ?? 0;
  const selectedTier = nodes.find((node) => node.id === selectedId)?.tier;
  const corridorId = hoveredId ?? focusId ?? activeId;
  const corridor = useMemo(
    () => (corridorId ? corridorDistances(corridorId) : null),
    [corridorId],
  );

  const toggleTier = (tier: MathTier) => {
    setCollapsedTiers((current) => {
      const next = new Set(current);
      if (next.has(tier)) next.delete(tier);
      else next.add(tier);
      return next;
    });
  };

  const expandMasteredSummary = () => {
    setCollapsedTiers((current) => {
      const next = new Set(current);
      for (const tier of leadingMasteredCollapsed) next.delete(tier);
      return next;
    });
  };

  useEffect(() => {
    if (filter !== "all" || query.trim().length > 0) {
      setUserCollapsed(null);
    }
  }, [filter, query]);

  useEffect(() => {
    if (tierFilter === "all") return;
    setCollapsedTiers((current) => {
      if (!current.has(tierFilter)) return current;
      const next = new Set(current);
      next.delete(tierFilter);
      return next;
    });
    document.getElementById(`skill-tier-${tierFilter}`)?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [setCollapsedTiers, tierFilter]);

  const dimmed = (node: KnowledgeNode) => {
    const status = statusMap.get(node.id) ?? "locked";
    if (laneFocusTier !== null && node.tier !== laneFocusTier) return true;
    if (tierFilter !== "all" && node.tier !== tierFilter) return true;
    if (query.trim() && !vaultQueryMatches(query, node, domainLabel(node))) return true;
    if (filter === "ready") return status !== "available" && status !== "learning";
    if (filter === "mastered") return status !== "mastered";
    if (filter === "due") return !dueSet.has(node.id) && !slipSet.has(node.id);
    if (filter === "has-lab") return !hasConceptLab(node.id);
    if (filter === "has-transfer") return !hasTransferCatalogForNode(node.id);
    if (filter === "has-multistep") return !hasMultistepCatalogForNode(node.id);
    if (filter === "has-bridge") return !hasCalculusBridgeForNode(node.id);
    return false;
  };

  const lastCommandNonceRef = useRef(0);
  useEffect(() => {
    if (!collapseCommand || collapseCommand.nonce === lastCommandNonceRef.current) return;
    lastCommandNonceRef.current = collapseCommand.nonce;
    if (collapseCommand.mode === "collapse-all") {
      setUserCollapsed(new Set<MathTier>(shownTiers));
    } else {
      const next = new Set<MathTier>(shownTiers);
      if (activeFrontierTier !== undefined) next.delete(activeFrontierTier);
      setUserCollapsed(next);
    }
  }, [activeFrontierTier, collapseCommand, shownTiers]);

  const allShownCollapsed = useMemo(
    () => shownTiers.length > 0 && shownTiers.every((tier) => collapsedTiers.has(tier)),
    [collapsedTiers, shownTiers],
  );
  useEffect(() => {
    onAllCollapsedChange?.(allShownCollapsed);
  }, [allShownCollapsed, onAllCollapsedChange]);

  void onTogglePath;

  return (
    <div role="region" aria-label="Skill tree" className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-[var(--bg)] lg:h-full">

      <div data-testid="skill-tree-scroll" className="overscroll-contain relative min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
        {leadingMasteredCollapsed.length > 0 ? (
          <div className="px-3 pt-3 sm:px-5">
            <button
              type="button"
              onClick={expandMasteredSummary}
              aria-expanded={false}
              className="flex min-h-11 w-full items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--ok)]/35 bg-[var(--surface)] px-3.5 py-2 text-left transition-colors hover:border-[var(--ok)] hover:bg-[var(--surface-2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] sm:min-h-10"
            >
              <span className="flex min-w-0 items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ok)]" aria-hidden />
                <span className="truncate font-mono text-xs font-medium tracking-[0.04em] text-[var(--ink)]">
                  {formatMasteredSummaryLabel(leadingMasteredCollapsed)}
                </span>
                <span className="tabular shrink-0 rounded-full border border-[var(--ok)]/35 bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] text-[var(--ok)]">
                  {leadingMasteredNodeCount}/{leadingMasteredNodeCount}
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
                <span>Expand</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden />
              </span>
            </button>
          </div>
        ) : null}

        {/* Mobile readable accordion list (zero truncated node stubs) */}
        <div className="space-y-2.5 px-3 py-3 md:hidden">
          {displayTiers.map((tier) => {
            const tierNodesFull = nodes.filter((node) => node.tier === tier);
            const tierNodesAll = tierNodesFull.filter(
              (node) => !fogActive || visibilityById?.[node.id] !== "sealed",
            );
            const filteredTierNodes = tierNodesAll.filter((node) => !dimmed(node));
            const masteredCount = tierNodesFull.filter((node) => statusMap.get(node.id) === "mastered").length;
            const dueCount = tierNodesFull.filter((node) => dueSet.has(node.id) || slipSet.has(node.id)).length;
            const isCollapsed = collapsedTiers.has(tier);
            const allMastered = tierNodesFull.length > 0 && masteredCount === tierNodesFull.length;
            const title = SECTOR_NAME[tier] ?? TIER_LABELS[tier].title;
            return (
              <section
                key={`mobile-tier-${tier}`}
                className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)]"
              >
                <div className="flex min-h-12 items-center justify-between gap-2 px-3 py-1.5">
                  <button
                    type="button"
                    aria-expanded={!isCollapsed}
                    onClick={() => toggleTier(tier)}
                    className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    {allMastered ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ok)]" aria-hidden />
                    ) : isCollapsed ? (
                      <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden />
                    )}
                    <span className="atelier-serif truncate text-base text-[var(--ink)]">
                      Unit {tier} · {title}
                    </span>
                  </button>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      data-testid={`mobile-tier-count-${tier}`}
                      className={`tabular font-mono text-xs ${allMastered ? "text-[var(--ok)]" : "text-[var(--muted)]"}`}
                    >
                      {masteredCount}/{tierNodesFull.length}
                    </span>
                    {dueCount > 0 ? (
                      <span className="rounded-full border border-[var(--ochre)]/40 px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--ochre)]">
                        {dueCount} due
                      </span>
                    ) : null}
                    {(() => {
                      const sentinel = sentinelProgressByTier?.get(tier);
                      if (sentinel?.status === "cleared") {
                        return (
                          <Link
                            href={sentinel.href}
                            data-unit-check-tier={tier}
                            data-unit-check-state="cleared"
                            aria-label={`Unit ${tier} Mastery Check Passed — retake`}
                            className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-[var(--ok)]/40 bg-[color-mix(in_srgb,var(--ok)_8%,var(--surface))] px-2.5 py-0.5 font-mono text-[10px] font-medium text-[var(--ok)]"
                          >
                            <Award className="h-3 w-3" aria-hidden />
                            <span>Check ✓</span>
                          </Link>
                        );
                      }
                      if (sentinel?.status === "ready") {
                        return (
                          <Link
                            href={sentinel.href}
                            data-unit-check-tier={tier}
                            data-unit-check-state="ready"
                            aria-label={`Take Unit ${tier} Mastery Check`}
                            className="atelier-press inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-[var(--accent)] bg-[var(--accent)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)]"
                          >
                            <Award className="h-3 w-3" aria-hidden />
                            <span>Unit Check</span>
                          </Link>
                        );
                      }
                      return (
                        <Link
                          href={`/session/quiz?tier=${tier}`}
                          data-unit-check-tier={tier}
                          data-unit-check-state="locked"
                          aria-label={`Unit ${tier} Check (upcoming)`}
                          title={`Master Unit ${tier} topics to unlock the full Unit Check, or try a practice checkpoint`}
                          className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)]/70 px-2.5 py-0.5 font-mono text-[10px] font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)]/40 hover:text-[var(--ink)]"
                        >
                          <Lock className="h-3 w-3 shrink-0 opacity-75" aria-hidden />
                          <span>Unit Check</span>
                        </Link>
                      );
                    })()}
                  </div>
                </div>
                {!isCollapsed ? (
                  <ul className="space-y-1.5 border-t border-[var(--hairline)] bg-[var(--bg)]/50 p-2">
                    {filteredTierNodes.map((node) => {
                      const status = statusMap.get(node.id) ?? "locked";
                      const repair = dueSet.has(node.id) || slipSet.has(node.id);
                      const isSlip = slipSet.has(node.id);
                      const isFrontier = status === "available" || status === "learning";
                      const isMastered = status === "mastered";
                      const isSelected = node.id === selectedId;
                      return (
                        <li key={`mobile-node-${node.id}`}>
                          <button
                            type="button"
                            onClick={() => onSelect(node.id)}
                            className={[
                              "flex min-h-12 w-full items-center justify-between gap-3 rounded-[var(--radius)] border px-3 py-2 text-left transition-colors",
                              isSelected
                                ? "border-[var(--accent)] bg-[var(--surface-2)] ring-1 ring-[var(--accent)]"
                                : isFrontier
                                  ? "border-[var(--accent)] bg-[var(--surface-2)] hover:bg-[var(--accent-soft)]"
                                  : isMastered && !repair
                                    ? "border-[var(--ok)]/40 bg-[var(--surface)] hover:border-[var(--ok)]"
                                    : repair
                                      ? "border-[var(--ochre)]/50 bg-[var(--surface-2)]"
                                      : "border-[var(--hairline)] bg-[var(--surface)] hover:border-[var(--accent)]/50",
                            ].join(" ")}
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <CardStatusIcon status={status} repair={repair} />
                              <span
                                className={[
                                  "min-w-0 break-words text-sm font-medium",
                                  status === "locked" ? "text-[var(--muted)]" : "text-[var(--ink)]",
                                ].join(" ")}
                              >
                                {node.title}
                                {sentinelNodeIds?.has(node.id) ? (
                                  <span
                                    title="Unit Check Topic"
                                    className="ml-1.5 inline-block font-mono text-[10px] text-[var(--ochre)]"
                                    aria-label="Unit check topic"
                                  >
                                    ◆
                                  </span>
                                ) : null}
                              </span>
                            </span>
                            <span
                              className={
                                isSlip
                                  ? "shrink-0 rounded-[6px] border border-[var(--warn)]/40 px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--warn)]"
                                  : repair
                                    ? "shrink-0 rounded-[6px] border border-[var(--ochre)]/40 px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--ochre)]"
                                    : isFrontier
                                      ? "shrink-0 rounded-[6px] bg-[var(--accent)] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-[var(--accent-fg)]"
                                      : isMastered
                                        ? "shrink-0 font-mono text-[10px] uppercase text-[var(--ok)]"
                                        : "shrink-0 font-mono text-[10px] uppercase text-[var(--muted)]"
                              }
                            >
                              {isSlip
                                ? "Repair"
                                : repair
                                  ? "Due"
                                  : isFrontier
                                    ? "Start →"
                                    : isMastered
                                      ? "Mastered"
                                      : "Locked"}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                    {filteredTierNodes.length === 0 ? (
                      <li className="px-3 py-2.5 text-xs text-[var(--muted)]">No topics match current filter.</li>
                    ) : null}
                  </ul>
                ) : null}
              </section>
            );
          })}
        </div>

        {/* Desktop interactive card canvas + subtle dependency curves */}
        <div className="relative hidden md:block" style={{ height: chartH }}>
          <svg
            viewBox={`0 0 ${W} ${chartH}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 z-[var(--z-canvas-edges)] h-full w-full"
            aria-hidden
          >
            <defs>
              <marker id="dag-arrow-ok" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M 0 1 L 7 4 L 0 7 z" fill="var(--ok)" />
              </marker>
              <marker id="dag-arrow-accent" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M 0 1 L 7 4 L 0 7 z" fill="var(--accent)" />
              </marker>
            </defs>
            {displayTiers.map((tier) => {
              const y = tierY(tier);
              return (
                <line
                  key={tier}
                  x1={16}
                  x2={W - 16}
                  y1={y}
                  y2={y}
                  stroke="var(--hairline)"
                  strokeWidth={1}
                />
              );
            })}
            {visibleNodes.flatMap((node) =>
              node.prerequisites.map((pid) => {
                const from = pos.get(pid);
                const to = pos.get(node.id);
                const fromNode = getNode(pid);
                if (!from || !to || !fromNode) return null;
                const fromStatus = statusMap.get(pid) ?? "locked";
                const sameY = Math.abs(from.y - to.y) < 4;
                const y1 = sameY ? from.y : from.y + CARD_H / 2 - 4;
                const y2 = sameY ? to.y : to.y - CARD_H / 2 + 4;
                const mid = (y1 + y2) / 2;
                const d = sameY
                  ? `M ${from.x} ${from.y} Q ${(from.x + to.x) / 2} ${from.y - 26}, ${to.x} ${to.y}`
                  : `M ${from.x} ${y1} C ${from.x} ${mid}, ${to.x} ${mid}, ${to.x} ${y2}`;
                const track = pathOn && fromNode.tier <= 9 && node.tier <= 9 && fromStatus === "mastered";
                const fromDist = corridor?.get(pid);
                const toDist = corridor?.get(node.id);
                const upstream =
                  corridor != null &&
                  fromDist !== undefined &&
                  toDist !== undefined &&
                  fromDist < 0 &&
                  toDist <= 0;
                const downstream =
                  corridor != null &&
                  fromDist !== undefined &&
                  toDist !== undefined &&
                  fromDist >= 0 &&
                  toDist > 0;
                const corridorKind = upstream ? "upstream" : downstream ? "downstream" : "none";
                if (corridor != null) {
                  const directUpstream = upstream && fromDist === -1 && toDist === 0;
                  const directDownstream = downstream && fromDist === 0 && toDist === 1;
                  return (
                    <path
                      key={`${pid}->${node.id}`}
                      d={d}
                      fill="none"
                      stroke={upstream ? "var(--ok)" : downstream ? "var(--accent)" : "var(--hairline)"}
                      strokeWidth={directUpstream || directDownstream ? 2.4 : upstream || downstream ? 1.5 : 1}
                      strokeDasharray={downstream ? "5 3" : undefined}
                      strokeOpacity={directUpstream || directDownstream ? 0.96 : upstream || downstream ? 0.58 : 0.06}
                      markerEnd={directUpstream ? "url(#dag-arrow-ok)" : directDownstream ? "url(#dag-arrow-accent)" : undefined}
                      data-corridor={corridorKind}
                      data-from={pid}
                      data-to={node.id}
                    />
                  );
                }
                if (track) {
                  return (
                    <path
                      key={`${pid}->${node.id}`}
                      d={d}
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth={1.8}
                      strokeOpacity={0.85}
                      data-corridor="track"
                      data-from={pid}
                      data-to={node.id}
                    />
                  );
                }
                return (
                  <path
                    key={`${pid}->${node.id}`}
                    d={d}
                    fill="none"
                    stroke="var(--hairline)"
                    strokeWidth={1.25}
                    strokeDasharray="4 4"
                    strokeOpacity={0.22}
                    data-corridor="none"
                    data-from={pid}
                    data-to={node.id}
                  />
                );
              }),
            )}
          </svg>

          {displayTiers.map((tier) => {
            const nodeY = tierY(tier);
            const hot = tier === selectedTier || tier === tierFilter || tier === activeFrontierTier;
            const isCollapsed = collapsedTiers.has(tier);
            const tierNodesAll = nodes.filter((node) => node.tier === tier);
            const masteredCount = tierNodesAll.filter(
              (node) => statusMap.get(node.id) === "mastered",
            ).length;
            const allMastered = tierNodesAll.length > 0 && masteredCount === tierNodesAll.length;
            const label = `Unit ${tier} · ${SECTOR_NAME[tier] ?? TIER_LABELS[tier].title}`;
            return (
              <div
                key={tier}
                id={`skill-tier-${tier}`}
                className="pointer-events-none absolute right-4 left-4 z-[var(--z-canvas-hud)] flex min-h-8 min-w-0 items-center justify-between gap-2 pt-1"
                style={{ top: `${(nodeY / chartH) * 100}%` }}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <button
                    type="button"
                    aria-expanded={!isCollapsed}
                    aria-label={`${isCollapsed ? "Expand" : "Collapse"} ${label}`}
                    onClick={() => toggleTier(tier)}
                    className="atelier-press pointer-events-auto inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-[var(--radius)] px-2 outline-none transition-colors hover:bg-[var(--surface-2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)]"
                  >
                    {allMastered && isCollapsed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ok)]" aria-hidden />
                    ) : isCollapsed ? (
                      <ChevronRight className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden />
                    )}
                    <span
                      className={[
                        "min-w-0 truncate font-mono text-[10px] font-medium uppercase leading-none tracking-[0.1em]",
                        hot ? "text-[var(--accent-text)]" : "text-[var(--muted)]",
                      ].join(" ")}
                    >
                      {label}
                    </span>
                  </button>
                  <span
                    className={[
                      "tabular shrink-0 font-mono text-[10px] tabular-nums",
                      allMastered ? "text-[var(--ok)]" : "text-[var(--muted)]",
                    ].join(" ")}
                  >
                    {masteredCount}/{tierNodesAll.length}
                    {allMastered ? " ✓" : ""}
                  </span>
                  {isCollapsed ? (
                    <span className="hidden items-center gap-1 pl-1 sm:inline-flex" aria-hidden="true">
                      {tierNodesAll.map((n) => {
                        const repair = dueSet.has(n.id) || slipSet.has(n.id);
                        const mastered = statusMap.get(n.id) === "mastered";
                        return (
                          <span
                            key={`dot-${n.id}`}
                            className="inline-block h-1.5 w-1.5 rounded-full"
                            style={{
                              background: repair
                                ? "var(--ochre)"
                                : mastered
                                  ? "var(--ok)"
                                  : "var(--hairline)",
                            }}
                          />
                        );
                      })}
                    </span>
                  ) : null}
                  <button
                    type="button"
                    aria-pressed={laneFocusTier === tier}
                    aria-label={`Focus Unit ${tier}`}
                    onClick={() => {
                      const nextFocus = laneFocusTier === tier ? null : tier;
                      setLaneFocusTier(nextFocus);
                      if (nextFocus !== null) {
                        setCollapsedTiers((current) => {
                          if (!current.has(tier)) return current;
                          const next = new Set(current);
                          next.delete(tier);
                          return next;
                        });
                      }
                    }}
                    className={
                      laneFocusTier === tier
                        ? "pointer-events-auto inline-flex min-h-7 shrink-0 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-2 font-mono text-[10px] uppercase text-[var(--accent-text)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)]"
                        : "pointer-events-auto inline-flex min-h-7 shrink-0 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2 font-mono text-[10px] uppercase text-[var(--muted)] outline-none hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)]"
                    }
                  >
                    Focus
                  </button>
                </div>
                {(() => {
                  const sentinel = sentinelProgressByTier?.get(tier);
                  if (sentinel?.status === "cleared") {
                    return (
                      <Link
                        href={sentinel.href}
                        data-unit-check-tier={tier}
                        data-unit-check-state="cleared"
                        aria-label={`Unit ${tier} Mastery Check Passed — retake`}
                        className="pointer-events-auto inline-flex min-h-7 shrink-0 items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--ok)_42%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_8%,var(--surface))] px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--ok)] outline-none transition-colors hover:border-[var(--ok)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)]"
                      >
                        <Award className="h-3 w-3 shrink-0" aria-hidden />
                        <span>Check Passed</span>
                      </Link>
                    );
                  }
                  if (sentinel?.status === "ready") {
                    return (
                      <Link
                        href={sentinel.href}
                        data-unit-check-tier={tier}
                        data-unit-check-state="ready"
                        aria-label={`Take Unit ${tier} Mastery Check`}
                        className="atelier-press pointer-events-auto inline-flex min-h-7 shrink-0 items-center gap-1.5 rounded-full border border-[var(--accent)] bg-[var(--accent)] px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] outline-none transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)]"
                      >
                        <Award className="h-3 w-3 shrink-0" aria-hidden />
                        <span>Unit Check</span>
                      </Link>
                    );
                  }
                  return (
                    <Link
                      href={`/session/quiz?tier=${tier}`}
                      data-unit-check-tier={tier}
                      data-unit-check-state="locked"
                      aria-label={`Unit ${tier} Check (upcoming)`}
                      title={`Master Unit ${tier} topics to unlock the full Unit Check, or try a practice checkpoint`}
                      className="pointer-events-auto inline-flex min-h-7 shrink-0 items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)]/75 px-2.5 font-mono text-[10px] font-medium tracking-[0.04em] text-[var(--muted)] outline-none transition-colors hover:border-[var(--accent)]/45 hover:text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)]"
                    >
                      <Lock className="h-3 w-3 shrink-0 opacity-75" aria-hidden />
                      <span>Unit Check</span>
                    </Link>
                  );
                })()}
              </div>
            );
          })}

          {visibleNodes.map((node) => {
            const spot = pos.get(node.id);
            if (!spot) return null;
            const status = statusMap.get(node.id) ?? "locked";
            const band = visibilityById?.[node.id];
            const repair = dueSet.has(node.id) || slipSet.has(node.id);
            const selected = node.id === selectedId;
            const isMastered = status === "mastered" && !repair;
            const isFrontier = (status === "available" || status === "learning") && !repair;
            const dist = corridor?.get(node.id);
            const inCorridor = corridor != null && dist !== undefined;
            const faded = dimmed(node) || (corridor != null && !inCorridor);
            const hint = fogActive && band === "next-wave" ? unlockHint?.(node.id) : "";
            const badge =
              dist !== undefined && dist < 0
                ? "BUILDS ON"
                : dist !== undefined && dist > 0
                  ? "UNLOCKS"
                  : dist === 0
                    ? repair
                      ? "DUE"
                      : status === "mastered"
                        ? "MASTERED"
                        : status === "available" || status === "learning"
                          ? "READY"
                          : status === "locked"
                            ? "LOCKED"
                            : "FOCUS"
                    : "";

            const isSentinelNode = sentinelNodeIds?.has(node.id) ?? false;
            const learningScore =
              status === "learning" ? Math.max(0, Math.min(99, masteryMap?.[node.id]?.masteryScore ?? 0)) : 0;
            const cardTone = selected
              ? "border-[var(--accent)] bg-[var(--surface-2)] text-[var(--ink)] ring-2 ring-[var(--accent)] shadow-sm"
              : faded
                ? "border-[var(--hairline)] bg-[var(--surface)] text-[var(--muted)] opacity-55"
                : repair
                  ? "border-[var(--ochre)]/60 bg-[var(--surface-2)] text-[var(--ink)] hover:border-[var(--ochre)]"
                  : isFrontier
                    ? "border-[var(--accent)] border-l-[3px] bg-[var(--surface-2)] text-[var(--ink)] hover:bg-[var(--accent-soft)]"
                    : isMastered
                      ? "border-[var(--ok)]/45 bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ok)]"
                      : "border-[var(--hairline)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)]/50 hover:text-[var(--ink)]";

            return (
              <button
                key={node.id}
                type="button"
                aria-label={`${node.shortTitle}. ${node.title}`}
                aria-pressed={selected}
                data-corridor-dist={dist !== undefined ? String(dist) : undefined}
                onClick={() => onSelect(node.id)}
                onMouseEnter={() => onHover(node.id)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => setFocusId(node.id)}
                onBlur={() => setFocusId((current) => (current === node.id ? null : current))}
                className={[
                  "select-none absolute z-[var(--z-canvas-nodes)] flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col justify-center gap-0.5 overflow-hidden rounded-[var(--radius)] border px-3 py-2 text-left outline-none transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)]",
                  cardTone,
                ].join(" ")}
                style={{
                  left: `${(spot.x / W) * 100}%`,
                  top: `${(spot.y / chartH) * 100}%`,
                  width: `${(spot.cardW / W) * 100}%`,
                  minHeight: CARD_H,
                }}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <CardStatusIcon status={status} repair={repair} quiet={faded} />
                  <span className="min-w-0 flex-1 line-clamp-2 text-[11px] font-medium leading-tight">
                    {node.shortTitle}
                  </span>
                  {isSentinelNode ? (
                    <span
                      title="Unit Check Topic"
                      className={faded ? "shrink-0 font-mono text-[9px] text-[var(--muted)]" : "shrink-0 font-mono text-[9px] text-[var(--ochre)]"}
                      aria-hidden
                    >
                      ◆
                    </span>
                  ) : null}
                </span>
                {learningScore > 0 ? (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-[var(--sunken)]"
                  >
                    <span
                      className="block h-full bg-[var(--accent)]"
                      style={{ width: `${learningScore}%` }}
                    />
                  </span>
                ) : null}
                {badge ? (
                  <span
                    data-corridor-badge={node.id}
                    className="mt-0.5 inline-flex w-fit whitespace-nowrap font-mono text-[8px] font-semibold uppercase tracking-[0.06em]"
                    style={{
                      color:
                        dist !== undefined && dist < 0
                          ? "var(--ok)"
                          : dist !== undefined && dist > 0
                            ? "var(--accent-text)"
                            : repair
                              ? "var(--ochre)"
                              : "var(--muted)",
                    }}
                  >
                    {badge}
                  </span>
                ) : isFrontier && !faded && nextReadyId === node.id ? (
                  <span
                    data-testid="map-next-ready-pill"
                    className="mt-0.5 inline-flex w-fit whitespace-nowrap font-mono text-[8.5px] font-semibold uppercase tracking-[0.08em] text-[var(--accent-text)]"
                  >
                    Next ready →
                  </span>
                ) : hint ? (
                  <span className="truncate font-mono text-[9px] leading-tight text-[var(--muted)]">
                    {hint}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {sealedGates.length > 0 ? (
          <div
            role="region"
            aria-label="Upcoming units"
            data-testid="map-upcoming-units"
            className="border-t border-[var(--hairline)] bg-[var(--bg)] px-3 py-3 sm:px-4 sm:py-4"
          >
            <p className="mb-2.5 px-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
              Upcoming units
            </p>
            <div
              data-testid="map-upcoming-grid"
              className={
                drawerOpen || sealedGates.length === 2 || sealedGates.length === 4
                  ? "grid grid-cols-1 gap-2 sm:grid-cols-2"
                  : "grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3"
              }
            >
              {sealedGates.map((gate) => (
                <div
                  key={gate.tier}
                  aria-label={gate.label}
                  className="flex min-h-11 min-w-0 items-center justify-between gap-2.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--shelf)] px-3.5 py-2.5"
                >
                  <p className="hidden min-w-0 truncate font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--muted)] sm:block">
                    {gate.label}
                  </p>
                  <p className="min-w-0 truncate text-xs font-medium text-[var(--ink)]/80 sm:hidden">
                    {gate.shortLabel ?? gate.label}
                  </p>
                  <span className="flex shrink-0 items-center gap-1.5 text-[var(--muted)]">
                    {gate.count != null ? (
                      <span className="tabular font-mono text-[10px] sm:hidden">
                        {gate.count} {gate.count === 1 ? "topic" : "topics"}
                      </span>
                    ) : null}
                    <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div
        aria-label="Map legend"
        className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--hairline)] bg-[var(--surface)] px-4 py-2 text-xs text-[var(--muted)]"
      >
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ok)]" aria-hidden />
          <span>Mastered</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden />
          <span>Ready</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <RefreshCw className="h-3.5 w-3.5 text-[var(--ochre)]" aria-hidden />
          <span>Due</span>
        </span>

        <span className="inline-flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden />
          <span>Locked</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 bg-[var(--ok)]" aria-hidden />
          <span>Builds on</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[var(--accent)]" aria-hidden />
          <span>Unlocks</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="font-mono text-[10px] text-[var(--ochre)]" aria-hidden>◆</span>
          <span>Unit Check</span>
        </span>
      </div>
    </div>
  );
}

function CardStatusIcon({
  status,
  repair,
  quiet = false,
}: {
  status: MasteryStatus;
  repair: boolean;
  quiet?: boolean;
}) {
  if (repair) {
    return (
      <RefreshCw
        className={`h-3.5 w-3.5 shrink-0 ${quiet ? "text-[var(--muted)]" : "text-[var(--ochre)]"}`}
        aria-hidden
      />
    );
  }
  if (status === "mastered") {
    return (
      <CheckCircle2
        className={`h-3.5 w-3.5 shrink-0 ${quiet ? "text-[var(--muted)]" : "text-[var(--ok)]"}`}
        aria-hidden
      />
    );
  }
  if (status === "available" || status === "learning") {
    return (
      <Sparkles
        className={`h-3.5 w-3.5 shrink-0 ${quiet ? "text-[var(--muted)]" : "text-[var(--accent)]"}`}
        aria-hidden
      />
    );
  }
  return <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" aria-hidden />;
}
