"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { DOMAIN_LABELS, getNode } from "./graph";
import { getConceptLabKind, type ConceptLabKind } from "./conceptLabRegistry";
import {
  getCompletedLabMissionIdSet,
  getLabMissionProgress,
  getTotalLabMissionProgress,
} from "./labMissionRegistry";
import { ConceptLab, preloadConceptLab } from "./ConceptLab";
import { getNodeVisibility, getTierUnlockSummary } from "./unlocks";
import { useDeltaMuState } from "./useDeltaMuState";
import type { MathTier } from "./types";

const PAGE_SIZE = 6;

type UnitBand = "all" | "u1-3" | "u4-6" | "u7-9" | "u10";

const UNIT_BANDS: readonly {
  id: UnitBand;
  label: string;
  match: (tier: MathTier) => boolean;
}[] = [
  { id: "all", label: "All", match: () => true },
  { id: "u1-3", label: "Units 1–3", match: (t) => t <= 3 },
  { id: "u4-6", label: "Units 4–6", match: (t) => t >= 4 && t <= 6 },
  { id: "u7-9", label: "Units 7–9", match: (t) => t >= 7 && t <= 9 },
  { id: "u10", label: "Unit 10", match: (t) => t === 10 },
];

/** Complete 42-visual suite covering 90/90 Knowledge Graph nodes (100%). */
const LAB_IDS = [
  "place-value",
  "factors-multiples",
  "order-of-ops",
  "integers-negatives",
  "fraction-meaning",
  "ratios-rates",
  "exponents-roots",
  "like-terms-distributive",
  "one-step-equations",
  "linear-inequalities",
  "slope-intercept",
  "linear-systems",
  "perimeter-area",
  "pythagorean-theorem",
  "right-triangle-trig",
  "stats-probability",
  "polynomial-operations",
  "quadratic-formula",
  "rational-radical-expressions",
  "exponentials-logarithms",
  "complex-numbers",
  "binomial-probability-theorem",
  "unit-circle-radians",
  "function-composition-inverses",
  "conic-sections",
  "law-of-sines-cosines",
  "parametric-polar-curves",
  "logic-sets-proofs",
  "limits-continuity",
  "derivatives-power-chain",
  "product-quotient-rules",
  "linear-approximation-differentials",
  "derivative-applications",
  "definite-integrals",
  "u-substitution-integrals",
  "area-between-curves-volumes",
  "separable-first-order-odes",
  "infinite-series-convergence",
  "taylor-maclaurin-series",
  "matrix-operations",
  "orthogonality-projections",
  "partial-derivatives-gradients",
] as const;

interface LabCard {
  nodeId: string;
  title: string;
  searchText: string;
  tier: MathTier;
  domainLabel: string;
  kind: ConceptLabKind;
}

const LABS: readonly LabCard[] = LAB_IDS.flatMap((nodeId) => {
  const node = getNode(nodeId);
  const kind = getConceptLabKind(nodeId);
  if (!node || !kind) return [];
  const domainLabel = DOMAIN_LABELS[node.domain];
  return [
    {
      nodeId,
      title: node.shortTitle,
      searchText: `${node.shortTitle} ${node.title} ${domainLabel} unit ${node.tier} ${nodeId.replace(/-/g, " ")}`.toLowerCase(),
      tier: node.tier,
      domainLabel,
      kind,
    },
  ];
});

export function ConceptLabsGalleryClient() {
  const { state, ready } = useDeltaMuState();
  const router = useRouter();
  const pathname = usePathname() ?? "/labs";
  const searchParams = useSearchParams();
  const paramId = searchParams.get("lab");
  const paramPeek = searchParams.get("peek") === "1";
  const [showUpcoming, setShowUpcoming] = useState(paramPeek);
  const [searchQuery, setSearchQuery] = useState("");
  const [unitBand, setUnitBand] = useState<UnitBand>("all");
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const closedParamRef = useRef<string | null>(null);
  const pendingOpenRef = useRef<string | null>(null);
  const galleryTopRef = useRef<HTMLDivElement | null>(null);

  const unlockedIds = useMemo(() => {
    const open = new Set<string>();
    for (const lab of LABS) {
      const tierReached = getTierUnlockSummary(lab.tier, state.mastery).isTierReached;
      const visibility = getNodeVisibility(lab.nodeId, state.mastery);
      if (tierReached || visibility === "mastered" || visibility === "frontier") open.add(lab.nodeId);
    }
    return open;
  }, [state.mastery]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  const orderedLabs = useMemo(() => {
    const unlockedList = LABS.filter((lab) => unlockedIds.has(lab.nodeId));
    if (!showUpcoming && !isSearching) return unlockedList;
    const upcomingList = LABS.filter((lab) => !unlockedIds.has(lab.nodeId));
    return [...unlockedList, ...upcomingList];
  }, [showUpcoming, isSearching, unlockedIds]);

  const availableBands = useMemo(
    () =>
      UNIT_BANDS.filter(
        (band) => band.id === "all" || orderedLabs.some((lab) => band.match(lab.tier)),
      ),
    [orderedLabs],
  );
  const activeBand: UnitBand = availableBands.some((b) => b.id === unitBand) ? unitBand : "all";
  const filteredLabs = useMemo(() => {
    const band = UNIT_BANDS.find((b) => b.id === activeBand) ?? UNIT_BANDS[0]!;
    return orderedLabs.filter((lab) => {
      if (!band.match(lab.tier)) return false;
      if (!isSearching) return true;
      return lab.searchText.includes(normalizedQuery);
    });
  }, [activeBand, orderedLabs, isSearching, normalizedQuery]);

  const activePageSize = activeBand === "all" ? PAGE_SIZE : 24;
  const pageCount = Math.max(1, Math.ceil(filteredLabs.length / activePageSize));
  const safePage = Math.min(page, pageCount - 1);
  const visible = filteredLabs.slice(
    safePage * activePageSize,
    safePage * activePageSize + activePageSize,
  );
  const openLab = LABS.find((lab) => lab.nodeId === openId) ?? null;

  // Deep link: /labs?lab=<nodeId> opens that visual when it is unlocked (or peeked).
  useEffect(() => {
    if (!ready) return;
    if (!paramId) {
      closedParamRef.current = null;
      if (openId && openId !== pendingOpenRef.current) setOpenId(null);
      return;
    }
    pendingOpenRef.current = null;
    if (paramId === closedParamRef.current) return;
    const resolvedKind = getConceptLabKind(paramId);
    const lab =
      LABS.find((entry) => entry.nodeId === paramId) ??
      (resolvedKind ? LABS.find((entry) => entry.kind === resolvedKind) : undefined);
    if (!lab) return;
    if (unlockedIds.has(lab.nodeId) || showUpcoming || paramPeek) {
      if (paramPeek && !showUpcoming) setShowUpcoming(true);
      if (openId !== lab.nodeId) setOpenId(lab.nodeId);
    } else if (openId === lab.nodeId) {
      setOpenId(null);
    }
  }, [ready, paramId, paramPeek, unlockedIds, showUpcoming, openId]);

  function openLabById(nodeId: string) {
    closedParamRef.current = null;
    pendingOpenRef.current = nodeId;
    const needsPeek = !unlockedIds.has(nodeId);
    if (needsPeek && !showUpcoming) setShowUpcoming(true);
    setOpenId(nodeId);
    const suffix = needsPeek ? "&peek=1" : "";
    router.replace(`${pathname}?lab=${encodeURIComponent(nodeId)}${suffix}`, { scroll: false });
  }

  function goToPage(nextPage: number, scrollToGrid = false) {
    const clamped = Math.max(0, Math.min(pageCount - 1, nextPage));
    setPage(clamped);
    if (scrollToGrid && typeof window !== "undefined") {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      galleryTopRef.current?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
    }
  }

  function closeLab() {
    closedParamRef.current = openId;
    pendingOpenRef.current = null;
    setOpenId(null);
    router.replace(pathname, { scroll: false });
  }

  if (!ready) {
    return <div className="min-h-[70vh] min-w-0" aria-busy="true" />;
  }

  const completedMissionSet = getCompletedLabMissionIdSet(state);
  const totalMissions = getTotalLabMissionProgress(state, undefined, completedMissionSet);

  if (openLab) {
    const openLabProgress = getLabMissionProgress(
      openLab.kind,
      state,
      undefined,
      completedMissionSet,
    );
    return (
      <div className="malex-sheet-swap min-w-0 pb-10">
        <header className="flex min-w-0 flex-wrap items-end justify-between gap-4 border-b border-[var(--hairline)] pb-5">
          <div className="flex min-w-0 flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={closeLab}
              className="atelier-press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] shadow-[var(--sheet-shadow)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)]"
            >
              <span aria-hidden>←</span> All Visuals
            </button>
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                Unit {openLab.tier} · {openLab.domainLabel}
                {openLabProgress.total > 0
                  ? ` · ${openLabProgress.completed}/${openLabProgress.total} checks done`
                  : ""}
              </p>
              <h1 className="atelier-serif mt-0.5 min-w-0 truncate text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
                {openLab.title}
              </h1>
            </div>
          </div>
          <Link
            href={`/session/${openLab.nodeId}`}
            className="atelier-press inline-flex min-h-11 shrink-0 items-center justify-center rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-color)] sm:text-sm"
          >
            Practice This Topic →
          </Link>
        </header>
        <ConceptLab nodeId={openLab.nodeId} />
      </div>
    );
  }

  return (
    <div className="min-w-0 pb-14">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--hairline)] pb-5">
        <div className="min-w-0">
          <p className="os-kicker text-[var(--muted)]">Visual Studio · 42 Exhibits</p>
          <h1 className="atelier-serif mt-1 text-3xl font-normal leading-none tracking-tight text-[var(--ink)] sm:text-[2.25rem]">
            Interactive Visuals
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--muted)]">
            Manipulate equations, curves, and geometry by hand to build intuition before or during practice.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {totalMissions.completed > 0 ? (
            <p
              data-testid="labs-missions-total"
              className="tabular rounded-full border border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_8%,var(--surface))] px-3.5 py-1.5 font-mono text-[11px] font-medium text-[var(--ok)]"
            >
              {totalMissions.completed} / {totalMissions.total} done
            </p>
          ) : null}
          <p className="tabular rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-1.5 font-mono text-[11px] text-[var(--muted)] shadow-[var(--sheet-shadow)]">
            {unlockedIds.size} of {LABS.length} unlocked
          </p>
        </div>
      </header>

      {/* Instant Search across all 42 Interactive Visuals */}
      <div ref={galleryTopRef} className="mt-5 space-y-3 scroll-mt-20">
        <div className="flex flex-wrap items-center gap-3">
          <div className="atelier-focus-host relative flex min-w-0 flex-1 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] shadow-[var(--sheet-shadow)] sm:max-w-md">
            <Search
              aria-hidden="true"
              className="pointer-events-none ml-3 h-4 w-4 shrink-0 text-[var(--muted)]"
            />
            <input
              type="search"
              data-testid="labs-search-input"
              aria-label="Search interactive visuals"
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setPage(0);
              }}
              placeholder={`Search ${LABS.length} interactive visuals…`}
              data-focus-host="true"
              className="atelier-field min-h-11 w-full min-w-0 bg-transparent px-2.5 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] sm:min-h-10"
            />
            {isSearching ? (
              <button
                type="button"
                aria-label="Clear visual search"
                onClick={() => {
                  setSearchQuery("");
                  setPage(0);
                }}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-[var(--muted)] outline-none transition-colors hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:h-9 sm:w-9"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
          {isSearching ? (
            <p
              role="status"
              aria-live="polite"
              data-testid="labs-search-count"
              className="tabular font-mono text-[11px] text-[var(--muted)]"
            >
              {filteredLabs.length} {filteredLabs.length === 1 ? "match" : "matches"} across {LABS.length} visuals
            </p>
          ) : null}
        </div>

      {/* Toolbar: Unit Band Filters + Show Upcoming Switch + Clean Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {availableBands.length > 2 ? (
            <div
              role="group"
              aria-label="Filter visuals by unit"
              data-testid="labs-unit-filters"
              className="flex flex-wrap items-center gap-1.5"
            >
              {availableBands.map((band) => {
                const selected = band.id === activeBand;
                return (
                  <button
                    key={band.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setUnitBand(band.id);
                      setPage(0);
                    }}
                    className={
                      selected
                        ? "atelier-press inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-3 text-xs font-semibold text-[var(--accent-text)] outline-none focus-visible:shadow-[var(--focus-ring)] sm:min-h-9 sm:min-w-0"
                        : "atelier-press inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9 sm:min-w-0"
                    }
                  >
                    {band.label}
                  </button>
                );
              })}
            </div>
          ) : null}

          <button
            type="button"
            role="switch"
            data-testid="labs-show-upcoming-toggle"
            aria-checked={showUpcoming}
            onClick={() => {
              setShowUpcoming((value) => !value);
              setPage(0);
            }}
            className="atelier-press inline-flex min-h-11 items-center gap-2.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] sm:min-h-9"
          >
            <span>Show upcoming units</span>
            <span
              aria-hidden
              className={
                showUpcoming
                  ? "inline-flex h-4 w-7 items-center justify-end rounded-full border border-[var(--accent)] bg-[var(--accent)] p-0.5 transition-colors"
                  : "inline-flex h-4 w-7 items-center justify-start rounded-full border border-[var(--hairline)] bg-[var(--sunken)] p-0.5 transition-colors"
              }
            >
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--surface)]" />
            </span>
          </button>
        </div>

        {pageCount > 1 ? (
          <nav aria-label="Visuals pagination" data-testid="labs-top-pagination" className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => goToPage(safePage - 1)}
              className="atelier-press inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-[11px] text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-9"
            >
              Previous
            </button>
            <span className="tabular px-1.5 font-mono text-[11px] text-[var(--muted)]">
              {safePage + 1} / {pageCount}
            </span>
            <button
              type="button"
              disabled={safePage >= pageCount - 1}
              onClick={() => goToPage(safePage + 1)}
              className="atelier-press inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-[11px] text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-9"
            >
              Next
            </button>
          </nav>
        ) : null}
      </div>
      </div>

      {visible.length === 0 ? (
        <div
          data-testid="labs-empty-search"
          className="atelier-shelf mt-5 flex flex-col items-start gap-3 p-6"
        >
          <p className="text-sm font-medium text-[var(--ink)]">
            No interactive visuals match “{searchQuery.trim()}”.
          </p>
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            Try a topic name like “fraction”, “slope”, “unit circle”, “derivative”, or “matrix”.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setUnitBand("all");
              setPage(0);
            }}
            className="atelier-press inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
          >
            Clear search
          </button>
        </div>
      ) : (
      <ul
        key={`labs-grid-${activeBand}-${safePage}-${normalizedQuery}`}
        className="malex-sheet-swap mt-5 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {visible.map((lab) => {
          const unlocked = unlockedIds.has(lab.nodeId);
          const labMissionProgress = getLabMissionProgress(
            lab.kind,
            state,
            undefined,
            completedMissionSet,
          );
          const totalDots = Math.max(0, Math.min(3, labMissionProgress.total));
          return (
            <li key={lab.nodeId} className="min-w-0">
              <article
                aria-label={lab.title}
                className={
                  unlocked
                    ? "group flex h-full min-w-0 flex-col rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] shadow-[var(--sheet-shadow)] transition-colors hover:border-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))]"
                    : "group flex h-full min-w-0 flex-col rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--shelf)] transition-colors hover:border-[var(--accent)]/40"
                }
              >
                <div className="flex items-center justify-between gap-2 px-4 pt-3.5">
                  <p className="min-w-0 truncate font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                    Unit {lab.tier} · {lab.domainLabel}
                  </p>
                  <div className="flex shrink-0 items-center gap-2">
                    {labMissionProgress.completed > 0 ? (
                      <span
                        data-testid={`lab-mission-badge-${lab.nodeId}`}
                        className={
                          labMissionProgress.allComplete
                            ? "tabular shrink-0 rounded-full border border-[color-mix(in_srgb,var(--ok)_40%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_8%,var(--surface))] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ok)]"
                            : "tabular shrink-0 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted)]"
                        }
                      >
                        {labMissionProgress.completed}/{labMissionProgress.total} done
                      </span>
                    ) : totalDots > 0 ? (
                      <span
                        data-testid={`lab-mission-dots-${lab.nodeId}`}
                        title={`0 of ${totalDots} guided checks done`}
                        className="inline-flex items-center gap-1"
                        aria-hidden="true"
                      >
                        {Array.from({ length: totalDots }).map((_, dotIdx) => (
                          <span
                            key={dotIdx}
                            className={
                              unlocked
                                ? "h-1.5 w-1.5 rounded-full bg-[var(--hairline)]"
                                : "h-1.5 w-1.5 rounded-full bg-[var(--hairline)]/60"
                            }
                          />
                        ))}
                      </span>
                    ) : null}
                    {!unlocked ? (
                      <span className="shrink-0 font-mono text-[10px] text-[var(--muted)]">
                        Upcoming
                      </span>
                    ) : null}
                  </div>
                </div>
                <div
                  onPointerEnter={() => preloadConceptLab(lab.nodeId)}
                  onClick={() => openLabById(lab.nodeId)}
                  className="mx-4 mt-2.5 cursor-pointer overflow-hidden rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--hairline)_85%,transparent)] bg-[var(--shelf)] transition-colors group-hover:border-[color-mix(in_srgb,var(--accent)_30%,var(--hairline))]"
                >
                  <LabPreview kind={lab.kind} muted={!unlocked} />
                </div>
                <div className="mt-auto flex items-center justify-between gap-2 px-4 py-3">
                  <h2 className="atelier-serif min-w-0 truncate text-lg font-normal text-[var(--ink)]">
                    {lab.title}
                  </h2>
                  <button
                    type="button"
                    aria-label={`Open ${lab.title} visual`}
                    onPointerEnter={() => preloadConceptLab(lab.nodeId)}
                    onFocus={() => preloadConceptLab(lab.nodeId)}
                    onClick={() => openLabById(lab.nodeId)}
                    className="atelier-press inline-flex min-h-11 shrink-0 items-center text-xs font-medium text-[var(--accent-text)] outline-none hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)]"
                  >
                    Open →
                  </button>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
      )}

      {pageCount > 1 ? (
        <nav
          aria-label="Bottom pagination"
          data-testid="labs-bottom-pagination"
          className="mt-6 flex items-center justify-between gap-3 border-t border-[var(--hairline)] pt-4"
        >
          <p className="tabular font-mono text-[11px] text-[var(--muted)]">
            Page {safePage + 1} of {pageCount} · {filteredLabs.length} visuals
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous page"
              disabled={safePage === 0}
              onClick={() => goToPage(safePage - 1, true)}
              className="atelier-press inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-[11px] text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-9"
            >
              Previous
            </button>
            <span className="tabular px-1.5 font-mono text-[11px] text-[var(--muted)]">
              {safePage + 1} / {pageCount}
            </span>
            <button
              type="button"
              aria-label="Next page"
              disabled={safePage >= pageCount - 1}
              onClick={() => goToPage(safePage + 1, true)}
              className="atelier-press inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-[11px] text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-9"
            >
              Next
            </button>
          </div>
        </nav>
      ) : null}
    </div>
  );
}

function LabPreview({ kind, muted = false }: { kind: ConceptLabKind; muted?: boolean }) {
  const ink = muted ? "var(--muted)" : "var(--ink)";
  const accent = muted ? "var(--hairline)" : "var(--accent)";
  const ok = muted ? "var(--muted)" : "var(--ok)";
  const warn = muted ? "var(--muted)" : "var(--ochre)";
  const mono = "ui-monospace, monospace";

  return (
    <svg viewBox="0 0 220 112" className="mx-auto h-36 w-full max-w-full" aria-hidden fill="none">
      {kind === "number-line" ? (
        <>
          <line x1="20" y1="68" x2="200" y2="68" stroke={ink} strokeWidth="1.25" />
          {[32, 56, 80, 104, 128, 152, 176, 188].map((x, idx) => (
            <line key={x} x1={x} y1={idx === 3 ? 61 : 64} x2={x} y2={idx === 3 ? 75 : 72} stroke={ink} strokeWidth="1" />
          ))}
          <text x="56" y="86" fill="var(--muted)" fontSize="8" fontFamily={mono} textAnchor="middle">-2</text>
          <text x="104" y="86" fill={ink} fontSize="8" fontFamily={mono} textAnchor="middle">0</text>
          <text x="176" y="86" fill="var(--muted)" fontSize="8" fontFamily={mono} textAnchor="middle">+3</text>
          <path d="M56 60 Q116 18 176 60" stroke={accent} strokeWidth="1.5" />
          <circle cx="56" cy="68" r="3.5" fill={warn} />
          <circle cx="176" cy="68" r="3.5" fill={ok} />
          <rect x="98" y="20" width="36" height="16" fill="var(--surface)" stroke="var(--hairline)" />
          <text x="116" y="31" fill={accent} fontSize="9" fontFamily={mono} textAnchor="middle">+5</text>
        </>
      ) : null}
      {kind === "fraction-bars" ? (
        <>
          <rect x="30" y="22" width="132" height="20" stroke={ink} strokeWidth="1" />
          <rect x="30" y="22" width="99" height="20" fill={accent} fillOpacity="0.22" />
          {[63, 96, 129].map((x) => (
            <line key={x} x1={x} y1="22" x2={x} y2="42" stroke={ink} strokeWidth="0.9" />
          ))}
          <text x="172" y="35" fill={accent} fontSize="9" fontFamily={mono}>3/4</text>
          <text x="96" y="57" fill="var(--muted)" fontSize="9" fontFamily={mono} textAnchor="middle">3/4 = 6/8</text>
          <rect x="30" y="66" width="132" height="20" stroke={ink} strokeWidth="1" />
          <rect x="30" y="66" width="99" height="20" fill={ok} fillOpacity="0.22" />
          {[46.5, 63, 79.5, 96, 112.5, 129, 145.5].map((x) => (
            <line key={x} x1={x} y1="66" x2={x} y2="86" stroke={ink} strokeWidth="0.8" />
          ))}
          <text x="172" y="79" fill={ok} fontSize="9" fontFamily={mono}>6/8</text>
        </>
      ) : null}
      {kind === "ratio-tape" ? (
        <>
          <line x1="28" y1="36" x2="192" y2="36" stroke={ink} strokeWidth="1.25" />
          <line x1="28" y1="78" x2="192" y2="78" stroke={ink} strokeWidth="1.25" />
          <line x1="82" y1="36" x2="82" y2="78" stroke={accent} strokeWidth="1" strokeDasharray="3 3" />
          {[
            [38, "0", "0"],
            [82, "2", "3"],
            [132, "4", "6"],
            [180, "6", "9"],
          ].map(([x, top, bot]) => (
            <g key={String(x)}>
              <circle cx={Number(x)} cy="36" r="2.5" fill={Number(x) === 82 ? accent : ink} />
              <circle cx={Number(x)} cy="78" r="2.5" fill={Number(x) === 82 ? ok : ink} />
              <text x={Number(x)} y="24" fill={Number(x) === 82 ? accent : "var(--muted)"} fontSize="9" fontFamily={mono} textAnchor="middle">{top}</text>
              <text x={Number(x)} y="94" fill={Number(x) === 82 ? ok : "var(--muted)"} fontSize="9" fontFamily={mono} textAnchor="middle">{bot}</text>
            </g>
          ))}
          <rect x="64" y="49" width="36" height="16" fill="var(--surface)" stroke="var(--hairline)" />
          <text x="82" y="60" fill={ink} fontSize="8.5" fontFamily={mono} textAnchor="middle">2 : 3</text>
        </>
      ) : null}
      {kind === "balance-scale" ? (
        <>
          <text x="110" y="24" fill={ink} fontSize="10" fontFamily={mono} textAnchor="middle">2x + 3 = 9</text>
          <line x1="42" y1="68" x2="178" y2="68" stroke={ink} strokeWidth="1.5" />
          <path d="M110 68 L98 92 H122 Z" stroke={ink} strokeWidth="1.25" />
          <line x1="80" y1="92" x2="140" y2="92" stroke={ink} strokeWidth="1.25" />
          <rect x="44" y="42" width="30" height="22" fill={accent} fillOpacity="0.2" stroke={accent} />
          <text x="59" y="56" fill={accent} fontSize="9" fontFamily={mono} textAnchor="middle">2x</text>
          <rect x="78" y="48" width="24" height="16" fill="var(--surface)" stroke="var(--hairline)" />
          <text x="90" y="59" fill={ink} fontSize="8.5" fontFamily={mono} textAnchor="middle">+3</text>
          <rect x="142" y="44" width="32" height="20" fill={ok} fillOpacity="0.2" stroke={ok} />
          <text x="158" y="57" fill={ok} fontSize="9" fontFamily={mono} textAnchor="middle">9</text>
        </>
      ) : null}
      {kind === "slope" ? (
        <>
          <line x1="26" y1="90" x2="196" y2="90" stroke={ink} strokeWidth="1.1" />
          <line x1="42" y1="98" x2="42" y2="18" stroke={ink} strokeWidth="1.1" />
          <path d="M32 94 L182 26" stroke={accent} strokeWidth="1.75" />
          <path d="M74 75 H146 V42" stroke={ok} strokeWidth="1.2" strokeDasharray="3 3" />
          <circle cx="74" cy="75" r="3" fill={accent} />
          <circle cx="146" cy="42" r="3" fill={accent} />
          <text x="110" y="86" fill={ok} fontSize="8.5" fontFamily={mono} textAnchor="middle">Δx</text>
          <text x="156" y="62" fill={warn} fontSize="8.5" fontFamily={mono}>Δy</text>
          <text x="86" y="34" fill={ink} fontSize="9" fontFamily={mono}>m = Δy/Δx</text>
        </>
      ) : null}
      {kind === "systems-lines" ? (
        <>
          <line x1="26" y1="90" x2="196" y2="90" stroke={ink} strokeWidth="1.1" />
          <line x1="44" y1="98" x2="44" y2="18" stroke={ink} strokeWidth="1.1" />
          <path d="M44 86 L184 26" stroke={accent} strokeWidth="1.5" />
          <path d="M44 26 L184 82" stroke={ok} strokeWidth="1.5" />
          <circle cx="112" cy="57" r="4.5" fill="var(--surface)" stroke={warn} strokeWidth="2" />
          <text x="124" y="52" fill={ink} fontSize="9" fontFamily={mono}>(2, 3)</text>
        </>
      ) : null}
      {kind === "right-triangle" ? (
        <>
          <path d="M52 88 L52 28 L168 88 Z" stroke={ink} strokeWidth="1.5" />
          <path d="M52 74 L66 74 L66 88" stroke={accent} strokeWidth="1.2" />
          <text x="42" y="60" fill={ink} fontSize="9" fontFamily={mono} textAnchor="end">a</text>
          <text x="110" y="101" fill={ink} fontSize="9" fontFamily={mono} textAnchor="middle">b</text>
          <text x="118" y="52" fill={accent} fontSize="9" fontFamily={mono}>c</text>
          <text x="166" y="30" fill="var(--muted)" fontSize="8.5" fontFamily={mono} textAnchor="end">a² + b² = c²</text>
        </>
      ) : null}
      {kind === "parabola" ? (
        <>
          <line x1="24" y1="56" x2="196" y2="56" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="110" y1="14" x2="110" y2="98" stroke="var(--hairline)" strokeWidth="1" />
          <path d="M52 18 Q110 122 168 18" stroke={accent} strokeWidth="1.75" />
          <circle cx="80" cy="56" r="3" fill={ok} />
          <circle cx="140" cy="56" r="3" fill={ok} />
          <circle cx="110" cy="70" r="3" fill={accent} />
          <text x="150" y="30" fill="var(--muted)" fontSize="8.5" fontFamily={mono}>Δ &gt; 0</text>
        </>
      ) : null}
      {kind === "radical-rational" ? (
        <>
          <line x1="24" y1="86" x2="196" y2="86" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="110" y1="16" x2="110" y2="96" stroke={warn} strokeWidth="1" strokeDasharray="3 3" />
          <path d="M30 62 Q92 60 104 20" stroke={accent} strokeWidth="1.6" />
          <path d="M116 92 Q128 52 190 50" stroke={accent} strokeWidth="1.6" />
          <text x="116" y="28" fill={warn} fontSize="8.5" fontFamily={mono}>x = a</text>
        </>
      ) : null}
      {kind === "unit-circle" ? (
        <>
          <line x1="34" y1="56" x2="186" y2="56" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="110" y1="14" x2="110" y2="98" stroke="var(--hairline)" strokeWidth="1" />
          <circle cx="110" cy="56" r="34" stroke={ink} strokeWidth="1.25" />
          <path d="M110 56 L138 36" stroke={accent} strokeWidth="1.6" />
          <path d="M110 56 L138 56 L138 36" stroke={ok} strokeWidth="1.2" strokeDasharray="2 2" />
          <circle cx="138" cy="36" r="3" fill={accent} />
          <text x="146" y="34" fill={ink} fontSize="8.5" fontFamily={mono}>(cos θ, sin θ)</text>
        </>
      ) : null}
      {kind === "composition" ? (
        <>
          <rect x="28" y="38" width="48" height="34" fill="var(--surface)" stroke={ink} strokeWidth="1.25" />
          <text x="52" y="58" fill={ink} fontSize="9.5" fontFamily={mono} textAnchor="middle">g(x)</text>
          <rect x="144" y="38" width="48" height="34" fill={ok} fillOpacity="0.16" stroke={ok} strokeWidth="1.25" />
          <text x="168" y="58" fill={ok} fontSize="9.5" fontFamily={mono} textAnchor="middle">f(u)</text>
          <path d="M76 55 H140" stroke={accent} strokeWidth="1.5" />
          <path d="M133 49 L142 55 L133 61" stroke={accent} strokeWidth="1.5" />
          <text x="110" y="45" fill={accent} fontSize="8.5" fontFamily={mono} textAnchor="middle">f(g(x))</text>
        </>
      ) : null}
      {kind === "exp-log" ? (
        <>
          <line x1="26" y1="78" x2="194" y2="78" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="68" y1="16" x2="68" y2="96" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="40" y1="98" x2="170" y2="18" stroke="var(--muted)" strokeWidth="1" strokeDasharray="3 3" />
          <path d="M34 76 Q84 74 114 20" stroke={accent} strokeWidth="1.75" />
          <path d="M72 96 Q84 62 184 44" stroke={ok} strokeWidth="1.75" />
          <circle cx="90" cy="56" r="3" fill={accent} />
          <circle cx="104" cy="65" r="3" fill={ok} />
          <text x="122" y="28" fill={accent} fontSize="8.5" fontFamily={mono}>bˣ</text>
          <text x="150" y="64" fill={ok} fontSize="8.5" fontFamily={mono}>log x</text>
        </>
      ) : null}
      {kind === "limits" ? (
        <>
          <line x1="26" y1="88" x2="196" y2="88" stroke={ink} strokeWidth="1.1" />
          <line x1="40" y1="96" x2="40" y2="16" stroke={ink} strokeWidth="1.1" />
          <line x1="40" y1="48" x2="192" y2="48" stroke={ok} strokeWidth="1" strokeDasharray="3 3" />
          <line x1="50" y1="80" x2="178" y2="20" stroke={accent} strokeWidth="1.75" />
          <circle cx="118" cy="48" r="4.5" fill="var(--surface)" stroke={warn} strokeWidth="2" />
          <circle cx="96" cy="58" r="2.8" fill={accent} />
          <circle cx="140" cy="38" r="2.8" fill={accent} />
          <text x="48" y="42" fill={ok} fontSize="8.5" fontFamily={mono}>L</text>
          <text x="128" y="66" fill={warn} fontSize="8.5" fontFamily={mono}>lim f(x) = L</text>
        </>
      ) : null}
      {kind === "secant-tangent" ? (
        <>
          <line x1="26" y1="88" x2="196" y2="88" stroke={ink} strokeWidth="1.1" />
          <line x1="46" y1="96" x2="46" y2="16" stroke={ink} strokeWidth="1.1" />
          <path d="M52 86 Q116 82 178 20" stroke={ink} strokeWidth="1.6" />
          <line x1="68" y1="90" x2="174" y2="34" stroke={ok} strokeWidth="1.35" strokeDasharray="4 2" />
          <line x1="78" y1="86" x2="180" y2="22" stroke={accent} strokeWidth="1.75" />
          <circle cx="106" cy="68" r="3.4" fill={ok} />
          <circle cx="152" cy="40" r="3.4" fill={accent} />
          <text x="64" y="34" fill={accent} fontSize="8.5" fontFamily={mono}>h → 0</text>
        </>
      ) : null}
      {kind === "extrema" ? (
        <>
          <line x1="26" y1="54" x2="196" y2="54" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="42" y1="16" x2="42" y2="96" stroke="var(--hairline)" strokeWidth="1" />
          <path d="M54 22 Q114 134 174 22" stroke={ink} strokeWidth="1.6" />
          <line x1="82" y1="78" x2="146" y2="78" stroke={ok} strokeWidth="2" />
          <circle cx="114" cy="78" r="3.6" fill={ok} />
          <line x1="64" y1="30" x2="90" y2="70" stroke={accent} strokeWidth="1.5" />
          <circle cx="77" cy="50" r="3" fill={accent} />
          <text x="114" y="96" fill={ok} fontSize="8.5" fontFamily={mono} textAnchor="middle">f&apos;(x) = 0</text>
        </>
      ) : null}
      {kind === "riemann" ? (
        <>
          <line x1="26" y1="88" x2="196" y2="88" stroke={ink} strokeWidth="1.1" />
          <line x1="40" y1="96" x2="40" y2="16" stroke={ink} strokeWidth="1.1" />
          <rect x="58" y="60" width="22" height="28" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1" />
          <rect x="80" y="48" width="22" height="40" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1" />
          <rect x="102" y="36" width="22" height="52" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1" />
          <rect x="124" y="28" width="22" height="60" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1" />
          <path d="M44 76 Q96 66 178 20" stroke={ink} strokeWidth="1.6" />
          <text x="166" y="46" fill={accent} fontSize="9" fontFamily={mono}>∫ f(x)dx</text>
        </>
      ) : null}
      {kind === "exponent-power" ? (
        <>
          {[32, 62, 92, 122, 152].map((x) => (
            <g key={x}>
              <rect x={x} y="26" width="22" height="22" rx="3" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="1.1" />
              <text x={x + 11} y="40" fill={ink} fontSize="9" fontFamily={mono} textAnchor="middle">2</text>
            </g>
          ))}
          <line x1="28" y1="60" x2="192" y2="60" stroke="var(--hairline)" strokeWidth="1.2" />
          <text x="110" y="84" fill={ok} fontSize="10" fontFamily={mono} textAnchor="middle">2³ · 2² = 2⁵</text>
        </>
      ) : null}
      {kind === "area-tile-factor" ? (
        <>
          <rect x="46" y="22" width="76" height="42" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="1.2" />
          <text x="84" y="46" fill={ink} fontSize="10" fontFamily={mono} textAnchor="middle">x²</text>
          <rect x="126" y="22" width="48" height="42" fill={ok} fillOpacity="0.18" stroke={ok} strokeWidth="1.2" />
          <text x="150" y="46" fill={ink} fontSize="9" fontFamily={mono} textAnchor="middle">px</text>
          <rect x="46" y="68" width="76" height="28" fill={ok} fillOpacity="0.18" stroke={ok} strokeWidth="1.2" />
          <text x="84" y="85" fill={ink} fontSize="9" fontFamily={mono} textAnchor="middle">qx</text>
          <rect x="126" y="68" width="48" height="28" fill={warn} fillOpacity="0.2" stroke={warn} strokeWidth="1.2" />
          <text x="150" y="85" fill={ink} fontSize="9" fontFamily={mono} textAnchor="middle">pq</text>
        </>
      ) : null}
      {kind === "probability-tree" ? (
        <>
          <circle cx="34" cy="56" r="3.5" fill={ink} />
          <line x1="34" y1="56" x2="96" y2="30" stroke={accent} strokeWidth="1.5" />
          <line x1="34" y1="56" x2="96" y2="82" stroke="var(--muted)" strokeWidth="1.3" />
          <line x1="96" y1="30" x2="164" y2="20" stroke={ok} strokeWidth="1.5" />
          <line x1="96" y1="30" x2="164" y2="44" stroke="var(--hairline)" strokeWidth="1.2" />
          <line x1="96" y1="82" x2="164" y2="70" stroke={warn} strokeWidth="1.5" />
          <line x1="96" y1="82" x2="164" y2="94" stroke="var(--hairline)" strokeWidth="1.2" />
          <text x="170" y="23" fill={ok} fontSize="8.5" fontFamily={mono}>TP</text>
          <text x="170" y="73" fill={warn} fontSize="8.5" fontFamily={mono}>FP</text>
          <text x="110" y="106" fill="var(--muted)" fontSize="8" fontFamily={mono} textAnchor="middle">P(D|+)</text>
        </>
      ) : null}
      {kind === "conics" ? (
        <>
          <line x1="24" y1="56" x2="196" y2="56" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="110" y1="14" x2="110" y2="98" stroke="var(--hairline)" strokeWidth="1" />
          <ellipse cx="110" cy="56" rx="62" ry="30" stroke={accent} strokeWidth="1.75" />
          <circle cx="72" cy="56" r="3.2" fill={ok} />
          <circle cx="148" cy="56" r="3.2" fill={ok} />
          <text x="156" y="30" fill="var(--muted)" fontSize="8.5" fontFamily={mono}>e = c/a</text>
        </>
      ) : null}
      {kind === "taylor-approx" ? (
        <>
          <line x1="24" y1="58" x2="196" y2="58" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="110" y1="14" x2="110" y2="98" stroke="var(--hairline)" strokeWidth="1" />
          <path d="M30 82 Q70 18 110 58 T190 34" stroke={ink} strokeWidth="1.6" />
          <path d="M40 94 Q75 14 110 58 T180 20" stroke={accent} strokeWidth="1.6" strokeDasharray="4 2" />
          <text x="148" y="88" fill={accent} fontSize="8.5" fontFamily={mono}>Pₙ(x)</text>
        </>
      ) : null}
      {kind === "matrix-transform" ? (
        <>
          <line x1="26" y1="88" x2="194" y2="88" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="62" y1="14" x2="62" y2="98" stroke="var(--hairline)" strokeWidth="1" />
          <rect x="62" y="54" width="34" height="34" stroke="var(--muted)" strokeWidth="1.1" strokeDasharray="3 2" />
          <polygon points="62,88 122,74 148,30 88,44" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="1.6" />
          <line x1="62" y1="88" x2="122" y2="74" stroke={accent} strokeWidth="1.8" />
          <line x1="62" y1="88" x2="88" y2="44" stroke={ok} strokeWidth="1.8" />
          <text x="154" y="42" fill={accent} fontSize="8.5" fontFamily={mono}>det(A)</text>
        </>
      ) : null}
      {kind === "gradient-field" ? (
        <>
          <line x1="24" y1="56" x2="196" y2="56" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="110" y1="14" x2="110" y2="98" stroke="var(--hairline)" strokeWidth="1" />
          {[
            [54, 34, 68, 28],
            [166, 34, 152, 28],
            [54, 78, 68, 84],
            [166, 78, 152, 84],
          ].map(([x1, y1, x2, y2], idx) => (
            <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--muted)" strokeWidth="1.2" />
          ))}
          <line x1="110" y1="56" x2="152" y2="30" stroke={accent} strokeWidth="2" />
          <circle cx="152" cy="30" r="3" fill={accent} />
          <line x1="110" y1="56" x2="146" y2="56" stroke={ok} strokeWidth="1.5" strokeDasharray="3 2" />
          <circle cx="110" cy="56" r="3.5" fill={ink} />
          <text x="158" y="28" fill={accent} fontSize="8.5" fontFamily={mono}>∇f</text>
        </>
      ) : null}
      {kind === "complex-plane" ? (
        <>
          <line x1="24" y1="56" x2="196" y2="56" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="110" y1="14" x2="110" y2="98" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="110" y1="56" x2="150" y2="30" stroke={accent} strokeWidth="1.8" />
          <circle cx="150" cy="30" r="3.2" fill={accent} />
          <line x1="110" y1="56" x2="132" y2="72" stroke={ok} strokeWidth="1.6" />
          <circle cx="132" cy="72" r="3" fill={ok} />
          <line x1="110" y1="56" x2="174" y2="24" stroke={warn} strokeWidth="1.6" strokeDasharray="3 2" />
          <circle cx="174" cy="24" r="3.2" fill={warn} />
          <text x="156" y="42" fill={accent} fontSize="8.5" fontFamily={mono}>z₁·z₂</text>
        </>
      ) : null}
      {kind === "parametric-polar" ? (
        <>
          <circle cx="110" cy="56" r="34" stroke="var(--hairline)" strokeWidth="1" strokeDasharray="2 3" />
          <line x1="34" y1="56" x2="186" y2="56" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="110" y1="14" x2="110" y2="98" stroke="var(--hairline)" strokeWidth="1" />
          <path d="M110 56 C138 22, 166 44, 144 56 C166 68, 138 90, 110 56 C82 90, 54 68, 76 56 C54 44, 82 22, 110 56" stroke={accent} strokeWidth="1.6" />
          <circle cx="144" cy="56" r="3" fill={ok} />
          <text x="154" y="30" fill={accent} fontSize="8.5" fontFamily={mono}>r(θ)</text>
        </>
      ) : null}
      {kind === "law-sines-cosines" ? (
        <>
          <polygon points="44,86 164,86 122,26" fill={accent} fillOpacity="0.14" stroke={ink} strokeWidth="1.5" />
          <line x1="122" y1="26" x2="164" y2="86" stroke={accent} strokeWidth="2" />
          <text x="104" y="99" fill={ink} fontSize="8.5" fontFamily={mono} textAnchor="middle">a</text>
          <text x="72" y="54" fill={ink} fontSize="8.5" fontFamily={mono}>b</text>
          <text x="150" y="54" fill={accent} fontSize="8.5" fontFamily={mono}>c</text>
          <text x="58" y="80" fill={ok} fontSize="8" fontFamily={mono}>C</text>
        </>
      ) : null}
      {kind === "binomial-dist" ? (
        <>
          <line x1="28" y1="88" x2="192" y2="88" stroke={ink} strokeWidth="1.1" />
          {[
            [42, 14],
            [64, 34],
            [86, 56],
            [108, 66],
            [130, 52],
            [152, 28],
            [174, 12],
          ].map(([x, h], idx) => (
            <rect
              key={x}
              x={x - 7}
              y={88 - h}
              width="14"
              height={h}
              fill={idx === 3 ? accent : ok}
              fillOpacity={idx === 3 ? 0.5 : 0.22}
              stroke={idx === 3 ? accent : ok}
              strokeWidth="1"
            />
          ))}
          <text x="164" y="26" fill={accent} fontSize="8.5" fontFamily={mono}>B(n,p)</text>
        </>
      ) : null}
      {kind === "area-volume-integral" ? (
        <>
          <line x1="26" y1="74" x2="194" y2="74" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="26" y1="90" x2="194" y2="90" stroke={warn} strokeWidth="1.3" strokeDasharray="3 2" />
          <path d="M40 74 L164 26 Q112 66 40 74 Z" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1.5" />
          <text x="166" y="86" fill={warn} fontSize="8" fontFamily={mono}>axis</text>
          <text x="148" y="42" fill={accent} fontSize="8.5" fontFamily={mono}>∫(R²-r²)</text>
        </>
      ) : null}
      {kind === "ode-slope-field" ? (
        <>
          {[44, 76, 108, 140, 172].map((x) =>
            [30, 54, 78].map((y) => (
              <line key={`${x}-${y}`} x1={x - 6} y1={y + 4} x2={x + 6} y2={y - 4} stroke="var(--muted)" strokeWidth="1.1" />
            )),
          )}
          <path d="M36 86 Q108 70 182 22" stroke={accent} strokeWidth="2" />
          <circle cx="108" cy="60" r="3.4" fill={ok} />
          <text x="150" y="92" fill={accent} fontSize="8.5" fontFamily={mono}>dy/dx</text>
        </>
      ) : null}
      {kind === "infinite-series" ? (
        <>
          <line x1="28" y1="88" x2="192" y2="88" stroke={ink} strokeWidth="1.1" />
          <line x1="28" y1="30" x2="192" y2="30" stroke={ok} strokeWidth="1.2" strokeDasharray="3 2" />
          <path d="M38 72 L66 52 L94 42 L122 36 L150 33 L178 31.5" stroke={accent} strokeWidth="1.75" />
          {[
            [38, 72],
            [66, 52],
            [94, 42],
            [122, 36],
            [150, 33],
            [178, 31.5],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="2.6" fill={accent} />
          ))}
          <text x="164" y="24" fill={ok} fontSize="8.5" fontFamily={mono}>Σ aₙ</text>
        </>
      ) : null}
      {kind === "orthogonality-proj" ? (
        <>
          <line x1="26" y1="86" x2="194" y2="86" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="56" y1="16" x2="56" y2="96" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="56" y1="86" x2="178" y2="66" stroke="var(--muted)" strokeWidth="1.6" />
          <line x1="56" y1="86" x2="146" y2="71" stroke={accent} strokeWidth="2.2" />
          <line x1="146" y1="71" x2="136" y2="24" stroke={ok} strokeWidth="1.6" strokeDasharray="3 2" />
          <line x1="56" y1="86" x2="136" y2="24" stroke={ink} strokeWidth="1.7" />
          <circle cx="136" cy="24" r="3" fill={ink} />
          <text x="148" y="34" fill={ok} fontSize="8.5" fontFamily={mono}>u⊥</text>
        </>
      ) : null}
      {kind === "place-value-zoom" ? (
        <>
          <line x1="26" y1="84" x2="194" y2="84" stroke={ink} strokeWidth="1.1" />
          {[
            [38, 22, accent],
            [70, 40, accent],
            [102, 54, accent],
            [138, 34, ok],
            [170, 26, ok],
          ].map(([x, h, col]) => (
            <rect key={String(x)} x={Number(x)} y={84 - Number(h)} width="20" height={Number(h)} rx="2" fill={String(col)} fillOpacity="0.25" stroke={String(col)} strokeWidth="1.2" />
          ))}
          <circle cx="130" cy="82" r="3" fill={warn} />
          <text x="110" y="22" fill={ink} fontSize="8.5" fontFamily={mono} textAnchor="middle">×10ⁿ place shift</text>
        </>
      ) : null}
      {kind === "number-theory-mod" ? (
        <>
          <rect x="24" y="32" width="76" height="10" rx="2" fill={accent} fillOpacity="0.25" stroke={accent} />
          <rect x="24" y="52" width="52" height="10" rx="2" fill={ok} fillOpacity="0.25" stroke={ok} />
          <rect x="24" y="72" width="24" height="10" rx="2" fill={warn} fillOpacity="0.3" stroke={warn} />
          <circle cx="158" cy="58" r="28" stroke={ink} strokeWidth="1.25" />
          <line x1="158" y1="58" x2="178" y2="42" stroke={accent} strokeWidth="1.8" />
          <circle cx="158" cy="58" r="2.5" fill={ink} />
          <text x="158" y="99" fill={ink} fontSize="8.5" fontFamily={mono} textAnchor="middle">gcd · mod m</text>
        </>
      ) : null}
      {kind === "expression-tree" ? (
        <>
          <circle cx="110" cy="24" r="10" stroke={accent} strokeWidth="1.5" fill={accent} fillOpacity="0.16" />
          <text x="110" y="27" fill={accent} fontSize="9" fontFamily={mono} textAnchor="middle">+</text>
          <line x1="102" y1="32" x2="72" y2="54" stroke={ink} strokeWidth="1.2" />
          <line x1="118" y1="32" x2="148" y2="54" stroke={ink} strokeWidth="1.2" />
          <circle cx="72" cy="62" r="10" stroke={ok} strokeWidth="1.4" fill={ok} fillOpacity="0.16" />
          <text x="72" y="65" fill={ok} fontSize="9" fontFamily={mono} textAnchor="middle">a</text>
          <circle cx="148" cy="62" r="10" stroke={warn} strokeWidth="1.5" fill={warn} fillOpacity="0.16" />
          <text x="148" y="65" fill={warn} fontSize="9" fontFamily={mono} textAnchor="middle">×</text>
          <text x="110" y="96" fill="var(--muted)" fontSize="8.5" fontFamily={mono} textAnchor="middle">a + b·x + c</text>
        </>
      ) : null}
      {kind === "inequality-interval" ? (
        <>
          <line x1="24" y1="62" x2="196" y2="62" stroke={ink} strokeWidth="1.2" />
          <line x1="68" y1="62" x2="154" y2="62" stroke={accent} strokeWidth="4.5" />
          <circle cx="68" cy="62" r="4.5" fill={accent} />
          <circle cx="154" cy="62" r="4.5" fill="var(--surface)" stroke={accent} strokeWidth="2" />
          <text x="111" y="38" fill={ok} fontSize="9" fontFamily={mono} textAnchor="middle">|x − c| ≤ r</text>
        </>
      ) : null}
      {kind === "polygon-circle-geo" ? (
        <>
          <polygon points="34,82 104,82 90,34 48,34" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="1.5" />
          <circle cx="156" cy="58" r="24" fill={ok} fillOpacity="0.15" stroke={ok} strokeWidth="1.5" />
          <line x1="156" y1="58" x2="180" y2="58" stroke={ink} strokeWidth="1.4" />
          <text x="156" y="96" fill="var(--muted)" fontSize="8" fontFamily={mono} textAnchor="middle">A · C · V</text>
        </>
      ) : null}
      {kind === "coordinate-geo-angle" ? (
        <>
          <path d="M36 84 H104 V34 Z" fill={accent} fillOpacity="0.15" stroke={accent} strokeWidth="1.6" />
          <circle cx="70" cy="59" r="3" fill={ok} />
          <line x1="132" y1="42" x2="194" y2="42" stroke={ink} strokeWidth="1.2" />
          <line x1="132" y1="78" x2="194" y2="78" stroke={ink} strokeWidth="1.2" />
          <line x1="142" y1="92" x2="184" y2="26" stroke={warn} strokeWidth="1.7" />
        </>
      ) : null}
      {kind === "polynomial-roots" ? (
        <>
          <line x1="24" y1="58" x2="196" y2="58" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="146" y1="16" x2="146" y2="96" stroke={warn} strokeWidth="1.2" strokeDasharray="3 3" />
          <path d="M30 88 C62 24, 96 92, 134 22" stroke={accent} strokeWidth="1.8" />
          <circle cx="88" cy="58" r="3.5" fill={ok} />
          <circle cx="114" cy="40" r="4" fill="var(--surface)" stroke={warn} strokeWidth="1.8" />
        </>
      ) : null}
      {kind === "venn-inclusion" ? (
        <>
          <circle cx="92" cy="50" r="26" fill={accent} fillOpacity="0.15" stroke={accent} strokeWidth="1.4" />
          <circle cx="128" cy="50" r="26" fill={ok} fillOpacity="0.15" stroke={ok} strokeWidth="1.4" />
          <circle cx="110" cy="74" r="26" fill={warn} fillOpacity="0.15" stroke={warn} strokeWidth="1.4" />
          <text x="110" y="62" fill={ink} fontSize="8.5" fontFamily={mono} textAnchor="middle">A∩B∩C</text>
        </>
      ) : null}
      {kind === "linearization-lhopital" ? (
        <>
          <line x1="26" y1="88" x2="194" y2="88" stroke="var(--hairline)" strokeWidth="1" />
          <path d="M32 82 Q96 36 184 26" stroke={accent} strokeWidth="1.8" />
          <line x1="50" y1="68" x2="184" y2="16" stroke={ok} strokeWidth="1.4" strokeDasharray="3 3" />
          <circle cx="102" cy="48" r="3.5" fill={ok} />
          <text x="156" y="76" fill={ink} fontSize="8.5" fontFamily={mono}>L(x)</text>
        </>
      ) : null}
      {kind === "implicit-rates" ? (
        <>
          <line x1="46" y1="22" x2="46" y2="88" stroke={ink} strokeWidth="1.6" />
          <line x1="46" y1="88" x2="184" y2="88" stroke={ink} strokeWidth="1.6" />
          <line x1="46" y1="36" x2="132" y2="88" stroke={accent} strokeWidth="2.4" />
          <circle cx="46" cy="36" r="3.2" fill={warn} />
          <circle cx="132" cy="88" r="3.2" fill={ok} />
          <text x="148" y="54" fill={accent} fontSize="8.5" fontFamily={mono}>dy/dt</text>
        </>
      ) : null}
      {kind === "integration-tech" ? (
        <>
          <line x1="24" y1="88" x2="196" y2="88" stroke={ink} strokeWidth="1.1" />
          <path d="M46 88 L46 66 Q104 20 166 44 L166 88 Z" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1.6" />
          <text x="106" y="74" fill={ink} fontSize="9" fontFamily={mono} textAnchor="middle">∫ u du</text>
        </>
      ) : null}
    </svg>
  );
}
