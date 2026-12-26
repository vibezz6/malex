"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useDialogFocus } from "@/lib/a11y/useDialogFocus";
import {
  DOMAIN_LABELS,
  getAncestors,
  getDependents,
  getFrontierNodes,
  getNode,
  getNodeStatus,
  getPrerequisites,
  KNOWLEDGE_GRAPH,
  TIER_LABELS,
} from "./graph";
import { hasConceptLab } from "./conceptLabRegistry";
import { getTransitiveEncompassing } from "./encompassing";
import { getNodeLabMissionProgress } from "./labMissionRegistry";
import { retrievability } from "./mastery";
import {
  computeMasterySpine,
  isSpineTier,
  SPINE_NODES,
  SPINE_TIERS,
} from "./masterySpine";
import {
  getAllTierSentinelProgress,
  getSentinelForNode,
  getSentinelNodeSet,
} from "./sentinels";
import { getDueReviewNodes } from "./taskFeed";
import {
  getMultistepsForNode,
  hasMultistepCatalogForNode,
} from "./multistepRegistry";
import {
  getCalculusBridgesForNode,
  getTransferCatalogForNode,
  getTransferCompletion,
  hasCalculusBridgeForNode,
  hasTransferCatalogForNode,
} from "./transferRegistry";
import { activeMistakeSlips } from "./storage";
import { ALL_TIERS, type KnowledgeNode, type MasteryStatus, type MathTier } from "./types";
import { computeOperativeProfile } from "./operative";
import { corridorDistances, SkillTreeCanvas } from "./SkillTreeCanvas";
import {
  ATLAS_HOME,
  frameAroundTier,
  scaleAtlasFrame,
  SECTOR_NAME,
  UniverseAtlas,
  type AtlasFrame,
} from "./UniverseAtlas";
import { useDeltaMuState } from "./useDeltaMuState";
import { computeFogSummary, getTierUnlockSummary, getUnlockHint } from "./unlocks";
import { freshnessLabel, pickVaultNext, vaultQueryMatches } from "./vaultFocus";
import { MapInspectorDrawer } from "./map/MapInspectorDrawer";
import { MapToolbar, type FilterMode } from "./map/MapToolbar";

type SkyFilter = "all" | "frontier" | "calculus" | "repair";

const COMPACT_TIER_NAME: Partial<Record<MathTier, string>> = {
  8: "Trig & Precalc",
};

function sealedTierShortLabel(tier: MathTier): string {
  const rawName = TIER_LABELS[tier].title.split("·")[1]?.trim() ?? `Unit ${tier}`;
  const name = COMPACT_TIER_NAME[tier] ?? rawName;
  return `Unit ${tier} · ${name}`;
}

function sealedTierLabel(tier: MathTier, count: number): string {
  return `${sealedTierShortLabel(tier)} — ${count} upcoming topics`;
}

function sectorSpotlight(tier: number) {
  const ids = new Set<string>();
  const sector = KNOWLEDGE_GRAPH.filter((node) => node.tier === tier).map((node) => node.id);
  for (const id of sector) {
    ids.add(id);
    for (const ancestor of getAncestors(id)) ids.add(ancestor.nodeId);
  }
  const seen = new Set<string>();
  const stack = [...sector];
  while (stack.length > 0) {
    const id = stack.pop();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    ids.add(id);
    for (const dependent of getDependents(id)) {
      if (!seen.has(dependent.id)) stack.push(dependent.id);
    }
  }
  return ids;
}

function unitShortName(tier: MathTier): string {
  return SECTOR_NAME[tier] ?? TIER_LABELS[tier].title.split("·")[1]?.trim() ?? `Unit ${tier}`;
}

export function KnowledgeMapClient() {
  const { state, ready } = useDeltaMuState();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // Course Path (Tree) is the clear primary view; Star Map (Universe) stays available on demand
  const view = searchParams.get("view") === "universe" ? "universe" : "tree";
  const [pathOn, setPathOn] = useState(false);
  const rawFilterParam = searchParams.get("filter");
  const initialFilter: FilterMode =
    rawFilterParam === "ready" ||
    rawFilterParam === "mastered" ||
    rawFilterParam === "due" ||
    rawFilterParam === "has-lab" ||
    rawFilterParam === "has-transfer" ||
    rawFilterParam === "has-multistep" ||
    rawFilterParam === "has-bridge"
      ? rawFilterParam
      : "all";
  const [filter, setFilter] = useState<FilterMode>(initialFilter);
  const initialTierParam = Number(searchParams.get("tier") ?? "");
  const initialTierFilter: "all" | MathTier =
    Number.isInteger(initialTierParam) && initialTierParam >= 1 && initialTierParam <= 10
      ? (initialTierParam as MathTier)
      : "all";
  const [tierFilter, setTierFilter] = useState<"all" | MathTier>(initialTierFilter);
  const [spineFocus, setSpineFocus] = useState<boolean>(searchParams.get("spine") === "1");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>("place-value");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [atlasFrame, setAtlasFrame] = useState<AtlasFrame>(ATLAS_HOME);
  const [atlasImmediate, setAtlasImmediate] = useState(false);
  const [isolatedTier, setIsolatedTier] = useState<number | null>(
    initialTierFilter === "all" ? null : initialTierFilter,
  );
  const [hudHidden, setHudHidden] = useState(true);
  const [skyFilter, setSkyFilter] = useState<SkyFilter>("all");
  const [peekFullSyllabus, setPeekFullSyllabus] = useState(false);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [allUnitsCollapsed, setAllUnitsCollapsed] = useState(false);
  const [collapseCommand, setCollapseCommand] = useState<{
    mode: "expand-active" | "collapse-all";
    nonce: number;
  } | null>(null);

  const userPicked = useRef(false);
  const viewMenuRef = useRef<HTMLDivElement | null>(null);
  const viewPopoverRef = useRef<HTMLDivElement | null>(null);
  const mobileDrawerRef = useRef<HTMLElement | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(max-width: 1023px)");
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useDialogFocus({
    open: viewMenuOpen,
    containerRef: viewPopoverRef,
    onClose: () => setViewMenuOpen(false),
    lockScroll: false,
    trapFocus: true,
    restoreFocus: true,
  });

  useDialogFocus({
    open: inspectorOpen && isMobileViewport,
    containerRef: mobileDrawerRef,
    onClose: () => setInspectorOpen(false),
    lockScroll: true,
    trapFocus: true,
    restoreFocus: true,
  });

  const now = ready ? Date.now() : 0;

  const sentinelNodeIds = useMemo(() => getSentinelNodeSet(), []);
  const sentinelProgressByTier = useMemo(
    () => new Map(getAllTierSentinelProgress(state).map((item) => [item.tier, item])),
    [state],
  );

  const statusMap = useMemo(() => {
    const map = new Map<string, MasteryStatus>();
    for (const n of KNOWLEDGE_GRAPH) {
      map.set(n.id, getNodeStatus(n.id, state.mastery));
    }
    return map;
  }, [state.mastery]);

  const masterySpine = useMemo(() => computeMasterySpine(state), [state]);
  const activeGraphNodes = spineFocus ? SPINE_NODES : KNOWLEDGE_GRAPH;
  const activeTiers: readonly MathTier[] = spineFocus ? SPINE_TIERS : ALL_TIERS;

  const fog = useMemo(() => computeFogSummary(state.mastery), [state.mastery]);
  const sealedTiers = useMemo(
    () =>
      peekFullSyllabus
        ? []
        : activeTiers
            .map((tier) => getTierUnlockSummary(tier, state.mastery))
            .filter((summary) => summary.isTierSealed),
    [activeTiers, peekFullSyllabus, state.mastery],
  );
  const atlasNodes = useMemo(
    () =>
      peekFullSyllabus
        ? activeGraphNodes
        : activeGraphNodes.filter((node) => fog.byNode[node.id] !== "sealed"),
    [activeGraphNodes, fog.byNode, peekFullSyllabus],
  );

  const dueNodes = useMemo(() => getDueReviewNodes(state, now), [state, now]);
  const dueSet = useMemo(() => new Set(dueNodes.map((item) => item.node.id)), [dueNodes]);
  const vaultNext = useMemo(() => pickVaultNext(state, now), [state, now]);
  const vaultNextId = vaultNext.kind === "node" ? vaultNext.nodeId : null;

  const frontier = useMemo(() => getFrontierNodes(state.mastery), [state.mastery]);
  const calculusIds = useMemo(() => {
    const ids = new Set<string>();
    for (const node of KNOWLEDGE_GRAPH) {
      if (node.tier !== 9) continue;
      ids.add(node.id);
      for (const ancestor of getAncestors(node.id)) ids.add(ancestor.nodeId);
    }
    return ids;
  }, []);

  const matchesFilter = (node: KnowledgeNode): boolean => {
    if (spineFocus && !isSpineTier(node.tier)) return false;
    if (!peekFullSyllabus && fog.byNode[node.id] === "sealed") return false;
    if (tierFilter !== "all" && node.tier !== tierFilter) return false;
    if (!vaultQueryMatches(query, node, DOMAIN_LABELS[node.domain])) return false;
    const st = statusMap.get(node.id) ?? "locked";
    if (filter === "all") return true;
    if (filter === "ready") return st === "available" || st === "learning";
    if (filter === "mastered") return st === "mastered";
    if (filter === "due") return dueSet.has(node.id);
    if (filter === "has-lab") return hasConceptLab(node.id);
    if (filter === "has-transfer") return hasTransferCatalogForNode(node.id);
    if (filter === "has-multistep") return hasMultistepCatalogForNode(node.id);
    if (filter === "has-bridge") return hasCalculusBridgeForNode(node.id);
    return true;
  };

  const nextNode =
    vaultNext.kind === "node" && vaultNext.nodeId ? (getNode(vaultNext.nodeId) ?? null) : null;
  const nextHidden = Boolean(nextNode && !matchesFilter(nextNode));
  const frontierTargetId = vaultNextId ?? frontier[0]?.id ?? KNOWLEDGE_GRAPH[0]!.id;

  useEffect(() => {
    if (!inspectorOpen || isMobileViewport) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInspectorOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inspectorOpen, isMobileViewport]);

  useEffect(() => {
    if (!viewMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!viewMenuRef.current?.contains(event.target as Node)) {
        setViewMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [viewMenuOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "h" && event.key !== "H") return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable)
        return;
      if (view !== "universe") return;
      event.preventDefault();
      setHudHidden((current) => !current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view]);

  useEffect(() => {
    if (!ready || userPicked.current || !vaultNextId) return;
    setSelectedId(vaultNextId);
  }, [ready, vaultNextId]);

  const selected = getNode(selectedId) ?? KNOWLEDGE_GRAPH[0]!;
  const selectedStatus = statusMap.get(selected.id) ?? "locked";
  const selectedRec = state.mastery[selected.id];
  const prereqs = getPrerequisites(selected.id);
  const dependents = getDependents(selected.id);
  const missingPrereqs = prereqs.filter((p) => statusMap.get(p.id) !== "mastered");
  const firstMissingPrereq = missingPrereqs[0];

  const masteredCount = KNOWLEDGE_GRAPH.filter(
    (n) => statusMap.get(n.id) === "mastered",
  ).length;
  const activeMasteredCount = activeGraphNodes.filter(
    (n) => statusMap.get(n.id) === "mastered",
  ).length;
  const readyCount = KNOWLEDGE_GRAPH.filter((n) => {
    const st = statusMap.get(n.id);
    return st === "available" || st === "learning";
  }).length;

  const selectNode = (id: string, openInspector = true) => {
    userPicked.current = true;
    setSelectedId(id);
    if (openInspector) setInspectorOpen(true);
  };

  const setViewMode = (next: "universe" | "tree") => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "tree") {
      params.delete("view");
    } else {
      params.set("view", "universe");
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const revealNext = () => {
    if (!nextNode) return;
    userPicked.current = true;
    setQuery("");
    setTierFilter("all");
    setFilter("all");
    setIsolatedTier(null);
    if (!isSpineTier(nextNode.tier)) setSpineFocus(false);
    setSelectedId(nextNode.id);
    setInspectorOpen(true);
  };

  const selectedFreshness = freshnessLabel(selectedRec, now);
  const selectedRetention =
    selectedStatus === "mastered" ? Math.round(retrievability(selectedRec, now) * 100) : null;
  const selectedTransitiveFire = useMemo(
    () => getTransitiveEncompassing(selected.id),
    [selected.id],
  );
  const selectedSentinelCluster = getSentinelForNode(selected.id);
  const selectedTierSentinel = sentinelProgressByTier.get(selected.tier) ?? null;
  const selectedLabProgress = ready ? getNodeLabMissionProgress(selected.id, state) : null;
  const selectedTransfer = ready ? getTransferCatalogForNode(selected.id) : null;
  const selectedTransferCompletion =
    ready && selectedTransfer ? getTransferCompletion(state, selected.id) : null;
  const selectedMultisteps = ready ? getMultistepsForNode(selected.id) : [];
  const selectedBridges =
    ready && selected.tier >= 7 ? getCalculusBridgesForNode(selected.id) : [];
  const selectedLabHref = selectedLabProgress
    ? `/labs?lab=${encodeURIComponent(selected.id)}${peekFullSyllabus ? "&peek=1" : ""}`
    : null;

  const activeSlips = activeMistakeSlips(state);
  const profile = computeOperativeProfile(state, now || Date.now());
  const repairMission = activeSlips[0] ? getNode(activeSlips[0].nodeId) : null;
  const readyMission = frontier[0];
  const slipIds = new Set(activeSlips.map((slip) => slip.nodeId));
  const repairIds = new Set<string>([...dueSet, ...slipIds]);
  const frontierIds = new Set(frontier.map((node) => node.id));
  const skyIds =
    skyFilter === "frontier"
      ? frontierIds
      : skyFilter === "calculus"
        ? calculusIds
        : skyFilter === "repair"
          ? repairIds
          : null;
  const sectorIds = isolatedTier == null ? null : sectorSpotlight(isolatedTier);
  const brightIds = (() => {
    if (sectorIds && skyIds) {
      const both = new Set<string>();
      for (const id of sectorIds) if (skyIds.has(id)) both.add(id);
      return both;
    }
    return sectorIds ?? skyIds;
  })();
  const trailKind = skyFilter !== "all" ? skyFilter : isolatedTier == null ? null : "sector";
  const zoomPct = Math.round((ATLAS_HOME.w / atlasFrame.w) * 100);
  const isolateTier = (tier: number) => {
    setAtlasImmediate(false);
    setIsolatedTier(tier);
    setAtlasFrame(frameAroundTier(tier, KNOWLEDGE_GRAPH));
  };
  const resetAtlas = () => {
    setAtlasImmediate(false);
    setIsolatedTier(null);
    setHoveredId(null);
    setAtlasFrame(ATLAS_HOME);
  };
  const toggleSpineFocus = () => {
    setSpineFocus((prev) => {
      const next = !prev;
      if (next && tierFilter === 10) {
        setTierFilter("all");
        setIsolatedTier(null);
      }
      return next;
    });
  };
  const handleTierFilterChange = (next: "all" | MathTier) => {
    if (next === "all") {
      setTierFilter("all");
      resetAtlas();
    } else {
      setTierFilter(next);
      isolateTier(next);
    }
  };
  const handleToggleExpandCollapse = useCallback(() => {
    setCollapseCommand((prev) => ({
      mode: allUnitsCollapsed ? "expand-active" : "collapse-all",
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, [allUnitsCollapsed]);

  const corridorId = hoveredId ?? (inspectorOpen ? selectedId : null);
  const corridor = useMemo(
    () => (corridorId ? corridorDistances(corridorId) : null),
    [corridorId],
  );

  useEffect(() => {
    if (view !== "universe") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable)
        return;
      if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        setAtlasImmediate(false);
        setAtlasFrame((current) => scaleAtlasFrame(current, 1.18));
      } else if (event.key === "-" || event.key === "_") {
        event.preventDefault();
        setAtlasImmediate(false);
        setAtlasFrame((current) => scaleAtlasFrame(current, 1 / 1.18));
      } else if (event.key === "0") {
        event.preventDefault();
        resetAtlas();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view]);

  if (!ready) {
    return (
      <div className="min-h-[85vh] min-w-0" aria-busy="true">
        <h1 className="sr-only">Course Map</h1>
      </div>
    );
  }

  const drawerNode = (
    <MapInspectorDrawer
      selected={selected}
      selectedStatus={selectedStatus}
      selectedRec={selectedRec}
      statusMap={statusMap}
      dueSet={dueSet}
      slipIds={slipIds}
      prereqs={prereqs}
      dependents={dependents}
      firstMissingPrereq={firstMissingPrereq}
      unitName={unitShortName}
      selectedFreshness={selectedFreshness}
      selectedRetention={selectedRetention}
      selectedTransitiveFireCount={selectedTransitiveFire.length}
      selectedSentinelCluster={selectedSentinelCluster}
      selectedTierSentinel={selectedTierSentinel}
      selectedLabProgress={selectedLabProgress}
      selectedLabHref={selectedLabHref}
      selectedTransfer={selectedTransfer}
      selectedTransferCompletion={selectedTransferCompletion}
      selectedMultisteps={selectedMultisteps}
      selectedBridges={selectedBridges}
      state={state}
      ready={ready}
      onSelectNode={selectNode}
      onClose={() => setInspectorOpen(false)}
    />
  );

  return (
    <div className="map-flat flex min-h-0 min-w-0 flex-1 flex-col pb-24 md:h-[calc(100dvh-var(--nav-h))] md:max-h-[calc(100dvh-var(--nav-h))] md:flex-none md:min-h-0 md:overflow-hidden md:pb-0">
      <h1 className="sr-only">Course Map</h1>

      <MapToolbar
        view={view}
        query={query}
        onQueryChange={setQuery}
        filter={filter}
        onFilterChange={setFilter}
        tierFilter={tierFilter}
        onTierFilterChange={handleTierFilterChange}
        spineFocus={spineFocus}
        onToggleSpineFocus={toggleSpineFocus}
        peekFullSyllabus={peekFullSyllabus}
        onTogglePeekFullSyllabus={() => setPeekFullSyllabus((value) => !value)}
        onViewModeChange={setViewMode}
        activeTiers={activeTiers}
        masterySpine={masterySpine}
        unitShortName={unitShortName}
        readyCount={readyCount}
        masteredCount={masteredCount}
        dueCount={dueSet.size}
        activeMasteredCount={activeMasteredCount}
        activeTotalCount={activeGraphNodes.length}
        frontierTargetId={frontierTargetId}
        allUnitsCollapsed={allUnitsCollapsed}
        onToggleExpandCollapse={handleToggleExpandCollapse}
        viewMenuOpen={viewMenuOpen}
        onToggleViewMenu={() => setViewMenuOpen((open) => !open)}
        viewMenuRef={viewMenuRef}
        viewPopoverRef={viewPopoverRef}
        mobileFiltersOpen={mobileFiltersOpen}
        onToggleMobileFilters={() => setMobileFiltersOpen((open) => !open)}
        nextHidden={nextHidden}
        onRevealNext={revealNext}
      />

      {view === "universe" ? (
        <div className="relative isolate flex min-h-0 w-full min-w-0 flex-1 flex-col">
          <UniverseAtlas
            nodes={atlasNodes}
            statusMap={statusMap}
            dueSet={dueSet}
            selectedId={selectedId}
            onSelect={(id) => selectNode(id, true)}
            onHover={setHoveredId}
            corridor={corridor}
            visibilityById={fog.byNode}
            hintFor={(id) => getUnlockHint(id, state.mastery)}
            sealedMarkers={sealedTiers.map((summary) => ({
              tier: summary.tier,
              label: sealedTierLabel(summary.tier, summary.total),
            }))}
            frame={atlasFrame}
            immediate={atlasImmediate}
            onFrameChange={(next, nextImmediate) => {
              setAtlasImmediate(nextImmediate);
              setAtlasFrame(next);
            }}
            isolatedTier={isolatedTier}
            onIsolate={isolateTier}
            brightIds={brightIds}
            trailKind={trailKind}
            isDimmed={(id) => {
              const node = getNode(id);
              if (!node) return false;
              if (query.trim() && !vaultQueryMatches(query, node, DOMAIN_LABELS[node.domain]))
                return true;
              if (tierFilter !== "all" && node.tier !== tierFilter) return true;
              if (filter === "all") return false;
              const st = statusMap.get(node.id) ?? "locked";
              if (filter === "ready") return st !== "available" && st !== "learning";
              if (filter === "mastered") return st !== "mastered";
              if (filter === "due") return !dueSet.has(node.id);
              if (filter === "has-lab") return !hasConceptLab(node.id);
              if (filter === "has-transfer") return !hasTransferCatalogForNode(node.id);
              if (filter === "has-multistep") return !hasMultistepCatalogForNode(node.id);
              if (filter === "has-bridge") return !hasCalculusBridgeForNode(node.id);
              return false;
            }}
          >
            {hudHidden ? (
              <button
                type="button"
                aria-label="Show course summary"
                onClick={() => setHudHidden(false)}
                className="tabular relative z-[var(--z-canvas-hud)] mx-3 mt-3 inline-flex min-h-11 items-center self-start rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] lg:absolute lg:left-4 lg:top-4 lg:mx-0 lg:mt-0 lg:min-h-10"
              >
                <span className="lg:hidden">Course Overview</span>
                <span className="hidden lg:inline">
                  {profile.masteredCount}/{KNOWLEDGE_GRAPH.length} Mastered · {frontier.length}{" "}
                  Ready · {dueSet.size} Due
                </span>
              </button>
            ) : (
              <aside className="atlas-hud relative z-[var(--z-canvas-hud)] mx-3 mt-3 max-w-full rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_94%,transparent)] p-3.5 lg:absolute lg:left-4 lg:top-4 lg:mx-0 lg:mt-0 lg:max-h-[calc(100%-7.5rem)] lg:w-[260px] lg:overflow-y-auto">
                <p className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                  <span>Course Overview</span>
                  <button
                    type="button"
                    onClick={() => setHudHidden(true)}
                    className="inline-flex min-h-9 items-center rounded-[var(--radius)] border border-[var(--hairline)] px-2.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink)]"
                  >
                    Hide
                  </button>
                </p>
                <p className="mt-1 font-mono text-xs tabular-nums text-[var(--ink)]">
                  {profile.masteredCount} / {KNOWLEDGE_GRAPH.length} topics mastered
                </p>
                <ul className="mt-3 divide-y divide-[var(--hairline)]">
                  <li className="flex items-center justify-between gap-2 py-1.5 text-xs">
                    <span className="min-w-0 truncate text-[var(--ink)]">
                      {repairMission
                        ? `Practice: ${repairMission.shortTitle}`
                        : "Recent mistakes: Clear"}
                    </span>
                  </li>
                  <li className="flex items-center justify-between gap-2 py-1.5 text-xs">
                    <span className="text-[var(--ink)]">Reviews due: {dueSet.size}</span>
                  </li>
                  <li className="flex items-center justify-between gap-2 py-1.5 text-xs">
                    <span className="min-w-0 truncate text-[var(--ink)]">
                      {readyMission ? `Up next: ${readyMission.shortTitle}` : "All topics mastered"}
                    </span>
                  </li>
                </ul>
                <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                  Units
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {ALL_TIERS.map((tier) => {
                    const pressed = isolatedTier === tier;
                    return (
                      <button
                        key={tier}
                        type="button"
                        aria-label={`Unit ${tier}`}
                        aria-pressed={pressed}
                        onClick={() => isolateTier(tier)}
                        className={
                          pressed
                            ? "inline-flex h-8 min-w-8 items-center justify-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-1.5 font-mono text-[11px] font-medium text-[var(--accent-text)]"
                            : "inline-flex h-8 min-w-8 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-1.5 font-mono text-[11px] text-[var(--ink)] hover:border-[var(--accent)]"
                        }
                      >
                        {tier}
                      </button>
                    );
                  })}
                </div>
              </aside>
            )}
            <div className="relative z-[var(--z-canvas-hud)] mx-3 mb-2 mt-2 flex items-center gap-1.5 self-start rounded-[var(--radius)] border border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_94%,transparent)] px-2 py-1 lg:absolute lg:bottom-4 lg:left-4 lg:mx-0 lg:mb-0 lg:mt-0">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => {
                  setAtlasImmediate(false);
                  setAtlasFrame((c) => scaleAtlasFrame(c, 1 / 1.18));
                }}
                className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] border border-[var(--hairline)] bg-[var(--surface)] font-mono text-sm text-[var(--ink)] hover:border-[var(--accent)] lg:h-9 lg:w-9"
              >
                −
              </button>
              <span className="tabular whitespace-nowrap px-1 font-mono text-[10px] text-[var(--muted)]">
                Zoom {zoomPct}%
              </span>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => {
                  setAtlasImmediate(false);
                  setAtlasFrame((c) => scaleAtlasFrame(c, 1.18));
                }}
                className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] border border-[var(--hairline)] bg-[var(--surface)] font-mono text-sm text-[var(--ink)] hover:border-[var(--accent)] lg:h-9 lg:w-9"
              >
                +
              </button>
              <button
                type="button"
                onClick={resetAtlas}
                className="inline-flex min-h-11 items-center rounded-[6px] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink)] hover:border-[var(--accent)] lg:min-h-9"
              >
                Reset View
              </button>
            </div>
            <div
              className={[
                "relative z-[var(--z-canvas-hud)] mx-3 mb-3 mt-1 flex max-w-full flex-wrap gap-1.5 lg:absolute lg:bottom-4 lg:mx-0 lg:mb-0 lg:mt-0 lg:w-max lg:max-w-[calc(100%-2rem)]",
                inspectorOpen
                  ? "lg:right-[376px] lg:left-auto lg:translate-x-0"
                  : "lg:left-1/2 lg:-translate-x-1/2",
              ].join(" ")}
            >
              {(
                [
                  ["all", "All", "All topics"],
                  ["frontier", "Ready Only", "Ready topics only"],
                  ["calculus", "Path to Calculus", "Path to Calculus"],
                  ["repair", "Due for Review", "Due for review"],
                ] as const
              ).map(([key, label, name]) => (
                <button
                  key={key}
                  type="button"
                  aria-label={name}
                  aria-pressed={skyFilter === key}
                  onClick={() => setSkyFilter(key)}
                  className={
                    skyFilter === key
                      ? "inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--accent-text)] lg:min-h-9 lg:px-2.5"
                      : "inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 text-xs text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)] lg:min-h-9 lg:px-2.5"
                  }
                >
                  {label}
                </button>
              ))}
            </div>
            {inspectorOpen ? (
              <aside
                aria-label="Selected topic details"
                className="z-[var(--z-canvas-hud)] hidden min-h-0 w-[360px] max-w-[calc(100%-2rem)] flex-col overflow-y-auto border-l border-[var(--hairline)] bg-[var(--surface)] p-5 lg:absolute lg:inset-y-0 lg:right-0 lg:flex"
              >
                {drawerNode}
              </aside>
            ) : null}
          </UniverseAtlas>
        </div>
      ) : (
        <div className="relative isolate flex min-h-0 min-w-0 flex-1 flex-col lg:min-h-0 lg:flex-row lg:overflow-hidden">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <SkillTreeCanvas
              nodes={activeGraphNodes}
              statusMap={statusMap}
              dueSet={dueSet}
              slipSet={slipIds}
              selectedId={selectedId}
              hoveredId={hoveredId}
              query={query}
              filter={filter}
              tierFilter={tierFilter}
              pathOn={pathOn}
              onTogglePath={() => setPathOn((current) => !current)}
              onSelect={(id) => selectNode(id, true)}
              onHover={setHoveredId}
              domainLabel={(node) => DOMAIN_LABELS[node.domain]}
              fogActive={!peekFullSyllabus}
              visibilityById={fog.byNode}
              unlockHint={(id) => getUnlockHint(id, state.mastery)}
              sealedGates={sealedTiers.map((summary) => ({
                tier: summary.tier,
                label: sealedTierLabel(summary.tier, summary.total),
                shortLabel: sealedTierShortLabel(summary.tier),
                count: summary.total,
              }))}
              activeId={corridorId}
              masteryMap={state.mastery}
              sentinelProgressByTier={sentinelProgressByTier}
              sentinelNodeIds={sentinelNodeIds}
              drawerOpen={inspectorOpen}
              nextReadyId={frontierTargetId}
              collapseCommand={collapseCommand}
              onAllCollapsedChange={setAllUnitsCollapsed}
            />
          </div>
          {inspectorOpen ? (
            <aside
              aria-label="Selected topic details"
              className="z-[var(--z-canvas-hud)] hidden min-h-0 w-[360px] shrink-0 flex-col overflow-y-auto border-l border-[var(--hairline)] bg-[var(--surface)] p-5 sm:p-6 lg:flex"
            >
              {drawerNode}
            </aside>
          ) : null}
        </div>
      )}

      {/* Mobile / Tablet Slide-Up Topic Drawer */}
      {inspectorOpen ? (
        <div className="lg:hidden">
          <div
            aria-hidden
            onClick={() => setInspectorOpen(false)}
            className="fixed inset-0 z-[var(--z-backdrop)] bg-[color-mix(in_srgb,var(--bg)_72%,transparent)]"
          />
          <aside
            ref={mobileDrawerRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Details for ${selected.title}`}
            tabIndex={-1}
            className="overscroll-contain fixed inset-x-0 bottom-0 z-[var(--z-sheet)] max-h-[84vh] overflow-x-hidden overflow-y-auto rounded-t-2xl border-x border-t-2 border-x-[var(--hairline)] border-t-[var(--accent)] bg-[var(--surface)] px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 shadow-[var(--sheet-hero-shadow)] outline-none"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--hairline)]" aria-hidden />
            {drawerNode}
          </aside>
        </div>
      ) : null}
    </div>
  );
}
