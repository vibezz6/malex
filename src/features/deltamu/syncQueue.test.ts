import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import {
  canFlushSyncQueue,
  clearSyncQueue,
  DELTAMU_SYNC_QUEUE_KEY,
  markSyncAttemptFailed,
  markSyncPending,
  markSyncSucceeded,
  nextRetryDelayMs,
  readSyncQueue,
  type SyncQueueStorage,
} from "./syncQueue";

function memStorage(): SyncQueueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe("Offline Sync Retry Queue", () => {
  it("persists pending offline edits, tracks exponential backoff, and clears cleanly on success", () => {
    const store = memStorage();
    expect(readSyncQueue(store)).toMatchObject({
      pending: false,
      attempts: 0,
      lastSyncedAt: null,
    });

    const queued = markSyncPending({ now: 1_000 }, store);
    expect(queued.pending).toBe(true);
    expect(queued.queuedAt).toBe(1_000);
    expect(canFlushSyncQueue(queued, false, 1_500)).toBe(false);
    expect(canFlushSyncQueue(queued, true, 1_500)).toBe(true);

    const failed1 = markSyncAttemptFailed(2_000, store);
    expect(failed1.attempts).toBe(1);
    expect(nextRetryDelayMs(0)).toBe(2_000);
    expect(nextRetryDelayMs(1)).toBe(4_000);
    expect(nextRetryDelayMs(6)).toBe(30_000);
    // Still inside 2s backoff window
    expect(canFlushSyncQueue(failed1, true, 3_500)).toBe(false);
    // Backoff elapsed -> eligible to flush
    expect(canFlushSyncQueue(failed1, true, 4_000)).toBe(true);

    const synced = markSyncSucceeded(5_000, store);
    expect(synced.pending).toBe(false);
    expect(synced.attempts).toBe(0);
    expect(synced.lastSyncedAt).toBe(5_000);
    expect(canFlushSyncQueue(synced, true, 6_000)).toBe(false);

    clearSyncQueue(store);
    expect(store.getItem(DELTAMU_SYNC_QUEUE_KEY)).toBeNull();
  });

  it("preserves replace flag across queued writes and tolerates malformed storage", () => {
    const store = memStorage();
    store.setItem(DELTAMU_SYNC_QUEUE_KEY, "{broken-json");
    expect(readSyncQueue(store).pending).toBe(false);

    markSyncPending({ replace: true, now: 1_000 }, store);
    const second = markSyncPending({ replace: false, now: 2_000 }, store);
    expect(second.replace).toBe(true);
    expect(second.queuedAt).toBe(1_000);
  });
});

describe("PWA manifest", () => {
  it("declares valid standalone metadata, shortcuts, and existing icon assets", () => {
    const m = manifest();
    expect(m.name).toContain("Malex");
    expect(m.short_name).toBe("Malex");
    expect(m.start_url).toBe("/today");
    expect(m.display).toBe("standalone");
    expect(m.icons && m.icons.length).toBeGreaterThanOrEqual(4);
    for (const icon of m.icons ?? []) {
      const publicPath = path.join(process.cwd(), "public", icon.src.replace(/^\//, ""));
      expect(existsSync(publicPath), `Missing manifest icon: ${icon.src}`).toBe(true);
    }
    expect(m.shortcuts?.map((s) => s.url)).toEqual(["/today", "/map", "/labs", "/notebook"]);
  });
});
