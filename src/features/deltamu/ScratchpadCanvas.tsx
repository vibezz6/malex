"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  Axis3d,
  Eraser,
  Grip,
  Pencil,
  PenTool,
  Redo2,
  Square,
  Trash2,
  Undo2,
} from "lucide-react";
import {
  computeQuadraticSegments,
  createScratchpadState,
  isStylusEraserActive,
  nextScratchPaper,
  nextScratchWeight,
  resolveScratchPalette,
  scratchpadReducer,
  shouldIgnorePointerForPalmRejection,
  strokeBaseWidth,
  strokeOpacity,
  strokesToPaint,
  type ScratchAction,
  type ScratchInk,
  type ScratchpadState,
  type ScratchPalette,
  type ScratchPaper,
  type ScratchPoint,
  type ScratchStroke,
  type ScratchTool,
  type ScratchWeight,
} from "./scratchpad";

export interface ScratchpadCanvasProps {
  paper: ScratchPaper;
  onPaperChange: (paper: ScratchPaper) => void;
  problemKey: string;
}

const ERASER_MASK = "rgba(0, 0, 0, 1)";

const INK_LABELS: Record<ScratchInk, string> = {
  ink: "Black ink",
  accent: "Rose ink",
  ok: "Green ink",
};

const WEIGHT_LABELS: Record<ScratchWeight, string> = {
  fine: "Fine",
  medium: "Medium",
  highlighter: "Highlighter",
};

const PAPER_LABELS: Record<ScratchPaper, string> = {
  blank: "Blank",
  dots: "Dot grid",
  axes: "XY axes",
};

const PAPER_SHORT_LABELS: Record<ScratchPaper, string> = {
  blank: "Blank",
  dots: "Dots",
  axes: "XY",
};

function pointerPoints(canvas: HTMLCanvasElement, event: PointerEvent): ScratchPoint[] {
  const rect = canvas.getBoundingClientRect();
  const coalesced =
    typeof event.getCoalescedEvents === "function" ? event.getCoalescedEvents() : [];
  const samples = coalesced.length > 0 ? coalesced : [event];
  return samples.map((sample) => ({
    x: sample.clientX - rect.left,
    y: sample.clientY - rect.top,
    pressure: typeof sample.pressure === "number" ? sample.pressure : undefined,
  }));
}

function pressureWidth(
  tool: ScratchTool,
  weight: ScratchWeight | undefined,
  pressure: number | undefined,
): number {
  const base = strokeBaseWidth(tool, weight);
  if (tool === "pen" && weight === "highlighter") return base;
  const amount = pressure == null || pressure <= 0 ? 0.5 : Math.min(pressure, 1);
  return Math.max(1, base * (0.4 + amount * 0.95));
}

function inkColor(ink: ScratchInk, palette: ScratchPalette): string {
  if (ink === "accent") return palette.accent;
  if (ink === "ok") return palette.ok;
  return palette.ink;
}

function drawStroke(
  ctx: CanvasRenderingContext2D,
  stroke: ScratchStroke,
  palette: ScratchPalette,
) {
  const erasing = stroke.tool === "eraser";
  const color = erasing ? ERASER_MASK : inkColor(stroke.ink, palette);
  if (!color) return;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalCompositeOperation = erasing ? "destination-out" : "source-over";
  ctx.globalAlpha = strokeOpacity(stroke.tool, stroke.weight);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;

  const [first, ...rest] = stroke.points;
  if (!first) {
    ctx.restore();
    return;
  }
  if (rest.length === 0) {
    const radius = Math.max(0.8, pressureWidth(stroke.tool, stroke.weight, first.pressure) / 2);
    ctx.beginPath();
    ctx.arc(first.x, first.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const segments = computeQuadraticSegments(stroke.points);

  // Highlighter renders as one continuous translucent Bezier path to prevent dark overlap seams.
  if (stroke.tool === "pen" && stroke.weight === "highlighter") {
    ctx.beginPath();
    ctx.lineWidth = strokeBaseWidth(stroke.tool, stroke.weight);
    const firstSeg = segments[0];
    if (firstSeg) {
      ctx.moveTo(firstSeg.fromX, firstSeg.fromY);
      for (const seg of segments) {
        ctx.quadraticCurveTo(seg.controlX, seg.controlY, seg.toX, seg.toY);
      }
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  for (const seg of segments) {
    ctx.beginPath();
    ctx.lineWidth = pressureWidth(stroke.tool, stroke.weight, seg.pressure);
    ctx.moveTo(seg.fromX, seg.fromY);
    ctx.quadraticCurveTo(seg.controlX, seg.controlY, seg.toX, seg.toY);
    ctx.stroke();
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

function toolBtnClass(pressed: boolean, extra = ""): string {
  return [
    "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-[var(--radius)] border px-2 text-xs font-medium transition-colors sm:min-h-9 sm:min-w-9 tablet-touch:min-h-11 tablet-touch:min-w-11",
    "outline-none focus-visible:shadow-[var(--focus-ring)] disabled:cursor-not-allowed disabled:opacity-45",
    pressed
      ? "border-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))] bg-[var(--accent-soft)] text-[var(--accent-text)]"
      : "border-[var(--hairline)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)] disabled:hover:border-[var(--hairline)] disabled:hover:text-[var(--muted)]",
    extra,
  ]
    .filter(Boolean)
    .join(" ");
}

function ToolbarDivider() {
  return <span aria-hidden="true" className="mx-0.5 h-5 w-px shrink-0 bg-[var(--hairline)]" />;
}

function PenSwatch({ token, selected }: { token: ScratchInk; selected: boolean }) {
  const tone =
    token === "accent"
      ? "bg-[var(--accent)]"
      : token === "ok"
        ? "bg-[var(--ok)]"
        : "bg-[var(--ink)]";
  return (
    <span
      className={[
        "inline-block h-3.5 w-3.5 rounded-full transition-transform",
        tone,
        selected ? "scale-110 ring-2 ring-[var(--surface)] ring-offset-1 ring-offset-[var(--accent)]" : "",
      ].join(" ")}
      aria-hidden
    />
  );
}

function WeightGlyph({ weight }: { weight: ScratchWeight }) {
  if (weight === "fine") {
    return <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full bg-current" />;
  }
  if (weight === "highlighter") {
    return (
      <span
        aria-hidden
        className="inline-block h-3.5 w-2.5 rounded-[3px] bg-[var(--accent)] opacity-55"
      />
    );
  }
  return <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full bg-current" />;
}

function PaperIcon({ paper }: { paper: ScratchPaper }) {
  if (paper === "dots") return <Grip className="h-3.5 w-3.5 shrink-0" aria-hidden />;
  if (paper === "axes") return <Axis3d className="h-3.5 w-3.5 shrink-0" aria-hidden />;
  return <Square className="h-3.5 w-3.5 shrink-0" aria-hidden />;
}

interface TouchTapGesture {
  active: Map<number, { x: number; y: number }>;
  maxFingers: number;
  startTime: number;
  moved: boolean;
}

export function ScratchpadCanvas({ paper, onPaperChange, problemKey }: ScratchpadCanvasProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bufferRef = useRef<HTMLCanvasElement | null>(null);
  const pointerId = useRef<number | null>(null);
  const paperRef = useRef(paper);
  const problemKeyRef = useRef(problemKey);
  const penDetectedRef = useRef(false);
  const pencilOnlyRef = useRef(false);
  const touchGestureRef = useRef<TouchTapGesture>({
    active: new Map(),
    maxFingers: 0,
    startTime: 0,
    moved: false,
  });

  const [model, setModel] = useState(() => createScratchpadState({ paper }));
  const [pencilOnly, setPencilOnly] = useState(false);
  const [penDetected, setPenDetected] = useState(false);
  const updatePencilOnly = useCallback((next: boolean) => {
    pencilOnlyRef.current = next;
    setPencilOnly(next);
  }, []);
  const modelRef = useRef(model);
  paperRef.current = paper;

  const drawRef = useRef(() => {});
  drawRef.current = () => {
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    if (!frame || !canvas) return;
    paintCanvas(
      canvas,
      frame.clientWidth,
      frame.clientHeight,
      modelRef.current,
      paperRef.current,
      bufferRef,
    );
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
    theme.observe(root, {
      attributes: true,
      attributeFilter: ["class", "style", "data-theme", "data-palette"],
    });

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

  const handleRootKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;

    const lower = event.key.toLowerCase();
    if (lower === "z") {
      event.preventDefault();
      event.stopPropagation();
      commit({ type: event.shiftKey ? "redo" : "undo" });
    } else if (lower === "y" && !event.metaKey) {
      event.preventDefault();
      event.stopPropagation();
      commit({ type: "redo" });
    }
  };

  const releaseActiveStroke = (canvas: HTMLCanvasElement, id: number, cancelOnly: boolean) => {
    if (pointerId.current !== id) return;
    pointerId.current = null;
    if (typeof canvas.hasPointerCapture === "function" && canvas.hasPointerCapture(id)) {
      canvas.releasePointerCapture(id);
    }
    commit({ type: cancelOnly ? "undo" : "end" });
  };

  const finishTouchTracking = (id: number, cancelled: boolean) => {
    const gesture = touchGestureRef.current;
    if (!gesture.active.has(id)) return;
    gesture.active.delete(id);
    if (cancelled) gesture.moved = true;
    if (gesture.active.size > 0) return;

    const elapsed = Date.now() - gesture.startTime;
    const fingers = gesture.maxFingers;
    const wasTap = !gesture.moved && elapsed <= 360;
    gesture.maxFingers = 0;
    gesture.moved = false;
    gesture.startTime = 0;

    if (!wasTap) return;
    if (fingers === 2) {
      commit({ type: "undo" });
    } else if (fingers === 3) {
      commit({ type: "redo" });
    }
  };

  const endPointer = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.pointerType === "touch") {
      const wasMultiFinger = touchGestureRef.current.maxFingers >= 2;
      releaseActiveStroke(event.currentTarget, event.pointerId, wasMultiFinger);
      finishTouchTracking(event.pointerId, event.type === "pointercancel");
      return;
    }
    releaseActiveStroke(event.currentTarget, event.pointerId, false);
  };

  return (
    <div
      data-scratchpad-root="true"
      onKeyDown={handleRootKeyDown}
      className="flex min-h-0 min-w-0 max-w-full flex-1 flex-col gap-2"
    >
      <div
        role="toolbar"
        aria-label="Scratchpad tools"
        data-testid="scratchpad-toolbar"
        className="flex max-w-full shrink-0 flex-nowrap items-center gap-1 overflow-x-auto rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {/* Cluster 1: Pen & Eraser */}
        <button
          type="button"
          aria-label="Pen"
          title="Pen"
          aria-pressed={model.tool === "pen"}
          onClick={() => commit({ type: "tool", tool: "pen" })}
          className={toolBtnClass(model.tool === "pen")}
        >
          <PenTool className="h-3.5 w-3.5 shrink-0" aria-hidden />
        </button>
        <button
          type="button"
          aria-label="Eraser"
          title="Eraser"
          aria-pressed={model.tool === "eraser"}
          onClick={() => commit({ type: "tool", tool: "eraser" })}
          className={toolBtnClass(model.tool === "eraser")}
        >
          <Eraser className="h-3.5 w-3.5 shrink-0" aria-hidden />
        </button>

        <ToolbarDivider />

        {/* Cluster 2: 3 tactile ink swatches + stroke weight */}
        {(["ink", "accent", "ok"] as const).map((token) => {
          const selected = model.ink === token;
          return (
            <button
              key={token}
              type="button"
              aria-label={INK_LABELS[token]}
              title={INK_LABELS[token]}
              aria-pressed={selected}
              onClick={() => {
                commit({ type: "ink", ink: token });
                if (model.tool === "eraser") commit({ type: "tool", tool: "pen" });
              }}
              className={toolBtnClass(selected, "px-1.5")}
            >
              <PenSwatch token={token} selected={selected} />
            </button>
          );
        })}

        <button
          type="button"
          data-testid="scratchpad-weight-toggle"
          aria-label={`Stroke weight: ${WEIGHT_LABELS[model.weight]}`}
          title={`Stroke: ${WEIGHT_LABELS[model.weight]} (tap to cycle)`}
          onClick={() => commit({ type: "weight", weight: nextScratchWeight(model.weight) })}
          className={toolBtnClass(model.weight === "highlighter", "px-2")}
        >
          <WeightGlyph weight={model.weight} />
        </button>

        <ToolbarDivider />

        {/* Cluster 3: Paper selector + Apple Pencil palm rejection */}
        <button
          type="button"
          data-testid="scratchpad-paper-toggle"
          aria-label={`Paper: ${PAPER_LABELS[paper]}`}
          title={`Paper: ${PAPER_LABELS[paper]} (tap to cycle)`}
          onClick={() => onPaperChange(nextScratchPaper(paper))}
          className={toolBtnClass(paper !== "blank", "px-2")}
        >
          <PaperIcon paper={paper} />
          <span className="text-[11px]">{PAPER_SHORT_LABELS[paper]}</span>
        </button>

        <button
          type="button"
          data-testid="scratchpad-pencil-only-toggle"
          aria-pressed={pencilOnly}
          aria-label={
            pencilOnly
              ? "Pencil only mode on — tap to allow finger drawing"
              : "Finger and pencil drawing — tap for Pencil only palm rejection"
          }
          title={
            pencilOnly
              ? "Pencil only (palm rejection active — tap for Finger + Pencil)"
              : "Finger + Pencil (tap for Pencil only)"
          }
          onClick={() => updatePencilOnly(!pencilOnlyRef.current)}
          className={toolBtnClass(
            pencilOnly,
            penDetected || pencilOnly ? "px-2" : "hidden px-2 tablet-touch:inline-flex",
          )}
        >
          <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {pencilOnly ? (
            <span
              aria-hidden="true"
              className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
            />
          ) : null}
        </button>

        <ToolbarDivider />

        {/* Cluster 4: Undo / Redo / Clear */}
        <button
          type="button"
          aria-label="Undo"
          title="Undo (⌘Z · 2-finger tap)"
          disabled={model.undo.length === 0}
          onClick={() => commit({ type: "undo" })}
          className={toolBtnClass(false)}
        >
          <Undo2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
        </button>
        <button
          type="button"
          aria-label="Redo"
          title="Redo (⌘⇧Z · 3-finger tap)"
          disabled={model.redo.length === 0}
          onClick={() => commit({ type: "redo" })}
          className={toolBtnClass(false)}
        >
          <Redo2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
        </button>
        <button
          type="button"
          aria-label="Clear"
          title="Clear scratchpad"
          disabled={model.strokes.length === 0 && !model.draft}
          onClick={() => commit({ type: "clear" })}
          className={toolBtnClass(false)}
        >
          <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
        </button>
      </div>

      <div
        ref={frameRef}
        data-testid="scratchpad-paper-surface"
        data-paper={paper}
        data-weight={model.weight}
        data-pencil-only={pencilOnly ? "true" : "false"}
        data-stroke-count={String(model.strokes.length)}
        className="relative h-64 w-full max-w-full overflow-hidden rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] sm:h-72 md:h-auto md:min-h-[240px] md:flex-1 lg:flex-none lg:h-[clamp(24rem,calc(100dvh-13rem),46rem)]"
      >
        <canvas
          ref={canvasRef}
          aria-label="Scratchpad drawing canvas"
          tabIndex={0}
          className="absolute inset-0 h-full w-full max-w-full touch-none outline-none"
          onPointerDown={(event) => {
            const native = event.nativeEvent;
            const pType = event.pointerType || native.pointerType || "mouse";
            const canvas = event.currentTarget;

            // Track touch fingers for 2-finger tap Undo / 3-finger tap Redo
            if (pType === "touch") {
              const gesture = touchGestureRef.current;
              if (gesture.active.size === 0) {
                gesture.startTime = Date.now();
                gesture.moved = false;
                gesture.maxFingers = 1;
              }
              gesture.active.set(event.pointerId, { x: event.clientX, y: event.clientY });
              gesture.maxFingers = Math.max(gesture.maxFingers, gesture.active.size);

              if (gesture.active.size >= 2) {
                // Cancel any 1-finger stroke that just started before the 2nd finger landed
                if (pointerId.current !== null) {
                  releaseActiveStroke(canvas, pointerId.current, true);
                }
                return;
              }
            }

            // Auto-enable Apple Pencil palm rejection synchronously on the first stylus stroke
            if (pType === "pen" && !penDetectedRef.current) {
              penDetectedRef.current = true;
              setPenDetected(true);
              updatePencilOnly(true);
            }

            if (shouldIgnorePointerForPalmRejection(pType, pencilOnlyRef.current)) {
              return;
            }

            const barrelErasing = isStylusEraserActive(pType, event.buttons, event.button);
            if (event.button !== 0 && !barrelErasing) return;

            pointerId.current = event.pointerId;
            if (typeof canvas.setPointerCapture === "function") {
              try {
                canvas.setPointerCapture(event.pointerId);
              } catch {
                // Ignore synthetic test events without active pointer registration
              }
            }
            canvas.focus({ preventScroll: true });
            event.preventDefault();
            const [first, ...rest] = pointerPoints(canvas, native);
            if (!first) return;
            commit({
              type: "begin",
              point: first,
              toolOverride: barrelErasing ? "eraser" : undefined,
            });
            for (const point of rest) commit({ type: "extend", point });
          }}
          onPointerMove={(event) => {
            if (event.pointerType === "touch") {
              const gesture = touchGestureRef.current;
              const origin = gesture.active.get(event.pointerId);
              if (origin) {
                const dx = event.clientX - origin.x;
                const dy = event.clientY - origin.y;
                if (dx * dx + dy * dy > 18 * 18) gesture.moved = true;
              }
              if (gesture.maxFingers >= 2) return;
            }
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
