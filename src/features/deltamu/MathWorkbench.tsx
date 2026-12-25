"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { handleTabListKeyDown } from "@/lib/a11y/tabKeyNav";
import { useDialogFocus } from "@/lib/a11y/useDialogFocus";
import { ConceptLab, preloadConceptLab } from "./ConceptLab";
import { ConceptLabSidePanelProvider } from "./ConceptLabShell";
import { hasConceptLab } from "./conceptLabRegistry";
import { useOptionalDeltaMuContext } from "./DeltaMuContext";
import { getPrerequisites } from "./graph";
import { getNodeLabMissionProgress } from "./labMissionRegistry";
import { retrievability, REVIEW_RETRIEVABILITY_FLOOR } from "./mastery";
import { CopilotPad, type CopilotSessionContext } from "./CopilotPad";
import { ReferencePad } from "./ReferencePad";
import { StepsPad } from "./StepsPad";
import { extractStartingMathFromPrompt } from "./stepCheck";
import { ToolsPad } from "./ToolsPad";
import type { CopilotHintTier } from "./copilotEngine";
import {
  createScratchpadState,
  resolveScratchPalette,
  scratchpadReducer,
  strokesToPaint,
  type ScratchAction,
  type ScratchInk,
  type ScratchpadState,
  type ScratchPalette,
  type ScratchPaper,
  type ScratchPoint,
  type ScratchStroke,
  type ScratchTool,
} from "./scratchpad";
import type { GeneratedProblem, KnowledgeNode } from "./types";
import { resolveWorkbenchTab, type WorkbenchTab } from "./workbenchPrefs";

const ERASER_MASK = "rgba(0, 0, 0, 1)";

const INK_LABELS: Record<ScratchInk, string> = {
  ink: "Black",
  accent: "Rose",
  ok: "Green",
};

function pointerPoints(canvas: HTMLCanvasElement, event: PointerEvent): ScratchPoint[] {
  const rect = canvas.getBoundingClientRect();
  const coalesced = typeof event.getCoalescedEvents === "function" ? event.getCoalescedEvents() : [];
  const samples = coalesced.length > 0 ? coalesced : [event];
  return samples.map((sample) => ({
    x: sample.clientX - rect.left,
    y: sample.clientY - rect.top,
    pressure: typeof sample.pressure === "number" ? sample.pressure : undefined,
  }));
}

function pressureWidth(tool: ScratchTool, pressure: number | undefined): number {
  const base = tool === "eraser" ? 18 : 2.4;
  const amount = pressure == null || pressure <= 0 ? 0.5 : Math.min(pressure, 1);
  return Math.max(1, base * (0.35 + amount * 1.05));
}

function inkColor(ink: ScratchInk, palette: ScratchPalette): string {
  if (ink === "accent") return palette.accent;
  if (ink === "ok") return palette.ok;
  return palette.ink;
}

function drawStroke(ctx: CanvasRenderingContext2D, stroke: ScratchStroke, palette: ScratchPalette) {
  const erasing = stroke.tool === "eraser";
  const color = erasing ? ERASER_MASK : inkColor(stroke.ink, palette);
  if (!color) return;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalCompositeOperation = erasing ? "destination-out" : "source-over";
  ctx.strokeStyle = color;
  ctx.fillStyle = color;

  const [first, ...rest] = stroke.points;
  if (!first) {
    ctx.restore();
    return;
  }
  if (rest.length === 0) {
    const radius = Math.max(0.8, pressureWidth(stroke.tool, first.pressure) / 2);
    ctx.beginPath();
    ctx.arc(first.x, first.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  let previous = first;
  for (const point of rest) {
    ctx.beginPath();
    ctx.lineWidth = pressureWidth(stroke.tool, point.pressure ?? previous.pressure);
    ctx.moveTo(previous.x, previous.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    previous = point;
  }
  ctx.restore();
}

function drawPaper(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  paper: ScratchPaper,
  palette: ScratchPalette,
) {
  if (paper === "blank") return;
  if (paper === "dots") {
    const color = palette.muted || palette.hairline;
    if (!color) return;
    ctx.save();
    ctx.globalAlpha = 0.36;
    ctx.fillStyle = color;
    const step = 18;
    for (let y = step; y < height; y += step) {
      for (let x = step; x < width; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  const gridColor = palette.hairline || palette.muted;
  const axisColor = palette.muted || palette.ink || palette.hairline;
  if (!axisColor) return;
  ctx.save();
  const midX = Math.round(width / 2) + 0.5;
  const midY = Math.round(height / 2) + 0.5;
  const tick = 24;
  if (gridColor) {
    ctx.strokeStyle = gridColor;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = midX + tick; x < width - 8; x += tick) {
      ctx.moveTo(x, 8);
      ctx.lineTo(x, height - 8);
    }
    for (let x = midX - tick; x > 8; x -= tick) {
      ctx.moveTo(x, 8);
      ctx.lineTo(x, height - 8);
    }
    for (let y = midY + tick; y < height - 8; y += tick) {
      ctx.moveTo(8, y);
      ctx.lineTo(width - 8, y);
    }
    for (let y = midY - tick; y > 8; y -= tick) {
      ctx.moveTo(8, y);
      ctx.lineTo(width - 8, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 0.75;
  ctx.strokeStyle = axisColor;
  ctx.fillStyle = axisColor;
  ctx.lineWidth = 1.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(midX, 10);
  ctx.lineTo(midX, height - 10);
  ctx.moveTo(10, midY);
  ctx.lineTo(width - 10, midY);
  ctx.stroke();
  for (let x = midX + tick; x < width - 12; x += tick) ctx.fillRect(x - 0.5, midY - 3, 1, 6);
  for (let x = midX - tick; x > 12; x -= tick) ctx.fillRect(x - 0.5, midY - 3, 1, 6);
  for (let y = midY + tick; y < height - 12; y += tick) ctx.fillRect(midX - 3, y - 0.5, 6, 1);
  for (let y = midY - tick; y > 12; y -= tick) ctx.fillRect(midX - 3, y - 0.5, 6, 1);
  ctx.font = "10px ui-monospace, monospace";
  ctx.fillText("x", width - 18, midY - 6);
  ctx.fillText("y", midX + 6, 18);
  ctx.restore();
}

function paintCanvas(
  canvas: HTMLCanvasElement,
  cssWidth: number,
  cssHeight: number,
  state: ScratchpadState,
  paper: ScratchPaper,
  bufferRef: { current: HTMLCanvasElement | null },
) {
  if (cssWidth < 2 || cssHeight < 2) return;
  const raw = window.devicePixelRatio;
  const dpr = Math.min(typeof raw === "number" && raw > 0 ? raw : 1, 2);
  const bufW = Math.max(1, Math.round(cssWidth * dpr));
  const bufH = Math.max(1, Math.round(cssHeight * dpr));
  if (canvas.width !== bufW) canvas.width = bufW;
  if (canvas.height !== bufH) canvas.height = bufH;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const palette = resolveScratchPalette((name) =>
    getComputedStyle(document.documentElement).getPropertyValue(name),
  );

  let buffer = bufferRef.current;
  if (!buffer) {
    buffer = document.createElement("canvas");
    bufferRef.current = buffer;
  }
  if (buffer.width !== bufW) buffer.width = bufW;
  if (buffer.height !== bufH) buffer.height = bufH;
  const off = buffer.getContext("2d");
  if (!off) return;

  off.setTransform(1, 0, 0, 1, 0, 0);
  off.clearRect(0, 0, buffer.width, buffer.height);
  off.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (const stroke of strokesToPaint(state)) drawStroke(off, stroke, palette);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawPaper(ctx, cssWidth, cssHeight, paper, palette);
  ctx.drawImage(buffer, 0, 0, cssWidth, cssHeight);
}

function drawButtonClass(pressed: boolean): string {
  return [
    "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius)] border px-2.5 text-xs font-medium transition-colors sm:min-h-9 sm:min-w-9",
    "outline-none focus-visible:shadow-[var(--focus-ring)] disabled:cursor-not-allowed disabled:opacity-45",
    pressed
      ? "border-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))] bg-[var(--accent-soft)] text-[var(--accent-text)]"
      : "border-[var(--hairline)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)] disabled:hover:border-[var(--hairline)] disabled:hover:text-[var(--muted)]",
  ].join(" ");
}

function PenSwatch({ token }: { token: ScratchInk }) {
  const tone =
    token === "accent" ? "bg-[var(--accent)]" : token === "ok" ? "bg-[var(--ok)]" : "bg-[var(--ink)]";
  return <span className={`inline-block h-2.5 w-2.5 rounded-full ${tone}`} aria-hidden />;
}

function AtelierScratchpadCanvas({
  paper,
  onPaperChange,
  problemKey,
}: {
  paper: ScratchPaper;
  onPaperChange: (paper: ScratchPaper) => void;
  problemKey: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bufferRef = useRef<HTMLCanvasElement | null>(null);
  const pointerId = useRef<number | null>(null);
  const paperRef = useRef(paper);
  const problemKeyRef = useRef(problemKey);
  const [model, setModel] = useState(() => createScratchpadState({ paper }));
  const modelRef = useRef(model);
  paperRef.current = paper;

  const drawRef = useRef(() => {});
  drawRef.current = () => {
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    if (!frame || !canvas) return;
    paintCanvas(canvas, frame.clientWidth, frame.clientHeight, modelRef.current, paperRef.current, bufferRef);
  };

  const commit = useCallback((action: ScratchAction) => {
    const next = scratchpadReducer(modelRef.current, action);
    if (next === modelRef.current) return;
    modelRef.current = next;
    setModel(next);
    drawRef.current();
  }, []);

  useEffect(() => {
    commit({ type: "paper", paper });
  }, [commit, paper]);

  useEffect(() => {
    if (problemKeyRef.current === problemKey) return;
    problemKeyRef.current = problemKey;
    commit({ type: "resetForProblem" });
  }, [commit, problemKey]);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const redraw = () => drawRef.current();
    const observer = new ResizeObserver(redraw);
    observer.observe(frame);
    window.addEventListener("resize", redraw);

    const root = document.documentElement;
    const theme = new MutationObserver(redraw);
    theme.observe(root, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-palette"] });

    let media: MediaQueryList | null = null;
    try {
      media = window.matchMedia("(prefers-color-scheme: dark)");
      media.addEventListener("change", redraw);
    } catch {
      media = null;
    }

    redraw();
    return () => {
      observer.disconnect();
      theme.disconnect();
      window.removeEventListener("resize", redraw);
      media?.removeEventListener("change", redraw);
    };
  }, []);

  const endPointer = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (pointerId.current !== event.pointerId) return;
    pointerId.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    commit({ type: "end" });
  };

  return (
    <div className="min-w-0 max-w-full space-y-2.5">
      <div className="flex max-w-full flex-wrap items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-1.5">
        <button
          type="button"
          aria-pressed={model.tool === "pen"}
          onClick={() => commit({ type: "tool", tool: "pen" })}
          className={drawButtonClass(model.tool === "pen")}
        >
          Pen
        </button>
        <button
          type="button"
          aria-pressed={model.tool === "eraser"}
          onClick={() => commit({ type: "tool", tool: "eraser" })}
          className={drawButtonClass(model.tool === "eraser")}
        >
          Eraser
        </button>
        {(["ink", "accent", "ok"] as const).map((token) => (
          <button
            key={token}
            type="button"
            aria-pressed={model.ink === token}
            onClick={() => commit({ type: "ink", ink: token })}
            className={drawButtonClass(model.ink === token)}
          >
            <PenSwatch token={token} />
            <span>{INK_LABELS[token]}</span>
          </button>
        ))}
        {(
          [
            ["blank", "Blank"],
            ["dots", "Dot grid"],
            ["axes", "XY axes"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={paper === value}
            onClick={() => onPaperChange(value)}
            className={drawButtonClass(paper === value)}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          disabled={model.undo.length === 0}
          onClick={() => commit({ type: "undo" })}
          className={drawButtonClass(false)}
        >
          Undo
        </button>
        <button
          type="button"
          disabled={model.redo.length === 0}
          onClick={() => commit({ type: "redo" })}
          className={drawButtonClass(false)}
        >
          Redo
        </button>
        <button
          type="button"
          disabled={model.strokes.length === 0 && !model.draft}
          onClick={() => commit({ type: "clear" })}
          className={drawButtonClass(false)}
        >
          Clear
        </button>
      </div>

      <div
        ref={frameRef}
        data-testid="scratchpad-paper-surface"
        data-paper={paper}
        className="relative h-64 w-full max-w-full overflow-hidden rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] sm:h-72"
      >
        <canvas
          ref={canvasRef}
          aria-label="Scratchpad drawing canvas"
          tabIndex={-1}
          className="absolute inset-0 h-full w-full max-w-full touch-none outline-none"
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            const canvas = event.currentTarget;
            pointerId.current = event.pointerId;
            canvas.setPointerCapture(event.pointerId);
            canvas.focus({ preventScroll: true });
            event.preventDefault();
            const [first, ...rest] = pointerPoints(canvas, event.nativeEvent);
            if (!first) return;
            commit({ type: "begin", point: first });
            for (const point of rest) commit({ type: "extend", point });
          }}
          onPointerMove={(event) => {
            if (pointerId.current !== event.pointerId) return;
            for (const point of pointerPoints(event.currentTarget, event.nativeEvent)) {
              commit({ type: "extend", point });
            }
          }}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
        />
      </div>
    </div>
  );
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
      onClick={onClick}
      className={
        pressed
          ? "inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_40%,var(--hairline))] bg-[var(--accent-soft)] px-3 text-xs font-medium text-[var(--accent-text)] outline-none transition-colors focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
          : "inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius)] border border-transparent bg-transparent px-3 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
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
        <div className={`min-w-0 max-w-full px-3 py-3.5 sm:px-6 sm:py-8 ${spacing}`}>{children}</div>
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
                <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-[var(--hairline)]" aria-hidden="true" />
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
    "inline-flex min-h-11 shrink-0 items-center rounded-[calc(var(--radius)-2px)] px-3 text-xs font-medium outline-none transition-colors focus-visible:shadow-[var(--focus-ring)] sm:min-h-10";
  if (disabled) {
    return `${base} cursor-not-allowed text-[var(--muted)]/50`;
  }
  if (selected) {
    return `${base} border border-[color-mix(in_srgb,var(--accent)_30%,var(--hairline))] bg-[var(--accent-soft)] text-[var(--accent-text)]`;
  }
  return `${base} border border-transparent text-[var(--muted)] hover:text-[var(--ink)]`;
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
  const [stepsPadRows, setStepsPadRows] = useState<string[]>([]);
  const startingExpression = useMemo(
    () => extractStartingMathFromPrompt(copilot?.problem.prompt),
    [copilot?.problem.prompt],
  );

  useEffect(() => {
    setStepsPadRows([]);
  }, [problemKey]);

  useEffect(() => {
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
  const tabs: { id: WorkbenchTab; label: string; name: string; disabled: boolean }[] = [
    { id: "draw", label: "Draw", name: "Draw", disabled: false },
    { id: "tools", label: "Calculator", name: "Tools", disabled: examMode },
    { id: "reference", label: "Reference", name: "Reference", disabled: !referenceAvailable },
    { id: "lab", label: "Visual", name: "Visual", disabled: !labAvailable },
    { id: "steps", label: "Steps", name: "Steps", disabled: examMode },
    { id: "copilot", label: "Tutor", name: "Tutor", disabled: !copilotAvailable },
  ];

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
        className="flex max-w-full flex-wrap items-center gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-1"
      >
        {tabs.map((item) => {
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
              onPointerEnter={() => {
                if (item.id === "lab" && !item.disabled && resolvedLabNodeId) {
                  preloadConceptLab(resolvedLabNodeId);
                }
              }}
              onFocus={() => {
                if (item.id === "lab" && !item.disabled && resolvedLabNodeId) {
                  preloadConceptLab(resolvedLabNodeId);
                }
              }}
              onClick={() => {
                if (item.disabled) return;
                onTabChange(item.id);
              }}
              className={tabClass(selected, item.disabled)}
            >
              <span>{item.label}</span>
              {showMissionDot ? (
                <span
                  data-testid="lab-tab-mission-indicator"
                  aria-hidden="true"
                  className="ml-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
                />
              ) : null}
            </button>
          );
        })}
      </div>
      <div id="workbench-panel-draw" role="tabpanel" aria-labelledby="workbench-tab-draw" hidden={displayedTab !== "draw"} className="mt-3.5 min-w-0 max-w-full">
        <AtelierScratchpadCanvas paper={paper} onPaperChange={onPaperChange} problemKey={problemKey} />
      </div>
      <div id="workbench-panel-steps" role="tabpanel" aria-labelledby="workbench-tab-steps" hidden={displayedTab !== "steps"} className="mt-3.5 min-w-0 max-w-full">
        <StepsPad
          key={problemKey}
          active={displayedTab === "steps"}
          onUseAnswer={onUseAnswer}
          onRowsChange={setStepsPadRows}
          startingExpression={startingExpression}
          onAskTutor={copilotAvailable ? () => onTabChange("copilot") : undefined}
        />
      </div>
      <div id="workbench-panel-tools" role="tabpanel" aria-labelledby="workbench-tab-tools" hidden={displayedTab !== "tools"} className="mt-3.5 min-w-0 max-w-full overflow-x-hidden">
        <ToolsPad key={problemKey} onUseAnswer={onUseAnswer} graphPreset={graphPreset} />
      </div>
      <div
        id="workbench-panel-reference"
        role="tabpanel"
        aria-labelledby="workbench-tab-reference"
        hidden={displayedTab !== "reference"}
        className="mt-3.5 min-w-0 max-w-full overflow-x-hidden"
      >
        {reference ? (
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
        {labAvailable && resolvedLabNodeId && (displayedTab === "lab" || labActivatedFor === resolvedLabNodeId) ? (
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
        {enrichedCopilot && copilotAvailable ? (
          <CopilotPad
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
