"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { createInitialState } from "./mastery";
import {
  clearLocalDeltaMuStorage,
  mergeDeltaMuStates,
  pullDeltaMuFromCloud,
  pushDeltaMuToCloud,
  readLocalDeltaMuState,
  writeLocalDeltaMuState,
  type PushSyncResult,
} from "./storage";
import {
  canFlushSyncQueue,
  clearSyncQueue,
  markSyncAttemptFailed,
  markSyncPending,
  markSyncSucceeded,
  nextRetryDelayMs,
  readSyncQueue,
} from "./syncQueue";
import type { DeltaMuState, StudyEvent } from "./types";
import { hydrateLocalVaultIntoState, VAULT_CHANGED_EVENT } from "./vaultSync";

export type CloudSyncState = "checking" | "local" | "cloud" | "syncing" | "error";

export interface DeltaMuContextValue {
  state: DeltaMuState;
  ready: boolean;
  syncMode: CloudSyncState;
  isOnline: boolean;
  hasPendingSync: boolean;
  lastSyncedAt: number | null;
  commitState: (
    next: DeltaMuState,
    newEvents?: StudyEvent[],
    options?: { replace?: boolean },
  ) => void;
  retrySync: () => void;
  resetForSignOut: () => void;
}

export const DeltaMuContext = createContext<DeltaMuContextValue | null>(null);

function browserOnline(): boolean {
  if (typeof navigator === "undefined") return true;
  return navigator.onLine !== false;
}

export function useProvideDeltaMuState(disabled = false): DeltaMuContextValue {
  const [state, setState] = useState<DeltaMuState>(() => createInitialState(0));
  const [ready, setReady] = useState(false);
  const [syncMode, setSyncMode] = useState<CloudSyncState>("checking");
  const [isOnline, setIsOnline] = useState(true);
  const [hasPendingSync, setHasPendingSync] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  const isAuthenticatedRef = useRef(false);
  const hasPulledFromCloudRef = useRef(false);
  const pendingRef = useRef<DeltaMuState | null>(null);
  const pendingOptionsRef = useRef<{ replace?: boolean }>({});
  const latestRef = useRef(state);
  const inFlightRef = useRef(false);
  const localCommitSeqRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  latestRef.current = state;

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const scheduleBackoffRetry = useCallback(
    (flushFn: () => void, attempts: number) => {
      clearRetryTimer();
      if (!browserOnline() || !isAuthenticatedRef.current) return;
      const delay = nextRetryDelayMs(Math.max(0, attempts - 1));
      retryTimerRef.current = setTimeout(() => {
        retryTimerRef.current = null;
        flushFn();
      }, delay);
    },
    [clearRetryTimer],
  );

  const pushFullStateRef = useRef<
    ((target: DeltaMuState, options: { replace?: boolean }) => Promise<void>) | null
  >(null);

  const applyPushResult = useCallback(
    (result: PushSyncResult, sent: DeltaMuState) => {
      if (result === "synced") {
        clearRetryTimer();
        pendingRef.current = null;
        pendingOptionsRef.current = {};
        const q = markSyncSucceeded();
        setHasPendingSync(false);
        setLastSyncedAt(q.lastSyncedAt);
        setSyncMode("cloud");
        return;
      }
      if (result === "anonymous") {
        clearRetryTimer();
        isAuthenticatedRef.current = false;
        pendingRef.current = null;
        pendingOptionsRef.current = {};
        clearSyncQueue();
        setHasPendingSync(false);
        setSyncMode("local");
        return;
      }
      if (result === "rejected") {
        clearRetryTimer();
        pendingRef.current = null;
        pendingOptionsRef.current = {};
        clearSyncQueue();
        setHasPendingSync(false);
        setSyncMode("error");
        return;
      }
      pendingRef.current = sent;
      const failed = markSyncAttemptFailed();
      setHasPendingSync(true);
      setSyncMode("error");
      scheduleBackoffRetry(() => {
        if (!isAuthenticatedRef.current || inFlightRef.current || !browserOnline()) return;
        const target = pendingRef.current ?? latestRef.current;
        void pushFullStateRef.current?.(target, pendingOptionsRef.current);
      }, failed.attempts);
    },
    [clearRetryTimer, scheduleBackoffRetry],
  );

  const pushFullState = useCallback(
    async (target: DeltaMuState, options: { replace?: boolean }) => {
      if (!isAuthenticatedRef.current) {
        pendingRef.current = null;
        setHasPendingSync(false);
        setSyncMode("local");
        return;
      }
      if (!browserOnline()) {
        pendingRef.current = target;
        pendingOptionsRef.current = options;
        markSyncPending({ replace: Boolean(options.replace) });
        setHasPendingSync(true);
        setSyncMode("error");
        return;
      }
      inFlightRef.current = true;
      setSyncMode("syncing");
      try {
        const result = await pushDeltaMuToCloud(target, target.events, options);
        applyPushResult(result, target);
      } catch {
        applyPushResult("unavailable", target);
      } finally {
        inFlightRef.current = false;
      }
    },
    [applyPushResult],
  );
  pushFullStateRef.current = pushFullState;

  const runInitialPull = useCallback(async () => {
    if (!browserOnline()) {
      setSyncMode("local");
      return;
    }
    const seqBeforePull = localCommitSeqRef.current;
    try {
      const { authenticated, state: pulled, pushResult, offline } =
        await pullDeltaMuFromCloud();
      if (offline) {
        setSyncMode("local");
        return;
      }
      hasPulledFromCloudRef.current = true;

      if (!authenticated || pushResult === "anonymous") {
        isAuthenticatedRef.current = false;
        pendingRef.current = null;
        clearSyncQueue();
        setHasPendingSync(false);
        setSyncMode("local");
        // Never overwrite local commits made while the initial auth check was in flight.
        return;
      }

      isAuthenticatedRef.current = true;
      const merged =
        localCommitSeqRef.current === seqBeforePull
          ? pulled
          : mergeDeltaMuStates(latestRef.current, pulled);
      latestRef.current = merged;
      setState(merged);
      if (localCommitSeqRef.current !== seqBeforePull) {
        writeLocalDeltaMuState(merged);
      }

      const persistedQueue = readSyncQueue();
      if (pushResult === "unavailable") {
        pendingRef.current = merged;
        pendingOptionsRef.current = { replace: persistedQueue.replace };
        const failed = markSyncAttemptFailed();
        setHasPendingSync(true);
        setSyncMode("error");
        scheduleBackoffRetry(() => {
          if (!isAuthenticatedRef.current || inFlightRef.current || !browserOnline()) return;
          void pushFullStateRef.current?.(latestRef.current, pendingOptionsRef.current);
        }, failed.attempts);
        return;
      }
      if (pushResult === "rejected") {
        pendingRef.current = null;
        clearSyncQueue();
        setHasPendingSync(false);
        setSyncMode("error");
        return;
      }

      // If a previous offline tab queued a pending write that wasn't pushed by pull, flush now
      if (pushResult === undefined && persistedQueue.pending) {
        pendingRef.current = merged;
        pendingOptionsRef.current = { replace: persistedQueue.replace };
        setHasPendingSync(true);
        await pushFullState(merged, { replace: persistedQueue.replace });
        return;
      }

      pendingRef.current = null;
      const done = markSyncSucceeded();
      setHasPendingSync(false);
      setLastSyncedAt(done.lastSyncedAt);
      setSyncMode("cloud");
    } catch {
      setSyncMode("local");
    }
  }, [pushFullState, scheduleBackoffRetry]);

  useEffect(() => {
    if (disabled) return;
    const online = browserOnline();
    setIsOnline(online);
    const local = readLocalDeltaMuState();
    latestRef.current = local;
    setState(local);
    const initialQueue = readSyncQueue();
    setHasPendingSync(initialQueue.pending);
    setLastSyncedAt(initialQueue.lastSyncedAt);
    setReady(true);

    if (!online) {
      setSyncMode("local");
      return;
    }

    let cancelled = false;
    void runInitialPull().catch(() => {
      if (!cancelled) setSyncMode("local");
    });

    return () => {
      cancelled = true;
      clearRetryTimer();
    };
  }, [clearRetryTimer, disabled, runInitialPull]);

  useEffect(() => {
    if (disabled || typeof window === "undefined") return;

    const flushIfReady = (force = false) => {
      if (!browserOnline() || inFlightRef.current) return;
      if (!hasPulledFromCloudRef.current) {
        void runInitialPull();
        return;
      }
      if (!isAuthenticatedRef.current) return;
      const queue = readSyncQueue();
      const target = pendingRef.current ?? (queue.pending ? latestRef.current : null);
      if (!target) return;
      if (!force && !canFlushSyncQueue(queue, true)) return;
      void pushFullState(target, {
        replace: Boolean(pendingOptionsRef.current.replace || queue.replace),
      });
    };

    const onOnline = () => {
      setIsOnline(true);
      flushIfReady(true);
    };
    const onOffline = () => {
      setIsOnline(false);
      clearRetryTimer();
    };
    const onVisibilityChange = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        flushIfReady(false);
      }
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [clearRetryTimer, disabled, pushFullState, runInitialPull]);

  useEffect(() => {
    if (disabled || typeof window === "undefined") return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onVaultChanged = () => {
      localCommitSeqRef.current += 1;
      const hydrated = {
        ...hydrateLocalVaultIntoState(latestRef.current),
        updatedAt: Math.max(Date.now(), (latestRef.current.updatedAt || 0) + 1),
      };
      latestRef.current = hydrated;
      setState(hydrated);
      writeLocalDeltaMuState(hydrated);
      if (!isAuthenticatedRef.current) return;
      pendingRef.current = hydrated;
      pendingOptionsRef.current = {};
      markSyncPending({ replace: false });
      setHasPendingSync(true);
      if (!browserOnline()) {
        setSyncMode("error");
        return;
      }
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        if (!isAuthenticatedRef.current) return;
        void pushFullState(latestRef.current, {});
      }, 350);
    };
    window.addEventListener(VAULT_CHANGED_EVENT, onVaultChanged);
    return () => {
      window.removeEventListener(VAULT_CHANGED_EVENT, onVaultChanged);
      if (timer) clearTimeout(timer);
    };
  }, [disabled, pushFullState]);

  const commitState = useCallback(
    (
      next: DeltaMuState,
      newEvents: StudyEvent[] = [],
      options: { replace?: boolean } = {},
    ) => {
      localCommitSeqRef.current += 1;
      const mergedNext = options.replace ? next : hydrateLocalVaultIntoState(next);
      latestRef.current = mergedNext;
      setState(mergedNext);
      writeLocalDeltaMuState(mergedNext);
      if (!isAuthenticatedRef.current) return;
      pendingRef.current = mergedNext;
      pendingOptionsRef.current = options;
      markSyncPending({ replace: Boolean(options.replace) });
      setHasPendingSync(true);
      if (!browserOnline()) {
        setSyncMode("error");
        return;
      }
      inFlightRef.current = true;
      setSyncMode("syncing");
      pushDeltaMuToCloud(mergedNext, newEvents, options)
        .then((result) => {
          applyPushResult(result, mergedNext);
        })
        .catch(() => {
          applyPushResult("unavailable", mergedNext);
        })
        .finally(() => {
          inFlightRef.current = false;
        });
    },
    [applyPushResult],
  );

  const retrySync = useCallback(() => {
    if (!browserOnline()) {
      setIsOnline(false);
      return;
    }
    if (!hasPulledFromCloudRef.current) {
      void runInitialPull();
      return;
    }
    if (!isAuthenticatedRef.current) return;
    const queue = readSyncQueue();
    const target = pendingRef.current ?? latestRef.current;
    void pushFullState(target, {
      replace: Boolean(pendingOptionsRef.current.replace || queue.replace),
    });
  }, [pushFullState, runInitialPull]);

  const resetForSignOut = useCallback(() => {
    clearRetryTimer();
    clearLocalDeltaMuStorage();
    isAuthenticatedRef.current = false;
    pendingRef.current = null;
    pendingOptionsRef.current = {};
    setHasPendingSync(false);
    setLastSyncedAt(null);
    const fresh = createInitialState();
    latestRef.current = fresh;
    setState(fresh);
    setSyncMode("local");
  }, [clearRetryTimer]);

  return {
    state,
    ready,
    syncMode,
    isOnline,
    hasPendingSync,
    lastSyncedAt,
    commitState,
    retrySync,
    resetForSignOut,
  };
}

export function DeltaMuProvider({ children }: { children: React.ReactNode }) {
  const value = useProvideDeltaMuState(false);
  return (
    <DeltaMuContext.Provider value={value}>{children}</DeltaMuContext.Provider>
  );
}

export function useOptionalDeltaMuContext(): DeltaMuContextValue | null {
  return useContext(DeltaMuContext);
}
