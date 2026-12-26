import { getNode } from "./graph";
import type { DeltaMuState, StudyEvent } from "./types";

export const LAB_MISSION_DEFAULT_XP = 15;
export const LAB_MISSIONS_STORAGE_KEY = "malex_lab_missions_v1";
const VAULT_CHANGED_EVENT = "malex:vault-changed";

/**
 * Playable 30-second Concept Lab Mission contract shared with Wave 5 mission packs.
 */
export interface LabMission<P> {
  id: string;
  difficulty: 1 | 2 | 3;
  title: string;
  prompt: string;
  hint: string;
  insightBridge: string;
  xpBonus: number;
  initialParams: P;
  solutionParams: P;
  checkWin: (params: P) => boolean;
}

export interface LabMissionStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function defaultStorage(): LabMissionStorage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function labMissionEventId(missionId: string): string {
  const clean = missionId.trim().replace(/[^a-zA-Z0-9._:-]/g, "-");
  return `ev-lab-mission-${clean}`.slice(0, 118);
}

export function labMissionBadgeKey(missionId: string): string {
  const clean = missionId.trim().replace(/[^a-zA-Z0-9._:-]/g, "-");
  return `lab:${clean}`.slice(0, 62);
}

export function readCompletedLabMissionIds(
  storage: LabMissionStorage | null = defaultStorage(),
): string[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(LAB_MISSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const out: string[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      if (typeof item !== "string") continue;
      const trimmed = item.trim();
      if (!trimmed || seen.has(trimmed)) continue;
      seen.add(trimmed);
      out.push(trimmed);
    }
    return out;
  } catch {
    return [];
  }
}

export function writeCompletedLabMissionIds(
  ids: readonly string[],
  storage: LabMissionStorage | null = defaultStorage(),
  options?: { silent?: boolean },
): void {
  if (!storage) return;
  try {
    const unique = Array.from(new Set(ids.map((id) => id.trim()).filter(Boolean)));
    storage.setItem(LAB_MISSIONS_STORAGE_KEY, JSON.stringify(unique));
    if (!options?.silent && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(VAULT_CHANGED_EVENT));
    }
  } catch {
    // Ignore private-mode or quota errors cleanly
  }
}

/**
 * Idempotently bank +15 Intuition XP for completing a Concept Lab mission.
 * Keyed by both event ID and earnedBadges entry so re-solving a mission never double-awards XP
 * even after `events` trims past 500 entries.
 */
export function bankLabMissionXp(
  state: DeltaMuState,
  params: {
    missionId: string;
    nodeId?: string;
    xpBonus?: number;
    now?: number;
  },
): {
  state: DeltaMuState;
  awarded: boolean;
  xpAwarded: number;
  event: StudyEvent | null;
} {
  const now = params.now ?? Date.now();
  const eventId = labMissionEventId(params.missionId);
  const badgeKey = labMissionBadgeKey(params.missionId);

  if (
    state.events.some((ev) => ev.id === eventId) ||
    Boolean(state.earnedBadges?.[badgeKey])
  ) {
    return { state, awarded: false, xpAwarded: 0, event: null };
  }

  const rawXp =
    typeof params.xpBonus === "number" && Number.isFinite(params.xpBonus)
      ? Math.round(params.xpBonus)
      : LAB_MISSION_DEFAULT_XP;
  const xpAwarded = Math.min(30, Math.max(1, rawXp));
  const resolvedNodeId =
    params.nodeId && getNode(params.nodeId) ? params.nodeId : "place-value";

  const event: StudyEvent = {
    id: eventId,
    nodeId: resolvedNodeId,
    kind: "lesson",
    correct: true,
    responseMs: 15_000,
    fluency: "fast",
    xpEarned: xpAwarded,
    createdAt: now,
  };

  const prevEventsXp = state.events.reduce((sum, ev) => sum + ev.xpEarned, 0);
  const nextLifetimeXp = Math.max(state.lifetimeXp ?? 0, prevEventsXp) + xpAwarded;

  const nextState: DeltaMuState = {
    ...state,
    events: [event, ...state.events].slice(0, 500),
    lifetimeXp: nextLifetimeXp,
    earnedBadges: {
      ...(state.earnedBadges ?? {}),
      [badgeKey]: now,
    },
    completedLabMissions: {
      ...(state.completedLabMissions ?? {}),
      [params.missionId.trim()]: now,
    },
    updatedAt: now,
  };

  return {
    state: nextState,
    awarded: true,
    xpAwarded,
    event,
  };
}
