"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  Lock,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useDialogFocus } from "@/lib/a11y/useDialogFocus";
import { MathText } from "@/features/stem/desk/StemMath";
import { FormulaClauses } from "./FormulaClauses";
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
  getMissingMultistepPrereqs,
  getMultistepCompletion,
  getMultistepsForNode,
  hasMultistepCatalogForNode,
  isMultistepUnlocked,
} from "./multistepRegistry";
import {
  getBridgeCompletion,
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

type CoreStatusFilter = "all" | "ready" | "mastered" | "due";
type DepthFilter = "has-lab" | "has-transfer" | "has-multistep" | "has-bridge";
type FilterMode = CoreStatusFilter | DepthFilter;
type SkyFilter = "all" | "frontier" | "calculus" | "repair";

const DEPTH_FILTER_OPTIONS: ReadonlyArray<{ id: DepthFilter; label: string }> = [
  { id: "has-lab", label: "Visuals" },
  { id: "has-transfer", label: "Extra Challenges" },
  { id: "has-multistep", label: "Multi-Step" },
  { id: "has-bridge", label: "Calculus Previews" },
];

const DEPTH_FILTER_LABELS: Record<DepthFilter, string> = {
  "has-lab": "Visuals",
  "has-transfer": "Extra Challenges",
  "has-multistep": "Multi-Step",
  "has-bridge": "Calculus Previews",
};

function isDepthFilter(mode: FilterMode): mode is DepthFilter {
  return (
    mode === "has-lab" ||
    mode === "has-transfer" ||
    mode === "has-multistep" ||
    mode === "has-bridge"
  );
}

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
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) return;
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
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) return;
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

  /** Unified, calm Topic Drawer with primary CTA immediately above the fold under title & formula. */
  const renderTopicDrawer = () => {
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
      <div key={selected.id} className="malex-sheet-swap flex flex-col gap-4" data-testid="map-topic-drawer">
        {/* Top Meta + Status + Close */}
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-medium text-[var(--muted)]">
            Unit {selected.tier} · {unitShortName(selected.tier)}
          </span>
          <div className="flex shrink-0 items-center gap-2">
            <span className={`rounded-full border bg-[var(--bg)] px-2.5 py-0.5 text-[11px] font-medium ${pillTone}`}>
              {statusLabel}
            </span>
            <button
              type="button"
              onClick={() => setInspectorOpen(false)}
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
              <FormulaClauses formula={selected.formula} display className="flex min-w-0 flex-wrap items-baseline justify-center gap-x-5 gap-y-2 text-base text-[var(--ink)]" />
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
              Finish <span className="font-medium text-[var(--ink)]">{firstMissingPrereq.shortTitle}</span> first to unlock this lesson.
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
                    data-testid={idx === 0 ? "map-folio-multistep-link" : `map-folio-multistep-link-${idx}`}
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
                    onClick={() => selectNode(p.id, true)}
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
            <p className="text-xs font-medium text-[var(--muted)]">
              Unlocks ({dependents.length})
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {dependents.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => selectNode(d.id, true)}
                  className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] sm:min-h-9"
                >
                  {d.shortTitle}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {/* Smart Review Reach + Unit Check */}
        {selectedTransitiveFire.length > 0 || (selectedSentinelCluster && selectedTierSentinel) ? (
          <div className="space-y-2.5 border-t border-[var(--hairline)] pt-3.5">
            {selectedTransitiveFire.length > 0 ? (
              <p className="text-xs leading-relaxed text-[var(--muted)]">
                Also refreshes {selectedTransitiveFire.length} earlier{" "}
                {selectedTransitiveFire.length === 1 ? "skill" : "skills"} automatically.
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
              <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" aria-hidden />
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
  };

  if (!ready) {
    return (
      <div className="min-h-[85vh] min-w-0" aria-busy="true">
        <h1 className="sr-only">Course Map</h1>
      </div>
    );
  }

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
            onClick={() => setViewMode("tree")}
            className={
              view === "tree"
                ? "inline-flex min-h-9 items-center justify-center rounded-[6px] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] shadow-2xs"
                : "inline-flex min-h-9 items-center justify-center rounded-[6px] px-2.5 text-xs text-[var(--muted)] hover:text-[var(--ink)]"
            }
          >
            Course Path
          </button>
          <button
            type="button"
            aria-pressed={view === "universe"}
            onClick={() => setViewMode("universe")}
            className={
              view === "universe"
                ? "inline-flex min-h-9 items-center justify-center rounded-[6px] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] shadow-2xs"
                : "inline-flex min-h-9 items-center justify-center rounded-[6px] px-2.5 text-xs text-[var(--muted)] hover:text-[var(--ink)]"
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
          onClick={toggleSpineFocus}
          className="flex min-h-10 w-full items-center justify-between gap-2 rounded-[var(--radius)] px-2 text-left text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-2)]"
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
          onClick={() => setPeekFullSyllabus((value) => !value)}
          className="flex min-h-10 w-full items-center justify-between gap-2 rounded-[var(--radius)] px-2 text-left text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-2)]"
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
              onClick={() => setFilter("all")}
              className="text-[11px] font-medium text-[var(--accent-text)] hover:underline"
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
                onClick={() => setFilter(active ? "all" : opt.id)}
                className={
                  active
                    ? "inline-flex min-h-9 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 text-xs font-medium text-[var(--accent-text)]"
                    : "inline-flex min-h-9 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] hover:border-[var(--accent)]"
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
    <div className="map-flat flex min-h-0 min-w-0 flex-1 flex-col pb-24 md:h-[calc(100dvh-var(--nav-h))] md:max-h-[calc(100dvh-var(--nav-h))] md:flex-none md:min-h-0 md:overflow-hidden md:pb-0">
      <h1 className="sr-only">Course Map</h1>

      {/* Calm, Breathable Toolbar */}
      <div className="flex w-full min-w-0 flex-col gap-2 border-b border-[var(--hairline)] bg-[var(--surface)] px-3 py-2 md:flex-row md:items-center md:justify-between md:px-4">
        {/* Primary Row: Search · Unit · Status · View popover */}
        <div className="flex min-w-0 items-center gap-2 md:flex-1">
          <div className="min-w-0 flex-1 md:max-w-[230px]">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Find a topic"
              placeholder={`Search ${KNOWLEDGE_GRAPH.length} topics...`}
              autoComplete="off"
              className="min-h-11 w-full min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 text-xs text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] md:min-h-9"
            />
          </div>

          {/* Mobile View/Filters Button */}
          <button
            type="button"
            data-testid="map-mobile-filters-toggle"
            aria-expanded={mobileFiltersOpen}
            aria-controls="map-filter-controls"
            onClick={() => setMobileFiltersOpen((open) => !open)}
            className={
              mobileFiltersOpen || mobileActiveFilterCount > 0
                ? "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-3 text-xs font-medium text-[var(--accent-text)] md:hidden"
                : "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] md:hidden"
            }
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>View{mobileActiveFilterCount > 0 ? ` (${mobileActiveFilterCount})` : ""}</span>
          </button>

          {/* Desktop Inline Controls: Unit · Status · View popover */}
          <div className="hidden items-center gap-2 md:flex">
            <select
              aria-label="Unit filter"
              value={String(tierFilter)}
              onChange={(event) => {
                const raw = event.target.value;
                if (raw === "all") {
                  setTierFilter("all");
                  resetAtlas();
                } else {
                  const tier = Number(raw) as MathTier;
                  setTierFilter(tier);
                  isolateTier(tier);
                }
              }}
              className="h-9 max-w-[195px] shrink-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)]"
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
              onChange={(event) => setFilter(event.target.value as CoreStatusFilter)}
              className="h-9 max-w-[140px] shrink-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)]"
            >
              <option value="all">All ({KNOWLEDGE_GRAPH.length})</option>
              <option value="ready">Ready ({readyCount})</option>
              <option value="mastered">Mastered ({masteredCount})</option>
              <option value="due">Due ({dueSet.size})</option>
            </select>

            {/* Calm View Popover */}
            <div ref={viewMenuRef} className="relative">
              <button
                type="button"
                data-testid="map-view-options-toggle"
                aria-expanded={viewMenuOpen}
                aria-haspopup="dialog"
                onClick={() => setViewMenuOpen((open) => !open)}
                className={
                  viewMenuOpen || secondaryOptionCount > 0
                    ? "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-3 text-xs font-medium text-[var(--accent-text)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)]"
                    : "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-color)]"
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
        </div>

        {/* Mobile Row 2: Quick mastery summary + Continue CTA */}
        <div className="flex items-center justify-between gap-2 md:hidden">
          <span className="tabular font-mono text-[11px] text-[var(--muted)]">
            {activeMasteredCount}/{activeGraphNodes.length} Mastered · {readyCount} Ready
          </span>
          <Link
            href={`/session/${frontierTargetId}`}
            className="inline-flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-[var(--radius)] bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-color)]"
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
                  if (raw === "all") {
                    setTierFilter("all");
                    resetAtlas();
                  } else {
                    const tier = Number(raw) as MathTier;
                    setTierFilter(tier);
                    isolateTier(tier);
                  }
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
                onChange={(event) => setFilter(event.target.value as CoreStatusFilter)}
                className="min-h-11 w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--focus-color)] focus-visible:shadow-[var(--focus-ring)]"
              >
                <option value="all">All ({KNOWLEDGE_GRAPH.length})</option>
                <option value="ready">Ready ({readyCount})</option>
                <option value="mastered">Mastered ({masteredCount})</option>
                <option value="due">Due ({dueSet.size})</option>
              </select>
            </div>
            {renderViewOptionsContent()}
          </div>
        ) : null}

        {/* Desktop Right Controls: quiet count + Continue */}
        <div className="hidden shrink-0 items-center gap-3 md:flex">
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
              {activeMasteredCount}/{activeGraphNodes.length} Mastered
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
            className="atelier-press inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-[var(--radius)] bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-color)]"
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
            onClick={() => setFilter("all")}
            className="font-medium text-[var(--accent-text)] hover:underline"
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
            onClick={revealNext}
            className="inline-flex min-h-10 sm:min-h-8 items-center rounded-[var(--radius)] bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          >
            Show next
          </button>
        </div>
      ) : null}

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
              if (query.trim() && !vaultQueryMatches(query, node, DOMAIN_LABELS[node.domain])) return true;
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
                  {profile.masteredCount}/{KNOWLEDGE_GRAPH.length} Mastered · {frontier.length} Ready · {dueSet.size} Due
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
                      {repairMission ? `Practice: ${repairMission.shortTitle}` : "Recent mistakes: Clear"}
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
                <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Units</p>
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
                {renderTopicDrawer()}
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
            />
          </div>
          {inspectorOpen ? (
            <aside
              aria-label="Selected topic details"
              className="z-[var(--z-canvas-hud)] hidden min-h-0 w-[360px] shrink-0 flex-col overflow-y-auto border-l border-[var(--hairline)] bg-[var(--surface)] p-5 sm:p-6 lg:flex"
            >
              {renderTopicDrawer()}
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
            {renderTopicDrawer()}
          </aside>
        </div>
      ) : null}
    </div>
  );
}
