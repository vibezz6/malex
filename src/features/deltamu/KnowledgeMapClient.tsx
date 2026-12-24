"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Award,
  CheckCircle2,
  Clock,
  Lock,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import {
  DOMAIN_LABELS,
  getAncestors,
  getDependents,
  getFrontierNodes,
  getNode,
  getNodeStatus,
  getNodesByTier,
  getPrerequisites,
  KNOWLEDGE_GRAPH,
  TIER_LABELS,
} from "./graph";
import { hasConceptLab } from "./conceptLabMath";
import { getTransitiveEncompassing } from "./curriculumEnrichment";
import { getNodeLabMissionProgress } from "./labMissionRegistry";
import { retrievability } from "./mastery";
import {
  computeMasterySpine,
  isSpineTier,
  SPINE_NODES,
  SPINE_TIERS,
} from "./masterySpine";
import {
  getActiveFireHubMap,
  getAllTierSentinelProgress,
  getSentinelForNode,
  getSentinelNodeSet,
  SENTINEL_CREST_XP,
} from "./sentinels";
import { getDueReviewNodes } from "./taskFeed";
import {
  getMissingMultistepPrereqs,
  getMultistepCompletion,
  getMultistepsForNode,
  hasMultistepCatalogForNode,
  isMultistepUnlocked,
  listMultistepCatalog,
} from "./multistepRegistry";
import {
  getBridgeCompletion,
  getCalculusBridgesForNode,
  getTransferCatalogForNode,
  getTransferCompletion,
  hasCalculusBridgeForNode,
  hasTransferCatalogForNode,
  listCalculusBridgeCatalog,
  listTransferCatalog,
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

type FilterMode = "all" | "ready" | "mastered" | "due" | "has-lab" | "has-transfer" | "has-multistep" | "has-bridge";
type SkyFilter = "all" | "frontier" | "calculus" | "repair";

const REGION_ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;

const COMPACT_TIER_NAME: Partial<Record<MathTier, string>> = {
  8: "Trig & Precalc",
};

function sealedTierLabel(tier: MathTier, count: number): string {
  const roman = REGION_ROMAN[tier - 1] ?? String(tier);
  const rawName = TIER_LABELS[tier].title.split("·")[1]?.trim() ?? `Unit ${tier}`;
  const name = COMPACT_TIER_NAME[tier] ?? rawName;
  return `Unit ${roman} · ${name} — ${count} upcoming topics`;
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

function buildNodeGuidance({
  status,
  missingPrereqs,
  firstMissingTitle,
  prereqCount,
  dependentCount,
  retentionPct,
  isDue,
  masteryScore,
  reps,
}: {
  status: MasteryStatus;
  missingPrereqs: number;
  firstMissingTitle: string | null;
  prereqCount: number;
  dependentCount: number;
  retentionPct: number | null;
  isDue: boolean;
  masteryScore: number;
  reps: number;
}): string {
  if (status === "locked") {
    const startHint = firstMissingTitle ? ` (start with ${firstMissingTitle})` : "";
    return `Locked by ${missingPrereqs} unmastered prerequisite${missingPrereqs === 1 ? "" : "s"}${startHint}.`;
  }
  if (status === "mastered") {
    if (isDue) {
      const refreshTail =
        prereqCount > 0 ? ` and refreshes ${prereqCount} foundation${prereqCount === 1 ? "" : "s"}` : "";
      return `Retrievability is at ${retentionPct ?? 0}% — a quick review restores mastery${refreshTail}.`;
    }
    const downstream =
      dependentCount > 0
        ? `Supports ${dependentCount} downstream topic${dependentCount === 1 ? "" : "s"}.`
        : "Capstone topic on this branch.";
    return `Mastered at ${retentionPct ?? 100}% retrievability. ${downstream}`;
  }
  if (status === "learning") {
    const unlockTail =
      dependentCount > 0
        ? `Complete it to unlock ${dependentCount} downstream topic${dependentCount === 1 ? "" : "s"}.`
        : "Complete it to finish this branch.";
    return `${masteryScore}% mastery across ${reps} rep${reps === 1 ? "" : "s"}. ${unlockTail}`;
  }
  const readyHead =
    prereqCount === 0
      ? "Root concept — ready to start now."
      : `All ${prereqCount} prerequisite${prereqCount === 1 ? "" : "s"} mastered — ready to begin.`;
  const readyTail =
    dependentCount > 0
      ? ` Unlocks ${dependentCount} downstream topic${dependentCount === 1 ? "" : "s"}.`
      : "";
  return `${readyHead}${readyTail}`;
}

export function KnowledgeMapClient() {
  const { state, ready } = useDeltaMuState();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const view = searchParams.get("view") === "tree" ? "tree" : "universe";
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
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const userPicked = useRef(false);

  const now = ready ? Date.now() : 0;


  const nodesByTier = useMemo(() => getNodesByTier(), []);
  const sentinelNodeIds = useMemo(() => getSentinelNodeSet(), []);
  const fireHubMap = useMemo(() => getActiveFireHubMap(), []);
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
    if (!inspectorOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInspectorOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inspectorOpen]);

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
  const selectedIndex = Math.max(1, KNOWLEDGE_GRAPH.findIndex((node) => node.id === selected.id) + 1);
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
  const labBackedCount = useMemo(
    () => KNOWLEDGE_GRAPH.filter((n) => hasConceptLab(n.id)).length,
    [],
  );
  const transferBackedCount = useMemo(() => listTransferCatalog().length, []);
  const multistepCatalogCount = useMemo(() => listMultistepCatalog().length, []);
  const bridgeCatalogCount = useMemo(() => listCalculusBridgeCatalog().length, []);

  const selectNode = (id: string, openInspector = true) => {
    userPicked.current = true;
    setSelectedId(id);
    if (openInspector) setInspectorOpen(true);
  };

  const setViewMode = (next: "universe" | "tree") => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("view", next);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const selectAtlasNode = (id: string) => {
    selectNode(id, true);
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
  const selectedFireHub = fireHubMap.get(selected.id) ?? null;
  const selectedSentinelCluster = getSentinelForNode(selected.id);
  const selectedTierSentinel = sentinelProgressByTier.get(selected.tier) ?? null;
  const selectedLabProgress = ready ? getNodeLabMissionProgress(selected.id, state) : null;
  const selectedTransfer = ready ? getTransferCatalogForNode(selected.id) : null;
  const selectedTransferCompletion =
    ready && selectedTransfer ? getTransferCompletion(state, selected.id) : null;
  const selectedMultisteps = ready ? getMultistepsForNode(selected.id) : [];
  const selectedBridges = ready ? getCalculusBridgesForNode(selected.id) : [];
  const selectedLabHref = selectedLabProgress
    ? `/labs?lab=${encodeURIComponent(selected.id)}${peekFullSyllabus ? "&peek=1" : ""}`
    : null;
  const selectedGuidance = buildNodeGuidance({
    status: selectedStatus,
    missingPrereqs: missingPrereqs.length,
    firstMissingTitle: firstMissingPrereq?.shortTitle ?? null,
    prereqCount: prereqs.length,
    dependentCount: dependents.length,
    retentionPct: selectedRetention,
    isDue: dueSet.has(selected.id),
    masteryScore: selectedRec?.masteryScore ?? 0,
    reps: selectedRec?.reps ?? 0,
  });

  const renderSelectedMultistepLinks = (paddingY: "py-2" | "py-2.5") =>
    selectedStatus !== "locked"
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
              className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-[var(--radius)] border px-4 ${paddingY} text-sm font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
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
                <span className="min-w-0 truncate">{ms.title} →</span>
              </span>
              <span
                className={`tabular shrink-0 font-mono text-[10px] uppercase tracking-[0.1em] ${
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
                    ? "Multistep"
                    : `${msReadyCount}/${ms.requiredNodeIds.length} Prereqs`}
              </span>
            </Link>
          );
        })
      : null;

  const renderInspectorBody = (showCloseButton: boolean, mode: "float" | "tree" | "sheet" = "sheet") => {
    const tight = mode === "float";
    return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0">
          <span className="tabular block font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--accent)]">
            {mode === "tree"
              ? `TIER ${String(selected.tier).padStart(2, "0")} · ${SECTOR_NAME[selected.tier] ?? DOMAIN_LABELS[selected.domain]}`
              : `SECTOR ${String(selected.tier).padStart(2, "0")} · ${SECTOR_NAME[selected.tier] ?? "TRACK"}`}
          </span>
          <span className="mt-1 block font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
            NODE {selectedIndex} / {KNOWLEDGE_GRAPH.length}
          </span>
        </span>
        <div className="flex items-center gap-2">
          <span
            className={[
              "tabular rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium",
              selectedStatus === "mastered"
                ? "border-[var(--ok)]/40 bg-[var(--bg)] text-[var(--ok)]"
                : selectedStatus === "locked"
                  ? "border-[var(--hairline)] bg-[var(--bg)] text-[var(--muted)]"
                  : "border-[var(--accent)]/40 bg-[var(--bg)] text-[var(--accent)]",
            ].join(" ")}
          >
            {selectedStatus === "mastered"
              ? dueSet.has(selected.id)
                ? "Review due"
                : "Mastered"
              : selectedStatus === "learning"
                ? `${selectedRec?.masteryScore ?? 0}% Mastery`
                : selectedStatus === "available"
                  ? "Unlocked"
                  : "Locked"}
          </span>

          {showCloseButton ? (
            <button
              type="button"
              onClick={() => setInspectorOpen(false)}
              aria-label="Close topic details"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          ) : null}
        </div>
      </div>

      <h2 className={`atelier-serif ${tight ? "" : "mt-2"} text-2xl leading-tight text-[var(--ink)]`}>
        {selected.title}
      </h2>

      {selected.formula ? (
        <div className={`${tight ? "" : "mt-3"} flex min-h-[68px] shrink-0 items-center justify-center overflow-visible rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-4 py-3 text-center`}>
          <MathText text={`$${selected.formula}$`} clip={false} />
        </div>
      ) : null}

      {mode === "tree" ? (
        <div className="mt-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
            {selected.tier >= 4 && selected.calculusBridge ? "Calculus Connection" : "Core Idea"}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--ink)]">
            <MathText text={selected.tier >= 4 && selected.calculusBridge ? selected.calculusBridge : selected.idea} />
          </p>
        </div>
      ) : (
        <p className={`${tight ? "" : "mt-2"} text-sm leading-relaxed text-[var(--muted)]`}>
          <MathText text={selected.idea} />
        </p>
      )}

      {/* Prerequisites */}
      <div className={`${tight ? "border-t border-[var(--hairline)] pt-3" : "mt-5 border-t border-[var(--hairline)] pt-4"}`}>
        <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
          {mode === "tree" ? "VERIFIED PREREQUISITES" : "PREREQUISITES"} ({prereqs.length})
        </p>
        {prereqs.length === 0 ? (
          <p className="mt-1.5 text-xs text-[var(--muted)]">
            None — starting root concept.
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
                    "inline-flex min-h-10 items-center gap-1 rounded-[var(--radius)] border px-2.5 py-1 text-xs",
                    done
                      ? "border-[var(--ok)]/40 bg-[var(--bg)] text-[var(--ok)]"
                      : "border-[var(--hairline)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--accent)]",
                  ].join(" ")}
                >
                  {done ? (
                    <CheckCircle2 className="h-3 w-3" aria-hidden />
                  ) : (
                    <Lock className="h-3 w-3 text-[var(--muted)]" aria-hidden />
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
        <div className={tight ? "" : "mt-4"}>
          <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
            UNLOCKS ({dependents.length})
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {dependents.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => selectNode(d.id, true)}
                className="inline-flex min-h-10 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
              >
                {d.shortTitle}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className={`${tight ? "border-t border-[var(--hairline)] pt-3" : "mt-4 border-t border-[var(--hairline)] pt-3"}`}>
        <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">FIRe IMPACT</p>
        <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
          Refreshes {selectedTransitiveFire.length} foundational topic{selectedTransitiveFire.length === 1 ? "" : "s"} via weighted transitive FIRe.
        </p>
        {selectedFireHub ? (
          <p className="mt-1 text-[11px] leading-relaxed text-[var(--accent-text)]">
            High-Leverage Hub · {selectedFireHub.whyHighLeverage}
          </p>
        ) : null}
        {selectedSentinelCluster && selectedTierSentinel ? (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ochre)_35%,var(--hairline))] bg-[var(--surface-2)] px-2.5 py-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--ochre)]">
              <Award
                className={selectedTierSentinel.status === "cleared" ? "h-3 w-3 text-[var(--ok)]" : "h-3 w-3"}
                aria-hidden
              />
              <span>{selectedSentinelCluster.shortTitle}</span>
            </span>
            {selectedTierSentinel.status === "ready" ? (
              <Link
                href={selectedTierSentinel.href}
                className="font-mono text-[10px] font-semibold text-[var(--accent-text)] hover:underline"
              >
                Take Exam +{SENTINEL_CREST_XP} XP →
              </Link>
            ) : selectedTierSentinel.status === "cleared" ? (
              <span className="font-mono text-[10px] text-[var(--ok)]">Exam Passed</span>
            ) : (
              <span className="font-mono text-[10px] text-[var(--muted)]">
                {selectedTierSentinel.pct}% / 80%
              </span>
            )}
          </div>
        ) : null}
      </div>

      {/* Primary Action */}
      <div className={`${tight ? "shrink-0 space-y-2" : "mt-4 shrink-0 space-y-2"}`}>
        {mode === "tree" ? (
          <Link
            href={`/session/${selected.id}`}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] outline-none hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <span>Enter Study Studio</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        ) : selectedStatus === "locked" && firstMissingPrereq ? (
          <Link
            href={`/session/${firstMissingPrereq.id}`}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          >
            <span>Master {firstMissingPrereq.shortTitle} First</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        ) : (
          <Link
            href={
              selectedStatus === "mastered"
                ? `/session/${selected.id}?mode=review`
                : `/session/${selected.id}`
            }
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          >
            <span>Enter Study Studio</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        )}

        {selectedLabProgress && selectedLabHref ? (
          <Link
            href={selectedLabHref}
            className="flex min-h-11 w-full items-center justify-between gap-2 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] bg-[var(--surface-2)] px-4 py-2.5 text-sm font-medium text-[var(--accent-text)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
          >
            <span>Open Concept Lab →</span>
            <span className="tabular font-mono text-[11px] text-[var(--muted)]">
              {selectedLabProgress.completed}/{selectedLabProgress.total} Checks
            </span>
          </Link>
        ) : null}

        {selectedTransfer && selectedStatus !== "locked" ? (
          <Link
            href={`/session/${encodeURIComponent(selected.id)}?mode=review&transfer=1`}
            data-testid="map-folio-transfer-link"
            data-completed={selectedTransferCompletion ? "true" : "false"}
            title={selectedTransfer.title}
            className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-[var(--radius)] border px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] ${
              selectedTransferCompletion
                ? "border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_5%,var(--surface-2))]"
                : "border-[var(--hairline)] bg-[var(--surface-2)]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              {selectedTransferCompletion ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--ok)]" aria-hidden />
              ) : null}
              <span className="min-w-0 truncate">Structural Transfer Drill →</span>
            </span>
            <span
              className={`tabular shrink-0 font-mono text-[10px] uppercase tracking-[0.1em] ${
                selectedTransferCompletion ? "text-[var(--ok)]" : "text-[var(--accent-text)]"
              }`}
            >
              {selectedTransferCompletion
                ? `Cleared · ${selectedTransferCompletion.bestAccuracyPct}%`
                : "Depth"}
            </span>
          </Link>
        ) : null}

        {renderSelectedMultistepLinks("py-2.5")}

        {selectedStatus !== "locked"
          ? selectedBridges.map((bridge, idx) => {
              const bridgeCompletion = ready ? getBridgeCompletion(state, bridge.slug) : null;
              return (
                <Link
                  key={bridge.slug}
                  href={`/session/${encodeURIComponent(bridge.calcNodeId)}?mode=review&bridge=${encodeURIComponent(bridge.slug)}`}
                  data-testid={idx === 0 ? "map-folio-bridge-link" : `map-folio-bridge-link-${idx}`}
                  data-completed={bridgeCompletion ? "true" : "false"}
                  title={bridge.title}
                  className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-[var(--radius)] border px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] ${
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
                    className={`tabular shrink-0 font-mono text-[10px] uppercase tracking-[0.1em] ${
                      bridgeCompletion ? "text-[var(--ok)]" : "text-[var(--accent-text)]"
                    }`}
                  >
                    {bridgeCompletion
                      ? `Cleared · ${bridgeCompletion.bestAccuracyPct}%`
                      : "Calc I"}
                  </span>
                </Link>
              );
            })
          : null}

        <Link
          href={`/notebook?node=${selected.id}`}
          className="flex min-h-11 w-full items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--accent)]"
        >
          Open in Notes
        </Link>

        {mode === "sheet" || (mode === "float" && selectedStatus === "locked") ? (
          <Link
            href={`/session/${selected.id}`}
            className="inline-flex min-h-11 items-center px-1 text-sm font-medium text-[var(--accent-text)] hover:underline"
          >
            {mode === "float" ? "Start Lesson →" : "Start Mastery Practice"}
          </Link>
        ) : null}

        <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">STUDY NOTE</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
            {selectedGuidance}
          </p>
        </div>

        {selected.lessonSlug ? (
          <Link
            href={`/learn/${selected.lessonSlug}`}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-4 py-2 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)]"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden />
            <span>Open Paper-First Desk Sitting</span>
          </Link>
        ) : null}
      </div>

      {selectedRec ? (
        <>
          <div className={`tabular grid grid-cols-3 gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-2.5 text-center font-mono text-xs ${tight ? "" : "mt-4"}`}>
            <div>
              <div className="text-[10px] text-[var(--muted)]">Reps</div>
              <div className="font-semibold text-[var(--ink)]">{selectedRec.reps}</div>
            </div>
            <div>
              <div className="text-[10px] text-[var(--muted)]">Stability</div>
              <div className="font-semibold text-[var(--ink)]">
                {Math.round(selectedRec.stabilityDays)}d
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
          <p className="tabular mt-2 text-center font-mono text-xs text-[var(--ink)]">
            FIRe retention {selectedRetention === null ? "—" : `${selectedRetention}%`}
            {selectedFreshness ? ` · ${selectedFreshness}` : ""}
          </p>
        </>
      ) : (
        <div className={`tabular flex items-center gap-2 text-xs text-[var(--muted)] ${tight ? "" : "mt-3"}`}>
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>
            Target fluency pace: {selected.targetSeconds}s / problem · +{selected.xpValue} XP
          </span>
        </div>
      )}

      <details open className={`${tight ? "border-t border-[var(--hairline)] pt-3" : "mt-4 border-t border-[var(--hairline)] pt-3"}`}>
        <summary className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
          Worked examples
        </summary>
        {selected.calculusBridge ? (
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink)]">
            <MathText text={selected.calculusBridge} />
          </p>
        ) : null}
        <ol className="mt-2 space-y-3">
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
    </>
    );
  };

  const activeSlips = activeMistakeSlips(state);
  const profile = computeOperativeProfile(state, now || Date.now());

  const repairMission = activeSlips[0] ? getNode(activeSlips[0].nodeId) : null;
  const readyMission = frontier[0];
  const slipIds = new Set(activeSlips.map((slip) => slip.nodeId));
  const repairIds = new Set<string>([...dueSet, ...slipIds]);
  const frontierIds = new Set(frontier.map((node) => node.id));
  const skyIds =
    skyFilter === "frontier" ? frontierIds : skyFilter === "calculus" ? calculusIds : skyFilter === "repair" ? repairIds : null;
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
    // resetAtlas is a stable render-local helper over setters.
  }, [view]);

  const renderTreeFolio = () => {
    const roman = REGION_ROMAN[selected.tier - 1] ?? String(selected.tier);
    const tierIndex = Math.max(1, (nodesByTier[selected.tier] ?? []).findIndex((node) => node.id === selected.id) + 1);
    const repair = dueSet.has(selected.id) || slipIds.has(selected.id);
    const pill = repair
      ? "Repair"
      : selectedStatus === "mastered"
        ? "Mastered"
        : selectedStatus === "locked"
          ? "Locked"
          : "Frontier";
    const pillTone = repair
      ? "border-[var(--ochre)] text-[var(--ochre)]"
      : selectedStatus === "mastered"
        ? "border-[var(--ok)] text-[var(--ok)]"
        : selectedStatus === "locked"
          ? "border-[var(--hairline)] text-[var(--muted)]"
          : "border-[var(--accent)] text-[var(--accent)]";
    const sector = SECTOR_NAME[selected.tier] ?? TIER_LABELS[selected.tier].title;
    return (
      <>
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
            {roman} · {sector}
          </span>
          <span className="flex items-center gap-2">
            <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${pillTone}`}>{pill}</span>
            <button
              type="button"
              onClick={() => setInspectorOpen(false)}
              aria-label="Close topic details"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </span>
        </div>
        <h2 className="atelier-serif mt-3 text-2xl leading-tight text-[var(--ink)] sm:text-3xl">{selected.title}</h2>
        {selected.formula ? (
          <div className="my-5 min-w-0 max-w-full shrink-0 overflow-x-auto border-y border-[var(--hairline)] py-4 text-center">
            <MathText text={`$${selected.formula}$`} clip={false} />
          </div>
        ) : null}
        <div className="border-b border-[var(--hairline)] py-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
            {selected.tier >= 4 && selected.calculusBridge ? "Calculus Connection" : "Core Idea"}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink)]">
            <MathText text={selected.tier >= 4 && selected.calculusBridge ? selected.calculusBridge : selected.idea} />
          </p>
        </div>
        <div className="border-b border-[var(--hairline)] py-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">Prerequisites</p>
          {prereqs.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--muted)]">None — starting root concept.</p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {prereqs.map((prereq) => {
                const done = statusMap.get(prereq.id) === "mastered";
                return (
                  <li key={prereq.id}>
                    <button
                      type="button"
                      onClick={() => selectNode(prereq.id, true)}
                      className="inline-flex min-h-11 sm:min-h-10 items-center gap-2 text-sm text-[var(--ink)] outline-none hover:text-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                    >
                      <span
                        className="inline-block h-1.5 w-1.5 rounded-full"
                        style={{ background: done ? "var(--ok)" : "var(--hairline)" }}
                        aria-hidden
                      />
                      <span>{prereq.shortTitle}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="border-b border-[var(--hairline)] py-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">Unlocks</p>
          {dependents.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--muted)]">Nothing further on this branch.</p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {dependents.map((dependent) => (
                <li key={dependent.id}>
                  <button
                    type="button"
                    onClick={() => selectNode(dependent.id, true)}
                    className="inline-flex min-h-11 sm:min-h-10 items-center gap-2 text-sm text-[var(--ink)] outline-none hover:text-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                  >
                    <span className="inline-block h-1.5 w-1.5 rounded-full border border-[var(--muted)]" aria-hidden />
                    <span>{dependent.shortTitle}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="mt-auto flex flex-col gap-3 pt-5">
          <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">STUDY NOTE</p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">{selectedGuidance}</p>
            <p className="mt-1.5 font-mono text-[10px] text-[var(--muted)]">
              FIRe reach: {selectedTransitiveFire.length} foundational {selectedTransitiveFire.length === 1 ? "topic" : "topics"}
              {selectedFireHub ? " · High-Leverage Hub" : ""}
            </p>
          </div>
          {selectedSentinelCluster && selectedTierSentinel ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ochre)_38%,var(--hairline))] bg-[var(--surface-2)] px-3 py-2.5">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ochre)]">
                  <Award className="h-3 w-3 shrink-0" aria-hidden />
                  <span>Unit {selectedSentinelCluster.roman} Mastery Exam Topic</span>
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">{selectedSentinelCluster.shortTitle}</p>
              </div>
              {selectedTierSentinel.status === "ready" ? (
                <Link
                  href={selectedTierSentinel.href}
                  className="inline-flex min-h-11 sm:min-h-8 shrink-0 items-center rounded-[var(--radius)] bg-[var(--accent)] px-3 sm:px-2.5 font-mono text-[10px] font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                >
                  Take Exam →
                </Link>
              ) : selectedTierSentinel.status === "cleared" ? (
                <span className="font-mono text-[10px] font-semibold text-[var(--ok)]">Exam Passed ✓</span>
              ) : (
                <span className="tabular font-mono text-[10px] text-[var(--muted)]">
                  {selectedTierSentinel.pct}% / 80%
                </span>
              )}
            </div>
          ) : null}
          <Link
            href={`/session/${selected.id}`}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] outline-none hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <span>Enter Study Studio</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          {selectedLabProgress && selectedLabHref ? (
            <Link
              href={selectedLabHref}
              className="flex min-h-11 w-full items-center justify-between gap-2 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] bg-[var(--surface-2)] px-4 py-2 text-sm font-medium text-[var(--accent-text)] outline-none transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              <span>Open Concept Lab →</span>
              <span className="tabular font-mono text-[11px] text-[var(--muted)]">
                {selectedLabProgress.completed}/{selectedLabProgress.total} Checks
              </span>
            </Link>
          ) : null}
          {selectedTransfer && selectedStatus !== "locked" ? (
            <Link
              href={`/session/${encodeURIComponent(selected.id)}?mode=review&transfer=1`}
              data-testid="map-folio-transfer-link"
              data-completed={selectedTransferCompletion ? "true" : "false"}
              title={selectedTransfer.title}
              className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-[var(--radius)] border px-4 py-2 text-sm font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
                selectedTransferCompletion
                  ? "border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_5%,var(--surface-2))]"
                  : "border-[var(--hairline)] bg-[var(--surface-2)]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                {selectedTransferCompletion ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--ok)]" aria-hidden />
                ) : null}
                <span className="min-w-0 truncate">Structural Transfer Drill →</span>
              </span>
              <span
                className={`tabular shrink-0 font-mono text-[10px] uppercase tracking-[0.1em] ${
                  selectedTransferCompletion ? "text-[var(--ok)]" : "text-[var(--accent-text)]"
                }`}
              >
                {selectedTransferCompletion
                  ? `Cleared · ${selectedTransferCompletion.bestAccuracyPct}%`
                  : "Depth"}
              </span>
            </Link>
          ) : null}
          {renderSelectedMultistepLinks("py-2")}
          {selectedStatus !== "locked"
            ? selectedBridges.map((bridge, idx) => {
                const bridgeCompletion = ready ? getBridgeCompletion(state, bridge.slug) : null;
                return (
                  <Link
                    key={bridge.slug}
                    href={`/session/${encodeURIComponent(bridge.calcNodeId)}?mode=review&bridge=${encodeURIComponent(bridge.slug)}`}
                    data-testid={idx === 0 ? "map-folio-bridge-link" : `map-folio-bridge-link-${idx}`}
                    data-completed={bridgeCompletion ? "true" : "false"}
                    title={bridge.title}
                    className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-[var(--radius)] border px-4 py-2 text-sm font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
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
                      className={`tabular shrink-0 font-mono text-[10px] uppercase tracking-[0.1em] ${
                        bridgeCompletion ? "text-[var(--ok)]" : "text-[var(--accent-text)]"
                      }`}
                    >
                      {bridgeCompletion
                        ? `Cleared · ${bridgeCompletion.bestAccuracyPct}%`
                        : "Calc I"}
                    </span>
                  </Link>
                );
              })
            : null}
          <div className="flex items-center gap-3">
            <Link
              href={`/notebook?node=${selected.id}`}
              className="flex min-h-11 flex-1 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] px-3 py-2 text-sm font-medium text-[var(--ink)] outline-none hover:bg-[var(--surface-2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              Open in Notes
            </Link>
            <span className="shrink-0 font-mono text-xs text-[var(--muted)]">
              § {roman}.{tierIndex}
            </span>
          </div>
        </div>
      </>
    );
  };

  if (!ready) {
    return (
      <div className="min-h-[85vh] min-w-0" aria-busy="true">
        <h1 className="sr-only">Knowledge Map</h1>
      </div>
    );
  }

  const activeFilterCount =
    (tierFilter !== "all" ? 1 : 0) +
    (filter !== "all" ? 1 : 0) +
    (spineFocus ? 1 : 0) +
    (peekFullSyllabus ? 1 : 0);

  return (
    <div className="map-flat flex min-h-0 min-w-0 flex-1 flex-col pb-24 md:h-[calc(100dvh-var(--nav-h))] md:max-h-[calc(100dvh-var(--nav-h))] md:flex-none md:min-h-0 md:overflow-hidden md:pb-0">
      <h1 className="sr-only">Knowledge Map</h1>
      <div className="flex w-full min-w-0 flex-col gap-2 border-b border-[var(--hairline)] bg-[var(--surface)] px-3 py-2 md:flex-row md:flex-wrap md:items-center md:justify-between md:px-4">
        {/* Primary Row: View toggle · Search · Mobile Filters toggle · Continue CTA */}
        <div className="flex min-w-0 items-center gap-2 md:flex-1 md:flex-nowrap">
          <div
            role="group"
            aria-label="Map view"
            className="inline-flex shrink-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-0.5"
          >
            <button
              type="button"
              aria-pressed={view === "universe"}
              onClick={() => setViewMode("universe")}
              className={
                view === "universe"
                  ? "inline-flex min-h-11 items-center whitespace-nowrap rounded-[6px] bg-[var(--surface)] px-2.5 font-mono text-[11px] font-medium text-[var(--ink)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] md:min-h-8 md:px-3"
                  : "inline-flex min-h-11 items-center whitespace-nowrap rounded-[6px] px-2.5 font-mono text-[11px] text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] md:min-h-8 md:px-3"
              }
            >
              Universe
            </button>
            <button
              type="button"
              aria-label="Skill Tree"
              aria-pressed={view === "tree"}
              onClick={() => setViewMode("tree")}
              className={
                view === "tree"
                  ? "inline-flex min-h-11 items-center whitespace-nowrap rounded-[6px] bg-[var(--surface)] px-2.5 font-mono text-[11px] font-medium text-[var(--ink)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] md:min-h-8 md:px-3"
                  : "inline-flex min-h-11 items-center whitespace-nowrap rounded-[6px] px-2.5 font-mono text-[11px] text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] md:min-h-8 md:px-3"
              }
            >
              Tree
            </button>
          </div>
          <div className="min-w-0 flex-1 md:max-w-[210px]">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Find a topic"
              placeholder={`Search ${KNOWLEDGE_GRAPH.length} topics...`}
              autoComplete="off"
              className="min-h-11 w-full min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-2.5 text-xs text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] md:min-h-9"
            />
          </div>
          <button
            type="button"
            data-testid="map-mobile-filters-toggle"
            aria-expanded={mobileFiltersOpen}
            aria-controls="map-filter-controls"
            onClick={() => setMobileFiltersOpen((open) => !open)}
            className={
              mobileFiltersOpen || activeFilterCount > 0
                ? "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 font-mono text-[11px] font-medium text-[var(--accent-text)] md:hidden"
                : "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 font-mono text-[11px] text-[var(--ink)] md:hidden"
            }
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
          </button>

          {/* Desktop inline selects */}
          <div className="hidden items-center gap-2 md:flex">
            <select
              aria-label="Tier filter"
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
              className="h-9 max-w-[170px] shrink-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 font-mono text-[11px] text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              <option value="all">{spineFocus ? "All Units (I–IX)" : "All Units"}</option>
              {activeTiers.map((tier) => {
                const row = masterySpine.tiers.find((t) => t.tier === tier);
                const label =
                  tier === 10
                    ? "Unit X · Linear Algebra"
                    : `Unit ${REGION_ROMAN[tier - 1] ?? tier} · ${row?.shortLabel ?? ""} (${row?.mastered ?? 0}/${row?.total ?? 0})`;
                return (
                  <option key={tier} value={String(tier)}>
                    {label}
                  </option>
                );
              })}
            </select>
            <select
              aria-label="Status filter"
              value={filter}
              onChange={(event) => setFilter(event.target.value as FilterMode)}
              className="h-9 max-w-[160px] shrink-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 font-mono text-[11px] text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              <option value="all">All ({KNOWLEDGE_GRAPH.length})</option>
              <option value="ready">Ready ({readyCount})</option>
              <option value="mastered">Mastered ({masteredCount})</option>
              <option value="due">Due ({dueSet.size})</option>
              <option value="has-lab">Has Lab ({labBackedCount})</option>
              <option value="has-transfer">Transfer Hubs ({transferBackedCount})</option>
              <option value="has-multistep">Multistep ({multistepCatalogCount})</option>
              <option value="has-bridge">Calc I Bridges ({bridgeCatalogCount})</option>
            </select>
          </div>
        </div>

        {/* Mobile Row 2: Quick mastery summary + Continue CTA (always 2 crisp rows on phone) */}
        <div className="flex items-center justify-between gap-2 md:hidden">
          <span className="tabular font-mono text-[11px] text-[var(--muted)]">
            {activeMasteredCount}/{activeGraphNodes.length} Mastered · {readyCount} Ready
          </span>
          <Link
            href={`/session/${frontierTargetId}`}
            className="inline-flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-[var(--radius)] bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Continue →
          </Link>
        </div>

        {/* Mobile Collapsible Filters Tray */}
        {mobileFiltersOpen ? (
          <div
            id="map-filter-controls"
            data-testid="map-mobile-filters-panel"
            className="grid grid-cols-2 gap-2 border-t border-[var(--hairline)] pt-2 md:hidden"
          >
            <select
              aria-label="Mobile tier filter"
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
              className="min-h-11 w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 font-mono text-[11px] text-[var(--ink)] outline-none focus:border-[var(--accent)]"
            >
              <option value="all">{spineFocus ? "All Units (I–IX)" : "All Units"}</option>
              {activeTiers.map((tier) => {
                const row = masterySpine.tiers.find((t) => t.tier === tier);
                const label =
                  tier === 10
                    ? "Unit X · Linear Algebra"
                    : `Unit ${REGION_ROMAN[tier - 1] ?? tier} · ${row?.shortLabel ?? ""} (${row?.mastered ?? 0}/${row?.total ?? 0})`;
                return (
                  <option key={tier} value={String(tier)}>
                    {label}
                  </option>
                );
              })}
            </select>
            <select
              aria-label="Mobile status filter"
              value={filter}
              onChange={(event) => setFilter(event.target.value as FilterMode)}
              className="min-h-11 w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 font-mono text-[11px] text-[var(--ink)] outline-none focus:border-[var(--accent)]"
            >
              <option value="all">All ({KNOWLEDGE_GRAPH.length})</option>
              <option value="ready">Ready ({readyCount})</option>
              <option value="mastered">Mastered ({masteredCount})</option>
              <option value="due">Due ({dueSet.size})</option>
              <option value="has-lab">Has Lab ({labBackedCount})</option>
              <option value="has-transfer">Transfer Hubs ({transferBackedCount})</option>
              <option value="has-multistep">Multistep ({multistepCatalogCount})</option>
              <option value="has-bridge">Calc I Bridges ({bridgeCatalogCount})</option>
            </select>
            <button
              type="button"
              role="switch"
              aria-checked={spineFocus}
              onClick={toggleSpineFocus}
              className={
                spineFocus
                  ? "inline-flex min-h-11 items-center justify-between gap-1.5 rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-3 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--accent-text)]"
                  : "inline-flex min-h-11 items-center justify-between gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--ink)]"
              }
            >
              <span>Units I–IX</span>
              <span
                aria-hidden
                className={
                  spineFocus
                    ? "inline-flex h-3.5 w-6 items-center justify-end rounded-full border border-[var(--accent)] bg-[var(--accent)] p-0.5"
                    : "inline-flex h-3.5 w-6 items-center justify-start rounded-full border border-[var(--hairline)] bg-[var(--sunken)] p-0.5"
                }
              >
                <span className="h-2 w-2 rounded-full bg-[var(--surface)]" />
              </span>
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={peekFullSyllabus}
              onClick={() => setPeekFullSyllabus((value) => !value)}
              className="inline-flex min-h-11 items-center justify-between gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--ink)]"
            >
              <span>Full Syllabus</span>
              <span
                aria-hidden
                className={
                  peekFullSyllabus
                    ? "inline-flex h-3.5 w-6 items-center justify-end rounded-full border border-[var(--accent)] bg-[var(--accent)] p-0.5"
                    : "inline-flex h-3.5 w-6 items-center justify-start rounded-full border border-[var(--hairline)] bg-[var(--sunken)] p-0.5"
                }
              >
                <span className="h-2 w-2 rounded-full bg-[var(--surface)]" />
              </span>
            </button>
          </div>
        ) : null}

        {/* Desktop Right Controls */}
        <div className="hidden min-w-0 max-w-full flex-wrap items-center gap-2 md:flex">
          <span
            data-testid="map-mastery-count"
            className="tabular hidden font-mono text-[11px] text-[var(--muted)] lg:inline"
          >
            {activeMasteredCount}/{activeGraphNodes.length} Mastered
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={spineFocus}
            aria-label="Focus Foundations to Calculus I Units"
            data-testid="map-spine-focus-toggle"
            onClick={toggleSpineFocus}
            className={
              spineFocus
                ? "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--accent-text)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                : "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            }
          >
            Units I–IX
            <span
              aria-hidden
              className={
                spineFocus
                  ? "inline-flex h-3.5 w-6 items-center justify-end rounded-full border border-[var(--accent)] bg-[var(--accent)] p-0.5"
                  : "inline-flex h-3.5 w-6 items-center justify-start rounded-full border border-[var(--hairline)] bg-[var(--sunken)] p-0.5"
              }
            >
              <span className="h-2 w-2 rounded-full bg-[var(--surface)]" />
            </span>
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={peekFullSyllabus}
            onClick={() => setPeekFullSyllabus((value) => !value)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            Full Syllabus
            <span
              aria-hidden
              className={
                peekFullSyllabus
                  ? "inline-flex h-3.5 w-6 items-center justify-end rounded-full border border-[var(--accent)] bg-[var(--accent)] p-0.5"
                  : "inline-flex h-3.5 w-6 items-center justify-start rounded-full border border-[var(--hairline)] bg-[var(--sunken)] p-0.5"
              }
            >
              <span className="h-2 w-2 rounded-full bg-[var(--surface)]" />
            </span>
          </button>
          <Link
            href={`/session/${frontierTargetId}`}
            className="inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-[var(--radius)] bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Continue →
          </Link>
        </div>
      </div>
      {nextHidden ? (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--surface-2)] px-4 py-2">
          <p className="min-w-0 flex-1 text-xs text-[var(--muted)]">Next frontier topic is hidden by the current filters.</p>
          <button
            type="button"
            onClick={revealNext}
            className="inline-flex min-h-11 sm:min-h-8 items-center rounded-[var(--radius)] bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          >
            Show next
          </button>
        </div>
      ) : null}
      {view === "universe" ? (
        <div className="relative flex min-h-0 w-full min-w-0 flex-1 flex-col">
        <UniverseAtlas
          nodes={atlasNodes}
          statusMap={statusMap}
          dueSet={dueSet}
          selectedId={selectedId}
          onSelect={selectAtlasNode}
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
              aria-label="Show HUD"
              onClick={() => setHudHidden(false)}
              className="tabular relative z-40 mx-3 mt-3 inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] lg:absolute lg:left-4 lg:top-4 lg:mx-0 lg:mt-0 lg:min-h-10"
            >
              {profile.masteredCount}/{KNOWLEDGE_GRAPH.length} Mastered · {frontier.length} Ready · {dueSet.size} Due
            </button>
          ) : (
          <aside className="atlas-hud relative z-40 mx-3 mt-3 max-w-full rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_94%,transparent)] p-3.5 lg:absolute lg:left-4 lg:top-4 lg:mx-0 lg:mt-0 lg:max-h-[calc(100%-7.5rem)] lg:w-[260px] lg:overflow-y-auto">
            <p className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent)]">
              <span>COURSE OVERVIEW</span>
              <button
                type="button"
                onClick={() => setHudHidden(true)}
                className="inline-flex min-h-11 sm:min-h-8 items-center rounded-[var(--radius)] border border-[var(--hairline)] px-2.5 sm:px-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              >
                Hide
              </button>
            </p>
            <p className="mt-1 font-mono text-xs tabular-nums text-[var(--ink)]">
              {profile.masteredCount} / {KNOWLEDGE_GRAPH.length} TOPICS MASTERED
            </p>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">STUDY QUEUE</p>
            <ul className="mt-1 divide-y divide-[var(--hairline)]">
              <li className="flex items-center justify-between gap-2 py-1.5 text-xs">
                <span className="min-w-0 truncate text-[var(--ink)]">
                  {repairMission ? `REPAIR: ${repairMission.shortTitle}` : "REPAIR: Clear"}
                </span>
                <span className="shrink-0 font-mono text-[10px] text-[var(--warn)]">REQ</span>
              </li>
              <li className="flex items-center justify-between gap-2 py-1.5 text-xs">
                <span className="text-[var(--ink)]">FIRe: {dueSet.size} Reviews Due</span>
                <span className="shrink-0 font-mono text-[10px] text-[var(--cyan)]">DUE</span>
              </li>
              <li className="flex items-center justify-between gap-2 py-1.5 text-xs">
                <span className="min-w-0 truncate text-[var(--ink)]">
                  {readyMission ? `READY: ${readyMission.shortTitle}` : "READY: Frontier clear"}
                </span>
                <span className="shrink-0 font-mono text-[10px] text-[var(--accent)]">RDY</span>
              </li>
            </ul>
            {activeSlips.length > 0 ? (
              <section aria-label="Watch these slips" className="mt-3 border-t border-[var(--hairline)] pt-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[var(--ink)]">Watch these slips</h3>
                  <Link href="/session/slips" className="inline-flex min-h-8 items-center px-1 text-[11px] font-semibold text-[var(--accent)] hover:underline">Repair slips</Link>
                </div>
                <ul className="mt-2 space-y-2">
                  {activeSlips.slice(0, 3).map((slip) => {
                    const slipNode = getNode(slip.nodeId);
                    const activeCount = slip.count - (slip.repaired ?? 0);
                    return (
                      <li key={`${slip.nodeId}:${slip.patternId}`} className="flex items-center justify-between gap-2 border border-[var(--hairline)] bg-[var(--bg)] p-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[var(--ink)]">{slipNode?.shortTitle ?? slip.nodeId}</p>
                          <p className="font-mono text-[10px] text-[var(--muted)]">Seen {activeCount} {activeCount === 1 ? "time" : "times"}</p>
                          <p className="text-[11px] text-[var(--muted)]"><MathText text={slip.diagnosis} /></p>
                        </div>
                        <Link href={`/session/${slip.nodeId}`} className="inline-flex min-h-9 shrink-0 items-center bg-[var(--accent)] px-2.5 text-[11px] font-semibold text-[var(--accent-fg)]">Practice</Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">REGIONS</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {REGION_ROMAN.map((roman, index) => {
                const tier = (index + 1) as MathTier;
                const pressed = isolatedTier === tier;
                return (
                  <button
                    key={roman}
                    type="button"
                    aria-label={`Region ${roman}`}
                    aria-pressed={pressed}
                    onClick={() => isolateTier(tier)}
                    className={
                      pressed
                        ? "inline-flex h-8 min-w-8 items-center justify-center border border-[var(--accent)] bg-[var(--bg)] px-1.5 font-mono text-[10px] text-[var(--accent)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                        : "inline-flex h-8 min-w-8 items-center justify-center border border-[var(--hairline)] bg-[var(--bg)] px-1.5 font-mono text-[10px] text-[var(--ink)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                    }
                  >
                    {roman}
                  </button>
                );
              })}
            </div>
          </aside>
          )}
          <div className="relative z-40 mx-3 mb-2 mt-2 flex items-center gap-1.5 self-start rounded-[var(--radius)] border border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_94%,transparent)] px-2 py-1 lg:absolute lg:bottom-4 lg:left-4 lg:mx-0 lg:mb-0 lg:mt-0">
            <button type="button" aria-label="Zoom out" onClick={() => { setAtlasImmediate(false); setAtlasFrame((c) => scaleAtlasFrame(c, 1 / 1.18)); }} className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] border border-[var(--hairline)] bg-[var(--surface)] font-mono text-sm text-[var(--ink)] hover:border-[var(--accent)] lg:h-9 lg:w-9">−</button>
            <span className="tabular whitespace-nowrap px-1 font-mono text-[10px] text-[var(--muted)]">Zoom {zoomPct}%</span>
            <button type="button" aria-label="Zoom in" onClick={() => { setAtlasImmediate(false); setAtlasFrame((c) => scaleAtlasFrame(c, 1.18)); }} className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] border border-[var(--hairline)] bg-[var(--surface)] font-mono text-sm text-[var(--ink)] hover:border-[var(--accent)] lg:h-9 lg:w-9">+</button>
            <button type="button" onClick={resetAtlas} className="inline-flex min-h-11 items-center rounded-[6px] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink)] hover:border-[var(--accent)] lg:min-h-9">Reset View</button>
          </div>
          <div
            className={[
              "relative z-40 mx-3 mb-3 mt-1 flex max-w-full flex-wrap gap-1.5 lg:absolute lg:bottom-4 lg:mx-0 lg:mb-0 lg:mt-0 lg:w-max lg:max-w-[calc(100%-2rem)]",
              inspectorOpen
                ? "lg:right-[356px] lg:left-auto lg:translate-x-0"
                : "lg:left-1/2 lg:-translate-x-1/2",
            ].join(" ")}
          >
            {(
              [
                ["all", "All", "All constellations"],
                ["frontier", "Frontier Only", "Frontier Only"],
                ["calculus", "Calculus Critical Path", "Calculus Critical Path"],
                ["repair", "Needs Repair", "Needs Repair"],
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
                    ? "inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--surface)] px-3 font-mono text-[10px] font-medium text-[var(--accent-text)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] lg:min-h-9 lg:px-2.5"
                    : "inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 font-mono text-[10px] text-[var(--muted)] outline-none hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] lg:min-h-9 lg:px-2.5"
                }
              >
                {label}
              </button>
            ))}
          </div>
          {inspectorOpen ? (
          <aside
            aria-label="Selected topic details"
            className="z-40 hidden min-h-0 w-[340px] max-w-[calc(100%-2rem)] flex-col overflow-y-auto border-l border-[var(--hairline)] bg-[var(--surface)] p-4 lg:absolute lg:inset-y-0 lg:right-0 lg:flex"
          >
            <div className="space-y-3">{renderInspectorBody(true, "float")}</div>
          </aside>
          ) : null}
        </UniverseAtlas>
        </div>
      ) : null}
      {view === "tree" ? (
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col lg:min-h-0 lg:overflow-hidden">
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
            }))}
            activeId={corridorId}
            masteryMap={state.mastery}
            sentinelProgressByTier={sentinelProgressByTier}
            sentinelNodeIds={sentinelNodeIds}
          />
        {view === "tree" && inspectorOpen ? (
          <aside
            aria-label="Selected topic details"
            className="z-40 hidden min-h-0 w-[360px] max-w-[calc(100%-2rem)] flex-col overflow-y-auto border-l border-[var(--hairline)] bg-[var(--surface)] p-5 sm:p-6 lg:absolute lg:inset-y-0 lg:right-0 lg:flex"
          >
            <div className="flex min-h-full shrink-0 flex-col">{renderTreeFolio()}</div>
          </aside>
        ) : null}
      </div>
      ) : null}

      {/* Mobile / Tablet Slide-Up Inspector Sheet */}
      {inspectorOpen ? (
        <div className="lg:hidden">
          <div
            aria-hidden
            onClick={() => setInspectorOpen(false)}
            className="fixed inset-0 z-40 bg-[color-mix(in_srgb,var(--bg)_72%,transparent)]"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={`Details for ${selected.title}`}
            className="fixed inset-x-0 bottom-0 z-50 max-h-[84vh] overflow-x-hidden overflow-y-auto rounded-t-2xl border-x border-t-2 border-x-[var(--hairline)] border-t-[var(--accent)] bg-[var(--surface)] px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 shadow-[var(--sheet-shadow-lg)]"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--hairline)]" aria-hidden />
            {view === "tree" ? renderTreeFolio() : renderInspectorBody(true)}
          </aside>
        </div>
      ) : null}
    </div>
  );
}
