"use client";

import { useState, useTransition } from "react";
import { Download, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { DeltaMuBackupSection } from "@/features/deltamu/DeltaMuBackupSection";
import {
  deleteAccountAction,
  exportMyDataAction,
} from "./actions";

interface DataPrivacySectionProps {
  configured: boolean;
  signedIn: boolean;
}

/** The phrase the owner must type to arm the delete button. */
const CONFIRM_PHRASE = "delete";

/**
 * Data & reset controls: local backup/restore/reset always works, and cloud
 * account export + deletion appear cleanly when signed in.
 */
export function DataPrivacySection({
  configured,
  signedIn,
}: DataPrivacySectionProps) {
  const live = configured && signedIn;

  const [busy, startExport] = useTransition();
  const [exportError, setExportError] = useState<string | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, startDelete] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function handleExport() {
    setExportError(null);
    startExport(async () => {
      const result = await exportMyDataAction();
      if (!result.ok || !result.json) {
        setExportError(result.error ?? "Couldn’t export your data just now.");
        return;
      }
      const blob = new Blob([result.json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = result.filename ?? "malex-account-export.json";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    });
  }

  function handleDelete() {
    setDeleteError(null);
    startDelete(async () => {
      const result = await deleteAccountAction();
      if (!result.ok) {
        setDeleteError(result.error ?? "Couldn’t delete your account just now.");
      }
    });
  }

  const armed = confirmText.trim().toLowerCase() === CONFIRM_PHRASE;

  return (
    <div className="space-y-6">
      <DeltaMuBackupSection />

      {live ? (
        <>
          <div className="space-y-3 border-t border-[var(--hairline)] pt-6">
            <div>
              <p className="text-sm font-medium text-[var(--ink)]">Export account data</p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                Download everything synced to your cloud account as one JSON file.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleExport}
              loading={busy}
              disabled={busy}
            >
              <Download className="h-4 w-4" aria-hidden />
              Export account data
            </Button>
            {exportError ? (
              <p role="alert" className="text-xs leading-relaxed text-[var(--warn)]">
                {exportError}
              </p>
            ) : null}
          </div>

          <div className="space-y-3 border-t border-[var(--hairline)] pt-6">
            <div>
              <p className="text-sm font-medium text-[var(--ink)]">Delete account</p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                Permanently remove your account and all synced data. This cannot be undone.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setConfirmText("");
                setDeleteError(null);
                setConfirmOpen(true);
              }}
              className="border-[var(--warn)]/40 text-[var(--warn)] hover:border-[var(--warn)] hover:bg-[color-mix(in_srgb,var(--warn)_8%,transparent)] hover:text-[var(--warn)]"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              Delete account
            </Button>
          </div>

          <Modal
            open={confirmOpen}
            onClose={() => {
              if (!deleting) setConfirmOpen(false);
            }}
            labelledBy="delete-account-title"
          >
            <h2
              id="delete-account-title"
              className="text-lg font-semibold text-[var(--ink)]"
            >
              Delete your account?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              This permanently erases your progress, notes, and activity.
              There&rsquo;s no undo. Type{" "}
              <span className="font-mono text-[var(--ink)]">{CONFIRM_PHRASE}</span>{" "}
              to confirm.
            </p>

            <div className="mt-4">
              <Field label={`Type "${CONFIRM_PHRASE}" to confirm`}>
                {(id) => (
                  <Input
                    id={id}
                    value={confirmText}
                    onChange={(event) => setConfirmText(event.target.value)}
                    placeholder={CONFIRM_PHRASE}
                    autoComplete="off"
                    disabled={deleting}
                    invalid={Boolean(deleteError)}
                  />
                )}
              </Field>
            </div>

            {deleteError ? (
              <p role="alert" className="mt-3 text-xs leading-relaxed text-[var(--warn)]">
                {deleteError}
              </p>
            ) : null}

            <div className="mt-6 flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setConfirmOpen(false)}
                disabled={deleting}
              >
                Keep my account
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleDelete}
                loading={deleting}
                disabled={!armed || deleting}
                className="border-[var(--warn)] bg-[var(--warn)] text-[var(--accent-fg)] hover:opacity-90 disabled:border-[var(--hairline)] disabled:bg-[var(--bg)] disabled:text-[var(--muted)]"
              >
                Delete permanently
              </Button>
            </div>
          </Modal>
        </>
      ) : null}

      <p className="border-t border-[var(--hairline)] pt-5 text-xs leading-relaxed text-[var(--muted)]">
        Your study data stays private — no ads, no third-party tracking.
      </p>
    </div>
  );
}
