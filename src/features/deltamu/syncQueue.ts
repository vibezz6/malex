export const DELTAMU_SYNC_QUEUE_KEY = "deltamu_sync_queue_v1";

export interface SyncQueueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface SyncQueueState {
  pending: boolean;
  replace: boolean;
  queuedAt: number | null;
  attempts: number;
  lastAttemptAt: number | null;
  lastSyncedAt: number | null;
}

const DEFAULT_SYNC_QUEUE: SyncQueueState = {
  pending: false,
  replace: false,
  queuedAt: null,
  attempts: 0,
  lastAttemptAt: null,
  lastSyncedAt: null,
};

const BASE_RETRY_MS = 2_000;
const MAX_RETRY_MS = 30_000;

function defaultStorage(): SyncQueueStorage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function validTs(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return null;
  return Math.round(value);
}

function writeSyncQueue(
  next: SyncQueueState,
  storage: SyncQueueStorage | null = defaultStorage(),
): SyncQueueState {
  if (!storage) return next;
  try {
    storage.setItem(DELTAMU_SYNC_QUEUE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage / quota errors cleanly
  }
  return next;
}

export function readSyncQueue(
  storage: SyncQueueStorage | null = defaultStorage(),
): SyncQueueState {
  if (!storage) return { ...DEFAULT_SYNC_QUEUE };
  try {
    const raw = storage.getItem(DELTAMU_SYNC_QUEUE_KEY);
    if (!raw) return { ...DEFAULT_SYNC_QUEUE };
    const parsed = JSON.parse(raw) as Partial<SyncQueueState>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ...DEFAULT_SYNC_QUEUE };
    }
    return {
      pending: Boolean(parsed.pending),
      replace: Boolean(parsed.replace),
      queuedAt: validTs(parsed.queuedAt),
      attempts:
        typeof parsed.attempts === "number" && Number.isFinite(parsed.attempts) && parsed.attempts >= 0
          ? Math.min(100, Math.round(parsed.attempts))
          : 0,
      lastAttemptAt: validTs(parsed.lastAttemptAt),
      lastSyncedAt: validTs(parsed.lastSyncedAt),
    };
  } catch {
    return { ...DEFAULT_SYNC_QUEUE };
  }
}

export function markSyncPending(
  options: { replace?: boolean; now?: number } = {},
  storage: SyncQueueStorage | null = defaultStorage(),
): SyncQueueState {
  const now = options.now ?? Date.now();
  const prev = readSyncQueue(storage);
  return writeSyncQueue(
    {
      pending: true,
      replace: prev.replace || Boolean(options.replace),
      queuedAt: prev.queuedAt ?? now,
      attempts: 0,
      lastAttemptAt: prev.lastAttemptAt,
      lastSyncedAt: prev.lastSyncedAt,
    },
    storage,
  );
}

export function markSyncAttemptFailed(
  now = Date.now(),
  storage: SyncQueueStorage | null = defaultStorage(),
): SyncQueueState {
  const prev = readSyncQueue(storage);
  return writeSyncQueue(
    {
      pending: true,
      replace: prev.replace,
      queuedAt: prev.queuedAt ?? now,
      attempts: Math.min(100, prev.attempts + 1),
      lastAttemptAt: now,
      lastSyncedAt: prev.lastSyncedAt,
    },
    storage,
  );
}

export function markSyncSucceeded(
  now = Date.now(),
  storage: SyncQueueStorage | null = defaultStorage(),
): SyncQueueState {
  return writeSyncQueue(
    {
      pending: false,
      replace: false,
      queuedAt: null,
      attempts: 0,
      lastAttemptAt: now,
      lastSyncedAt: now,
    },
    storage,
  );
}

export function clearSyncQueue(
  storage: SyncQueueStorage | null = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.removeItem(DELTAMU_SYNC_QUEUE_KEY);
  } catch {
    // Ignore storage errors cleanly
  }
}

/** Bounded exponential backoff: 2s, 4s, 8s, 16s, 30s max. */
export function nextRetryDelayMs(attempts: number): number {
  const exp = Math.max(0, Math.min(10, Math.floor(attempts)));
  return Math.min(MAX_RETRY_MS, BASE_RETRY_MS * 2 ** exp);
}

export function canFlushSyncQueue(
  queue: SyncQueueState,
  isOnline: boolean,
  now = Date.now(),
): boolean {
  if (!queue.pending || !isOnline) return false;
  if (queue.attempts <= 0 || queue.lastAttemptAt === null) return true;
  return now - queue.lastAttemptAt >= nextRetryDelayMs(queue.attempts - 1);
}
