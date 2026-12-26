import {
  LAB_MISSIONS_STORAGE_KEY,
  readCompletedLabMissionIds,
  writeCompletedLabMissionIds,
} from "./labMission";
import type { DeltaMuState, VaultNoteRecord, VaultPinRecord } from "./types";

export const VAULT_NOTES_STORAGE_KEY = "prep_notebook";
export const VAULT_PINS_STORAGE_KEY = "prep_pins";
export const VAULT_CHANGED_EVENT = "malex:vault-changed";
export const VAULT_SYNCED_EVENT = "malex:vault-synced";

const MAX_VAULT_NOTES = 500;
const MAX_VAULT_PINS = 250;
const MAX_LAB_MISSIONS = 500;
const MAX_NOTE_TEXT_LEN = 4000;
const MAX_ID_LEN = 120;
const MAX_TITLE_LEN = 200;
const MISSION_ID_RE = /^[a-zA-Z0-9._:-]{1,120}$/;

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function validStamp(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return null;
  return Math.round(value);
}

function noteVersionTs(note: Pick<VaultNoteRecord, "createdAt" | "updatedAt" | "deletedAt">): number {
  return Math.max(note.createdAt, note.updatedAt, note.deletedAt ?? 0);
}

function pinVersionTs(pin: Pick<VaultPinRecord, "createdAt" | "updatedAt" | "deletedAt">): number {
  return Math.max(pin.createdAt, pin.updatedAt, pin.deletedAt ?? 0);
}

export function sanitizeVaultNotes(raw: unknown): VaultNoteRecord[] {
  if (!Array.isArray(raw)) return [];
  const byId = new Map<string, VaultNoteRecord>();
  for (const item of raw) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.id !== "string") continue;
    const id = rec.id.trim();
    if (!id || id.length > MAX_ID_LEN) continue;
    if (typeof rec.text !== "string") continue;
    const createdAt = validStamp(rec.createdAt);
    if (createdAt === null) continue;
    const updatedAt = validStamp(rec.updatedAt) ?? createdAt;
    const deletedAt = validStamp(rec.deletedAt);
    const slug =
      typeof rec.slug === "string" && rec.slug.trim().length > 0
        ? rec.slug.trim().slice(0, MAX_ID_LEN)
        : null;
    const topicId =
      typeof rec.topicId === "string" && rec.topicId.trim().length > 0
        ? rec.topicId.trim().slice(0, MAX_ID_LEN)
        : undefined;

    const clean: VaultNoteRecord = {
      id,
      text: rec.text.slice(0, MAX_NOTE_TEXT_LEN),
      slug,
      createdAt,
      updatedAt: Math.max(createdAt, updatedAt),
      ...(topicId ? { topicId } : {}),
      ...(deletedAt !== null ? { deletedAt } : {}),
    };

    const prev = byId.get(id);
    if (!prev || pickWinningNote(prev, clean) === clean) {
      byId.set(id, clean);
    }
  }

  return sortAndCapNotes(Array.from(byId.values()));
}

function pickWinningNote(a: VaultNoteRecord, b: VaultNoteRecord): VaultNoteRecord {
  const tsA = noteVersionTs(a);
  const tsB = noteVersionTs(b);
  if (tsB > tsA) return b;
  if (tsA > tsB) return a;
  // Equal timestamp tie-breaker: tombstone wins so deletes do not resurrect.
  if (b.deletedAt && !a.deletedAt) return b;
  if (a.deletedAt && !b.deletedAt) return a;
  return b.text.length >= a.text.length ? b : a;
}

function sortAndCapNotes(notes: VaultNoteRecord[]): VaultNoteRecord[] {
  const live = notes.filter((n) => !n.deletedAt).sort((a, b) => b.createdAt - a.createdAt);
  const deleted = notes
    .filter((n) => Boolean(n.deletedAt))
    .sort((a, b) => noteVersionTs(b) - noteVersionTs(a));
  if (live.length >= MAX_VAULT_NOTES) return live.slice(0, MAX_VAULT_NOTES);
  return [...live, ...deleted.slice(0, MAX_VAULT_NOTES - live.length)];
}

/**
 * Conflict-safe Last-Write-Wins merge for Personal Notes with tombstone deletes.
 * A newer delete (deletedAt >= edit updatedAt) stays deleted across devices;
 * a newer edit after a delete cleanly supersedes it.
 */
export function mergeVaultNotes(
  local: readonly VaultNoteRecord[] | undefined,
  remote: readonly VaultNoteRecord[] | undefined,
): VaultNoteRecord[] {
  const byId = new Map<string, VaultNoteRecord>();
  for (const item of sanitizeVaultNotes(remote)) {
    byId.set(item.id, item);
  }
  for (const item of sanitizeVaultNotes(local)) {
    const prev = byId.get(item.id);
    byId.set(item.id, prev ? pickWinningNote(prev, item) : item);
  }
  return sortAndCapNotes(Array.from(byId.values()));
}

export function sanitizeVaultPins(raw: unknown): VaultPinRecord[] {
  if (!Array.isArray(raw)) return [];
  const byId = new Map<string, VaultPinRecord>();
  for (const item of raw) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.id !== "string") continue;
    const id = rec.id.trim();
    if (!id || id.length > MAX_ID_LEN) continue;
    if (rec.kind !== "sitting" && rec.kind !== "note") continue;
    if (typeof rec.title !== "string") continue;
    const createdAt = validStamp(rec.createdAt);
    if (createdAt === null) continue;
    const updatedAt = validStamp(rec.updatedAt) ?? createdAt;
    const deletedAt = validStamp(rec.deletedAt);
    const slug =
      typeof rec.slug === "string" && rec.slug.trim().length > 0
        ? rec.slug.trim().slice(0, MAX_ID_LEN)
        : null;
    const noteId =
      typeof rec.noteId === "string" && rec.noteId.trim().length > 0
        ? rec.noteId.trim().slice(0, MAX_ID_LEN)
        : null;

    const clean: VaultPinRecord = {
      id,
      kind: rec.kind,
      slug,
      noteId,
      title: rec.title.slice(0, MAX_TITLE_LEN),
      createdAt,
      updatedAt: Math.max(createdAt, updatedAt),
      ...(deletedAt !== null ? { deletedAt } : {}),
    };

    const prev = byId.get(id);
    if (!prev || pickWinningPin(prev, clean) === clean) {
      byId.set(id, clean);
    }
  }

  return sortAndCapPins(Array.from(byId.values()));
}

function pickWinningPin(a: VaultPinRecord, b: VaultPinRecord): VaultPinRecord {
  const tsA = pinVersionTs(a);
  const tsB = pinVersionTs(b);
  if (tsB > tsA) return b;
  if (tsA > tsB) return a;
  if (b.deletedAt && !a.deletedAt) return b;
  if (a.deletedAt && !b.deletedAt) return a;
  return b;
}

function sortAndCapPins(pins: VaultPinRecord[]): VaultPinRecord[] {
  const live = pins.filter((p) => !p.deletedAt).sort((a, b) => b.createdAt - a.createdAt);
  const deleted = pins
    .filter((p) => Boolean(p.deletedAt))
    .sort((a, b) => pinVersionTs(b) - pinVersionTs(a));
  if (live.length >= MAX_VAULT_PINS) return live.slice(0, MAX_VAULT_PINS);
  return [...live, ...deleted.slice(0, MAX_VAULT_PINS - live.length)];
}

export function mergeVaultPins(
  local: readonly VaultPinRecord[] | undefined,
  remote: readonly VaultPinRecord[] | undefined,
): VaultPinRecord[] {
  const byId = new Map<string, VaultPinRecord>();
  for (const item of sanitizeVaultPins(remote)) {
    byId.set(item.id, item);
  }
  for (const item of sanitizeVaultPins(local)) {
    const prev = byId.get(item.id);
    byId.set(item.id, prev ? pickWinningPin(prev, item) : item);
  }
  return sortAndCapPins(Array.from(byId.values()));
}

export function sanitizeCompletedLabMissions(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, number> = {};
  if (Array.isArray(raw)) {
    const now = Date.now();
    for (const item of raw) {
      if (Object.keys(out).length >= MAX_LAB_MISSIONS) break;
      if (typeof item !== "string") continue;
      const id = item.trim();
      if (!MISSION_ID_RE.test(id)) continue;
      out[id] = now;
    }
    return out;
  }
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (Object.keys(out).length >= MAX_LAB_MISSIONS) break;
    const id = k.trim();
    const stamp = validStamp(v);
    if (!MISSION_ID_RE.test(id) || stamp === null) continue;
    out[id] = stamp;
  }
  return out;
}

export function mergeCompletedLabMissions(
  local: Record<string, number> | undefined,
  remote: Record<string, number> | undefined,
): Record<string, number> {
  const out: Record<string, number> = { ...sanitizeCompletedLabMissions(remote) };
  for (const [id, stamp] of Object.entries(sanitizeCompletedLabMissions(local))) {
    out[id] = out[id] ? Math.min(out[id]!, stamp) : stamp;
  }
  return out;
}

export function vaultNotesNeedUpload(
  merged: readonly VaultNoteRecord[] | undefined,
  remote: readonly VaultNoteRecord[] | undefined,
): boolean {
  const localList = sanitizeVaultNotes(merged);
  if (localList.length === 0) return false;
  const remoteById = new Map(sanitizeVaultNotes(remote).map((n) => [n.id, n]));
  for (const note of localList) {
    const other = remoteById.get(note.id);
    if (!other) return true;
    if (noteVersionTs(note) > noteVersionTs(other)) return true;
    if (Boolean(note.deletedAt) !== Boolean(other.deletedAt)) return true;
    if (note.text !== other.text) return true;
  }
  return false;
}

export function vaultPinsNeedUpload(
  merged: readonly VaultPinRecord[] | undefined,
  remote: readonly VaultPinRecord[] | undefined,
): boolean {
  const localList = sanitizeVaultPins(merged);
  if (localList.length === 0) return false;
  const remoteById = new Map(sanitizeVaultPins(remote).map((p) => [p.id, p]));
  for (const pin of localList) {
    const other = remoteById.get(pin.id);
    if (!other) return true;
    if (pinVersionTs(pin) > pinVersionTs(other)) return true;
    if (Boolean(pin.deletedAt) !== Boolean(other.deletedAt)) return true;
  }
  return false;
}

export function completedLabMissionsNeedUpload(
  merged: Record<string, number> | undefined,
  remote: Record<string, number> | undefined,
): boolean {
  const localMap = sanitizeCompletedLabMissions(merged);
  const remoteMap = sanitizeCompletedLabMissions(remote);
  for (const id of Object.keys(localMap)) {
    if (!remoteMap[id]) return true;
  }
  return false;
}

/** Read raw browser vault keys (notes, pins, lab missions) safely. */
export function readBrowserVaultSlice(): {
  notes: VaultNoteRecord[];
  pins: VaultPinRecord[];
  completedLabMissions: Record<string, number>;
} {
  if (!isBrowser()) return { notes: [], pins: [], completedLabMissions: {} };
  let notes: VaultNoteRecord[] = [];
  let pins: VaultPinRecord[] = [];
  try {
    const rawNotes = window.localStorage.getItem(VAULT_NOTES_STORAGE_KEY);
    if (rawNotes) notes = sanitizeVaultNotes(JSON.parse(rawNotes));
  } catch {
    notes = [];
  }
  try {
    const rawPins = window.localStorage.getItem(VAULT_PINS_STORAGE_KEY);
    if (rawPins) pins = sanitizeVaultPins(JSON.parse(rawPins));
  } catch {
    pins = [];
  }
  const missionIds = readCompletedLabMissionIds();
  const completedLabMissions: Record<string, number> = {};
  const stamp = Date.now();
  for (const id of missionIds) {
    if (MISSION_ID_RE.test(id)) completedLabMissions[id] = stamp;
  }
  return { notes, pins, completedLabMissions };
}

/** Merge live browser notes, pins, and lab missions into a DeltaMuState cleanly. */
export function hydrateLocalVaultIntoState(state: DeltaMuState): DeltaMuState {
  if (!isBrowser()) return state;
  const browser = readBrowserVaultSlice();
  const notes = mergeVaultNotes(browser.notes, state.notes);
  const pins = mergeVaultPins(browser.pins, state.pins);
  const completedLabMissions = mergeCompletedLabMissions(
    browser.completedLabMissions,
    state.completedLabMissions,
  );
  return {
    ...state,
    ...(notes.length > 0 ? { notes } : {}),
    ...(pins.length > 0 ? { pins } : {}),
    ...(Object.keys(completedLabMissions).length > 0 ? { completedLabMissions } : {}),
  };
}

/** Mirror merged cloud/restored notes, pins, and lab missions back into legacy localStorage keys. */
export function mirrorVaultStateToLocalStorage(state: DeltaMuState): void {
  if (!isBrowser()) return;
  try {
    if (state.notes !== undefined) {
      window.localStorage.setItem(
        VAULT_NOTES_STORAGE_KEY,
        JSON.stringify(sanitizeVaultNotes(state.notes)),
      );
    }
    if (state.pins !== undefined) {
      window.localStorage.setItem(
        VAULT_PINS_STORAGE_KEY,
        JSON.stringify(sanitizeVaultPins(state.pins)),
      );
    }
    if (state.completedLabMissions !== undefined) {
      const ids = Object.keys(sanitizeCompletedLabMissions(state.completedLabMissions));
      writeCompletedLabMissionIds(ids, window.localStorage, { silent: true });
    }
    window.dispatchEvent(new CustomEvent(VAULT_SYNCED_EVENT));
  } catch {
    // Ignore storage / quota errors cleanly
  }
}

export function clearLocalVaultKeys(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(VAULT_NOTES_STORAGE_KEY);
    window.localStorage.removeItem(VAULT_PINS_STORAGE_KEY);
    window.localStorage.removeItem(LAB_MISSIONS_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(VAULT_SYNCED_EVENT));
  } catch {
    // Ignore storage errors cleanly
  }
}

export function emitVaultChangedEvent(): void {
  if (!isBrowser()) return;
  try {
    window.dispatchEvent(new CustomEvent(VAULT_CHANGED_EVENT));
  } catch {
    // Ignore event dispatch errors
  }
}

/**
 * Revives live notes and pins from an explicit user-imported backup file when
 * the local device currently holds a newer delete tombstone, stamping a fresh
 * `updatedAt` so the restored record also propagates cleanly on next cloud sync.
 */
export function applyRestoredVaultEntries(
  merged: DeltaMuState,
  imported: Pick<DeltaMuState, "notes" | "pins">,
  now = Date.now(),
): DeltaMuState {
  let changed = false;

  const notesById = new Map(sanitizeVaultNotes(merged.notes).map((n) => [n.id, n]));
  for (const impNote of sanitizeVaultNotes(imported.notes)) {
    if (impNote.deletedAt) continue;
    const cur = notesById.get(impNote.id);
    if (!cur || cur.deletedAt) {
      const bump = Math.max(now, cur ? noteVersionTs(cur) + 1 : impNote.updatedAt);
      notesById.set(impNote.id, {
        id: impNote.id,
        text: impNote.text,
        slug: impNote.slug,
        ...(impNote.topicId ? { topicId: impNote.topicId } : {}),
        createdAt: impNote.createdAt,
        updatedAt: bump,
      });
      changed = true;
    }
  }

  const pinsById = new Map(sanitizeVaultPins(merged.pins).map((p) => [p.id, p]));
  for (const impPin of sanitizeVaultPins(imported.pins)) {
    if (impPin.deletedAt) continue;
    const cur = pinsById.get(impPin.id);
    if (!cur || cur.deletedAt) {
      const bump = Math.max(now, cur ? pinVersionTs(cur) + 1 : impPin.updatedAt);
      pinsById.set(impPin.id, {
        id: impPin.id,
        kind: impPin.kind,
        slug: impPin.slug,
        noteId: impPin.noteId,
        title: impPin.title,
        createdAt: impPin.createdAt,
        updatedAt: bump,
      });
      changed = true;
    }
  }

  if (!changed) return merged;
  const nextNotes = sortAndCapNotes(Array.from(notesById.values()));
  const nextPins = sortAndCapPins(Array.from(pinsById.values()));
  return {
    ...merged,
    ...(nextNotes.length > 0 ? { notes: nextNotes } : {}),
    ...(nextPins.length > 0 ? { pins: nextPins } : {}),
    updatedAt: Math.max(merged.updatedAt || 0, now),
  };
}
