"use client";

import type { RefObject } from "react";
import Link from "next/link";
import { ChevronsDownUp, ChevronsUpDown, SlidersHorizontal } from "lucide-react";
import { KNOWLEDGE_GRAPH } from "../graph";
import type { MasterySpineSummary } from "../masterySpine";
import type { MathTier } from "../types";

export type CoreStatusFilter = "all" | "ready" | "mastered" | "due";
export type DepthFilter = "has-lab" | "has-transfer" | "has-multistep" | "has-bridge";
export type FilterMode = CoreStatusFilter | DepthFilter;

export const DEPTH_FILTER_OPTIONS: ReadonlyArray<{ id: DepthFilter; label: string }> = [
  { id: "has-lab", label: "Visuals" },
  { id: "has-transfer", label: "Extra Challenges" },
  { id: "has-multistep", label: "Multi-Step" },
  { id: "has-bridge", label: "Calculus Previews" },
];

export const DEPTH_FILTER_LABELS: Record<DepthFilter, string> = {
  "has-lab": "Visuals",
  "has-transfer": "Extra Challenges",
  "has-multistep": "Multi-Step",
  "has-bridge": "Calculus Previews",
};

export function isDepthFilter(mode: FilterMode): mode is DepthFilter {
  return (
    mode === "has-lab" ||
    mode === "has-transfer" ||
    mode === "has-multistep" ||
    mode === "has-bridge"
  );
}

export interface MapToolbarProps {
  view: "tree" | "universe";
  query: string;
  onQueryChange: (value: string) => void;
  filter: FilterMode;
  onFilterChange: (next: FilterMode) => void;
  tierFilter: "all" | MathTier;
  onTierFilterChange: (next: "all" | MathTier) => void;
  spineFocus: boolean;
  onToggleSpineFocus: () => void;
  peekFullSyllabus: boolean;
  onTogglePeekFullSyllabus: () => void;
  onViewModeChange: (next: "tree" | "universe") => void;
  activeTiers: readonly MathTier[];
  masterySpine: MasterySpineSummary;
  unitShortName: (tier: MathTier) => string;
  readyCount: number;
  masteredCount: number;
  dueCount: number;
  activeMasteredCount: number;
  activeTotalCount: number;
  frontierTargetId: string;
  allUnitsCollapsed: boolean;
  onToggleExpandCollapse: () => void;
  viewMenuOpen: boolean;
  onToggleViewMenu: () => void;
  viewMenuRef: RefObject<HTMLDivElement | null>;
  viewPopoverRef: RefObject<HTMLDivElement | null>;
  mobileFiltersOpen: boolean;
  onToggleMobileFilters: () => void;
  nextHidden: boolean;
  onRevealNext: () => void;
}

export function MapToolbar({
  view,
  query,
  onQueryChange,
  filter,
  onFilterChange,
  tierFilter,
  onTierFilterChange,
  spineFocus,
  onToggleSpineFocus,
  peekFullSyllabus,
  onTogglePeekFullSyllabus,
  onViewModeChange,
  activeTiers,
  masterySpine,
  unitShortName,
  readyCount,
  masteredCount,
  dueCount,
  activeMasteredCount,
  activeTotalCount,
  frontierTargetId,
  allUnitsCollapsed,
  onToggleExpandCollapse,
  viewMenuOpen,
  onToggleViewMenu,
  viewMenuRef,
  viewPopoverRef,
  mobileFiltersOpen,
  onToggleMobileFilters,
  nextHidden,
  onRevealNext,
}: MapToolbarProps) {
  const secondaryOptionCount =
    (view === "universe" ? 1 : 0) +
    (spineFocus ? 1 : 0) +
    (peekFullSyllabus ? 1 : 0) +
    (isDepthFilter(filter) ? 1 : 0);

  const mobileActiveFilterCount =
    (tierFilter !== "all" ? 1 : 0) +
    (filter !== "all" ? 1 : 0) +
    (view === "universe" ? 1 : 0) +
    (spineFocus ? 1 : 0) +
    (peekFullSyllabus ? 1 : 0);

  const statusSelectValue: CoreStatusFilter = isDepthFilter(filter) ? "all" : filter;

  const renderViewOptionsContent = () => (
    <div className="space-y-3.5">
      {/* Map Layout */}
      <div>
        <p className="text-[11px] font-medium text-[var(--muted)]">Layout</p>
        <div
          role="group"
          aria-label="Map layout"
          className="mt-1.5 grid grid-cols-2 gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-0.5"
        >
          <button
            type="button"
            aria-pressed={view === "tree"}
            onClick={() => onViewModeChange("tree")}
            className={
              view === "tree"
                ? "inline-flex min-h-9 items-center justify-center rounded-[6px] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] shadow-2xs tablet-touch:min-h-11"
                : "inline-flex min-h-9 items-center justify-center rounded-[6px] px-2.5 text-xs text-[var(--muted)] hover:text-[var(--ink)] tablet-touch:min-h-11"
            }
          >
            Course Path
          </button>
          <button
            type="button"
            aria-pressed={view === "universe"}
            onClick={() => onViewModeChange("universe")}
            className={
              view === "universe"
                ? "inline-flex min-h-9 items-center justify-center rounded-[6px] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] shadow-2xs tablet-touch:min-h-11"
                : "inline-flex min-h-9 items-center justify-center rounded-[6px] px-2.5 text-xs text-[var(--muted)] hover:text-[var(--ink)] tablet-touch:min-h-11"
            }
          >
            Star Map
          </button>
        </div>
      </div>

      {/* Display Toggles */}
      <div className="space-y-2 border-t border-[var(--hairline)] pt-3">
        <button
          type="button"
          role="switch"
          aria-checked={spineFocus}
          aria-label="Units 1–9 only"
          data-testid="map-spine-focus-toggle"
          onClick={onToggleSpineFocus}
          className="flex min-h-10 w-full items-center justify-between gap-2 rounded-[var(--radius)] px-2 text-left text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-2)] tablet-touch:min-h-11"
        >
          <span>Units 1–9 only</span>
          <span
            aria-hidden
            className={
              spineFocus
                ? "inline-flex h-4 w-7 shrink-0 items-center justify-end rounded-full border border-[var(--accent)] bg-[var(--accent)] p-0.5"
                : "inline-flex h-4 w-7 shrink-0 items-center justify-start rounded-full border border-[var(--hairline)] bg-[var(--sunken)] p-0.5"
            }
          >
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--surface)]" />
          </span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={peekFullSyllabus}
          aria-label="Show locked topics"
          data-testid="map-show-locked-toggle"
          onClick={onTogglePeekFullSyllabus}
          className="flex min-h-10 w-full items-center justify-between gap-2 rounded-[var(--radius)] px-2 text-left text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-2)] tablet-touch:min-h-11"
        >
          <span>Show locked topics</span>
          <span
            aria-hidden
            className={
              peekFullSyllabus
                ? "inline-flex h-4 w-7 shrink-0 items-center justify-end rounded-full border border-[var(--accent)] bg-[var(--accent)] p-0.5"
                : "inline-flex h-4 w-7 shrink-0 items-center justify-start rounded-full border border-[var(--hairline)] bg-[var(--sunken)] p-0.5"
            }
          >
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--surface)]" />
          </span>
        </button>
      </div>

      {/* Practice Mode Filters */}
      <div className="border-t border-[var(--hairline)] pt-3">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-medium text-[var(--muted)]">Practice modes</p>
          {isDepthFilter(filter) ? (
            <button
              type="button"
              onClick={() => onFilterChange("all")}
              className="inline-flex items-center text-[11px] font-medium text-[var(--accent-text)] hover:underline tablet-touch:min-h-11 tablet-touch:px-2"
            >
              Reset
            </button>
          ) : null}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {DEPTH_FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`map-filter-mode-${opt.id}`}
                aria-pressed={active}
                onClick={() => onFilterChange(active ? "all" : opt.id)}
                className={
                  active
                    ? "inline-flex min-h-9 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 text-xs font-medium text-[var(--accent-text)] tablet-touch:min-h-11"
                    : "inline-flex min-h-9 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] hover:border-[var(--accent)] tablet-touch:min-h-11"
                }
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div
        data-testid="map-toolbar"
        className="flex w-full min-w-0 flex-col gap-2 border-b border-[var(--hairline)] bg-[var(--surface)] px-3 py-2 md:flex-row md:flex-wrap md:items-center md:justify-between md:px-4 lg:flex-nowrap"
      >
        {/* Row 1 (mobile & md) / Left search slot (lg): Search + Mobile View trigger */}
        <div className="flex min-w-0 items-center gap-2 md:order-1 md:min-w-[240px] md:max-w-[360px] md:flex-1 lg:min-w-[200px] lg:max-w-[220px]">
          <div className="min-w-0 flex-1">
            <input
              type="search"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              aria-label="Find a topic"
              placeholder={`Search ${KNOWLEDGE_GRAPH.length} topics...`}
              autoComplete="off"
              className="atelier-field min-h-11 w-full min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 text-xs text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--focus-color)] md:min-h-9 tablet-touch:min-h-11"
            />
          </div>

          {/* Mobile View/Filters Button */}
          <button
            type="button"
            data-testid="map-mobile-filters-toggle"
            aria-expanded={mobileFiltersOpen}
            aria-controls="map-filter-controls"
            onClick={onToggleMobileFilters}
            className={
              mobileFiltersOpen || mobileActiveFilterCount > 0
                ? "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-3 text-xs font-medium text-[var(--accent-text)] md:hidden"
                : "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] md:hidden"
            }
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>View{mobileActiveFilterCount > 0 ? ` (${mobileActiveFilterCount})` : ""}</span>
          </button>
        </div>

        {/* Tablet Row 2 (md) / Desktop Inline Controls (lg): Unit · Status · Expand/Collapse · View popover */}
        <div
          data-testid="map-tablet-filter-row"
          className="hidden items-center gap-2 md:order-3 md:flex md:w-full md:flex-wrap lg:order-2 lg:w-auto lg:flex-1 lg:flex-nowrap"
        >
            <select
              aria-label="Unit filter"
              value={String(tierFilter)}
              onChange={(event) => {
                const raw = event.target.value;
                onTierFilterChange(raw === "all" ? "all" : (Number(raw) as MathTier));
              }}
              className="h-9 max-w-[185px] shrink-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] lg:max-w-[168px] xl:max-w-[185px] tablet-touch:h-11"
            >
              <option value="all">{spineFocus ? "Units 1–9" : "All Units"}</option>
              {activeTiers.map((tier) => {
                const row = masterySpine.tiers.find((t) => t.tier === tier);
                const label =
                  tier === 10
                    ? "Unit 10 · Linear Algebra"
                    : `Unit ${tier} · ${unitShortName(tier)} (${row?.mastered ?? 0}/${row?.total ?? 0})`;
                return (
                  <option key={tier} value={String(tier)}>
                    {label}
                  </option>
                );
              })}
            </select>

            <select
              aria-label="Status filter"
              value={statusSelectValue}
              onChange={(event) => onFilterChange(event.target.value as CoreStatusFilter)}
              className="h-9 max-w-[132px] shrink-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] lg:max-w-[120px] xl:max-w-[132px] tablet-touch:h-11"
            >
              <option value="all">All ({KNOWLEDGE_GRAPH.length})</option>
              <option value="ready">Ready ({readyCount})</option>
              <option value="mastered">Mastered ({masteredCount})</option>
              <option value="due">Due ({dueCount})</option>
            </select>

            {view === "tree" ? (
              <button
                type="button"
                data-testid="map-expand-collapse-toggle"
                onClick={onToggleExpandCollapse}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] tablet-touch:h-11"
              >
                {allUnitsCollapsed ? (
                  <>
                    <ChevronsUpDown className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    <span>Expand active</span>
                  </>
                ) : (
                  <>
                    <ChevronsDownUp className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    <span>Collapse all</span>
                  </>
                )}
              </button>
            ) : null}

            {/* Calm View Popover */}
            <div ref={viewMenuRef} className="relative">
              <button
                type="button"
                data-testid="map-view-options-toggle"
                aria-expanded={viewMenuOpen}
                aria-haspopup="dialog"
                onClick={onToggleViewMenu}
                className={
                  viewMenuOpen || secondaryOptionCount > 0
                    ? "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-3 text-xs font-medium text-[var(--accent-text)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] tablet-touch:h-11"
                    : "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] tablet-touch:h-11"
                }
              >
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>View{secondaryOptionCount > 0 ? ` (${secondaryOptionCount})` : ""}</span>
              </button>

              {viewMenuOpen ? (
                <div
                  ref={viewPopoverRef}
                  role="dialog"
                  aria-label="Map view options"
                  tabIndex={-1}
                  data-testid="map-view-options-panel"
                  className="malex-menu-enter overscroll-contain absolute left-0 top-full z-[var(--z-sticky)] mt-2 w-72 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4 shadow-[var(--sheet-hero-shadow)] outline-none"
                >
                  {renderViewOptionsContent()}
                </div>
              ) : null}
            </div>
        </div>

        {/* Mobile Row 2: Quick mastery summary + Expand/Collapse + Continue CTA */}
        <div className="flex items-center justify-between gap-2 md:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <span className="tabular truncate font-mono text-[11px] text-[var(--muted)]">
              {activeMasteredCount}/{activeTotalCount} · {readyCount} Ready
            </span>
            {view === "tree" ? (
              <button
                type="button"
                data-testid="map-mobile-expand-collapse-toggle"
                onClick={onToggleExpandCollapse}
                className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-[11px] font-medium text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
              >
                <span>{allUnitsCollapsed ? "Expand active" : "Collapse all"}</span>
              </button>
            ) : null}
          </div>
          <Link
            href={`/session/${frontierTargetId}`}
            className="inline-flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-[var(--radius)] bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-color)]"
          >
            Continue →
          </Link>
        </div>

        {/* Mobile Collapsible View & Filter Drawer */}
        {mobileFiltersOpen ? (
          <div
            id="map-filter-controls"
            data-testid="map-mobile-filters-panel"
            className="space-y-3 border-t border-[var(--hairline)] pt-3 md:hidden"
          >
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Mobile unit filter"
                value={String(tierFilter)}
                onChange={(event) => {
                  const raw = event.target.value;
                  onTierFilterChange(raw === "all" ? "all" : (Number(raw) as MathTier));
                }}
                className="min-h-11 w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--focus-color)] focus-visible:shadow-[var(--focus-ring)]"
              >
                <option value="all">{spineFocus ? "Units 1–9" : "All Units"}</option>
                {activeTiers.map((tier) => {
                  const row = masterySpine.tiers.find((t) => t.tier === tier);
                  const label =
                    tier === 10
                      ? "Unit 10 · Linear Algebra"
                      : `Unit ${tier} · ${unitShortName(tier)} (${row?.mastered ?? 0}/${row?.total ?? 0})`;
                  return (
                    <option key={tier} value={String(tier)}>
                      {label}
                    </option>
                  );
                })}
              </select>
              <select
                aria-label="Mobile status filter"
                value={statusSelectValue}
                onChange={(event) => onFilterChange(event.target.value as CoreStatusFilter)}
                className="min-h-11 w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--focus-color)] focus-visible:shadow-[var(--focus-ring)]"
              >
                <option value="all">All ({KNOWLEDGE_GRAPH.length})</option>
                <option value="ready">Ready ({readyCount})</option>
                <option value="mastered">Mastered ({masteredCount})</option>
                <option value="due">Due ({dueCount})</option>
              </select>
            </div>
            {renderViewOptionsContent()}
          </div>
        ) : null}

        {/* Desktop Right Controls: quiet count + Continue */}
        <div className="hidden shrink-0 items-center gap-3 md:order-2 md:flex lg:order-3">
          <div className="flex flex-col items-end leading-tight">
            <span
              data-testid="map-mastery-count"
              title={
                spineFocus
                  ? "82 Calculus Track topics (Units 1–9)"
                  : "82 Calculus Track topics (Units 1–9) + 8 Unit 10 Linear Algebra (90 total)"
              }
              className="tabular font-mono text-[11px] text-[var(--muted)]"
            >
              {activeMasteredCount}/{activeTotalCount} Mastered
            </span>
            <span
              data-testid="map-track-scope"
              className="font-mono text-[9.5px] text-[var(--muted)]/80"
            >
              {spineFocus ? "Units 1–9 Calculus Track" : "82 Calculus + 8 Unit 10"}
            </span>
          </div>
          <Link
            href={`/session/${frontierTargetId}`}
            className="atelier-press inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-[var(--radius)] bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-color)] tablet-touch:h-11"
          >
            Continue →
          </Link>
        </div>
      </div>

      {/* Active Practice-Mode Filter Pill (only when a secondary practice mode filter is active) */}
      {isDepthFilter(filter) ? (
        <div
          data-testid="map-active-mode-banner"
          className="flex items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--surface-2)]/70 px-4 py-1.5 text-xs"
        >
          <span className="text-[var(--muted)]">
            Showing topics with{" "}
            <span className="font-medium text-[var(--ink)]">{DEPTH_FILTER_LABELS[filter]}</span>
          </span>
          <button
            type="button"
            onClick={() => onFilterChange("all")}
            className="inline-flex items-center font-medium text-[var(--accent-text)] hover:underline tablet-touch:min-h-11 tablet-touch:px-2"
          >
            Clear filter
          </button>
        </div>
      ) : null}

      {nextHidden ? (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--surface-2)] px-4 py-2">
          <p className="min-w-0 flex-1 text-xs text-[var(--muted)]">
            Your next topic is hidden by the current filters.
          </p>
          <button
            type="button"
            onClick={onRevealNext}
            className="inline-flex min-h-10 items-center rounded-[var(--radius)] bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] sm:min-h-8 tablet-touch:min-h-11"
          >
            Show next
          </button>
        </div>
      ) : null}
    </>
  );
}
