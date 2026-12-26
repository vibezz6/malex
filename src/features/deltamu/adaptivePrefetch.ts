import { hasConceptLab } from "./conceptLabRegistry";
import type { DifficultyLevel } from "./difficulty";
import type { GeneratedProblem } from "./types";

export interface IdlePrefetchOptions {
  /** Optional dwell delay before queuing idle work so rapid pass-through navigation cancels cleanly (default 0ms). */
  dwellMs?: number;
  /** Max wait before requestIdleCallback executes (default 1500ms). */
  timeoutMs?: number;
  /** Fallback timer delay when requestIdleCallback is unavailable (default 120ms). */
  fallbackDelayMs?: number;
  /** Skip background idle prefetch when browser Data Saver is enabled (default true). */
  respectDataSaver?: boolean;
}

export interface StudyTopicPrefetchOptions {
  /** Warm the node's interactive Concept Lab chunk alongside generator & enrichment (default true). */
  includeLab?: boolean;
  /** Warm the node's Reverse-Transfer wave for KP 3 / mastered reviews (default false). */
  includeTransfer?: boolean;
}

interface IdleCallbackWindow {
  requestIdleCallback?: (
    cb: (deadline: { didTimeout: boolean; timeRemaining: () => number }) => void,
    options?: { timeout?: number },
  ) => number;
  cancelIdleCallback?: (id: number) => void;
}

const warmedTopicSignatures = new Set<string>();

/** True when the browser explicitly signals Save-Data mode. */
export function isDataSaverEnabled(): boolean {
  if (typeof navigator === "undefined") return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return conn?.saveData === true;
}

/**
 * Schedule a low-priority prefetch task during browser idle time.
 * Supports an optional dwell delay so pass-through navigation cancels cleanly,
 * uses `requestIdleCallback` when supported (falling back to `setTimeout`),
 * respects Save-Data mode, and always returns an idempotent cancel callback.
 */
export function scheduleIdlePrefetch(
  task: () => void,
  options: IdlePrefetchOptions = {},
): () => void {
  if (typeof window === "undefined") return () => {};
  const {
    dwellMs = 0,
    timeoutMs = 1_500,
    fallbackDelayMs = 120,
    respectDataSaver = true,
  } = options;
  if (respectDataSaver && isDataSaverEnabled()) {
    return () => {};
  }

  const idleWin = window as Window & IdleCallbackWindow;
  let cancelled = false;
  let dwellTimerId: number | null = null;
  let idleId: number | null = null;
  let fallbackTimerId: number | null = null;

  const enqueueIdle = () => {
    if (cancelled) return;
    if (typeof idleWin.requestIdleCallback === "function") {
      idleId = idleWin.requestIdleCallback(
        () => {
          idleId = null;
          if (!cancelled) task();
        },
        { timeout: timeoutMs },
      );
      return;
    }

    fallbackTimerId = window.setTimeout(() => {
      fallbackTimerId = null;
      if (!cancelled) task();
    }, fallbackDelayMs);
  };

  if (dwellMs > 0) {
    dwellTimerId = window.setTimeout(() => {
      dwellTimerId = null;
      enqueueIdle();
    }, dwellMs);
  } else {
    enqueueIdle();
  }

  return () => {
    cancelled = true;
    if (dwellTimerId !== null) {
      window.clearTimeout(dwellTimerId);
      dwellTimerId = null;
    }
    if (idleId !== null) {
      idleWin.cancelIdleCallback?.(idleId);
      idleId = null;
    }
    if (fallbackTimerId !== null) {
      window.clearTimeout(fallbackTimerId);
      fallbackTimerId = null;
    }
  };
}

/**
 * Warm-prefetch a topic's lazy generator chunk, enrichment Knowledge Points band,
 * optional Concept Lab chunk, and optional Reverse-Transfer wave.
 * Lazily imports loader modules on demand so host routes (/today, /review) add
 * ~0 KB to their initial route bundle and stay isolated from heavy chunk graphs.
 */
export function prefetchStudyTopic(
  nodeId: string | null | undefined,
  options: StudyTopicPrefetchOptions = {},
): Promise<void> {
  if (!nodeId) return Promise.resolve();
  const includeLab = options.includeLab !== false;
  const includeTransfer = options.includeTransfer === true;
  const signature = `${nodeId}:${includeLab ? 1 : 0}:${includeTransfer ? 1 : 0}`;
  if (warmedTopicSignatures.has(signature)) return Promise.resolve();
  warmedTopicSignatures.add(signature);

  const tasks: Promise<unknown>[] = [
    import("./problemLoader")
      .then((loader) => {
        loader.preloadNodeBundle(nodeId);
        if (includeTransfer) {
          loader.preloadTransferWaveForNode(nodeId);
        }
      })
      .catch(() => {
        warmedTopicSignatures.delete(signature);
      }),
  ];

  if (includeLab && hasConceptLab(nodeId)) {
    tasks.push(
      import("./conceptLabPreload")
        .then((lab) => {
          lab.preloadConceptLab(nodeId);
        })
        .catch(() => {}),
    );
  }

  return Promise.all(tasks).then(() => undefined);
}

/**
 * Measure warm synchronous problem generation latency (in ms) for a preloaded node.
 * Returns `{ problem: null, durationMs }` when the node's generator chunk is not yet warm.
 */
export async function measureWarmGenerationMs(
  nodeId: string,
  seed: number,
  difficulty?: DifficultyLevel,
): Promise<{ problem: GeneratedProblem | null; durationMs: number }> {
  const { tryGenerateLoadedProblem } = await import("./problemLoader");
  const start = performance.now();
  const problem = tryGenerateLoadedProblem(nodeId, seed, difficulty);
  const durationMs = performance.now() - start;
  return { problem, durationMs };
}

export function resetAdaptivePrefetchForTests(): void {
  warmedTopicSignatures.clear();
}
