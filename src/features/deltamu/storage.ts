import { KNOWLEDGE_GRAPH, NODE_BY_ID } from "./graph";
import { createInitialState } from "./mastery";
import type {
  DeltaMuState,
  DepthCompletionRecord,
  MistakeSlip,
  NodeMastery,
  StudyEvent,
  VaultNoteRecord,
  VaultPinRecord,
} from "./types";
import { clearSyncQueue } from "./syncQueue";
import {
  clearLocalVaultKeys,
  completedLabMissionsNeedUpload,
  hydrateLocalVaultIntoState,
  mergeCompletedLabMissions,
  mergeVaultNotes,
  mergeVaultPins,
  mirrorVaultStateToLocalStorage,
  sanitizeCompletedLabMissions,
  sanitizeVaultNotes,
  sanitizeVaultPins,
  vaultNotesNeedUpload,
  vaultPinsNeedUpload,
} from "./vaultSync";

const VALID_NODE_IDS = new Set<string>(KNOWLEDGE_GRAPH.map((n) => n.id));
const VALID_EVENT_KINDS = new Set<StudyEvent["kind"]>([
  "lesson",
  "review",
  "diagnostic",
  "quiz",
]);
const VALID_FLUENCY_BANDS = new Set<StudyEvent["fluency"]>([
  "fast",
  "steady",
  "slow",
]);
const MAX_EVENTS = 500;
const MAX_XP_PER_EVENT = 60;
const MAX_MISTAKE_SLIPS = 24;
const MAX_PATTERN_ID_LENGTH = 80;
const MAX_DIAGNOSIS_LENGTH = 280;
const BRIDGE_SLUG_RE = /^[a-z0-9-]{1,80}$/;

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export const DELTAMU_STORAGE_KEY = "deltamu_state_v1";
export const DELTAMU_OWNER_KEY = "deltamu_owner_v1";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readStoredOwner(): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(DELTAMU_OWNER_KEY);
  } catch {
    return null;
  }
}

function writeStoredOwner(userId: string | null): void {
  if (!isBrowser()) return;
  try {
    if (userId) window.localStorage.setItem(DELTAMU_OWNER_KEY, userId);
    else window.localStorage.removeItem(DELTAMU_OWNER_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function readLocalDeltaMuState(): DeltaMuState {
  if (!isBrowser()) return createInitialState();
  try {
    const raw = window.localStorage.getItem(DELTAMU_STORAGE_KEY);
    if (!raw) return hydrateLocalVaultIntoState(createInitialState());
    const parsed = JSON.parse(raw) as Partial<DeltaMuState>;
    if (!parsed || parsed.version !== 1 || typeof parsed.mastery !== "object") {
      return hydrateLocalVaultIntoState(createInitialState());
    }
    const events = Array.isArray(parsed.events) ? (parsed.events as StudyEvent[]) : [];
    const eventsXp = events.reduce((s, ev) => s + (typeof ev.xpEarned === "number" ? ev.xpEarned : 0), 0);
    const notes = sanitizeVaultNotes(parsed.notes);
    const pins = sanitizeVaultPins(parsed.pins);
    const completedLabMissions = sanitizeCompletedLabMissions(parsed.completedLabMissions);
    return hydrateLocalVaultIntoState({
      version: 1,
      dailyGoalXp: typeof parsed.dailyGoalXp === "number" ? parsed.dailyGoalXp : 50,
      diagnosticCompletedAt:
        typeof parsed.diagnosticCompletedAt === "number"
          ? parsed.diagnosticCompletedAt
          : null,
      mastery: (parsed.mastery ?? {}) as Record<string, NodeMastery>,
      events,
      mistakeHistory: sanitizeMistakeHistory(parsed.mistakeHistory),
      lifetimeXp:
        typeof parsed.lifetimeXp === "number" && Number.isFinite(parsed.lifetimeXp)
          ? Math.max(Math.round(parsed.lifetimeXp), eventsXp)
          : eventsXp,
      earnedBadges: sanitizeEarnedBadges(parsed.earnedBadges),
      completedTransfers: sanitizeCompletedTransfers(parsed.completedTransfers),
      completedBridges: sanitizeCompletedBridges(parsed.completedBridges),
      completedMultisteps: sanitizeCompletedMultisteps(parsed.completedMultisteps),
      completedClinics: sanitizeCompletedClinics(parsed.completedClinics),
      ...(notes.length > 0 ? { notes } : {}),
      ...(pins.length > 0 ? { pins } : {}),
      ...(Object.keys(completedLabMissions).length > 0 ? { completedLabMissions } : {}),
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
    });
  } catch {
    return hydrateLocalVaultIntoState(createInitialState());
  }
}

export function writeLocalDeltaMuState(state: DeltaMuState): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(DELTAMU_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function resetLocalDeltaMuState(): DeltaMuState {
  const fresh = createInitialState();
  writeLocalDeltaMuState(fresh);
  return fresh;
}

export function clearLocalDeltaMuStorage(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(DELTAMU_STORAGE_KEY);
    window.localStorage.removeItem(DELTAMU_OWNER_KEY);
  } catch {
    // Ignore storage errors
  }
  clearLocalVaultKeys();
  clearSyncQueue();
}

export function exportDeltaMuBackupJson(state: DeltaMuState): string {
  const hydrated = hydrateLocalVaultIntoState(state);
  return JSON.stringify(
    {
      app: "Malex",
      version: 1,
      exportedAt: new Date().toISOString(),
      state: hydrated,
    },
    null,
    2,
  );
}

function isValidMasteryRecord(v: unknown): v is NodeMastery {
  if (!v || typeof v !== "object") return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.nodeId === "string" &&
    (r.status === "available" || r.status === "learning" || r.status === "mastered") &&
    typeof r.masteryScore === "number" &&
    Number.isFinite(r.masteryScore)
  );
}

function sanitizeMasteryRecord(nodeId: string, r: NodeMastery): NodeMastery {
  const status = r.status;
  const masteryScore = clamp(Math.round(r.masteryScore), 0, 100);
  const rawStability =
    typeof r.stabilityDays === "number" && Number.isFinite(r.stabilityDays)
      ? r.stabilityDays
      : 1;
  const stabilityDays = Number(clamp(rawStability, 0.5, 365).toFixed(2));
  const reps =
    typeof r.reps === "number" && Number.isFinite(r.reps)
      ? clamp(Math.round(r.reps), 0, 10_000)
      : 0;
  const lapses =
    typeof r.lapses === "number" && Number.isFinite(r.lapses)
      ? clamp(Math.round(r.lapses), 0, 10_000)
      : 0;
  const lastReviewedAt =
    typeof r.lastReviewedAt === "number" && Number.isFinite(r.lastReviewedAt)
      ? Math.round(r.lastReviewedAt)
      : null;
  const dueAt =
    typeof r.dueAt === "number" && Number.isFinite(r.dueAt)
      ? Math.round(r.dueAt)
      : null;
  const avgResponseMs =
    typeof r.avgResponseMs === "number" && Number.isFinite(r.avgResponseMs)
      ? clamp(Math.round(r.avgResponseMs), 0, 3_600_000)
      : null;
  const updatedAt =
    typeof r.updatedAt === "number" && Number.isFinite(r.updatedAt)
      ? Math.round(r.updatedAt)
      : Date.now();

  return {
    nodeId,
    status,
    masteryScore,
    stabilityDays,
    reps,
    lapses,
    lastReviewedAt,
    dueAt,
    avgResponseMs,
    updatedAt,
    everMastered: Boolean(r.everMastered || status === "mastered"),
    ...(r.needsRepair ? { needsRepair: true } : {}),
  };
}

export function sanitizeStudyEvents(raw: unknown): StudyEvent[] {
  if (!Array.isArray(raw)) return [];
  const out: StudyEvent[] = [];
  for (const item of raw) {
    if (out.length >= MAX_EVENTS) break;
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const ev = item as Record<string, unknown>;
    if (typeof ev.id !== "string" || !ev.id.trim() || ev.id.length > 120) continue;
    if (typeof ev.nodeId !== "string" || !VALID_NODE_IDS.has(ev.nodeId)) continue;
    if (!VALID_EVENT_KINDS.has(ev.kind as StudyEvent["kind"])) continue;
    if (!VALID_FLUENCY_BANDS.has(ev.fluency as StudyEvent["fluency"])) continue;
    if (typeof ev.correct !== "boolean") continue;
    if (typeof ev.responseMs !== "number" || !Number.isFinite(ev.responseMs)) continue;
    if (
      typeof ev.createdAt !== "number" ||
      !Number.isFinite(ev.createdAt) ||
      ev.createdAt <= 0
    ) {
      continue;
    }
    if (typeof ev.xpEarned !== "number" || !Number.isFinite(ev.xpEarned)) continue;

    out.push({
      id: ev.id.trim(),
      nodeId: ev.nodeId,
      kind: ev.kind as StudyEvent["kind"],
      correct: ev.correct,
      responseMs: clamp(Math.round(ev.responseMs), 0, 3_600_000),
      fluency: ev.fluency as StudyEvent["fluency"],
      xpEarned: clamp(Math.round(ev.xpEarned), 0, MAX_XP_PER_EVENT),
      createdAt: Math.round(ev.createdAt),
    });
  }
  return out;
}

function activeSlipCount(slip: MistakeSlip): number {
  return slip.count - (slip.repaired ?? 0);
}

function clampRepaired(raw: unknown, count: number): number {
  if (typeof raw !== "number" || !Number.isFinite(raw)) return 0;
  return clamp(Math.round(raw), 0, count);
}

function sanitizeEarnedBadges(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof k === "string" && k.length > 0 && k.length <= 64 && typeof v === "number" && Number.isFinite(v) && v > 0) {
      out[k] = Math.round(v);
    }
  }
  return out;
}

function mergeEarnedBadges(
  local: Record<string, number> | undefined,
  remote: Record<string, number> | undefined,
): Record<string, number> {
  const out: Record<string, number> = { ...sanitizeEarnedBadges(remote) };
  for (const [k, v] of Object.entries(sanitizeEarnedBadges(local))) {
    out[k] = out[k] ? Math.min(out[k]!, v) : v;
  }
  return out;
}

function isValidBridgeSlug(slug: string): boolean {
  return BRIDGE_SLUG_RE.test(slug);
}

function sanitizeDepthCompletions(
  raw: unknown,
  validKey: (key: string) => boolean,
): Record<string, DepthCompletionRecord> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, DepthCompletionRecord> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!validKey(k) || !v || typeof v !== "object" || Array.isArray(v)) continue;
    const rec = v as Record<string, unknown>;
    if (typeof rec.completions !== "number" || !Number.isFinite(rec.completions) || rec.completions < 1) {
      continue;
    }
    if (
      typeof rec.lastCompletedAt !== "number" ||
      !Number.isFinite(rec.lastCompletedAt) ||
      rec.lastCompletedAt <= 0
    ) {
      continue;
    }
    const rawAcc =
      typeof rec.bestAccuracyPct === "number" && Number.isFinite(rec.bestAccuracyPct)
        ? rec.bestAccuracyPct
        : 0;
    out[k] = {
      completions: clamp(Math.round(rec.completions), 1, 10_000),
      lastCompletedAt: Math.round(rec.lastCompletedAt),
      bestAccuracyPct: clamp(Math.round(rawAcc), 0, 100),
    };
  }
  return out;
}

export function sanitizeCompletedTransfers(raw: unknown): Record<string, DepthCompletionRecord> {
  return sanitizeDepthCompletions(raw, (key) => VALID_NODE_IDS.has(key));
}

export function sanitizeCompletedBridges(raw: unknown): Record<string, DepthCompletionRecord> {
  return sanitizeDepthCompletions(raw, isValidBridgeSlug);
}

export function sanitizeCompletedMultisteps(raw: unknown): Record<string, DepthCompletionRecord> {
  return sanitizeDepthCompletions(raw, isValidBridgeSlug);
}

export function sanitizeCompletedClinics(raw: unknown): Record<string, DepthCompletionRecord> {
  return sanitizeDepthCompletions(raw, isValidBridgeSlug);
}

function mergeDepthCompletions(
  local: Record<string, DepthCompletionRecord> | undefined,
  remote: Record<string, DepthCompletionRecord> | undefined,
  validKey: (key: string) => boolean,
): Record<string, DepthCompletionRecord> {
  const out: Record<string, DepthCompletionRecord> = {
    ...sanitizeDepthCompletions(remote, validKey),
  };
  for (const [k, v] of Object.entries(sanitizeDepthCompletions(local, validKey))) {
    const prev = out[k];
    if (!prev) {
      out[k] = v;
    } else {
      out[k] = {
        completions: Math.max(prev.completions, v.completions),
        lastCompletedAt: Math.max(prev.lastCompletedAt, v.lastCompletedAt),
        bestAccuracyPct: Math.max(prev.bestAccuracyPct, v.bestAccuracyPct),
      };
    }
  }
  return out;
}

function depthCompletionsNeedUpload(
  merged: Record<string, DepthCompletionRecord> | undefined,
  remote: Record<string, DepthCompletionRecord> | undefined,
): boolean {
  const localMap = merged ?? {};
  const remoteMap = remote ?? {};
  for (const [k, rec] of Object.entries(localMap)) {
    const other = remoteMap[k];
    if (!other) return true;
    if (
      rec.completions > other.completions ||
      rec.lastCompletedAt > other.lastCompletedAt ||
      rec.bestAccuracyPct > other.bestAccuracyPct
    ) {
      return true;
    }
  }
  return false;
}

export function recordTransferCompletion(
  state: DeltaMuState,
  nodeId: string,
  accuracyPct: number,
  nowMs?: number,
): DeltaMuState {
  if (!VALID_NODE_IDS.has(nodeId)) return state;
  const stamp =
    typeof nowMs === "number" && Number.isFinite(nowMs) && nowMs > 0
      ? Math.round(nowMs)
      : Date.now();
  const acc = Number.isFinite(accuracyPct) ? clamp(Math.round(accuracyPct), 0, 100) : 0;
  const existing = sanitizeCompletedTransfers(state.completedTransfers);
  const prev = existing[nodeId];
  const nextRecord: DepthCompletionRecord = {
    completions: clamp((prev?.completions ?? 0) + 1, 1, 10_000),
    lastCompletedAt: Math.max(prev?.lastCompletedAt ?? 0, stamp),
    bestAccuracyPct: Math.max(prev?.bestAccuracyPct ?? 0, acc),
  };
  return {
    ...state,
    completedTransfers: {
      ...existing,
      [nodeId]: nextRecord,
    },
    updatedAt: Math.max(state.updatedAt || 0, stamp),
  };
}

export function recordBridgeCompletion(
  state: DeltaMuState,
  bridgeSlug: string,
  accuracyPct: number,
  nowMs?: number,
): DeltaMuState {
  const slug = bridgeSlug.trim();
  if (!isValidBridgeSlug(slug)) return state;
  const stamp =
    typeof nowMs === "number" && Number.isFinite(nowMs) && nowMs > 0
      ? Math.round(nowMs)
      : Date.now();
  const acc = Number.isFinite(accuracyPct) ? clamp(Math.round(accuracyPct), 0, 100) : 0;
  const existing = sanitizeCompletedBridges(state.completedBridges);
  const prev = existing[slug];
  const nextRecord: DepthCompletionRecord = {
    completions: clamp((prev?.completions ?? 0) + 1, 1, 10_000),
    lastCompletedAt: Math.max(prev?.lastCompletedAt ?? 0, stamp),
    bestAccuracyPct: Math.max(prev?.bestAccuracyPct ?? 0, acc),
  };
  return {
    ...state,
    completedBridges: {
      ...existing,
      [slug]: nextRecord,
    },
    updatedAt: Math.max(state.updatedAt || 0, stamp),
  };
}

export function recordMultistepCompletion(
  state: DeltaMuState,
  taskSlug: string,
  accuracyPct: number,
  nowMs?: number,
): DeltaMuState {
  const slug = taskSlug.trim();
  if (!isValidBridgeSlug(slug)) return state;
  const stamp =
    typeof nowMs === "number" && Number.isFinite(nowMs) && nowMs > 0
      ? Math.round(nowMs)
      : Date.now();
  const acc = Number.isFinite(accuracyPct) ? clamp(Math.round(accuracyPct), 0, 100) : 0;
  const existing = sanitizeCompletedMultisteps(state.completedMultisteps);
  const prev = existing[slug];
  const nextRecord: DepthCompletionRecord = {
    completions: clamp((prev?.completions ?? 0) + 1, 1, 10_000),
    lastCompletedAt: Math.max(prev?.lastCompletedAt ?? 0, stamp),
    bestAccuracyPct: Math.max(prev?.bestAccuracyPct ?? 0, acc),
  };
  return {
    ...state,
    completedMultisteps: {
      ...existing,
      [slug]: nextRecord,
    },
    updatedAt: Math.max(state.updatedAt || 0, stamp),
  };
}

export function recordClinicCompletion(
  state: DeltaMuState,
  clinicSlug: string,
  accuracyPct: number,
  nowMs?: number,
): DeltaMuState {
  const slug = clinicSlug.trim();
  if (!isValidBridgeSlug(slug)) return state;
  const stamp =
    typeof nowMs === "number" && Number.isFinite(nowMs) && nowMs > 0
      ? Math.round(nowMs)
      : Date.now();
  const acc = Number.isFinite(accuracyPct) ? clamp(Math.round(accuracyPct), 0, 100) : 0;
  const existing = sanitizeCompletedClinics(state.completedClinics);
  const prev = existing[slug];
  const nextRecord: DepthCompletionRecord = {
    completions: clamp((prev?.completions ?? 0) + 1, 1, 10_000),
    lastCompletedAt: Math.max(prev?.lastCompletedAt ?? 0, stamp),
    bestAccuracyPct: Math.max(prev?.bestAccuracyPct ?? 0, acc),
  };
  return {
    ...state,
    completedClinics: {
      ...existing,
      [slug]: nextRecord,
    },
    updatedAt: Math.max(state.updatedAt || 0, stamp),
  };
}

function mistakeSlip(fields: {
  patternId: string;
  nodeId: string;
  diagnosis: string;
  count: number;
  lastSeenAt: number;
  repaired: number;
  problemPatternId?: string;
}): MistakeSlip {
  const slip: MistakeSlip = {
    patternId: fields.patternId,
    nodeId: fields.nodeId,
    diagnosis: fields.diagnosis,
    count: fields.count,
    lastSeenAt: fields.lastSeenAt,
  };
  if (fields.repaired > 0) slip.repaired = fields.repaired;
  if (fields.problemPatternId) slip.problemPatternId = fields.problemPatternId;
  return slip;
}

/** Higher active count, then a newer sighting, then patternId. */
function compareSlipRepairPriority(a: MistakeSlip, b: MistakeSlip): number {
  const byActive = activeSlipCount(b) - activeSlipCount(a);
  if (byActive !== 0) return byActive;
  const bySeen = b.lastSeenAt - a.lastSeenAt;
  if (bySeen !== 0) return bySeen;
  if (a.patternId < b.patternId) return -1;
  if (a.patternId > b.patternId) return 1;
  return 0;
}

export function activeMistakeSlips(state: DeltaMuState): MistakeSlip[] {
  return (state.mistakeHistory ?? [])
    .filter((slip) => activeSlipCount(slip) > 0)
    .sort((a, b) => activeSlipCount(b) - activeSlipCount(a) || b.lastSeenAt - a.lastSeenAt);
}

export function listSlipRepairTargets(state: DeltaMuState, limit = 6): MistakeSlip[] {
  const cap = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : 6;
  const bestByNode = new Map<string, MistakeSlip>();
  for (const slip of state.mistakeHistory ?? []) {
    if (activeSlipCount(slip) <= 0) continue;
    const prev = bestByNode.get(slip.nodeId);
    if (!prev || compareSlipRepairPriority(slip, prev) < 0) {
      bestByNode.set(slip.nodeId, slip);
    }
  }
  return Array.from(bestByNode.values()).sort(compareSlipRepairPriority).slice(0, cap);
}

export function decrementMistakeSlip(
  state: DeltaMuState,
  nodeId: string,
  nowMs?: number,
): DeltaMuState {
  const history = state.mistakeHistory ?? [];
  let target: MistakeSlip | null = null;
  for (const slip of history) {
    if (slip.nodeId !== nodeId || activeSlipCount(slip) <= 0) continue;
    if (!target || compareSlipRepairPriority(slip, target) < 0) target = slip;
  }
  if (!target) return state;
  const chosen = target;

  const repaired = Math.min(chosen.count, (chosen.repaired ?? 0) + 1);
  const nextHistory = history.map((slip) => {
    if (slip.nodeId !== chosen.nodeId || slip.patternId !== chosen.patternId) return slip;
    return mistakeSlip({
      patternId: slip.patternId,
      nodeId: slip.nodeId,
      diagnosis: slip.diagnosis,
      count: slip.count,
      lastSeenAt: slip.lastSeenAt,
      repaired,
      problemPatternId: slip.problemPatternId,
    });
  });
  const stamp =
    typeof nowMs === "number" && Number.isFinite(nowMs) ? Math.round(nowMs) : Date.now();

  return {
    ...state,
    mistakeHistory: sanitizeMistakeHistory(nextHistory),
    updatedAt: Math.max(state.updatedAt || 0, stamp),
  };
}

export function sanitizeMistakeHistory(raw: unknown): MistakeSlip[] {
  if (!Array.isArray(raw)) return [];
  const byKey = new Map<string, MistakeSlip>();

  for (const item of raw) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const slip = item as Record<string, unknown>;
    if (typeof slip.nodeId !== "string" || !NODE_BY_ID.has(slip.nodeId)) continue;
    if (typeof slip.patternId !== "string") continue;
    const patternId = slip.patternId.trim();
    if (patternId.length < 1 || patternId.length > MAX_PATTERN_ID_LENGTH) continue;
    if (typeof slip.diagnosis !== "string") continue;
    const diagnosis = slip.diagnosis.trim();
    if (!diagnosis || diagnosis.length > MAX_DIAGNOSIS_LENGTH) continue;
    if (typeof slip.count !== "number" || !Number.isFinite(slip.count)) continue;
    if (
      typeof slip.lastSeenAt !== "number" ||
      !Number.isFinite(slip.lastSeenAt) ||
      slip.lastSeenAt <= 0
    ) {
      continue;
    }

    const count = clamp(Math.round(slip.count), 1, 99);
    const repaired = clampRepaired(slip.repaired, count);
    const lastSeenAt = Math.round(slip.lastSeenAt);
    const problemPatternId =
      typeof slip.problemPatternId === "string" && slip.problemPatternId.trim().length > 0 && slip.problemPatternId.trim().length <= MAX_PATTERN_ID_LENGTH
        ? slip.problemPatternId.trim()
        : undefined;
    const key = `${slip.nodeId}:${patternId}`;
    const prev = byKey.get(key);
    if (!prev) {
      byKey.set(key, mistakeSlip({ patternId, nodeId: slip.nodeId, diagnosis, count, lastSeenAt, repaired, problemPatternId }));
      continue;
    }
    const nextCount = Math.max(prev.count, count);
    const nextRepaired = Math.min(nextCount, Math.max(prev.repaired ?? 0, repaired));
    byKey.set(key, mistakeSlip({
      patternId,
      nodeId: slip.nodeId,
      diagnosis: lastSeenAt >= prev.lastSeenAt ? diagnosis : prev.diagnosis,
      count: nextCount,
      lastSeenAt: Math.max(prev.lastSeenAt, lastSeenAt),
      repaired: nextRepaired,
      problemPatternId: lastSeenAt >= prev.lastSeenAt ? (problemPatternId ?? prev.problemPatternId) : (prev.problemPatternId ?? problemPatternId),
    }));
  }

  return Array.from(byKey.values())
    .sort(
      (a, b) =>
        activeSlipCount(b) - activeSlipCount(a) ||
        b.count - a.count ||
        b.lastSeenAt - a.lastSeenAt,
    )
    .slice(0, MAX_MISTAKE_SLIPS);
}

export function recordMistakeSlip(
  state: DeltaMuState,
  slip: {
    patternId: string;
    nodeId: string;
    diagnosis: string;
    lastSeenAt?: number;
    problemPatternId?: string;
  },
): DeltaMuState {
  const lastSeenAt =
    typeof slip.lastSeenAt === "number" &&
    Number.isFinite(slip.lastSeenAt) &&
    slip.lastSeenAt > 0
      ? Math.round(slip.lastSeenAt)
      : Date.now();
  const history = state.mistakeHistory ?? [];
  const patternId = slip.patternId.trim();
  const existing = history.find(
    (item) => item.nodeId === slip.nodeId && item.patternId === patternId,
  );
  const without = history.filter(
    (item) => !(item.nodeId === slip.nodeId && item.patternId === patternId),
  );
  const mistakeHistory = sanitizeMistakeHistory([
    ...without,
    mistakeSlip({
      patternId,
      nodeId: slip.nodeId,
      diagnosis: slip.diagnosis,
      count: (existing?.count ?? 0) + 1,
      lastSeenAt,
      repaired: existing?.repaired ?? 0,
      problemPatternId: slip.problemPatternId ?? existing?.problemPatternId,
    }),
  ]);
  const saved = mistakeHistory.some(
    (item) => item.nodeId === slip.nodeId && item.patternId === patternId,
  );
  if (!saved) return state;
  return {
    ...state,
    mistakeHistory,
    updatedAt: Math.max(state.updatedAt || 0, lastSeenAt),
  };
}

export interface DeltaMuCloudTables {
  mastery: Record<string, NodeMastery>;
  events: StudyEvent[];
  notes?: VaultNoteRecord[];
  pins?: VaultPinRecord[];
  completedLabMissions?: Record<string, number>;
}

/**
 * Join a placement_sessions snapshot with live dm_* rows.
 * `dm === null` means the tables are unavailable, so the snapshot stands alone.
 * Empty dm rows must not hide a snapshot, including a missing snapshot (`null`).
 */
export function composeDeltaMuCloudState(
  snapshot: DeltaMuState | null,
  dm: DeltaMuCloudTables | null,
): DeltaMuState | null {
  if (dm === null) return snapshot;
  const masteryCount = Object.keys(dm.mastery).length;
  const notesCount = dm.notes?.length ?? 0;
  const pinsCount = dm.pins?.length ?? 0;
  const missionsCount = Object.keys(dm.completedLabMissions ?? {}).length;
  if (
    masteryCount === 0 &&
    dm.events.length === 0 &&
    notesCount === 0 &&
    pinsCount === 0 &&
    missionsCount === 0
  ) {
    return snapshot;
  }

  const base: DeltaMuState = snapshot ?? {
    version: 1,
    dailyGoalXp: 50,
    diagnosticCompletedAt: null,
    mistakeHistory: [],
    mastery: {},
    events: [],
    updatedAt: 0,
  };

  const mastery: Record<string, NodeMastery> = { ...base.mastery };
  for (const [nodeId, live] of Object.entries(dm.mastery)) {
    if (!live) continue;
    const prior = mastery[nodeId];
    const everMastered =
      live.status === "mastered" ||
      Boolean(live.everMastered) ||
      Boolean(prior?.everMastered) ||
      prior?.status === "mastered";
    mastery[nodeId] = { ...live, nodeId: live.nodeId || nodeId, everMastered };
  }

  const eventMap = new Map<string, StudyEvent>();
  for (const ev of base.events) eventMap.set(ev.id, ev);
  for (const ev of dm.events) {
    const prev = eventMap.get(ev.id);
    if (!prev || ev.createdAt >= prev.createdAt) eventMap.set(ev.id, ev);
  }
  const events = sanitizeStudyEvents(
    Array.from(eventMap.values()).sort((a, b) => b.createdAt - a.createdAt),
  );

  const notes = mergeVaultNotes(base.notes, dm.notes);
  const pins = mergeVaultPins(base.pins, dm.pins);
  const completedLabMissions = mergeCompletedLabMissions(
    base.completedLabMissions,
    dm.completedLabMissions,
  );

  const stamps = [
    base.updatedAt,
    ...Object.values(mastery).map((node) => node.updatedAt),
    ...events.map((ev) => ev.createdAt),
    ...notes.map((n) => Math.max(n.updatedAt, n.deletedAt ?? 0)),
    ...pins.map((p) => Math.max(p.updatedAt, p.deletedAt ?? 0)),
    ...Object.values(completedLabMissions),
  ];
  let updatedAt = 0;
  for (const stamp of stamps) {
    if (typeof stamp === "number" && Number.isFinite(stamp) && stamp > updatedAt) {
      updatedAt = stamp;
    }
  }

  const eventsXp = events.reduce((s, ev) => s + ev.xpEarned, 0);
  return {
    version: 1,
    dailyGoalXp: snapshot?.dailyGoalXp ?? 50,
    diagnosticCompletedAt: snapshot?.diagnosticCompletedAt ?? null,
    mistakeHistory: snapshot?.mistakeHistory ?? [],
    mastery,
    events,
    lifetimeXp: Math.max(snapshot?.lifetimeXp ?? 0, eventsXp),
    earnedBadges: sanitizeEarnedBadges(snapshot?.earnedBadges),
    completedTransfers: sanitizeCompletedTransfers(snapshot?.completedTransfers),
    completedBridges: sanitizeCompletedBridges(snapshot?.completedBridges),
    completedMultisteps: sanitizeCompletedMultisteps(snapshot?.completedMultisteps),
    completedClinics: sanitizeCompletedClinics(snapshot?.completedClinics),
    ...(notes.length > 0 ? { notes } : {}),
    ...(pins.length > 0 ? { pins } : {}),
    ...(Object.keys(completedLabMissions).length > 0 ? { completedLabMissions } : {}),
    updatedAt,
  };
}

export function parseDeltaMuBackupJson(raw: unknown): DeltaMuState | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;

  let candidate: Record<string, unknown> = obj;
  if ((obj.app === "Malex" || obj.app === "DeltaMu") && obj.state && typeof obj.state === "object") {
    candidate = obj.state as Record<string, unknown>;
  }

  if (candidate.version !== 1) return null;
  if (!candidate.mastery || typeof candidate.mastery !== "object" || Array.isArray(candidate.mastery)) {
    return null;
  }

  const rawMastery = candidate.mastery as Record<string, unknown>;
  const mastery: Record<string, NodeMastery> = {};
  for (const [k, v] of Object.entries(rawMastery)) {
    if (!isValidMasteryRecord(v)) return null;
    if (!VALID_NODE_IDS.has(k) || !VALID_NODE_IDS.has(v.nodeId)) continue;
    mastery[k] = sanitizeMasteryRecord(k, v);
  }

  const events = sanitizeStudyEvents(candidate.events);
  const eventsXp = events.reduce((s, ev) => s + ev.xpEarned, 0);

  // Salvage legacy top-level notes envelope (`{ notes: { localStorage: { prep_notebook, prep_pins } } }`)
  let legacyNotes: VaultNoteRecord[] = [];
  let legacyPins: VaultPinRecord[] = [];
  let legacyMissions: Record<string, number> = {};
  if (
    obj.notes &&
    typeof obj.notes === "object" &&
    !Array.isArray(obj.notes) &&
    "localStorage" in obj.notes &&
    obj.notes.localStorage &&
    typeof obj.notes.localStorage === "object"
  ) {
    const ls = obj.notes.localStorage as Record<string, unknown>;
    if (typeof ls.prep_notebook === "string") {
      try {
        legacyNotes = sanitizeVaultNotes(JSON.parse(ls.prep_notebook));
      } catch {
        /* ignore malformed legacy notes */
      }
    }
    if (typeof ls.prep_pins === "string") {
      try {
        legacyPins = sanitizeVaultPins(JSON.parse(ls.prep_pins));
      } catch {
        /* ignore malformed legacy pins */
      }
    }
    if (typeof ls.malex_lab_missions_v1 === "string") {
      try {
        legacyMissions = sanitizeCompletedLabMissions(JSON.parse(ls.malex_lab_missions_v1));
      } catch {
        /* ignore malformed legacy lab missions */
      }
    }
  }

  const notes = mergeVaultNotes(sanitizeVaultNotes(candidate.notes), legacyNotes);
  const pins = mergeVaultPins(sanitizeVaultPins(candidate.pins), legacyPins);
  const completedLabMissions = mergeCompletedLabMissions(
    sanitizeCompletedLabMissions(candidate.completedLabMissions),
    legacyMissions,
  );

  return {
    version: 1,
    dailyGoalXp:
      typeof candidate.dailyGoalXp === "number" &&
      Number.isFinite(candidate.dailyGoalXp) &&
      candidate.dailyGoalXp > 0
        ? clamp(Math.round(candidate.dailyGoalXp), 10, 500)
        : 50,
    diagnosticCompletedAt:
      typeof candidate.diagnosticCompletedAt === "number" &&
      Number.isFinite(candidate.diagnosticCompletedAt) &&
      candidate.diagnosticCompletedAt > 0
        ? Math.round(candidate.diagnosticCompletedAt)
        : null,
    mastery,
    events,
    mistakeHistory: sanitizeMistakeHistory(candidate.mistakeHistory),
    lifetimeXp:
      typeof candidate.lifetimeXp === "number" && Number.isFinite(candidate.lifetimeXp)
        ? Math.max(Math.round(candidate.lifetimeXp), eventsXp)
        : eventsXp,
    earnedBadges: sanitizeEarnedBadges(candidate.earnedBadges),
    completedTransfers: sanitizeCompletedTransfers(candidate.completedTransfers),
    completedBridges: sanitizeCompletedBridges(candidate.completedBridges),
    completedMultisteps: sanitizeCompletedMultisteps(candidate.completedMultisteps),
    completedClinics: sanitizeCompletedClinics(candidate.completedClinics),
    ...(notes.length > 0 ? { notes } : {}),
    ...(pins.length > 0 ? { pins } : {}),
    ...(Object.keys(completedLabMissions).length > 0 ? { completedLabMissions } : {}),
    updatedAt:
      typeof candidate.updatedAt === "number" &&
      Number.isFinite(candidate.updatedAt) &&
      candidate.updatedAt > 0
        ? Math.round(candidate.updatedAt)
        : Date.now(),
  };
}

export function mergeDeltaMuStates(
  local: DeltaMuState,
  remote: Partial<DeltaMuState> | null | undefined,
): DeltaMuState {
  if (!remote || typeof remote !== "object") return local;

  const remoteMastery =
    remote.mastery && typeof remote.mastery === "object" ? remote.mastery : {};
  const mergedMastery: Record<string, NodeMastery> = { ...local.mastery };
  for (const [nodeId, rNode] of Object.entries(remoteMastery)) {
    const lNode = mergedMastery[nodeId];
    if (!lNode) {
      mergedMastery[nodeId] = rNode;
    } else if ((rNode.updatedAt ?? 0) > (lNode.updatedAt ?? 0)) {
      mergedMastery[nodeId] = rNode;
    }
  }

  const eventMap = new Map<string, StudyEvent>();
  for (const ev of remote.events ?? []) {
    eventMap.set(ev.id, ev);
  }
  for (const ev of local.events) {
    eventMap.set(ev.id, ev);
  }
  const mergedEvents = Array.from(eventMap.values())
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 500);

  const diagTimes = [local.diagnosticCompletedAt, remote.diagnosticCompletedAt].filter(
    (t): t is number => typeof t === "number",
  );

  const mergedEventsXp = mergedEvents.reduce((s, ev) => s + ev.xpEarned, 0);
  const lifetimeXp = Math.max(
    local.lifetimeXp ?? 0,
    typeof remote.lifetimeXp === "number" && Number.isFinite(remote.lifetimeXp)
      ? Math.round(remote.lifetimeXp)
      : 0,
    mergedEventsXp,
  );

  const mergedNotes = mergeVaultNotes(local.notes, remote.notes);
  const mergedPins = mergeVaultPins(local.pins, remote.pins);
  const mergedLabMissions = mergeCompletedLabMissions(
    local.completedLabMissions,
    remote.completedLabMissions,
  );

  return {
    version: 1,
    dailyGoalXp: pickDailyGoalXp(local, remote),
    diagnosticCompletedAt: diagTimes.length > 0 ? Math.max(...diagTimes) : null,
    mastery: mergedMastery,
    events: mergedEvents,
    mistakeHistory: mergeMistakeHistory(local.mistakeHistory, remote.mistakeHistory),
    lifetimeXp,
    earnedBadges: mergeEarnedBadges(local.earnedBadges, remote.earnedBadges),
    completedTransfers: mergeDepthCompletions(
      local.completedTransfers,
      remote.completedTransfers,
      (key) => VALID_NODE_IDS.has(key),
    ),
    completedBridges: mergeDepthCompletions(
      local.completedBridges,
      remote.completedBridges,
      isValidBridgeSlug,
    ),
    completedMultisteps: mergeDepthCompletions(
      local.completedMultisteps,
      remote.completedMultisteps,
      isValidBridgeSlug,
    ),
    completedClinics: mergeDepthCompletions(
      local.completedClinics,
      remote.completedClinics,
      isValidBridgeSlug,
    ),
    ...(mergedNotes.length > 0 ? { notes: mergedNotes } : {}),
    ...(mergedPins.length > 0 ? { pins: mergedPins } : {}),
    ...(Object.keys(mergedLabMissions).length > 0
      ? { completedLabMissions: mergedLabMissions }
      : {}),
    updatedAt: Math.max(local.updatedAt, remote.updatedAt ?? 0),
  };
}

function positiveGoal(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return undefined;
  return value;
}

function pickDailyGoalXp(local: DeltaMuState, remote: Partial<DeltaMuState>): number {
  const localGoal = positiveGoal(local.dailyGoalXp) ?? 50;
  const remoteGoal = positiveGoal(remote.dailyGoalXp);

  if (!hasAnyProgress(local)) {
    return remoteGoal ?? localGoal;
  }

  const localUpdated =
    typeof local.updatedAt === "number" && Number.isFinite(local.updatedAt)
      ? local.updatedAt
      : 0;
  const remoteUpdated =
    typeof remote.updatedAt === "number" && Number.isFinite(remote.updatedAt)
      ? remote.updatedAt
      : 0;

  if (remoteGoal !== undefined && remoteUpdated !== localUpdated) {
    return remoteUpdated > localUpdated ? remoteGoal : localGoal;
  }

  return Math.max(localGoal, remoteGoal ?? 50);
}

function mergeMistakeHistory(
  local: MistakeSlip[] | undefined,
  remote: MistakeSlip[] | undefined,
): MistakeSlip[] {
  const merged = new Map<string, MistakeSlip>();
  for (const slip of [...(remote ?? []), ...(local ?? [])]) {
    const key = `${slip.nodeId}:${slip.patternId}`;
    const prev = merged.get(key);
    if (!prev) {
      merged.set(key, { ...slip });
      continue;
    }
    const nextCount = Math.max(prev.count, slip.count);
    merged.set(key, mistakeSlip({
      patternId: slip.patternId,
      nodeId: slip.nodeId,
      diagnosis: slip.lastSeenAt >= prev.lastSeenAt ? slip.diagnosis : prev.diagnosis,
      count: nextCount,
      lastSeenAt: Math.max(prev.lastSeenAt, slip.lastSeenAt),
      repaired: Math.min(nextCount, Math.max(prev.repaired ?? 0, slip.repaired ?? 0)),
    }));
  }
  return sanitizeMistakeHistory(Array.from(merged.values()));
}

function hasAnyProgress(s: DeltaMuState): boolean {
  return (
    Object.keys(s.mastery).length > 0 ||
    s.events.length > 0 ||
    s.diagnosticCompletedAt !== null ||
    (s.mistakeHistory?.length ?? 0) > 0 ||
    Object.keys(s.completedTransfers ?? {}).length > 0 ||
    Object.keys(s.completedBridges ?? {}).length > 0 ||
    Object.keys(s.completedMultisteps ?? {}).length > 0 ||
    Object.keys(s.completedClinics ?? {}).length > 0 ||
    (s.notes?.length ?? 0) > 0 ||
    (s.pins?.length ?? 0) > 0 ||
    Object.keys(s.completedLabMissions ?? {}).length > 0
  );
}

export function mistakeHistoryNeedsUpload(
  merged: MistakeSlip[] | undefined,
  remote: MistakeSlip[] | undefined,
): boolean {
  const localSlips = merged ?? [];
  const remoteSlips = remote ?? [];
  if (localSlips.length > remoteSlips.length) return true;
  const remoteByKey = new Map(
    remoteSlips.map((slip) => [`${slip.nodeId}:${slip.patternId}`, slip]),
  );
  for (const slip of localSlips) {
    const other = remoteByKey.get(`${slip.nodeId}:${slip.patternId}`);
    if (!other) return true;
    if (slip.count > other.count || slip.lastSeenAt > other.lastSeenAt) return true;
    if ((slip.repaired ?? 0) > (other.repaired ?? 0)) return true;
  }
  return false;
}

function needsCloudUpload(
  merged: DeltaMuState,
  remote: Partial<DeltaMuState> | null | undefined,
): boolean {
  if (!hasAnyProgress(merged)) return false;
  if (!remote) return true;
  if (Object.keys(merged.mastery).length > Object.keys(remote.mastery ?? {}).length) {
    return true;
  }
  if (merged.events.length > (remote.events?.length ?? 0)) return true;
  if ((merged.diagnosticCompletedAt ?? 0) > (remote.diagnosticCompletedAt ?? 0)) {
    return true;
  }
  if (mistakeHistoryNeedsUpload(merged.mistakeHistory, remote.mistakeHistory)) return true;
  if (depthCompletionsNeedUpload(merged.completedTransfers, remote.completedTransfers)) return true;
  if (depthCompletionsNeedUpload(merged.completedBridges, remote.completedBridges)) return true;
  if (depthCompletionsNeedUpload(merged.completedMultisteps, remote.completedMultisteps)) return true;
  if (depthCompletionsNeedUpload(merged.completedClinics, remote.completedClinics)) return true;
  if (vaultNotesNeedUpload(merged.notes, remote.notes)) return true;
  if (vaultPinsNeedUpload(merged.pins, remote.pins)) return true;
  if (completedLabMissionsNeedUpload(merged.completedLabMissions, remote.completedLabMissions)) {
    return true;
  }
  if (
    typeof remote.dailyGoalXp === "number" &&
    merged.dailyGoalXp !== remote.dailyGoalXp
  ) {
    return true;
  }
  return merged.updatedAt > (remote.updatedAt ?? 0);
}

export type PushSyncResult = "synced" | "anonymous" | "unavailable" | "rejected";

export async function pullDeltaMuFromCloud(): Promise<{
  authenticated: boolean;
  state: DeltaMuState;
  pushResult?: PushSyncResult;
  offline?: boolean;
}> {
  const local = readLocalDeltaMuState();
  if (!isBrowser()) return { authenticated: false, state: local };
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { authenticated: false, state: local, offline: true };
  }
  try {
    const res = await fetch("/api/deltamu/sync", {
      method: "GET",
      cache: "no-store",
    });
    if (!res.ok) return { authenticated: false, state: local };
    const data = (await res.json()) as {
      authenticated?: boolean;
      userId?: string;
      state?: Partial<DeltaMuState> | null;
    };
    if (!data.authenticated || !data.userId) {
      return { authenticated: false, state: local };
    }

    const storedOwner = readStoredOwner();
    const remoteState = data.state ?? null;

    // Different account signed in on this browser -> isolate to remote state
    if (storedOwner && storedOwner !== data.userId) {
      const cleanRemote = remoteState
        ? mergeDeltaMuStates(createInitialState(), remoteState)
        : createInitialState();
      clearLocalVaultKeys();
      clearSyncQueue();
      writeStoredOwner(data.userId);
      writeLocalDeltaMuState(cleanRemote);
      mirrorVaultStateToLocalStorage(cleanRemote);
      return { authenticated: true, state: cleanRemote };
    }

    // Guest-to-account upgrade or same user -> merge and auto-push pre-login progress
    const merged = remoteState
      ? mergeDeltaMuStates(local, remoteState)
      : local;
    writeStoredOwner(data.userId);
    writeLocalDeltaMuState(merged);
    mirrorVaultStateToLocalStorage(merged);

    let pushResult: PushSyncResult | undefined;
    if (needsCloudUpload(merged, remoteState)) {
      pushResult = await pushDeltaMuToCloud(merged, merged.events);
    }

    return { authenticated: true, state: merged, pushResult };
  } catch {
    return { authenticated: false, state: local };
  }
}

export async function pushDeltaMuToCloud(
  state: DeltaMuState,
  newEvents: StudyEvent[] = [],
  options: { replace?: boolean } = {},
): Promise<PushSyncResult> {
  if (!isBrowser()) return "anonymous";
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return "unavailable";
  }
  try {
    const payloadState = options.replace ? state : hydrateLocalVaultIntoState(state);
    const res = await fetch("/api/deltamu/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        state: payloadState,
        diagnosticCompletedAt: payloadState.diagnosticCompletedAt,
        dailyGoalXp: payloadState.dailyGoalXp,
        mistakeHistory: payloadState.mistakeHistory ?? [],
        completedTransfers: payloadState.completedTransfers ?? {},
        completedBridges: payloadState.completedBridges ?? {},
        completedMultisteps: payloadState.completedMultisteps ?? {},
        completedClinics: payloadState.completedClinics ?? {},
        notes: payloadState.notes ?? [],
        pins: payloadState.pins ?? [],
        completedLabMissions: payloadState.completedLabMissions ?? {},
        mastery: Object.values(payloadState.mastery),
        events: newEvents,
        replace: Boolean(options.replace),
      }),
    });
    if (res.status === 400 || res.status === 413) return "rejected";
    if (!res.ok) return "unavailable";
    let data: { authenticated?: boolean; synced?: boolean };
    try {
      data = (await res.json()) as { authenticated?: boolean; synced?: boolean };
    } catch {
      return "unavailable";
    }
    if (!data.authenticated) return "anonymous";
    if (data.synced) return "synced";
    return "unavailable";
  } catch {
    return "unavailable";
  }
}
