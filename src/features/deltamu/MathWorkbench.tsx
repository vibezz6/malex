"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import {
  ArrowLeftRight,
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
import {
  clampSplitPct,
  DEFAULT_DOCK_HEIGHT,
  DEFAULT_SPLIT_PCT,
  DEFAULT_WORKBENCH_SIDE,
  MAX_SPLIT_PCT,
  MIN_SPLIT_PCT,
  resolveWorkbenchTab,
  type WorkbenchDockHeight,
  type WorkbenchSide,
  type WorkbenchTab,
} from "./workbenchPrefs";

interface WorkbenchLayoutContextValue {
  side: WorkbenchSide;
  onToggleSide?: () => void;
}

const WorkbenchLayoutContext = createContext<WorkbenchLayoutContextValue>({
  side: DEFAULT_WORKBENCH_SIDE,
});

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
  splitPct,
  onSplitPctChange,
  side,
  onToggleSide,
  dockHeight,
  onDockHeightChange,
}: {
  open: boolean;
  spacing: "space-y-5" | "space-y-6";
  header: ReactNode;
  children: ReactNode;
  workbench: ReactNode;
  onClose?: () => void;
  /** Compact problem reminder pinned inside the mobile (< 768px) bottom-sheet header. */
  promptRecap?: ReactNode;
  /** Problem pane width percentage (42..68) on PC & iPad Landscape (>= 1024px). */
  splitPct?: number;
  onSplitPctChange?: (pct: number) => void;
  /** Workbench side placement on PC & iPad Landscape (>= 1024px). */
  side?: WorkbenchSide;
  onToggleSide?: () => void;
  /** iPad Portrait (768-1023px) docked bottom deck snap height. */
  dockHeight?: WorkbenchDockHeight;
  onDockHeightChange?: (height: WorkbenchDockHeight) => void;
}) {
  const drawerRef = useRef<HTMLElement | null>(null);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const draggingSplitRef = useRef<number | null>(null);
  const dockDragRef = useRef<{ pointerId: number; startY: number; moved: boolean } | null>(null);
  const dockJustDraggedRef = useRef(false);

  const [isMobileSheet, setIsMobileSheet] = useState(false);
  const [internalSplitPct, setInternalSplitPct] = useState(DEFAULT_SPLIT_PCT);
  const [internalSide, setInternalSide] = useState<WorkbenchSide>(DEFAULT_WORKBENCH_SIDE);
  const [internalDockHeight, setInternalDockHeight] =
    useState<WorkbenchDockHeight>(DEFAULT_DOCK_HEIGHT);

  const activeSplitPct = clampSplitPct(splitPct ?? internalSplitPct);
  const activeSide: WorkbenchSide = side ?? internalSide;
  const activeDockHeight: WorkbenchDockHeight = dockHeight ?? internalDockHeight;

  const commitSplitPct = (next: number) => {
    const clamped = clampSplitPct(next);
    if (onSplitPctChange) onSplitPctChange(clamped);
    else setInternalSplitPct(clamped);
  };

  const handleToggleSide = () => {
    if (onToggleSide) onToggleSide();
    else setInternalSide((prev) => (prev === "right" ? "left" : "right"));
  };

  const commitDockHeight = (next: WorkbenchDockHeight) => {
    if (onDockHeightChange) onDockHeightChange(next);
    else setInternalDockHeight(next);
  };

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    // Strictly mobile (< 768px) uses modal bottom sheet; 768-1023px iPad Portrait uses non-modal docked deck.
    const mq = window.matchMedia("(max-width: 767px)");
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

  const handleSplitPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    draggingSplitRef.current = event.pointerId;
    if (typeof event.currentTarget.setPointerCapture === "function") {
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Synthetic pointer events in tests may not register an active pointer id
      }
    }
    event.preventDefault();
  };

  const handleSplitPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (draggingSplitRef.current !== event.pointerId) return;
    const container = splitContainerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0) return;
    const rawPct =
      activeSide === "left"
        ? ((rect.right - event.clientX) / rect.width) * 100
        : ((event.clientX - rect.left) / rect.width) * 100;
    commitSplitPct(rawPct);
  };

  const handleSplitPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (draggingSplitRef.current !== event.pointerId) return;
    draggingSplitRef.current = null;
    if (
      typeof event.currentTarget.hasPointerCapture === "function" &&
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleSplitKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      commitSplitPct(activeSide === "left" ? activeSplitPct + 4 : activeSplitPct - 4);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      commitSplitPct(activeSide === "left" ? activeSplitPct - 4 : activeSplitPct + 4);
    } else if (event.key === "Home") {
      event.preventDefault();
      commitSplitPct(MIN_SPLIT_PCT);
    } else if (event.key === "End") {
      event.preventDefault();
      commitSplitPct(MAX_SPLIT_PCT);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      commitSplitPct(DEFAULT_SPLIT_PCT);
    }
  };

  const handleDockPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dockDragRef.current = { pointerId: event.pointerId, startY: event.clientY, moved: false };
    if (typeof event.currentTarget.setPointerCapture === "function") {
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore synthetic test pointers
      }
    }
  };

  const handleDockPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dockDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const deltaY = event.clientY - drag.startY;
    if (deltaY <= -24) {
      drag.moved = true;
      commitDockHeight("tall");
    } else if (deltaY >= 24) {
      drag.moved = true;
      commitDockHeight("compact");
    }
  };

  const handleDockPointerEnd = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dockDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.moved) dockJustDraggedRef.current = true;
    dockDragRef.current = null;
    if (
      typeof event.currentTarget.hasPointerCapture === "function" &&
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const layoutContextValue = useMemo<WorkbenchLayoutContextValue>(
    () => ({ side: activeSide, onToggleSide: handleToggleSide }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeSide, onToggleSide],
  );

  return (
    <WorkbenchLayoutContext.Provider value={layoutContextValue}>
      <div
        data-workbench-layout={open ? "open" : "closed"}
        data-workbench-side={activeSide}
        className={
          open
            ? "flex min-h-dvh w-full min-w-0 max-w-full flex-col overflow-x-hidden bg-[var(--bg)] md:h-dvh md:overflow-hidden"
            : "flex min-h-dvh w-full min-w-0 max-w-full flex-col overflow-x-hidden bg-[var(--bg)]"
        }
      >
        <header className="sticky top-0 z-[var(--z-sticky)] shrink-0 border-b border-[var(--hairline)] bg-[var(--surface)]/95 backdrop-blur-sm">
          <div className="flex min-h-12 min-w-0 max-w-full items-center gap-2 px-3 sm:px-5">
            {header}
          </div>
        </header>
        <div
          ref={splitContainerRef}
          style={open ? ({ "--wb-split": `${activeSplitPct}%` } as CSSProperties) : undefined}
          className={
            open
              ? [
                  "grid min-w-0 flex-1 grid-cols-1",
                  "md:flex md:min-h-0 md:flex-col md:overflow-hidden",
                  "lg:grid lg:h-[calc(100dvh-3rem)] lg:min-h-0 lg:overflow-hidden",
                  activeSide === "left"
                    ? "lg:grid-cols-[minmax(0,1fr)_8px_minmax(0,var(--wb-split,55%))]"
                    : "lg:grid-cols-[minmax(0,var(--wb-split,55%))_8px_minmax(0,1fr)]",
                ].join(" ")
              : "min-w-0 flex-1"
          }
        >
          <div
            data-testid="workbench-main-pane"
            className={[
              `min-w-0 max-w-full px-3 py-3 sm:px-6 sm:py-8 landscape-compact:px-4 landscape-compact:py-2.5 ${spacing}`,
              open
                ? [
                    "md:min-h-0 md:flex-1 md:overflow-y-auto md:overscroll-contain",
                    "lg:h-full lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain",
                    activeSide === "left" ? "lg:order-3" : "lg:order-1",
                  ].join(" ")
                : "",
            ].join(" ")}
          >
            {children}
          </div>

          {open ? (
            <>
              {/* Desktop & iPad Landscape draggable split divider (>= 1024px) */}
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize study panes"
                aria-valuenow={activeSplitPct}
                aria-valuemin={MIN_SPLIT_PCT}
                aria-valuemax={MAX_SPLIT_PCT}
                tabIndex={0}
                data-testid="workbench-split-divider"
                title="Drag to resize panes · Double-click to reset"
                onPointerDown={handleSplitPointerDown}
                onPointerMove={handleSplitPointerMove}
                onPointerUp={handleSplitPointerEnd}
                onPointerCancel={handleSplitPointerEnd}
                onDoubleClick={() => commitSplitPct(DEFAULT_SPLIT_PCT)}
                onKeyDown={handleSplitKeyDown}
                className="group relative hidden touch-none select-none cursor-col-resize items-center justify-center border-x border-[var(--hairline)]/80 bg-[var(--surface-2)]/60 outline-none transition-colors hover:bg-[var(--accent-soft)]/70 focus-visible:bg-[var(--accent-soft)] lg:order-2 lg:flex"
              >
                <span
                  aria-hidden="true"
                  className="h-10 w-1 rounded-full bg-[var(--hairline)] transition-colors group-hover:bg-[var(--accent)] group-focus-visible:bg-[var(--accent)]"
                />
              </div>

              {/* Mobile (< 768px) blocking backdrop — untouched on phones, hidden on iPad & PC */}
              {onClose ? (
                <div
                  aria-hidden="true"
                  data-testid="mobile-workbench-backdrop"
                  onClick={onClose}
                  className="fixed inset-0 z-[var(--z-backdrop)] bg-[var(--ink)]/25 backdrop-blur-[1px] md:hidden"
                />
              ) : null}

              <aside
                ref={drawerRef}
                data-testid="workbench-drawer"
                data-dock-height={activeDockHeight}
                data-side={activeSide}
                role={isMobileSheet ? "dialog" : undefined}
                aria-modal={isMobileSheet ? "true" : undefined}
                aria-label="Workbench"
                tabIndex={isMobileSheet ? -1 : undefined}
                className={[
                  // Mobile (< 768px): modal bottom sheet (unchanged)
                  "overscroll-contain fixed inset-x-0 bottom-0 z-[var(--z-sheet)] flex max-h-[82dvh] min-w-0 max-w-full flex-col rounded-t-2xl border-t border-[var(--hairline)] bg-[var(--bg)] shadow-[0_-12px_36px_-14px_rgba(27,21,24,0.22)] outline-none",
                  // iPad Portrait (768-1023px): non-modal docked bottom study deck
                  "md:static md:inset-auto md:z-auto md:flex md:shrink-0 md:flex-col md:rounded-none md:border-t md:border-[var(--hairline)] md:bg-[var(--surface-2)]/75 md:shadow-[0_-4px_20px_-10px_rgba(27,21,24,0.12)]",
                  activeDockHeight === "tall"
                    ? "md:h-[48dvh] md:max-h-[48dvh]"
                    : "md:h-[36dvh] md:max-h-[36dvh]",
                  // PC & iPad Landscape (>= 1024px): full-height independent-scroll side pane
                  "lg:static lg:inset-auto lg:z-auto lg:flex lg:h-full lg:min-h-0 lg:max-h-none lg:flex-col lg:overflow-hidden lg:rounded-none lg:border-t-0 lg:bg-[var(--surface-2)]/60 lg:p-3.5 lg:shadow-none",
                  activeSide === "left" ? "lg:order-1" : "lg:order-3",
                ].join(" ")}
              >
                {/* Mobile (< 768px) sheet header with prompt recap & Close button */}
                <div className="shrink-0 border-b border-[var(--hairline)] bg-[var(--surface)] px-3.5 pt-2 pb-2.5 md:hidden">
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

                {/* iPad Portrait (768-1023px) tactile non-modal dock resize handle */}
                <div
                  data-testid="workbench-dock-bar"
                  className="hidden shrink-0 items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--surface)] px-3 py-1 md:flex lg:hidden"
                >
                  <button
                    type="button"
                    data-testid="workbench-dock-handle"
                    aria-label={
                      activeDockHeight === "tall"
                        ? "Study deck height 48%. Tap or drag to snap to 36%"
                        : "Study deck height 36%. Tap or drag to snap to 48%"
                    }
                    aria-pressed={activeDockHeight === "tall"}
                    onPointerDown={handleDockPointerDown}
                    onPointerMove={handleDockPointerMove}
                    onPointerUp={handleDockPointerEnd}
                    onPointerCancel={handleDockPointerEnd}
                    onClick={() => {
                      if (dockJustDraggedRef.current) {
                        dockJustDraggedRef.current = false;
                        return;
                      }
                      commitDockHeight(activeDockHeight === "tall" ? "compact" : "tall");
                    }}
                    className="inline-flex min-h-9 flex-1 touch-none items-center justify-center gap-2 rounded-[var(--radius)] px-3 text-[11px] font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] tablet-touch:min-h-11"
                  >
                    <span
                      className="h-1.5 w-10 rounded-full bg-[var(--hairline)]"
                      aria-hidden="true"
                    />
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em]">
                      {activeDockHeight === "tall" ? "Expanded · 48%" : "Compact · 36%"}
                    </span>
                  </button>
                  {onClose ? (
                    <button
                      type="button"
                      data-testid="workbench-dock-close"
                      aria-label="Hide workbench"
                      onClick={onClose}
                      className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] tablet-touch:min-h-11"
                    >
                      Hide
                    </button>
                  ) : null}
                </div>

                {/* Workbench body with independent scroll inside docked deck & side pane */}
                <div
                  data-testid="workbench-scroll-pane"
                  className="overscroll-contain flex min-h-0 min-w-0 max-w-full flex-1 flex-col overflow-y-auto overflow-x-hidden p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:p-3 lg:p-0"
                >
                  {workbench}
                </div>
              </aside>
            </>
          ) : null}
        </div>
      </div>
    </WorkbenchLayoutContext.Provider>
  );
}

function tabClass(selected: boolean, disabled: boolean): string {
  const base =
    "relative inline-flex min-h-11 min-w-0 w-full items-center justify-center gap-1.5 rounded-[calc(var(--radius)-2px)] border px-2 text-[11px] font-medium outline-none transition-colors focus-visible:shadow-[var(--focus-ring)] sm:min-h-9 sm:text-xs @[460px]:gap-1 @[460px]:px-1 @[460px]:text-[11px] @[540px]:px-1.5 @[540px]:text-xs tablet-touch:min-h-11";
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
  const { side, onToggleSide } = useContext(WorkbenchLayoutContext);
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
    shortLabel: string;
    name: string;
    icon: LucideIcon;
    disabled: boolean;
  }[] = [
    { id: "draw", label: "Draw", shortLabel: "Draw", name: "Draw", icon: PenTool, disabled: false },
    {
      id: "tools",
      label: "Calculator",
      shortLabel: "Calc",
      name: "Tools",
      icon: Calculator,
      disabled: examMode,
    },
    {
      id: "reference",
      label: "Reference",
      shortLabel: "Ref",
      name: "Reference",
      icon: BookOpen,
      disabled: !referenceAvailable,
    },
    {
      id: "lab",
      label: "Visual",
      shortLabel: "Visual",
      name: "Visual",
      icon: SlidersHorizontal,
      disabled: !labAvailable,
    },
    {
      id: "steps",
      label: "Steps",
      shortLabel: "Steps",
      name: "Steps",
      icon: ListChecks,
      disabled: examMode,
    },
    {
      id: "copilot",
      label: "Tutor",
      shortLabel: "Tutor",
      name: "Tutor",
      icon: Sparkles,
      disabled: !copilotAvailable,
    },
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
      className="@container flex min-h-full min-w-0 max-w-full flex-col rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-3.5 shadow-[var(--sheet-shadow)] sm:p-4"
    >
      <div className="flex shrink-0 items-center gap-1.5">
        <div
          role="tablist"
          aria-label="Workbench sections"
          onKeyDown={(event) =>
            handleTabListKeyDown(event, tabs, displayedTab, onTabChange, "workbench-tab")
          }
          className="grid min-w-0 max-w-full flex-1 grid-cols-3 gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-1 @[460px]:grid-cols-6"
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
                      ? "h-3.5 w-3.5 shrink-0 text-[var(--accent)] @[460px]:h-3 @[460px]:w-3 @[540px]:h-3.5 @[540px]:w-3.5"
                      : "h-3.5 w-3.5 shrink-0 opacity-75 @[460px]:h-3 @[460px]:w-3 @[540px]:h-3.5 @[540px]:w-3.5"
                  }
                  aria-hidden
                />
                {item.shortLabel !== item.label ? (
                  <>
                    <span className="truncate @[460px]:hidden">{item.label}</span>
                    <span className="hidden truncate @[460px]:inline">{item.shortLabel}</span>
                  </>
                ) : (
                  <span className="truncate">{item.label}</span>
                )}
                {showMissionDot ? (
                  <span
                    data-testid="lab-tab-mission-indicator"
                    aria-hidden="true"
                    className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)] @[460px]:absolute @[460px]:right-1 @[460px]:top-1 @[540px]:static"
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        {onToggleSide ? (
          <button
            type="button"
            data-testid="workbench-flip-sides"
            aria-label={
              side === "right" ? "Move workbench to left side" : "Move workbench to right side"
            }
            aria-pressed={side === "left"}
            title={side === "right" ? "Flip workbench to left" : "Flip workbench to right"}
            onClick={onToggleSide}
            className="hidden min-h-9 min-w-9 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] text-[var(--muted)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] lg:inline-flex tablet-touch:min-h-11 tablet-touch:min-w-11"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
          </button>
        ) : null}
      </div>

      <div
        id="workbench-panel-draw"
        role="tabpanel"
        aria-labelledby="workbench-tab-draw"
        hidden={displayedTab !== "draw"}
        className={
          displayedTab === "draw"
            ? "mt-3.5 flex min-h-0 min-w-0 max-w-full flex-1 flex-col"
            : "hidden"
        }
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
          <div className="min-w-0 max-w-full overflow-x-hidden">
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
          <div className="min-w-0 max-w-full overflow-x-hidden">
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
