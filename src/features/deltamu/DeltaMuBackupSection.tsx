"use client";

import { useState } from "react";
import { Cloud, CloudOff, Download, RefreshCw, RotateCcw, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { applyBackup, collectBackup, parseBackup } from "@/features/prep/backup";
import { formatRelativeTime } from "@/lib/relativeTime";
import { createInitialState } from "./mastery";
import {
  exportDeltaMuBackupJson,
  mergeDeltaMuStates,
  parseDeltaMuBackupJson,
  resetLocalDeltaMuState,
} from "./storage";
import { getDailyStats } from "./taskFeed";
import { useDeltaMuState } from "./useDeltaMuState";
import {
  applyRestoredVaultEntries,
  hydrateLocalVaultIntoState,
  mirrorVaultStateToLocalStorage,
} from "./vaultSync";

function readBrowserCookies(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    for (const part of document.cookie.split(";")) {
      const idx = part.indexOf("=");
      if (idx === -1) continue;
      const name = part.slice(0, idx).trim();
      if (name) out[name] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  } catch {
    /* private mode */
  }
  return out;
}

function writeBrowserCookie(name: string, value: string): void {
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

/**
 * Unified Malex device backup (Export JSON / Import JSON / two-step Reset) inside Settings.
 * Includes both math progress and local study notes in a single file.
 */
export function DeltaMuBackupSection() {
  const { state, ready, syncMode, isOnline, hasPendingSync, lastSyncedAt, commitState, retrySync } =
    useDeltaMuState();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const stats = getDailyStats(state);

  const handleExport = () => {
    setErrorMessage(null);
    const base = JSON.parse(exportDeltaMuBackupJson(state)) as Record<string, unknown>;
    const notes = collectBackup(window.localStorage, readBrowserCookies);
    const json = JSON.stringify({ ...base, notes }, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `malex-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setStatusMessage("Exported your Malex backup.");
  };

  const handleImport = async (file: File | undefined) => {
    setErrorMessage(null);
    setStatusMessage(null);
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text()) as unknown;
      const parsed = parseDeltaMuBackupJson(raw);
      if (parsed) {
        const currentWithVault = hydrateLocalVaultIntoState(state);
        const merged = applyRestoredVaultEntries(
          mergeDeltaMuStates(currentWithVault, parsed),
          parsed,
        );
        const notesDoc =
          raw && typeof raw === "object" && "notes" in raw
            ? parseBackup((raw as { notes?: unknown }).notes)
            : null;
        if (notesDoc) {
          applyBackup(notesDoc, window.localStorage, writeBrowserCookie);
        }
        mirrorVaultStateToLocalStorage(merged);
        commitState(merged, parsed.events);
        const nextStats = getDailyStats(merged);
        const liveNotes = (merged.notes ?? []).filter((n) => !n.deletedAt).length;
        const missions = Object.keys(merged.completedLabMissions ?? {}).length;
        const extras = [
          liveNotes > 0 ? `${liveNotes} ${liveNotes === 1 ? "note" : "notes"}` : null,
          missions > 0 ? `${missions} visual ${missions === 1 ? "check" : "checks"}` : null,
        ].filter(Boolean);
        setStatusMessage(
          extras.length > 0
            ? `Restored backup (${nextStats.masteredCount}/${nextStats.totalNodes} topics mastered · ${extras.join(" · ")}).`
            : `Restored backup (${nextStats.masteredCount}/${nextStats.totalNodes} topics mastered).`,
        );
        return;
      }

      const legacyNotes = parseBackup(raw);
      if (legacyNotes) {
        applyBackup(legacyNotes, window.localStorage, writeBrowserCookie);
        setStatusMessage("Restored notes backup on this device.");
        return;
      }

      setErrorMessage("That file is not a valid Malex backup.");
    } catch {
      setErrorMessage("Could not read that JSON file.");
    }
  };

  const handleReset = () => {
    const current = hydrateLocalVaultIntoState(state);
    const fresh = resetLocalDeltaMuState();
    const preserved = {
      ...createInitialState(),
      ...fresh,
      ...(current.notes && current.notes.length > 0 ? { notes: current.notes } : {}),
      ...(current.pins && current.pins.length > 0 ? { pins: current.pins } : {}),
    };
    commitState(preserved, [], { replace: true });
    setConfirmReset(false);
    setErrorMessage(null);
    setStatusMessage("Progress on this device has been reset.");
  };

  return (
    <div className="os-frame space-y-4 p-4">
      <div className="space-y-2">
        <p className="text-sm font-medium text-[var(--ink)]">
          This device
        </p>
        <p className="tabular text-sm leading-relaxed text-[var(--muted)]">
          {ready
            ? (() => {
                const liveNotes = (state.notes ?? []).filter((n) => !n.deletedAt).length;
                const missions = Object.keys(state.completedLabMissions ?? {}).length;
                const parts = [
                  `${stats.masteredCount} of ${stats.totalNodes} topics mastered`,
                  `${state.events.length} ${state.events.length === 1 ? "problem" : "problems"} logged`,
                  liveNotes > 0 ? `${liveNotes} ${liveNotes === 1 ? "note" : "notes"}` : null,
                  missions > 0 ? `${missions} visual ${missions === 1 ? "check" : "checks"}` : null,
                ].filter(Boolean);
                return `${parts.join(" · ")}.`;
              })()
            : "Loading your progress…"}
        </p>

        {ready ? (
          <div
            data-testid="settings-sync-status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/70 px-3 py-2 text-xs text-[var(--muted)]"
          >
            <span className="inline-flex min-w-0 items-center gap-2">
              {!isOnline ? (
                <CloudOff className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" aria-hidden />
              ) : (
                <Cloud
                  className={
                    syncMode === "cloud"
                      ? "h-3.5 w-3.5 shrink-0 text-[var(--ok)]"
                      : syncMode === "error"
                        ? "h-3.5 w-3.5 shrink-0 text-[var(--warn)]"
                        : "h-3.5 w-3.5 shrink-0 text-[var(--muted)]"
                  }
                  aria-hidden
                />
              )}
              <span className="min-w-0 leading-relaxed">
                {!isOnline
                  ? hasPendingSync
                    ? "Offline · changes saved on this device and queued to sync when back online."
                    : "Offline · changes are saved on this device."
                  : syncMode === "syncing"
                    ? "Syncing your vault across devices…"
                    : syncMode === "cloud"
                      ? (() => {
                          const ago = lastSyncedAt
                            ? formatRelativeTime(new Date(lastSyncedAt).toISOString())
                            : null;
                          return ago ? `Synced across devices · ${ago}` : "Synced across devices";
                        })()
                      : syncMode === "error" || hasPendingSync
                        ? "Changes saved on this device · waiting to sync."
                        : "Saved on this device · sign in above to sync across devices."}
              </span>
            </span>

            {syncMode === "cloud" || syncMode === "error" || hasPendingSync ? (
              <button
                type="button"
                onClick={retrySync}
                disabled={!isOnline}
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] focus-visible:shadow-[var(--focus-ring)] disabled:opacity-50 sm:min-h-8"
              >
                <RefreshCw className="h-3 w-3" aria-hidden />
                <span>Sync now</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={handleExport}>
          <Download className="h-4 w-4" aria-hidden />
          Export Malex backup
        </Button>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => document.getElementById("deltamu-import-file")?.click()}
        >
          <Upload className="h-4 w-4" aria-hidden />
          Import backup
        </Button>

        <input
          id="deltamu-import-file"
          type="file"
          accept="application/json"
          tabIndex={-1}
          aria-label="Import Malex backup JSON file"
          className="sr-only"
          onChange={(e) => {
            void handleImport(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        {!confirmReset ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setConfirmReset(true);
              setStatusMessage(null);
            }}
            className="text-[var(--muted)] hover:text-[var(--warn)]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
            Reset progress
          </Button>
        ) : (
          <div className="inline-flex flex-wrap items-center gap-2 rounded-[var(--radius)] border border-[var(--warn)] bg-[var(--bg)] px-3 py-1">
            <span className="text-xs text-[var(--ink)]">Erase device progress?</span>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-11 items-center rounded-[var(--radius)] px-2.5 text-xs font-semibold text-[var(--warn)] hover:bg-[var(--surface)] sm:min-h-10"
            >
              Confirm reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="inline-flex min-h-11 items-center rounded-[var(--radius)] px-2.5 text-xs text-[var(--muted)] hover:text-[var(--ink)] sm:min-h-10"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {statusMessage ? (
        <p role="status" className="text-xs leading-relaxed text-[var(--ok)]">
          {statusMessage}
        </p>
      ) : null}

      {errorMessage ? (
        <p role="alert" className="text-xs leading-relaxed text-[var(--warn)]">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
