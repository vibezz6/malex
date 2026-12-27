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
import { prefetchStudyTopic } from "./adaptivePrefetch";
import { ConceptLab, preloadConceptLab } from "./ConceptLab";
import { LabPreview } from "./labs/LabPreviewThumbnails";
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
            data-prefetch-node={openLab.nodeId}
            onPointerEnter={() => prefetchStudyTopic(openLab.nodeId, { includeLab: false })}
            onFocus={() => prefetchStudyTopic(openLab.nodeId, { includeLab: false })}
            className="atelier-press inline-flex min-h-11 shrink-0 items-center justify-center rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)] sm:text-sm"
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
