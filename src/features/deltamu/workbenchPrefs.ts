"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isScratchPaper, type ScratchPaper } from "./scratchpad";

/** Separate from mastery state (`deltamu_state_v1`). */
export const DELTAMU_WORKBENCH_KEY = "deltamu_workbench_v1";

export type WorkbenchTab = "draw" | "steps" | "tools" | "reference" | "lab" | "copilot";
export type WorkbenchSide = "right" | "left";
export type WorkbenchDockHeight = "compact" | "tall";

export const DEFAULT_SPLIT_PCT = 55;
export const MIN_SPLIT_PCT = 42;
export const MAX_SPLIT_PCT = 68;
export const DEFAULT_WORKBENCH_SIDE: WorkbenchSide = "right";
export const DEFAULT_DOCK_HEIGHT: WorkbenchDockHeight = "compact";

export function clampSplitPct(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SPLIT_PCT;
  return Math.max(MIN_SPLIT_PCT, Math.min(MAX_SPLIT_PCT, Math.round(value)));
}

export interface WorkbenchPrefs {
  open: boolean;
  paper: ScratchPaper;
  tab: WorkbenchTab;
  /** Desktop / iPad Landscape problem-pane width percentage (42..68). Omitted when default (55). */
  splitPct?: number;
  /** Desktop / iPad Landscape workbench placement. Omitted when default ("right"). */
  side?: WorkbenchSide;
  /** iPad Portrait docked bottom deck snap height ("compact" = 36dvh, "tall" = 48dvh). Omitted when default. */
  dockHeight?: WorkbenchDockHeight;
}

export const DEFAULT_WORKBENCH_PREFS: WorkbenchPrefs = {
  open: false,
  paper: "blank",
  tab: "draw",
};

export interface WorkbenchStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function defaultStorage(): WorkbenchStorage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function isNarrowMobileViewport(): boolean {
  try {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return window.matchMedia("(max-width: 767px)").matches;
  } catch {
    return false;
  }
}

function sanitizeWorkbenchPrefs(value: unknown): WorkbenchPrefs {
  if (!value || typeof value !== "object") return { ...DEFAULT_WORKBENCH_PREFS };
  const record = value as Record<string, unknown>;
  const prefs: WorkbenchPrefs = {
    open: record.open === true,
    paper: isScratchPaper(record.paper) ? record.paper : "blank",
    tab:
      record.tab === "steps" ||
      record.tab === "tools" ||
      record.tab === "reference" ||
      record.tab === "lab" ||
      record.tab === "copilot"
        ? record.tab
        : "draw",
  };
  if (typeof record.splitPct === "number" && Number.isFinite(record.splitPct)) {
    const clamped = clampSplitPct(record.splitPct);
    if (clamped !== DEFAULT_SPLIT_PCT) prefs.splitPct = clamped;
  }
  if (record.side === "left") {
    prefs.side = "left";
  }
  if (record.dockHeight === "tall") {
    prefs.dockHeight = "tall";
  }
  return prefs;
}

/**
 * Draw + default layout stays `{ open, paper }` so older saves and the Draw tab
 * preserve the exact backward-compatible JSON shape.
 */
function workbenchPrefsJson(prefs: WorkbenchPrefs): string {
  const stored: {
    open: boolean;
    paper: ScratchPaper;
    tab?: Exclude<WorkbenchTab, "draw">;
    splitPct?: number;
    side?: Exclude<WorkbenchSide, "right">;
    dockHeight?: Exclude<WorkbenchDockHeight, "compact">;
  } = {
    open: prefs.open === true,
    paper: isScratchPaper(prefs.paper) ? prefs.paper : "blank",
  };
  if (prefs.tab !== "draw") stored.tab = prefs.tab;
  if (typeof prefs.splitPct === "number" && Number.isFinite(prefs.splitPct)) {
    const clamped = clampSplitPct(prefs.splitPct);
    if (clamped !== DEFAULT_SPLIT_PCT) stored.splitPct = clamped;
  }
  if (prefs.side === "left") stored.side = "left";
  if (prefs.dockHeight === "tall") stored.dockHeight = "tall";
  return JSON.stringify(stored);
}

/**
 * Reference is a visual fallback only. A saved `"reference"` tab stays in storage
 * when the surface has no reference node (diagnostic); the drawer just shows Draw.
 */
export function resolveWorkbenchTab(
  tab: WorkbenchTab,
  referenceAvailable: boolean,
  copilotAvailable = false,
  labAvailable = false,
): WorkbenchTab {
  if (tab === "reference" && !referenceAvailable) return "draw";
  if (tab === "lab" && !labAvailable) return "draw";
  if (tab === "copilot" && !copilotAvailable) return "draw";
  return tab;
}

/** SSR and a missing/corrupt store both return the closed blank default. */
export function readWorkbenchPrefs(
  storage: WorkbenchStorage | null = defaultStorage(),
): WorkbenchPrefs {
  if (!storage) return { ...DEFAULT_WORKBENCH_PREFS };
  try {
    const raw = storage.getItem(DELTAMU_WORKBENCH_KEY);
    if (!raw) return { ...DEFAULT_WORKBENCH_PREFS };
    return sanitizeWorkbenchPrefs(JSON.parse(raw) as unknown);
  } catch {
    return { ...DEFAULT_WORKBENCH_PREFS };
  }
}

export function writeWorkbenchPrefs(
  prefs: WorkbenchPrefs,
  storage: WorkbenchStorage | null = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(DELTAMU_WORKBENCH_KEY, workbenchPrefsJson(prefs));
  } catch {
    // Private mode, quota, or blocked storage should not take the page down.
  }
}

export interface UseWorkbenchPrefsOptions {
  /**
   * When true (e.g. /diagnostic or Flaw Clinic Step 1), never auto-open from persisted
   * `open: true`, and keep open/close local to this screen without clobbering lesson prefs.
   */
  defaultClosed?: boolean;
}

export interface WorkbenchPrefsApi {
  open: boolean;
  paper: ScratchPaper;
  tab: WorkbenchTab;
  splitPct: number;
  side: WorkbenchSide;
  dockHeight: WorkbenchDockHeight;
  hydrated: boolean;
  setOpen: (open: boolean) => void;
  setPaper: (paper: ScratchPaper) => void;
  setTab: (tab: WorkbenchTab) => void;
  toggleOpen: () => void;
  setSplitPct: (pct: number) => void;
  resetSplitPct: () => void;
  setSide: (side: WorkbenchSide) => void;
  toggleSide: () => void;
  setDockHeight: (height: WorkbenchDockHeight) => void;
  toggleDockHeight: () => void;
}

/**
 * First render (SSR and the matching CSR pass) is always the default.
 * Saved choices load in an effect, and defaults are never written first.
 */
export function useWorkbenchPrefs(options?: UseWorkbenchPrefsOptions): WorkbenchPrefsApi {
  const defaultClosed = options?.defaultClosed === true;
  const [prefs, setPrefs] = useState<WorkbenchPrefs>(DEFAULT_WORKBENCH_PREFS);
  const [hydrated, setHydrated] = useState(false);
  const hydratedRef = useRef(false);
  const dirtyRef = useRef(false);
  /** Preserves stored desktop `open: true` when auto-open is suppressed on mobile or defaultClosed screens. */
  const preservedOpenRef = useRef<boolean | null>(null);

  const persistIfHydrated = useCallback(
    (next: WorkbenchPrefs, openExplicitlyChanged: boolean) => {
      if (!hydratedRef.current) return;
      if (defaultClosed) {
        // Keep open state local to defaultClosed screens; only persist paper/tab/layout prefs.
        const toStore: WorkbenchPrefs = {
          ...next,
          open: preservedOpenRef.current ?? false,
        };
        writeWorkbenchPrefs(toStore);
        return;
      }
      if (openExplicitlyChanged) {
        preservedOpenRef.current = null;
        writeWorkbenchPrefs(next);
        return;
      }
      if (preservedOpenRef.current !== null) {
        writeWorkbenchPrefs({ ...next, open: preservedOpenRef.current });
        return;
      }
      writeWorkbenchPrefs(next);
    },
    [defaultClosed],
  );

  useEffect(() => {
    const stored = readWorkbenchPrefs();
    const suppressAutoOpen = defaultClosed || isNarrowMobileViewport();
    if (suppressAutoOpen) {
      preservedOpenRef.current = stored.open;
    } else {
      preservedOpenRef.current = null;
    }

    if (!dirtyRef.current) {
      setPrefs(suppressAutoOpen ? { ...stored, open: false } : stored);
    } else {
      setPrefs((current) => {
        if (defaultClosed) {
          writeWorkbenchPrefs({ ...current, open: stored.open });
        } else {
          writeWorkbenchPrefs(current);
        }
        return current;
      });
    }
    hydratedRef.current = true;
    setHydrated(true);
  }, [defaultClosed]);

  const update = useCallback(
    (patch: Partial<WorkbenchPrefs>, opts?: { openExplicit?: boolean }) => {
      dirtyRef.current = true;
      setPrefs((current) => {
        const rawSplit = patch.splitPct !== undefined ? clampSplitPct(patch.splitPct) : current.splitPct;
        const normalizedSplit = rawSplit === DEFAULT_SPLIT_PCT ? undefined : rawSplit;
        const rawSide = patch.side !== undefined ? patch.side : current.side;
        const normalizedSide = rawSide === "left" ? "left" : undefined;
        const rawDock = patch.dockHeight !== undefined ? patch.dockHeight : current.dockHeight;
        const normalizedDock = rawDock === "tall" ? "tall" : undefined;

        const next: WorkbenchPrefs = {
          open: patch.open ?? current.open,
          paper: patch.paper ?? current.paper,
          tab: patch.tab ?? current.tab,
        };
        if (normalizedSplit !== undefined) next.splitPct = normalizedSplit;
        if (normalizedSide !== undefined) next.side = normalizedSide;
        if (normalizedDock !== undefined) next.dockHeight = normalizedDock;

        if (
          next.open === current.open &&
          next.paper === current.paper &&
          next.tab === current.tab &&
          next.splitPct === current.splitPct &&
          next.side === current.side &&
          next.dockHeight === current.dockHeight
        ) {
          return current;
        }
        persistIfHydrated(next, opts?.openExplicit === true);
        return next;
      });
    },
    [persistIfHydrated],
  );

  const setOpen = useCallback((open: boolean) => update({ open }, { openExplicit: true }), [update]);
  const setPaper = useCallback((paper: ScratchPaper) => update({ paper }), [update]);
  const setTab = useCallback((tab: WorkbenchTab) => update({ tab }), [update]);
  const toggleOpen = useCallback(() => {
    dirtyRef.current = true;
    setPrefs((current) => {
      const next: WorkbenchPrefs = { ...current, open: !current.open };
      persistIfHydrated(next, true);
      return next;
    });
  }, [persistIfHydrated]);

  const setSplitPct = useCallback((pct: number) => update({ splitPct: clampSplitPct(pct) }), [update]);
  const resetSplitPct = useCallback(() => update({ splitPct: DEFAULT_SPLIT_PCT }), [update]);
  const setSide = useCallback((side: WorkbenchSide) => update({ side }), [update]);
  const toggleSide = useCallback(() => {
    dirtyRef.current = true;
    setPrefs((current) => {
      const nextSide: WorkbenchSide | undefined = current.side === "left" ? undefined : "left";
      const next: WorkbenchPrefs = { ...current };
      if (nextSide) next.side = nextSide;
      else delete next.side;
      persistIfHydrated(next, false);
      return next;
    });
  }, [persistIfHydrated]);
  const setDockHeight = useCallback(
    (dockHeight: WorkbenchDockHeight) => update({ dockHeight }),
    [update],
  );
  const toggleDockHeight = useCallback(() => {
    dirtyRef.current = true;
    setPrefs((current) => {
      const nextDock: WorkbenchDockHeight | undefined =
        current.dockHeight === "tall" ? undefined : "tall";
      const next: WorkbenchPrefs = { ...current };
      if (nextDock) next.dockHeight = nextDock;
      else delete next.dockHeight;
      persistIfHydrated(next, false);
      return next;
    });
  }, [persistIfHydrated]);

  return {
    open: prefs.open,
    paper: prefs.paper,
    tab: prefs.tab,
    splitPct: prefs.splitPct ?? DEFAULT_SPLIT_PCT,
    side: prefs.side ?? DEFAULT_WORKBENCH_SIDE,
    dockHeight: prefs.dockHeight ?? DEFAULT_DOCK_HEIGHT,
    hydrated,
    setOpen,
    setPaper,
    setTab,
    toggleOpen,
    setSplitPct,
    resetSplitPct,
    setSide,
    toggleSide,
    setDockHeight,
    toggleDockHeight,
  };
}
