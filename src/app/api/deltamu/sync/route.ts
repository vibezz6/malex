import { metric } from "@vercel/functions";
import { NextResponse } from "next/server";
import { createInitialState } from "@/features/deltamu/mastery";
import {
  composeDeltaMuCloudState,
  mergeDeltaMuStates,
  parseDeltaMuBackupJson,
  sanitizeStudyEvents,
  type DeltaMuCloudTables,
} from "@/features/deltamu/storage";
import type {
  DeltaMuState,
  NodeMastery,
  StudyEvent,
  VaultNoteRecord,
  VaultPinRecord,
} from "@/features/deltamu/types";
import {
  sanitizeCompletedLabMissions,
  sanitizeVaultNotes,
  sanitizeVaultPins,
} from "@/features/deltamu/vaultSync";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

const SNAPSHOT_STATUS = "deltamu_state_v1";
const MAX_SYNC_BODY_BYTES = 524_288;
let dmTablesAvailable: boolean | null = null;
let dmVaultTablesAvailable: boolean | null = null;

interface DbMasteryRow {
  node_id: string;
  status: "available" | "learning" | "mastered";
  mastery_score: number;
  stability_days: number;
  reps: number;
  lapses: number;
  last_reviewed_at: string | null;
  due_at: string | null;
  avg_response_ms: number | null;
  updated_at: string;
}

interface DbEventRow {
  event_id: string;
  node_id: string;
  kind: StudyEvent["kind"];
  is_correct: boolean;
  response_ms: number;
  fluency: StudyEvent["fluency"];
  xp_earned: number;
  created_at: string;
}

interface DbVaultNoteRow {
  client_id: string;
  record_kind: "note" | "pin";
  body: string;
  slug: string | null;
  topic_id: string | null;
  pin_kind: "sitting" | "note" | null;
  ref_note_id: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface DbLabMissionRow {
  mission_id: string;
  node_id: string | null;
  completed_at: string;
  updated_at: string;
}

function toIncomingState(body: {
  state?: Partial<DeltaMuState>;
  mastery?: NodeMastery[];
  events?: StudyEvent[];
  diagnosticCompletedAt?: number | null;
  dailyGoalXp?: number;
  mistakeHistory?: DeltaMuState["mistakeHistory"];
  completedTransfers?: DeltaMuState["completedTransfers"];
  completedBridges?: DeltaMuState["completedBridges"];
  completedMultisteps?: DeltaMuState["completedMultisteps"];
  completedClinics?: DeltaMuState["completedClinics"];
  notes?: DeltaMuState["notes"];
  pins?: DeltaMuState["pins"];
  completedLabMissions?: DeltaMuState["completedLabMissions"];
}): DeltaMuState {
  if (body.state) {
    const parsed = parseDeltaMuBackupJson(body.state);
    if (parsed) return parsed;
  }

  const base = createInitialState();
  const rawMastery: Record<string, NodeMastery> = {};
  for (const m of body.mastery ?? []) {
    if (m && typeof m.nodeId === "string") {
      rawMastery[m.nodeId] = m;
    }
  }

  const sanitized = parseDeltaMuBackupJson({
    version: 1,
    dailyGoalXp: body.dailyGoalXp ?? base.dailyGoalXp,
    diagnosticCompletedAt: body.diagnosticCompletedAt ?? null,
    mastery: rawMastery,
    events: sanitizeStudyEvents(body.events),
    mistakeHistory: body.mistakeHistory ?? [],
    completedTransfers: body.completedTransfers ?? {},
    completedBridges: body.completedBridges ?? {},
    completedMultisteps: body.completedMultisteps ?? {},
    completedClinics: body.completedClinics ?? {},
    notes: body.notes ?? [],
    pins: body.pins ?? [],
    completedLabMissions: body.completedLabMissions ?? {},
    updatedAt: Date.now(),
  });

  return sanitized ?? base;
}

function recordSyncMetric(method: "GET" | "POST", outcome: string, startedAt: number): void {
  metric("deltamu.sync.requests", 1, { method, outcome });
  metric("deltamu.sync.duration_ms", Math.round(performance.now() - startedAt), {
    method,
    outcome,
  });
}

function parseIsoMs(raw: string | null | undefined): number | null {
  if (!raw || typeof raw !== "string") return null;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function decodeDbVaultNotes(rows: readonly DbVaultNoteRow[]): {
  notes: VaultNoteRecord[];
  pins: VaultPinRecord[];
} {
  const rawNotes: VaultNoteRecord[] = [];
  const rawPins: VaultPinRecord[] = [];

  for (const r of rows) {
    const createdAt = parseIsoMs(r.created_at) ?? Date.now();
    const updatedAt = parseIsoMs(r.updated_at) ?? createdAt;
    const deletedAt = parseIsoMs(r.deleted_at);

    if (r.record_kind === "pin") {
      if (r.pin_kind !== "sitting" && r.pin_kind !== "note") continue;
      rawPins.push({
        id: r.client_id,
        kind: r.pin_kind,
        slug: r.slug ?? null,
        noteId: r.ref_note_id ?? null,
        title: r.body ?? "",
        createdAt,
        updatedAt: Math.max(createdAt, updatedAt),
        ...(deletedAt !== null ? { deletedAt } : {}),
      });
    } else if (r.record_kind === "note") {
      rawNotes.push({
        id: r.client_id,
        text: r.body ?? "",
        slug: r.slug ?? null,
        ...(r.topic_id ? { topicId: r.topic_id } : {}),
        createdAt,
        updatedAt: Math.max(createdAt, updatedAt),
        ...(deletedAt !== null ? { deletedAt } : {}),
      });
    }
  }

  return {
    notes: sanitizeVaultNotes(rawNotes),
    pins: sanitizeVaultPins(rawPins),
  };
}

function decodeDbLabMissions(rows: readonly DbLabMissionRow[]): Record<string, number> {
  const raw: Record<string, number> = {};
  for (const r of rows) {
    const stamp = parseIsoMs(r.completed_at) ?? parseIsoMs(r.updated_at) ?? Date.now();
    raw[r.mission_id] = stamp;
  }
  return sanitizeCompletedLabMissions(raw);
}

export async function GET() {
  const startedAt = performance.now();
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ authenticated: false, configured: false });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ authenticated: false, configured: true });
    }

    let dm: DeltaMuCloudTables | null = null;
    if (dmTablesAvailable !== false) {
      const {
        data: masteryRows,
        error: dmErr,
        status: dmStatus,
      } = await supabase
        .from("dm_node_mastery" as never)
        .select(
          "node_id, status, mastery_score, stability_days, reps, lapses, last_reviewed_at, due_at, avg_response_ms, updated_at",
        )
        .eq("user_id", user.id);

      if (!dmErr && dmStatus >= 200 && dmStatus < 400 && Array.isArray(masteryRows)) {
        dmTablesAvailable = true;
        const { data: eventRows } = await supabase
          .from("dm_study_events" as never)
          .select(
            "event_id, node_id, kind, is_correct, response_ms, fluency, xp_earned, created_at",
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(250);

        const mastery: Record<string, NodeMastery> = {};
        for (const r of masteryRows as unknown as DbMasteryRow[]) {
          mastery[r.node_id] = {
            nodeId: r.node_id,
            status: r.status,
            masteryScore: r.mastery_score,
            stabilityDays: Number(r.stability_days),
            reps: r.reps,
            lapses: r.lapses,
            lastReviewedAt: r.last_reviewed_at
              ? Date.parse(r.last_reviewed_at)
              : null,
            dueAt: r.due_at ? Date.parse(r.due_at) : null,
            avgResponseMs: r.avg_response_ms,
            updatedAt: Date.parse(r.updated_at),
            everMastered: r.status === "mastered",
          };
        }

        const events: StudyEvent[] = Array.isArray(eventRows)
          ? (eventRows as unknown as DbEventRow[]).map((r) => ({
              id: r.event_id,
              nodeId: r.node_id,
              kind: r.kind,
              correct: r.is_correct,
              responseMs: r.response_ms,
              fluency: r.fluency,
              xpEarned: r.xp_earned,
              createdAt: Date.parse(r.created_at),
            }))
          : [];

        dm = { mastery, events };
      } else {
        dmTablesAvailable = false;
      }
    }

    // Read dedicated 0042 Vault tables (dm_notes, dm_lab_missions) with graceful fallback
    if (dmVaultTablesAvailable !== false) {
      const {
        data: noteRows,
        error: noteErr,
        status: noteStatus,
      } = await supabase
        .from("dm_notes" as never)
        .select(
          "client_id, record_kind, body, slug, topic_id, pin_kind, ref_note_id, created_at, updated_at, deleted_at",
        )
        .eq("user_id", user.id);

      if (!noteErr && noteStatus >= 200 && noteStatus < 400 && Array.isArray(noteRows)) {
        const {
          data: missionRows,
          error: missionErr,
          status: missionStatus,
        } = await supabase
          .from("dm_lab_missions" as never)
          .select("mission_id, node_id, completed_at, updated_at")
          .eq("user_id", user.id);

        if (!missionErr && missionStatus >= 200 && missionStatus < 400) {
          dmVaultTablesAvailable = true;
          const decodedNotes = decodeDbVaultNotes(noteRows as unknown as DbVaultNoteRow[]);
          const completedLabMissions = Array.isArray(missionRows)
            ? decodeDbLabMissions(missionRows as unknown as DbLabMissionRow[])
            : {};
          if (
            decodedNotes.notes.length > 0 ||
            decodedNotes.pins.length > 0 ||
            Object.keys(completedLabMissions).length > 0
          ) {
            dm = {
              mastery: dm?.mastery ?? {},
              events: dm?.events ?? [],
              notes: decodedNotes.notes,
              pins: decodedNotes.pins,
              completedLabMissions,
            };
          }
        } else {
          dmVaultTablesAvailable = false;
        }
      } else if (noteErr || noteStatus >= 400) {
        dmVaultTablesAvailable = false;
      }
    }

    const { data: snapshotRow, error: snapErr } = await supabase
      .from("placement_sessions")
      .select("id, result")
      .eq("user_id", user.id)
      .eq("status", SNAPSHOT_STATUS)
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const dmHasRows =
      dm !== null &&
      (Object.keys(dm.mastery).length > 0 ||
        dm.events.length > 0 ||
        (dm.notes?.length ?? 0) > 0 ||
        (dm.pins?.length ?? 0) > 0 ||
        Object.keys(dm.completedLabMissions ?? {}).length > 0);

    if (snapErr && !dmHasRows) {
      return NextResponse.json({
        authenticated: true,
        configured: true,
        userId: user.id,
        state: null,
        error: "Unable to load synced study state.",
      });
    }

    const parsed =
      !snapErr && snapshotRow?.result
        ? parseDeltaMuBackupJson(snapshotRow.result)
        : null;
    const state = composeDeltaMuCloudState(parsed, dm);

    recordSyncMetric("GET", "success", startedAt);
    return NextResponse.json({
      authenticated: true,
      configured: true,
      userId: user.id,
      storage: dmHasRows ? "deltamu_tables" : "placement_sessions",
      state,
    });
  } catch {
    recordSyncMetric("GET", "error", startedAt);
    return NextResponse.json({ authenticated: false, configured: true });
  }
}

function isSyncBody(value: unknown): value is {
  state?: Partial<DeltaMuState>;
  mastery?: NodeMastery[];
  events?: StudyEvent[];
  diagnosticCompletedAt?: number | null;
  dailyGoalXp?: number;
  mistakeHistory?: DeltaMuState["mistakeHistory"];
  completedTransfers?: DeltaMuState["completedTransfers"];
  completedBridges?: DeltaMuState["completedBridges"];
  completedMultisteps?: DeltaMuState["completedMultisteps"];
  completedClinics?: DeltaMuState["completedClinics"];
  notes?: DeltaMuState["notes"];
  pins?: DeltaMuState["pins"];
  completedLabMissions?: DeltaMuState["completedLabMissions"];
  replace?: boolean;
} {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export async function POST(req: Request) {
  const startedAt = performance.now();
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ authenticated: false, synced: false });
  }

  let rawBody = "";
  try {
    rawBody = await req.text();
  } catch {
    return NextResponse.json(
      { authenticated: false, synced: false, error: "Invalid sync payload." },
      { status: 400 },
    );
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_SYNC_BODY_BYTES) {
    return NextResponse.json(
      { authenticated: false, synced: false, error: "Payload too large." },
      { status: 413 },
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { authenticated: false, synced: false, error: "Invalid sync payload." },
      { status: 400 },
    );
  }

  if (!isSyncBody(parsed)) {
    return NextResponse.json(
      { authenticated: false, synced: false, error: "Invalid sync payload." },
      { status: 400 },
    );
  }

  const body = parsed;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ authenticated: false, synced: false });
    }

    const incoming = toIncomingState(body);

    // 1. Try dedicated 0041 dm_node_mastery & dm_study_events tables if present
    if (dmTablesAvailable !== false) {
      const masteryRows = Object.values(incoming.mastery).map((m) => ({
        user_id: user.id,
        node_id: m.nodeId,
        status: m.status,
        mastery_score: m.masteryScore,
        stability_days: m.stabilityDays,
        reps: m.reps,
        lapses: m.lapses,
        last_reviewed_at: m.lastReviewedAt
          ? new Date(m.lastReviewedAt).toISOString()
          : null,
        due_at: m.dueAt ? new Date(m.dueAt).toISOString() : null,
        avg_response_ms: m.avgResponseMs,
      }));

      if (body.replace) {
        const { error: delMasteryErr, status: delStatus } = await supabase
          .from("dm_node_mastery" as never)
          .delete()
          .eq("user_id", user.id);

        if (!delMasteryErr && delStatus >= 200 && delStatus < 400) {
          dmTablesAvailable = true;
          await supabase
            .from("dm_study_events" as never)
            .delete()
            .eq("user_id", user.id);
        } else {
          dmTablesAvailable = false;
        }
      }

      if (dmTablesAvailable !== false && masteryRows.length > 0) {
        const { error: dmErr, status: dmStatus } = await supabase
          .from("dm_node_mastery" as never)
          .upsert(masteryRows as never, { onConflict: "user_id,node_id" });

        if (!dmErr && dmStatus >= 200 && dmStatus < 400) {
          dmTablesAvailable = true;
          const sanitizedEvents = sanitizeStudyEvents(body.events ?? incoming.events);
          const eventRows = sanitizedEvents.map((e) => ({
            user_id: user.id,
            event_id: e.id,
            node_id: e.nodeId,
            kind: e.kind,
            is_correct: e.correct,
            response_ms: e.responseMs,
            fluency: e.fluency,
            xp_earned: e.xpEarned,
            created_at: new Date(e.createdAt).toISOString(),
          }));

          if (eventRows.length > 0) {
            await supabase
              .from("dm_study_events" as never)
              .upsert(eventRows as never, {
                onConflict: "user_id,event_id",
                ignoreDuplicates: true,
              });
          }
        } else {
          dmTablesAvailable = false;
        }
      }
    }

    // 2. Canonical conflict-safe merge in RLS-protected public.placement_sessions
    const { data: existingRow } = await supabase
      .from("placement_sessions")
      .select("id, result")
      .eq("user_id", user.id)
      .eq("status", SNAPSHOT_STATUS)
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const existingState =
      !body.replace && existingRow?.result
        ? parseDeltaMuBackupJson(existingRow.result)
        : null;

    const merged = existingState
      ? mergeDeltaMuStates(existingState, incoming)
      : incoming;

    // 3. Mirror merged Personal Notes, Pins (with tombstones), and Lab Missions
    //    into dedicated 0042 tables when applied — 100% fallback-safe if not yet applied.
    if (dmVaultTablesAvailable !== false) {
      const noteRows = [
        ...(merged.notes ?? []).map((n) => ({
          user_id: user.id,
          client_id: n.id,
          record_kind: "note" as const,
          body: n.text,
          slug: n.slug ?? null,
          topic_id: n.topicId ?? null,
          pin_kind: null,
          ref_note_id: null,
          created_at: new Date(n.createdAt).toISOString(),
          updated_at: new Date(n.updatedAt).toISOString(),
          deleted_at: n.deletedAt ? new Date(n.deletedAt).toISOString() : null,
        })),
        ...(merged.pins ?? []).map((p) => ({
          user_id: user.id,
          client_id: p.id,
          record_kind: "pin" as const,
          body: p.title,
          slug: p.slug ?? null,
          topic_id: null,
          pin_kind: p.kind,
          ref_note_id: p.noteId ?? null,
          created_at: new Date(p.createdAt).toISOString(),
          updated_at: new Date(p.updatedAt).toISOString(),
          deleted_at: p.deletedAt ? new Date(p.deletedAt).toISOString() : null,
        })),
      ];

      const missionRows = Object.entries(merged.completedLabMissions ?? {}).map(
        ([missionId, completedAt]) => ({
          user_id: user.id,
          mission_id: missionId,
          node_id: null,
          completed_at: new Date(completedAt).toISOString(),
          updated_at: new Date(completedAt).toISOString(),
        }),
      );

      if (body.replace) {
        const { error: delNotesErr, status: delNotesStatus } = await supabase
          .from("dm_notes" as never)
          .delete()
          .eq("user_id", user.id);

        if (!delNotesErr && delNotesStatus >= 200 && delNotesStatus < 400) {
          dmVaultTablesAvailable = true;
          await supabase
            .from("dm_lab_missions" as never)
            .delete()
            .eq("user_id", user.id);
        } else {
          dmVaultTablesAvailable = false;
        }
      }

      if (dmVaultTablesAvailable !== false && noteRows.length > 0) {
        const { error: noteUpsertErr, status: noteUpsertStatus } = await supabase
          .from("dm_notes" as never)
          .upsert(noteRows as never, { onConflict: "user_id,record_kind,client_id" });

        if (!noteUpsertErr && noteUpsertStatus >= 200 && noteUpsertStatus < 400) {
          dmVaultTablesAvailable = true;
        } else {
          dmVaultTablesAvailable = false;
        }
      }

      if (dmVaultTablesAvailable !== false && missionRows.length > 0) {
        const { error: missionUpsertErr, status: missionUpsertStatus } = await supabase
          .from("dm_lab_missions" as never)
          .upsert(missionRows as never, { onConflict: "user_id,mission_id" });

        if (!missionUpsertErr && missionUpsertStatus >= 200 && missionUpsertStatus < 400) {
          dmVaultTablesAvailable = true;
        } else {
          dmVaultTablesAvailable = false;
        }
      }
    }

    const nowIso = new Date().toISOString();
    if (existingRow?.id) {
      const { error: updErr } = await supabase
        .from("placement_sessions")
        .update({
          result: merged as unknown as Json,
          completed_at: nowIso,
        })
        .eq("id", existingRow.id)
        .eq("user_id", user.id);

      if (updErr) {
        recordSyncMetric("POST", "db_error", startedAt);
        return NextResponse.json(
          { authenticated: true, synced: false, error: "Unable to sync study state." },
          { status: 500 },
        );
      }
    } else {
      const { error: insErr } = await supabase
        .from("placement_sessions")
        .insert({
          user_id: user.id,
          status: SNAPSHOT_STATUS,
          result: merged as unknown as Json,
          completed_at: nowIso,
        });

      if (insErr) {
        recordSyncMetric("POST", "db_error", startedAt);
        return NextResponse.json(
          { authenticated: true, synced: false, error: "Unable to sync study state." },
          { status: 500 },
        );
      }
    }

    recordSyncMetric("POST", "success", startedAt);
    return NextResponse.json({
      authenticated: true,
      synced: true,
      storage: "placement_sessions",
      state: merged,
    });
  } catch {
    recordSyncMetric("POST", "error", startedAt);
    return NextResponse.json(
      { authenticated: false, synced: false, error: "Unable to sync study state." },
      { status: 500 },
    );
  }
}
