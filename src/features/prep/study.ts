"use client";

/**
 * Notebook + Pins — guest-safe study capture backed by localStorage (`prep_notebook`,
 * `prep_pins`) with conflict-safe timestamps & tombstones for cross-device Vault sync.
 */

export interface StudyNote {
  id: string;
  text: string;
  slug: string | null;
  createdAt: number;
  /** Last local or synced mutation timestamp (ms). */
  updatedAt?: number;
  /** Soft-delete tombstone timestamp (ms) so deletes propagate across devices. */
  deletedAt?: number | null;
  /** Curriculum node this field note is tagged to. Omitted on older notes. */
  topicId?: string | null;
}

export interface StudyPin {
  id: string;
  kind: "sitting" | "note";
  slug: string | null;
  noteId: string | null;
  title: string;
  createdAt: number;
  /** Last local or synced mutation timestamp (ms). */
  updatedAt?: number;
  /** Soft-delete tombstone timestamp (ms) so unpins propagate across devices. */
  deletedAt?: number | null;
}

const NOTES_KEY = "prep_notebook";
const PINS_KEY = "prep_pins";
const VAULT_CHANGED_EVENT = "malex:vault-changed";

function notifyVaultChanged(): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(VAULT_CHANGED_EVENT));
  } catch {
    /* ignore event errors */
  }
}

function uid(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
  } catch {
    /* fall through */
  }
  return `${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
}

function readList<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeList(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota / private mode */
  }
}

function validTimestamp(raw: unknown): number | undefined {
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw <= 0) return undefined;
  return Math.round(raw);
}

function validNote(raw: unknown): StudyNote | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  if (typeof rec.id !== "string" || typeof rec.text !== "string") return null;
  if (typeof rec.createdAt !== "number" || !Number.isFinite(rec.createdAt)) return null;
  const updatedAt = validTimestamp(rec.updatedAt);
  const deletedAt = validTimestamp(rec.deletedAt);
  return {
    id: rec.id,
    text: rec.text,
    slug: typeof rec.slug === "string" ? rec.slug : null,
    createdAt: rec.createdAt,
    ...(updatedAt !== undefined ? { updatedAt } : {}),
    ...(deletedAt !== undefined ? { deletedAt } : {}),
    ...(typeof rec.topicId === "string" ? { topicId: rec.topicId } : {}),
  };
}

function validPin(raw: unknown): StudyPin | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  if (typeof rec.id !== "string" || typeof rec.title !== "string") return null;
  if (rec.kind !== "sitting" && rec.kind !== "note") return null;
  if (typeof rec.createdAt !== "number" || !Number.isFinite(rec.createdAt)) return null;
  const updatedAt = validTimestamp(rec.updatedAt);
  const deletedAt = validTimestamp(rec.deletedAt);
  return {
    id: rec.id,
    kind: rec.kind,
    slug: typeof rec.slug === "string" ? rec.slug : null,
    noteId: typeof rec.noteId === "string" ? rec.noteId : null,
    title: rec.title,
    createdAt: rec.createdAt,
    ...(updatedAt !== undefined ? { updatedAt } : {}),
    ...(deletedAt !== undefined ? { deletedAt } : {}),
  };
}

export function readNotesWithTombstones(): StudyNote[] {
  return readList<unknown>(NOTES_KEY)
    .map(validNote)
    .filter((note): note is StudyNote => note !== null)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function readNotes(): StudyNote[] {
  return readNotesWithTombstones().filter((note) => !note.deletedAt);
}

/** Client-side search over note body + sitting tag. Empty query = all. */
export function searchNotes(query: string): StudyNote[] {
  const q = query.trim().toLowerCase();
  if (!q) return readNotes();
  return readNotes().filter(
    (note) =>
      note.text.toLowerCase().includes(q) ||
      (note.slug ?? "").toLowerCase().includes(q) ||
      (note.topicId ?? "").toLowerCase().includes(q),
  );
}

/** Notes-only export (plain JSON, separate from the full backup blob). */
export function exportNotesJson(): string {
  return JSON.stringify({ v: 2, kind: "prep-notes", notes: readNotes() }, null, 2);
}

export function saveNote(
  text: string,
  slug: string | null = null,
  topicId: string | null = null,
): StudyNote {
  const now = Date.now();
  const note: StudyNote = {
    id: uid(),
    text,
    slug,
    createdAt: now,
    updatedAt: now,
    ...(topicId ? { topicId } : {}),
  };
  writeList(NOTES_KEY, [...readNotesWithTombstones(), note]);
  notifyVaultChanged();
  return note;
}

export function deleteNote(id: string): StudyNote[] {
  const now = Date.now();
  const all = readNotesWithTombstones();
  let changed = false;
  const next = all.map((note) => {
    if (note.id !== id || note.deletedAt) return note;
    changed = true;
    return {
      ...note,
      updatedAt: Math.max(now, (note.updatedAt ?? note.createdAt) + 1),
      deletedAt: Math.max(now, (note.updatedAt ?? note.createdAt) + 1),
    };
  });
  writeList(NOTES_KEY, next);
  if (changed) notifyVaultChanged();
  return next.filter((note) => !note.deletedAt);
}

export function updateNote(id: string, text: string): StudyNote[] {
  const trimmed = text.trim();
  if (!trimmed) return readNotes();
  const now = Date.now();
  let changed = false;
  const next = readNotesWithTombstones().map((note) => {
    if (note.id !== id) return note;
    changed = true;
    const prevStamp = Math.max(note.createdAt, note.updatedAt ?? 0, note.deletedAt ?? 0);
    const updated: StudyNote = {
      id: note.id,
      text: trimmed.slice(0, 2000),
      slug: note.slug,
      createdAt: note.createdAt,
      updatedAt: Math.max(now, prevStamp + 1),
      ...(note.topicId ? { topicId: note.topicId } : {}),
    };
    return updated;
  });
  writeList(NOTES_KEY, next);
  if (changed) notifyVaultChanged();
  return next.filter((note) => !note.deletedAt);
}

export function readPinsWithTombstones(): StudyPin[] {
  return readList<unknown>(PINS_KEY)
    .map(validPin)
    .filter((pin): pin is StudyPin => pin !== null)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function readPins(): StudyPin[] {
  return readPinsWithTombstones().filter((pin) => !pin.deletedAt);
}

export function pinSitting(slug: string, title: string): StudyPin {
  const all = readPinsWithTombstones();
  const live = all.find((pin) => !pin.deletedAt && pin.kind === "sitting" && pin.slug === slug);
  if (live) return live;

  const now = Date.now();
  const tombstoned = all.find(
    (pin) => Boolean(pin.deletedAt) && pin.kind === "sitting" && pin.slug === slug,
  );
  if (tombstoned) {
    const prevStamp = Math.max(
      tombstoned.createdAt,
      tombstoned.updatedAt ?? 0,
      tombstoned.deletedAt ?? 0,
    );
    const revived: StudyPin = {
      id: tombstoned.id,
      kind: "sitting",
      slug,
      noteId: null,
      title,
      createdAt: tombstoned.createdAt,
      updatedAt: Math.max(now, prevStamp + 1),
    };
    writeList(
      PINS_KEY,
      all.map((pin) => (pin.id === tombstoned.id ? revived : pin)),
    );
    notifyVaultChanged();
    return revived;
  }

  const pin: StudyPin = {
    id: uid(),
    kind: "sitting",
    slug,
    noteId: null,
    title,
    createdAt: now,
    updatedAt: now,
  };
  writeList(PINS_KEY, [...all, pin]);
  notifyVaultChanged();
  return pin;
}

export function pinNote(note: StudyNote): StudyPin {
  const all = readPinsWithTombstones();
  const live = all.find((pin) => !pin.deletedAt && pin.kind === "note" && pin.noteId === note.id);
  if (live) return live;

  const now = Date.now();
  const tombstoned = all.find(
    (pin) => Boolean(pin.deletedAt) && pin.kind === "note" && pin.noteId === note.id,
  );
  if (tombstoned) {
    const prevStamp = Math.max(
      tombstoned.createdAt,
      tombstoned.updatedAt ?? 0,
      tombstoned.deletedAt ?? 0,
    );
    const revived: StudyPin = {
      id: tombstoned.id,
      kind: "note",
      slug: note.slug,
      noteId: note.id,
      title: note.text.slice(0, 60),
      createdAt: tombstoned.createdAt,
      updatedAt: Math.max(now, prevStamp + 1),
    };
    writeList(
      PINS_KEY,
      all.map((pin) => (pin.id === tombstoned.id ? revived : pin)),
    );
    notifyVaultChanged();
    return revived;
  }

  const pin: StudyPin = {
    id: uid(),
    kind: "note",
    slug: note.slug,
    noteId: note.id,
    title: note.text.slice(0, 60),
    createdAt: now,
    updatedAt: now,
  };
  writeList(PINS_KEY, [...all, pin]);
  notifyVaultChanged();
  return pin;
}

export function unpin(id: string): StudyPin[] {
  const now = Date.now();
  const all = readPinsWithTombstones();
  let changed = false;
  const next = all.map((pin) => {
    if (pin.id !== id || pin.deletedAt) return pin;
    changed = true;
    const stamp = Math.max(now, (pin.updatedAt ?? pin.createdAt) + 1);
    return {
      ...pin,
      updatedAt: stamp,
      deletedAt: stamp,
    };
  });
  writeList(PINS_KEY, next);
  if (changed) notifyVaultChanged();
  return next.filter((pin) => !pin.deletedAt);
}

export function isPinnedSitting(slug: string): boolean {
  return readPins().some((pin) => pin.kind === "sitting" && pin.slug === slug);
}
