import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteNote,
  pinNote,
  readNotes,
  readNotesWithTombstones,
  readPins,
  readPinsWithTombstones,
  saveNote,
  unpin,
  updateNote,
} from "@/features/prep/study";
import { bankLabMissionXp, LAB_MISSIONS_STORAGE_KEY, readCompletedLabMissionIds } from "./labMission";
import { getCompletedLabMissionIdSet } from "./labMissionRegistry";
import { createInitialState } from "./mastery";
import {
  composeDeltaMuCloudState,
  exportDeltaMuBackupJson,
  mergeDeltaMuStates,
  parseDeltaMuBackupJson,
} from "./storage";
import type { VaultNoteRecord, VaultPinRecord } from "./types";
import {
  applyRestoredVaultEntries,
  completedLabMissionsNeedUpload,
  hydrateLocalVaultIntoState,
  mergeCompletedLabMissions,
  mergeVaultNotes,
  mergeVaultPins,
  mirrorVaultStateToLocalStorage,
  VAULT_CHANGED_EVENT,
  VAULT_NOTES_STORAGE_KEY,
  VAULT_PINS_STORAGE_KEY,
  VAULT_SYNCED_EVENT,
  vaultNotesNeedUpload,
  vaultPinsNeedUpload,
} from "./vaultSync";

function makeNote(overrides: Partial<VaultNoteRecord> = {}): VaultNoteRecord {
  return {
    id: "n-1",
    text: "Power rule brings the exponent down.",
    slug: null,
    topicId: "power-rule",
    createdAt: 1000,
    updatedAt: 1000,
    ...overrides,
  };
}

function makePin(overrides: Partial<VaultPinRecord> = {}): VaultPinRecord {
  return {
    id: "p-1",
    kind: "note",
    slug: null,
    noteId: "n-1",
    title: "Power rule brings the exponent down.",
    createdAt: 1000,
    updatedAt: 1000,
    ...overrides,
  };
}

describe("Vault Sync — Conflict-safe LWW & Tombstones", () => {
  it("keeps the newer edit when two devices edit the same note", () => {
    const older = makeNote({ text: "Old wording", updatedAt: 2000 });
    const newer = makeNote({ text: "Refined wording", updatedAt: 4000 });
    const merged = mergeVaultNotes([older], [newer]);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.text).toBe("Refined wording");
    expect(merged[0]?.updatedAt).toBe(4000);
  });

  it("propagates tombstone deletes over older edits and breaks equal-timestamp ties in favor of delete", () => {
    const edited = makeNote({ text: "Still here", updatedAt: 3000 });
    const deletedLater = makeNote({ text: "Still here", updatedAt: 3500, deletedAt: 3500 });
    const mergedLater = mergeVaultNotes([edited], [deletedLater]);
    expect(mergedLater).toHaveLength(1);
    expect(mergedLater[0]?.deletedAt).toBe(3500);

    const deletedTie = makeNote({ text: "Still here", updatedAt: 3000, deletedAt: 3000 });
    const mergedTie = mergeVaultNotes([edited], [deletedTie]);
    expect(mergedTie[0]?.deletedAt).toBe(3000);
  });

  it("allows a strictly newer edit to supersede an older tombstone", () => {
    const deleted = makeNote({ updatedAt: 2000, deletedAt: 2000 });
    const revived = makeNote({ text: "Back with better notes", updatedAt: 5000 });
    const merged = mergeVaultNotes([deleted], [revived]);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.deletedAt).toBeUndefined();
    expect(merged[0]?.text).toBe("Back with better notes");
  });

  it("merges pin tombstones and monotonic lab missions cleanly", () => {
    const livePin = makePin({ updatedAt: 2000 });
    const unpinned = makePin({ updatedAt: 4000, deletedAt: 4000 });
    expect(mergeVaultPins([livePin], [unpinned])[0]?.deletedAt).toBe(4000);

    const missions = mergeCompletedLabMissions(
      { "slope-warmup-intercept-2": 5000, "number-line-warm-up": 6000 },
      { "slope-warmup-intercept-2": 2000, "parabola-warmup-one-double-root": 3000 },
    );
    expect(missions).toEqual({
      "slope-warmup-intercept-2": 2000,
      "parabola-warmup-one-double-root": 3000,
      "number-line-warm-up": 6000,
    });
  });

  it("detects when notes, pins, or lab missions need upload", () => {
    const remoteNote = makeNote({ updatedAt: 1000 });
    const localDeleted = makeNote({ updatedAt: 2000, deletedAt: 2000 });
    expect(vaultNotesNeedUpload([remoteNote], [remoteNote])).toBe(false);
    expect(vaultNotesNeedUpload([localDeleted], [remoteNote])).toBe(true);

    const remotePin = makePin({ updatedAt: 1000 });
    const localUnpinned = makePin({ updatedAt: 2000, deletedAt: 2000 });
    expect(vaultPinsNeedUpload([remotePin], [remotePin])).toBe(false);
    expect(vaultPinsNeedUpload([localUnpinned], [remotePin])).toBe(true);

    expect(
      completedLabMissionsNeedUpload(
        { "slope-warmup-intercept-2": 1000 },
        { "slope-warmup-intercept-2": 1000 },
      ),
    ).toBe(false);
    expect(
      completedLabMissionsNeedUpload(
        { "slope-warmup-intercept-2": 1000, "number-line-warm-up": 2000 },
        { "slope-warmup-intercept-2": 1000 },
      ),
    ).toBe(true);
  });

  it("round-trips notes, pins, tombstones, and lab missions in unified JSON backup and salvages legacy backups", () => {
    const base = {
      ...createInitialState(1000),
      notes: [makeNote({ id: "n-live", updatedAt: 2000 }), makeNote({ id: "n-del", updatedAt: 2500, deletedAt: 2500 })],
      pins: [makePin({ id: "p-live", noteId: "n-live", updatedAt: 2100 })],
      completedLabMissions: { "slope-warmup-intercept-2": 2200 },
      updatedAt: 2500,
    };

    const json = exportDeltaMuBackupJson(base);
    const parsed = parseDeltaMuBackupJson(JSON.parse(json));
    expect(parsed?.notes).toHaveLength(2);
    expect(parsed?.notes?.find((n) => n.id === "n-del")?.deletedAt).toBe(2500);
    expect(parsed?.pins).toHaveLength(1);
    expect(parsed?.completedLabMissions).toEqual({ "slope-warmup-intercept-2": 2200 });

    // Salvage legacy top-level `notes.localStorage.prep_notebook` & `prep_pins`
    const legacyBlob = {
      app: "Malex",
      version: 1,
      exportedAt: new Date(3000).toISOString(),
      state: createInitialState(1000),
      notes: {
        v: 2,
        exportedAt: 3000,
        localStorage: {
          prep_notebook: JSON.stringify([
            { id: "legacy-1", text: "Factor out GCF first.", slug: null, createdAt: 1500 },
          ]),
          prep_pins: JSON.stringify([
            { id: "legacy-p1", kind: "note", slug: null, noteId: "legacy-1", title: "Factor out GCF first.", createdAt: 1600 },
          ]),
        },
        cookies: {},
      },
    };

    const salvaged = parseDeltaMuBackupJson(legacyBlob);
    expect(salvaged?.notes).toEqual([
      {
        id: "legacy-1",
        text: "Factor out GCF first.",
        slug: null,
        createdAt: 1500,
        updatedAt: 1500,
      },
    ]);
    expect(salvaged?.pins).toHaveLength(1);
  });

  it("composes live dm_notes and dm_lab_missions rows onto snapshots and counts synced missions in registry", () => {
    const composed = composeDeltaMuCloudState(null, {
      mastery: {},
      events: [],
      notes: [makeNote({ id: "cloud-note", updatedAt: 4200 })],
      pins: [makePin({ id: "cloud-pin", noteId: "cloud-note", updatedAt: 4300 })],
      completedLabMissions: { "slope-warmup-intercept-2": 4400 },
    });

    expect(composed?.notes).toHaveLength(1);
    expect(composed?.pins).toHaveLength(1);
    expect(composed?.completedLabMissions).toEqual({ "slope-warmup-intercept-2": 4400 });
    expect(composed?.updatedAt).toBe(4400);

    const doneSet = getCompletedLabMissionIdSet(composed, null);
    expect(doneSet.has("slope-warmup-intercept-2")).toBe(true);

    // bankLabMissionXp also stamps completedLabMissions directly on DeltaMuState
    const banked = bankLabMissionXp(createInitialState(1000), {
      missionId: "number-line-warm-up",
      nodeId: "integers-negatives",
      now: 5000,
    });
    expect(banked.state.completedLabMissions).toEqual({ "number-line-warm-up": 5000 });
  });

  it("revives locally deleted notes and pins when explicitly restoring a backup file", () => {
    const exportedNote = makeNote({ id: "n-restore", text: "Saved before delete", createdAt: 1000, updatedAt: 1000 });
    const exportedPin = makePin({ id: "p-restore", noteId: "n-restore", createdAt: 1000, updatedAt: 1000 });
    const current = {
      ...createInitialState(2000),
      notes: [makeNote({ id: "n-restore", text: "Saved before delete", createdAt: 1000, updatedAt: 2000, deletedAt: 2000 })],
      pins: [makePin({ id: "p-restore", noteId: "n-restore", createdAt: 1000, updatedAt: 2000, deletedAt: 2000 })],
      updatedAt: 2000,
    };
    const imported = {
      ...createInitialState(1000),
      notes: [exportedNote],
      pins: [exportedPin],
      updatedAt: 1000,
    };
    const restored = applyRestoredVaultEntries(mergeDeltaMuStates(current, imported), imported, 5000);
    expect(restored.notes?.[0]?.deletedAt).toBeUndefined();
    expect(restored.notes?.[0]?.updatedAt).toBe(5000);
    expect(restored.pins?.[0]?.deletedAt).toBeUndefined();
    expect(restored.pins?.[0]?.updatedAt).toBe(5000);
  });
});

describe("Browser localStorage vault integration", () => {
  const store = new Map<string, string>();
  const listeners = new Map<string, Set<EventListener>>();

  beforeEach(() => {
    store.clear();
    listeners.clear();
    const fakeLocalStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
    };
    const fakeWindow = {
      localStorage: fakeLocalStorage,
      addEventListener: (type: string, fn: EventListener) => {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)!.add(fn);
      },
      removeEventListener: (type: string, fn: EventListener) => {
        listeners.get(type)?.delete(fn);
      },
      dispatchEvent: (ev: Event) => {
        for (const fn of listeners.get(ev.type) ?? []) fn(ev);
        return true;
      },
    };
    vi.stubGlobal("window", fakeWindow);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("writes tombstones on delete/unpin, hides them from readNotes/readPins, and dispatches vault events", () => {
    let changedCount = 0;
    window.addEventListener(VAULT_CHANGED_EVENT, () => {
      changedCount += 1;
    });

    const created = saveNote("Remember chain rule outer × inner.", null, "chain-rule");
    expect(readNotes()).toHaveLength(1);
    expect(changedCount).toBe(1);

    updateNote(created.id, "Chain rule: f'(g(x)) · g'(x)");
    expect(readNotes()[0]?.text).toBe("Chain rule: f'(g(x)) · g'(x)");
    expect(changedCount).toBe(2);

    const pinned = pinNote(readNotes()[0]!);
    expect(readPins()).toHaveLength(1);
    expect(changedCount).toBe(3);

    unpin(pinned.id);
    expect(readPins()).toHaveLength(0);
    expect(readPinsWithTombstones()).toHaveLength(1);
    expect(readPinsWithTombstones()[0]?.deletedAt).toBeTruthy();

    deleteNote(created.id);
    expect(readNotes()).toHaveLength(0);
    expect(readNotesWithTombstones()).toHaveLength(1);
    expect(readNotesWithTombstones()[0]?.deletedAt).toBeTruthy();
    expect(changedCount).toBe(5);

    // Hydrate into DeltaMuState preserves tombstones for cross-device sync
    const hydrated = hydrateLocalVaultIntoState(createInitialState(1000));
    expect(hydrated.notes?.[0]?.deletedAt).toBeTruthy();
    expect(hydrated.pins?.[0]?.deletedAt).toBeTruthy();
  });

  it("mirrors merged remote notes, pins, and lab missions back into legacy localStorage keys", () => {
    let syncedCount = 0;
    window.addEventListener(VAULT_SYNCED_EVENT, () => {
      syncedCount += 1;
    });

    const remoteState = mergeDeltaMuStates(createInitialState(1000), {
      notes: [makeNote({ id: "remote-n1", text: "From laptop", updatedAt: 5000 })],
      pins: [makePin({ id: "remote-p1", noteId: "remote-n1", title: "From laptop", updatedAt: 5000 })],
      completedLabMissions: { "slope-warmup-intercept-2": 5000 },
      updatedAt: 5000,
    });

    mirrorVaultStateToLocalStorage(remoteState);
    expect(syncedCount).toBe(1);
    expect(readNotes().map((n) => n.text)).toEqual(["From laptop"]);
    expect(readPins().map((p) => p.id)).toEqual(["remote-p1"]);
    expect(readCompletedLabMissionIds()).toEqual(["slope-warmup-intercept-2"]);
    expect(store.get(VAULT_NOTES_STORAGE_KEY)).toContain("From laptop");
    expect(store.get(VAULT_PINS_STORAGE_KEY)).toContain("remote-p1");
    expect(store.get(LAB_MISSIONS_STORAGE_KEY)).toContain("slope-warmup-intercept-2");
  });
});
