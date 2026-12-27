/**
 * Pure stroke history and Apple Pencil ink helpers for the math scratchpad.
 * Snapshots live on the undo/redo stacks so Clear can be undone,
 * and a new committed stroke drops the redo branch.
 * No DOM, no color literals — ink comes from CSS variables at paint time.
 */

export type ScratchTool = "pen" | "eraser";
export type ScratchInk = "ink" | "accent" | "ok";
export type ScratchPaper = "blank" | "dots" | "axes";
export type ScratchWeight = "fine" | "medium" | "highlighter";

export interface ScratchPoint {
  x: number;
  y: number;
  pressure?: number;
}

export interface ScratchStroke {
  tool: ScratchTool;
  ink: ScratchInk;
  weight?: ScratchWeight;
  points: ScratchPoint[];
}

export interface ScratchpadState {
  strokes: ScratchStroke[];
  draft: ScratchStroke | null;
  undo: ScratchStroke[][];
  redo: ScratchStroke[][];
  tool: ScratchTool;
  ink: ScratchInk;
  paper: ScratchPaper;
  weight: ScratchWeight;
}

export type ScratchAction =
  | { type: "begin"; point: ScratchPoint; toolOverride?: ScratchTool }
  | { type: "extend"; point: ScratchPoint }
  | { type: "end" }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "clear" }
  | { type: "tool"; tool: ScratchTool }
  | { type: "ink"; ink: ScratchInk }
  | { type: "paper"; paper: ScratchPaper }
  | { type: "weight"; weight: ScratchWeight }
  | { type: "resetForProblem" };

export const SCRATCH_PALETTE_VARS = [
  "--ink",
  "--accent",
  "--ok",
  "--surface",
  "--hairline",
  "--muted",
] as const;

export interface ScratchPalette {
  ink: string;
  accent: string;
  ok: string;
  surface: string;
  hairline: string;
  muted: string;
}

export interface QuadraticSegment {
  fromX: number;
  fromY: number;
  controlX: number;
  controlY: number;
  toX: number;
  toY: number;
  pressure: number | undefined;
}

export function isScratchPaper(value: unknown): value is ScratchPaper {
  return value === "blank" || value === "dots" || value === "axes";
}

export function isScratchTool(value: unknown): value is ScratchTool {
  return value === "pen" || value === "eraser";
}

export function isScratchInk(value: unknown): value is ScratchInk {
  return value === "ink" || value === "accent" || value === "ok";
}

export function isScratchWeight(value: unknown): value is ScratchWeight {
  return value === "fine" || value === "medium" || value === "highlighter";
}

export function nextScratchPaper(paper: ScratchPaper): ScratchPaper {
  if (paper === "blank") return "dots";
  if (paper === "dots") return "axes";
  return "blank";
}

export function nextScratchWeight(weight: ScratchWeight): ScratchWeight {
  if (weight === "fine") return "medium";
  if (weight === "medium") return "highlighter";
  return "fine";
}

/**
 * W3C Pointer Events Level 3: bit 5 (32) in `buttons` or `button === 5`
 * signals the Apple Pencil / stylus eraser or barrel eraser action.
 */
export function isStylusEraserActive(
  pointerType: string,
  buttons: number,
  button: number,
): boolean {
  return pointerType === "pen" && ((buttons & 32) !== 0 || button === 5);
}

/** When Pencil Only palm rejection is active, ignore finger/palm touch strokes. */
export function shouldIgnorePointerForPalmRejection(
  pointerType: string,
  pencilOnly: boolean,
): boolean {
  return pencilOnly && pointerType === "touch";
}

export function strokeBaseWidth(tool: ScratchTool, weight: ScratchWeight = "medium"): number {
  if (tool === "eraser") return 18;
  if (weight === "fine") return 1.8;
  if (weight === "highlighter") return 12;
  return 2.8;
}

export function strokeOpacity(tool: ScratchTool, weight: ScratchWeight = "medium"): number {
  if (tool === "pen" && weight === "highlighter") return 0.28;
  return 1;
}

/**
 * Converts raw pointer points into C1-continuous midpoint quadratic Bezier segments
 * for silky paper-like curves on high-refresh-rate touch & Apple Pencil displays.
 */
export function computeQuadraticSegments(points: readonly ScratchPoint[]): QuadraticSegment[] {
  if (points.length < 2) return [];
  if (points.length === 2) {
    const [p0, p1] = points;
    return [
      {
        fromX: p0.x,
        fromY: p0.y,
        controlX: (p0.x + p1.x) / 2,
        controlY: (p0.y + p1.y) / 2,
        toX: p1.x,
        toY: p1.y,
        pressure: p1.pressure ?? p0.pressure,
      },
    ];
  }

  const segments: QuadraticSegment[] = [];
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    const fromX = i === 1 ? prev.x : (prev.x + curr.x) / 2;
    const fromY = i === 1 ? prev.y : (prev.y + curr.y) / 2;
    const toX = next ? (curr.x + next.x) / 2 : curr.x;
    const toY = next ? (curr.y + next.y) / 2 : curr.y;

    segments.push({
      fromX,
      fromY,
      controlX: curr.x,
      controlY: curr.y,
      toX,
      toY,
      pressure: curr.pressure ?? prev.pressure,
    });
  }
  return segments;
}

export function createScratchpadState(
  init?: Partial<Pick<ScratchpadState, "tool" | "ink" | "paper" | "weight">>,
): ScratchpadState {
  return {
    strokes: [],
    draft: null,
    undo: [],
    redo: [],
    tool: init?.tool ?? "pen",
    ink: init?.ink ?? "ink",
    paper: init?.paper ?? "blank",
    weight: init?.weight ?? "medium",
  };
}

/** Read lamplight tokens. Empty stays empty — callers must not invent a hex. */
export function resolveScratchPalette(
  getPropertyValue: (name: string) => string,
): ScratchPalette {
  const read = (name: (typeof SCRATCH_PALETTE_VARS)[number]) => {
    const value = getPropertyValue(name);
    return typeof value === "string" ? value.trim() : "";
  };
  return {
    ink: read("--ink"),
    accent: read("--accent"),
    ok: read("--ok"),
    surface: read("--surface"),
    hairline: read("--hairline"),
    muted: read("--muted"),
  };
}

export function strokesToPaint(state: ScratchpadState): readonly ScratchStroke[] {
  if (!state.draft || state.draft.points.length === 0) return state.strokes;
  return [...state.strokes, state.draft];
}

export function beginStroke(
  state: ScratchpadState,
  point: ScratchPoint,
  toolOverride?: ScratchTool,
): ScratchpadState {
  const base = state.draft ? endStroke(state) : state;
  return {
    ...base,
    draft: {
      tool: toolOverride ?? base.tool,
      ink: base.ink,
      weight: base.weight,
      points: [point],
    },
  };
}

/** No-op (same reference) when nothing is in progress. */
export function extendStroke(state: ScratchpadState, point: ScratchPoint): ScratchpadState {
  if (!state.draft) return state;
  return {
    ...state,
    draft: {
      ...state.draft,
      points: [...state.draft.points, point],
    },
  };
}

/** Commit the draft, including a one-point tap. A new stroke clears redo. */
export function endStroke(state: ScratchpadState): ScratchpadState {
  if (!state.draft) return state;
  if (state.draft.points.length === 0) {
    return { ...state, draft: null };
  }
  return {
    ...state,
    strokes: [...state.strokes, state.draft],
    draft: null,
    undo: [...state.undo, state.strokes],
    redo: [],
  };
}

/** No-op when there is nothing to restore. A live draft cancels first. */
export function undoScratchpad(state: ScratchpadState): ScratchpadState {
  if (state.draft) return { ...state, draft: null };
  if (state.undo.length === 0) return state;
  const previous = state.undo[state.undo.length - 1] ?? [];
  return {
    ...state,
    strokes: previous,
    draft: null,
    undo: state.undo.slice(0, -1),
    redo: [...state.redo, state.strokes],
  };
}

/** No-op when the redo stack is empty. */
export function redoScratchpad(state: ScratchpadState): ScratchpadState {
  if (state.redo.length === 0) return state;
  const next = state.redo[state.redo.length - 1] ?? [];
  return {
    ...state,
    strokes: next,
    draft: null,
    undo: [...state.undo, state.strokes],
    redo: state.redo.slice(0, -1),
  };
}

/**
 * Clear is undoable: the strokes that were on the page (including an
 * in-progress draft) are pushed onto the undo stack before the page is wiped.
 */
export function clearScratchpad(state: ScratchpadState): ScratchpadState {
  const pending =
    state.draft && state.draft.points.length > 0
      ? [...state.strokes, state.draft]
      : state.strokes;
  if (pending.length === 0) {
    return state.draft ? { ...state, draft: null } : state;
  }
  return {
    ...state,
    strokes: [],
    draft: null,
    undo: [...state.undo, pending],
    redo: [],
  };
}

export function setScratchTool(state: ScratchpadState, tool: ScratchTool): ScratchpadState {
  if (state.tool === tool) return state;
  return { ...state, tool };
}

export function setScratchInk(state: ScratchpadState, ink: ScratchInk): ScratchpadState {
  if (state.ink === ink) return state;
  return { ...state, ink };
}

export function setScratchPaper(state: ScratchpadState, paper: ScratchPaper): ScratchpadState {
  if (state.paper === paper) return state;
  return { ...state, paper };
}

export function setScratchWeight(state: ScratchpadState, weight: ScratchWeight): ScratchpadState {
  if (state.weight === weight) return state;
  return { ...state, weight };
}

/**
 * New problem: drop strokes, the in-progress draft, and both history stacks
 * so Undo cannot bring the previous problem back. Tool, ink, weight, and paper stay.
 */
export function resetForProblem(state: ScratchpadState): ScratchpadState {
  if (
    state.strokes.length === 0 &&
    state.draft === null &&
    state.undo.length === 0 &&
    state.redo.length === 0
  ) {
    return state;
  }
  return {
    ...state,
    strokes: [],
    draft: null,
    undo: [],
    redo: [],
  };
}

export function scratchpadReducer(state: ScratchpadState, action: ScratchAction): ScratchpadState {
  switch (action.type) {
    case "begin":
      return beginStroke(state, action.point, action.toolOverride);
    case "extend":
      return extendStroke(state, action.point);
    case "end":
      return endStroke(state);
    case "undo":
      return undoScratchpad(state);
    case "redo":
      return redoScratchpad(state);
    case "clear":
      return clearScratchpad(state);
    case "tool":
      return setScratchTool(state, action.tool);
    case "ink":
      return setScratchInk(state, action.ink);
    case "paper":
      return setScratchPaper(state, action.paper);
    case "weight":
      return setScratchWeight(state, action.weight);
    case "resetForProblem":
      return resetForProblem(state);
    default:
      return state;
  }
}
