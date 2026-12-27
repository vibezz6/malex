"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import {
  BookOpen,
  Calculator,
  ListChecks,
  PenTool,
  SlidersHorizontal,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { handleTabListKeyDown } from "@/lib/a11y/tabKeyNav";
import { useDialogFocus } from "@/lib/a11y/useDialogFocus";
import { ConceptLab, preloadConceptLab } from "./ConceptLab";
import { ConceptLabSidePanelProvider } from "./ConceptLabShell";
import { hasConceptLab } from "./conceptLabRegistry";
import type { CopilotHintTier } from "./copilotClient";
import type { CopilotSessionContext } from "./CopilotPad";
import { useOptionalDeltaMuContext } from "./DeltaMuContext";
import { getPrerequisites } from "./graph";
import { getNodeLabMissionProgress } from "./labMissionRegistry";
import { retrievability, REVIEW_RETRIEVABILITY_FLOOR } from "./mastery";
import { ReferencePad } from "./ReferencePad";
import type { ScratchPaper } from "./scratchpad";
import type { GeneratedProblem, KnowledgeNode } from "./types";
import { resolveWorkbenchTab, type WorkbenchTab } from "./workbenchPrefs";

function WorkbenchPanelFallback({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="workbench-panel-loading"
      className="flex min-h-[240px] w-full flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface-2)]/55 p-4"
    >
      <div className="space-y-2.5">
        <div className="h-3 w-28 rounded bg-[var(--sunken)]" />
        <div className="h-28 w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)]" />
      </div>
      <p className="font-mono text-[11px] text-[var(--muted)]">{label}</p>
    </div>
  );
}

const loadScratchpadCanvas = () =>
  import("./ScratchpadCanvas").then((m) => m.ScratchpadCanvas);
const loadToolsPad = () => import("./ToolsPad").then((m) => m.ToolsPad);
const loadStepsPad = () => import("./StepsPad").then((m) => m.StepsPad);
const loadCopilotPad = () => import("./CopilotPad").then((m) => m.CopilotPad);

const LazyScratchpadCanvas = dynamic(loadScratchpadCanvas, {
  loading: () => <WorkbenchPanelFallback label="Opening scratchpad…" />,
});
const LazyToolsPad = dynamic(loadToolsPad, {
  loading: () => <WorkbenchPanelFallback label="Opening calculator…" />,
});
const LazyStepsPad = dynamic(loadStepsPad, {
  loading: () => <WorkbenchPanelFallback label="Opening step checker…" />,
});
const LazyCopilotPad = dynamic(loadCopilotPad, {
  loading: () => <WorkbenchPanelFallback label="Opening Math Tutor…" />,
});

let scratchpadPreloaded = false;
let toolsPreloaded = false;
let stepsPreloaded = false;
let copilotPreloaded = false;

export function preloadScratchpadCanvas(): void {
  if (scratchpadPreloaded) return;
  scratchpadPreloaded = true;
  void loadScratchpadCanvas().catch(() => {
    scratchpadPreloaded = false;
  });
}

export function preloadToolsPad(): void {
  if (toolsPreloaded) return;
  toolsPreloaded = true;
  void loadToolsPad().catch(() => {
    toolsPreloaded = false;
  });
}

export function preloadStepsPad(): void {
  if (stepsPreloaded) return;
  stepsPreloaded = true;
  void loadStepsPad().catch(() => {
    stepsPreloaded = false;
  });
}

export function preloadCopilotPad(): void {
  if (copilotPreloaded) return;
  copilotPreloaded = true;
  void loadCopilotPad().catch(() => {
    copilotPreloaded = false;
  });
}

/** Warm the most likely workbench panels (Scratchpad + Calculator) on hover/focus. */
export function preloadScratchpad(): void {
  preloadScratchpadCanvas();
  preloadToolsPad();
}

export function ScratchpadToggle({
  pressed,
  onClick,
}: {
  pressed: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onPointerEnter={preloadScratchpad}
      onFocus={preloadScratchpad}
      onClick={onClick}
      className={
        pressed
          ? "inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_40%,var(--hairline))] bg-[var(--accent-soft)] px-3 text-xs font-medium text-[var(--accent-text)] outline-none transition-colors focus-visible:shadow-[var(--focus-ring)] sm:min-h-9 tablet-touch:min-h-11 tablet-touch:min-w-11"
          : "inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius)] border border-transparent bg-transparent px-3 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9 tablet-touch:min-h-11 tablet-touch:min-w-11"
      }
    >
      Scratchpad
    </button>
  );
}

export function WorkbenchLayout({
  open,
  spacing,
  header,
  children,
  workbench,
  onClose,
  promptRecap,
}: {
  open: boolean;
  spacing: "space-y-5" | "space-y-6";
  header: ReactNode;
  children: ReactNode;
  workbench: ReactNode;
  onClose?: () => void;
  /** Compact problem reminder pinned inside the mobile bottom-sheet header. */
  promptRecap?: ReactNode;
}) {
  const drawerRef = useRef<HTMLElement | null>(null);
  const [isMobileSheet, setIsMobileSheet] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(max-width: 1023px)");
    const sync = () => setIsMobileSheet(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useDialogFocus({
    open: open && isMobileSheet,
    containerRef: drawerRef,
    onClose,
    lockScroll: true,
    trapFocus: true,
    restoreFocus: true,
  });

  useEffect(() => {
    if (!open || !onClose || isMobileSheet) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, isMobileSheet]);

  return (
    <div className="flex min-h-dvh w-full min-w-0 max-w-full flex-col overflow-x-hidden bg-[var(--bg)]">
      <header className="sticky top-0 z-[var(--z-sticky)] border-b border-[var(--hairline)] bg-[var(--surface)]/95 backdrop-blur-sm">
        <div className="flex min-h-12 min-w-0 max-w-full items-center gap-2 px-3 sm:px-5">
          {header}
        </div>
      </header>
      <div
        className={
          open
            ? "grid min-w-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,56fr)_minmax(20rem,44fr)]"
            : "min-w-0 flex-1"
        }
      >
        <div className={`min-w-0 max-w-full px-3 py-3 sm:px-6 sm:py-8 ${spacing}`}>{children}</div>
        {open ? (
          <>
            {onClose ? (
              <div
                aria-hidden="true"
                data-testid="mobile-workbench-backdrop"
                onClick={onClose}
                className="fixed inset-0 z-[var(--z-backdrop)] bg-[var(--ink)]/25 backdrop-blur-[1px] lg:hidden"
              />
            ) : null}
            <aside
              ref={drawerRef}
              data-testid="workbench-drawer"
              role={isMobileSheet ? "dialog" : undefined}
              aria-modal={isMobileSheet ? "true" : undefined}
              aria-label="Workbench"
              tabIndex={isMobileSheet ? -1 : undefined}
              className="overscroll-contain fixed inset-x-0 bottom-0 z-[var(--z-sheet)] flex max-h-[82dvh] min-w-0 max-w-full flex-col rounded-t-2xl border-t border-[var(--hairline)] bg-[var(--bg)] shadow-[0_-12px_36px_-14px_rgba(27,21,24,0.22)] outline-none lg:static lg:inset-auto lg:z-auto lg:block lg:max-h-none lg:rounded-none lg:border-l lg:border-t-0 lg:bg-[var(--surface-2)]/60 lg:p-4 lg:shadow-none"
            >
              <div className="shrink-0 border-b border-[var(--hairline)] bg-[var(--surface)] px-3.5 pt-2 pb-2.5 lg:hidden">
                <div
                  className="mx-auto mb-2 h-1 w-10 rounded-full bg-[var(--hairline)]"
                  aria-hidden="true"
                />
                <div className="flex min-w-0 items-center justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    {promptRecap ? (
                      <div
                        data-testid="mobile-workbench-prompt-recap"
                        className="line-clamp-2 overflow-x-auto text-sm font-medium leading-snug text-[var(--ink)]"
                      >
                        {promptRecap}
                      </div>
                    ) : (
                      <p className="text-xs font-medium text-[var(--muted)]">Workbench</p>
                    )}
                  </div>
                  {onClose ? (
                    <button
                      type="button"
                      onClick={onClose}
                      className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
                    >
                      Close
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="min-h-0 min-w-0 max-w-full flex-1 overflow-y-auto overflow-x-hidden p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:p-4 lg:sticky lg:top-16 lg:overflow-visible lg:p-0">
                {workbench}
              </div>
            </aside>
          </>
        ) : null}
      </div>
    </div>
  );
}

function tabClass(selected: boolean, disabled: boolean): string {
  const base =
    "inline-flex min-h-11 min-w-0 w-full items-center justify-center gap-1.5 rounded-[calc(var(--radius)-2px)] border px-2 text-[11px] font-medium outline-none transition-colors focus-visible:shadow-[var(--focus-ring)] sm:min-h-9 sm:text-xs tablet-touch:min-h-11";
  if (disabled) {
    return `${base} cursor-not-allowed border-transparent text-[var(--muted)]/45`;
  }
  if (selected) {
    return `${base} border-[color-mix(in_srgb,var(--accent)_34%,var(--hairline))] bg-[var(--surface)] font-semibold text-[var(--ink)] shadow-2xs`;
  }
  return `${base} border-transparent text-[var(--muted)] hover:bg-[var(--surface)]/60 hover:text-[var(--ink)]`;
}

export function MathWorkbench({
  paper,
  onPaperChange,
  problemKey,
  tab,
  onTabChange,
  onUseAnswer,
  reference = null,
  labNodeId,
  graphPreset,
  copilot = null,
  onCopilotAssist,
  onCodexPin,
  examMode = false,
}: {
  paper: ScratchPaper;
  onPaperChange: (paper: ScratchPaper) => void;
  problemKey: string;
  tab: WorkbenchTab;
  onTabChange: (tab: WorkbenchTab) => void;
  onUseAnswer?: (value: string) => void;
  reference?: KnowledgeNode | null;
  /** Topic nodeId for the interactive Concept Lab tab (defaults to `reference?.id`). Locked in examMode. */
  labNodeId?: string | null;
  graphPreset?: GeneratedProblem["graphPreset"];
  copilot?: CopilotSessionContext | null;
  onCopilotAssist?: (tier: CopilotHintTier) => void;
  onCodexPin?: (pinText: string, pinKey: string) => void;
  /** When true (timed quizzes / diagnostic), keep blank scratch paper open and lock solver/reference/lab/copilot tabs. */
  examMode?: boolean;
}) {
  const resolvedLabNodeId = labNodeId !== undefined ? labNodeId : (reference?.id ?? null);
  const referenceAvailable = Boolean(reference) && !examMode;
  const labAvailable = Boolean(resolvedLabNodeId && hasConceptLab(resolvedLabNodeId)) && !examMode;
  const copilotAvailable = Boolean(copilot) && !examMode;
  const displayedTab = examMode
    ? "draw"
    : resolveWorkbenchTab(tab, referenceAvailable, copilotAvailable, labAvailable);
  const deltaMuCtx = useOptionalDeltaMuContext();
  const [labRemainingMissions, setLabRemainingMissions] = useState(0);
  const [labActivatedFor, setLabActivatedFor] = useState<string | null>(() =>
    displayedTab === "lab" && resolvedLabNodeId ? resolvedLabNodeId : null,
  );
  const [visitedTabs, setVisitedTabs] = useState<ReadonlySet<WorkbenchTab>>(
    () => new Set<WorkbenchTab>([displayedTab]),
  );
  const [stepsPadRows, setStepsPadRows] = useState<string[]>([]);

  useEffect(() => {
    setStepsPadRows([]);
  }, [problemKey]);

  useEffect(() => {
    setVisitedTabs((prev) => {
      if (prev.has(displayedTab)) return prev;
      const next = new Set(prev);
      next.add(displayedTab);
      return next;
    });
    if (displayedTab === "lab" && resolvedLabNodeId) {
      setLabActivatedFor(resolvedLabNodeId);
    }
  }, [displayedTab, resolvedLabNodeId]);

  const enrichedCopilot = useMemo<CopilotSessionContext | null>(() => {
    if (!copilot) return null;
    const prereqs = getPrerequisites(copilot.node.id);
    const masteryMap = deltaMuCtx?.state.mastery;
    const weakPrerequisites = prereqs
      .filter((pre) => {
        if (!masteryMap) return true;
        const m = masteryMap[pre.id];
        if (!m || m.status !== "mastered" || m.needsRepair) return true;
        return retrievability(m) < REVIEW_RETRIEVABILITY_FLOOR;
      })
      .slice(0, 4)
      .map((pre) => ({ id: pre.id, title: pre.shortTitle }));

    return {
      ...copilot,
      stepsPadRows: stepsPadRows.length > 0 ? stepsPadRows : copilot.stepsPadRows,
      weakPrerequisites:
        copilot.weakPrerequisites ?? (weakPrerequisites.length > 0 ? weakPrerequisites : undefined),
    };
  }, [copilot, deltaMuCtx?.state.mastery, stepsPadRows]);

  useEffect(() => {
    if (!labAvailable || !resolvedLabNodeId) {
      setLabRemainingMissions(0);
      return;
    }
    const progress = getNodeLabMissionProgress(resolvedLabNodeId, deltaMuCtx?.state);
    setLabRemainingMissions(progress?.remaining ?? 0);
  }, [labAvailable, resolvedLabNodeId, deltaMuCtx?.state, displayedTab]);

  const tabs: {
    id: WorkbenchTab;
    label: string;
    name: string;
    icon: LucideIcon;
    disabled: boolean;
  }[] = [
    { id: "draw", label: "Draw", name: "Draw", icon: PenTool, disabled: false },
    { id: "tools", label: "Calculator", name: "Tools", icon: Calculator, disabled: examMode },
    {
      id: "reference",
      label: "Reference",
      name: "Reference",
      icon: BookOpen,
      disabled: !referenceAvailable,
    },
    {
      id: "lab",
      label: "Visual",
      name: "Visual",
      icon: SlidersHorizontal,
      disabled: !labAvailable,
    },
    { id: "steps", label: "Steps", name: "Steps", icon: ListChecks, disabled: examMode },
    { id: "copilot", label: "Tutor", name: "Tutor", icon: Sparkles, disabled: !copilotAvailable },
  ];

  const preloadTab = (id: WorkbenchTab, disabled: boolean) => {
    if (disabled) return;
    if (id === "draw") preloadScratchpadCanvas();
    else if (id === "tools") preloadToolsPad();
    else if (id === "steps") preloadStepsPad();
    else if (id === "copilot") preloadCopilotPad();
    else if (id === "lab" && resolvedLabNodeId) preloadConceptLab(resolvedLabNodeId);
  };

  return (
    <section
      role="region"
      aria-label="Workbench"
      data-workbench="true"
      className="min-w-0 max-w-full rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-3.5 shadow-[var(--sheet-shadow)] sm:p-4"
    >
      <div
        role="tablist"
        aria-label="Workbench sections"
        onKeyDown={(event) =>
          handleTabListKeyDown(event, tabs, displayedTab, onTabChange, "workbench-tab")
        }
        className="grid max-w-full grid-cols-3 gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-1"
      >
        {tabs.map((item) => {
          const Icon = item.icon;
          const selected = !item.disabled && item.id === displayedTab;
          const showMissionDot = item.id === "lab" && !item.disabled && labRemainingMissions > 0;
          return (
            <button
              key={item.id}
              id={`workbench-tab-${item.id}`}
              type="button"
              role="tab"
              tabIndex={selected ? 0 : -1}
              aria-label={item.name}
              aria-selected={selected}
              aria-controls={`workbench-panel-${item.id}`}
              disabled={item.disabled}
              aria-disabled={item.disabled ? "true" : undefined}
              title={
                showMissionDot
                  ? `${labRemainingMissions} visual ${labRemainingMissions === 1 ? "check" : "checks"} ready`
                  : undefined
              }
              onPointerEnter={() => preloadTab(item.id, item.disabled)}
              onFocus={() => preloadTab(item.id, item.disabled)}
              onClick={() => {
                if (item.disabled) return;
                onTabChange(item.id);
              }}
              className={tabClass(selected, item.disabled)}
            >
              <Icon
                className={
                  selected
                    ? "h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
                    : "h-3.5 w-3.5 shrink-0 opacity-75"
                }
                aria-hidden
              />
              <span className="truncate">{item.label}</span>
              {showMissionDot ? (
                <span
                  data-testid="lab-tab-mission-indicator"
                  aria-hidden="true"
                  className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
                />
              ) : null}
            </button>
          );
        })}
      </div>
      <div
        id="workbench-panel-draw"
        role="tabpanel"
        aria-labelledby="workbench-tab-draw"
        hidden={displayedTab !== "draw"}
        className="mt-3.5 min-w-0 max-w-full"
      >
        {displayedTab === "draw" || visitedTabs.has("draw") ? (
          <LazyScratchpadCanvas
            paper={paper}
            onPaperChange={onPaperChange}
            problemKey={problemKey}
          />
        ) : null}
      </div>
      <div
        id="workbench-panel-steps"
        role="tabpanel"
        aria-labelledby="workbench-tab-steps"
        hidden={displayedTab !== "steps"}
        className="mt-3.5 min-w-0 max-w-full"
      >
        {!examMode && (displayedTab === "steps" || visitedTabs.has("steps")) ? (
          <LazyStepsPad
            key={problemKey}
            active={displayedTab === "steps"}
            onUseAnswer={onUseAnswer}
            onRowsChange={setStepsPadRows}
            problemPrompt={copilot?.problem.prompt}
            onAskTutor={copilotAvailable ? () => onTabChange("copilot") : undefined}
          />
        ) : null}
      </div>
      <div
        id="workbench-panel-tools"
        role="tabpanel"
        aria-labelledby="workbench-tab-tools"
        hidden={displayedTab !== "tools"}
        className="mt-3.5 min-w-0 max-w-full overflow-x-hidden"
      >
        {!examMode && (displayedTab === "tools" || visitedTabs.has("tools")) ? (
          <LazyToolsPad key={problemKey} onUseAnswer={onUseAnswer} graphPreset={graphPreset} />
        ) : null}
      </div>
      <div
        id="workbench-panel-reference"
        role="tabpanel"
        aria-labelledby="workbench-tab-reference"
        hidden={displayedTab !== "reference"}
        className="mt-3.5 min-w-0 max-w-full overflow-x-hidden"
      >
        {reference && referenceAvailable ? (
          <div className="min-w-0 max-w-full overflow-x-hidden lg:max-h-[min(70vh,40rem)] lg:overflow-y-auto">
            <ReferencePad node={reference} />
          </div>
        ) : null}
      </div>
      <div
        id="workbench-panel-lab"
        role="tabpanel"
        aria-labelledby="workbench-tab-lab"
        hidden={displayedTab !== "lab"}
        className="mt-3.5 min-w-0 max-w-full overflow-x-hidden"
      >
        {labAvailable &&
        resolvedLabNodeId &&
        (displayedTab === "lab" || labActivatedFor === resolvedLabNodeId) ? (
          <div className="min-w-0 max-w-full overflow-x-hidden lg:max-h-[min(74vh,46rem)] lg:overflow-y-auto">
            <ConceptLabSidePanelProvider value={true}>
              <ConceptLab key={resolvedLabNodeId} nodeId={resolvedLabNodeId} />
            </ConceptLabSidePanelProvider>
          </div>
        ) : null}
      </div>
      <div
        id="workbench-panel-copilot"
        role="tabpanel"
        aria-labelledby="workbench-tab-copilot"
        hidden={displayedTab !== "copilot"}
        className="mt-3.5 min-w-0 max-w-full overflow-x-hidden"
      >
        {enrichedCopilot &&
        copilotAvailable &&
        (displayedTab === "copilot" || visitedTabs.has("copilot")) ? (
          <LazyCopilotPad
            key={problemKey}
            context={enrichedCopilot}
            onAssist={onCopilotAssist}
            onCodexPin={onCodexPin}
            onOpenLabTab={labAvailable ? () => onTabChange("lab") : undefined}
          />
        ) : null}
      </div>
    </section>
  );
}
