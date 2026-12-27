"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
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

export interface ScratchpadCanvasProps {
  paper: ScratchPaper;
  onPaperChange: (paper: ScratchPaper) => void;
  problemKey: string;
}

const ERASER_MASK = "rgba(0, 0, 0, 1)";

const INK_LABELS: Record<ScratchInk, string> = {
  ink: "Black",
  accent: "Rose",
  ok: "Green",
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
    "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius)] border px-2.5 text-xs font-medium transition-colors sm:min-h-9 sm:min-w-9 tablet-touch:min-h-11 tablet-touch:min-w-11",
    "outline-none focus-visible:shadow-[var(--focus-ring)] disabled:cursor-not-allowed disabled:opacity-45",
    pressed
      ? "border-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))] bg-[var(--accent-soft)] text-[var(--accent-text)]"
      : "border-[var(--hairline)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)] disabled:hover:border-[var(--hairline)] disabled:hover:text-[var(--muted)]",
  ].join(" ");
}

function PenSwatch({ token }: { token: ScratchInk }) {
  const tone =
    token === "accent"
      ? "bg-[var(--accent)]"
      : token === "ok"
        ? "bg-[var(--ok)]"
        : "bg-[var(--ink)]";
  return <span className={`inline-block h-2.5 w-2.5 rounded-full ${tone}`} aria-hidden />;
}

export function ScratchpadCanvas({ paper, onPaperChange, problemKey }: ScratchpadCanvasProps) {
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
