"use client";

import Link from "next/link";
import { CheckCircle2, Lock } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import {
  computeClinicSummary,
  getClinicCompletion,
  isClinicUnlocked,
  listClinicCatalog,
} from "./clinicRegistry";
import { getFrontierNodes, getNode, KNOWLEDGE_GRAPH } from "./graph";
import { useDeltaMuState } from "./useDeltaMuState";

/**
 * Pure metadata-backed Algebraic Flaw Clinic directory.
 * Kept strictly free of `clinicGenerators` and `ClinicPlayer` so browsing /session/clinic
 * renders inside AppShell with a lightweight client bundle.
 */
export function ClinicDirectoryClient() {
  const { state, ready } = useDeltaMuState();

  if (!ready) {
    return <div className="mx-auto min-h-[60vh] max-w-3xl" aria-busy="true" />;
  }

  const clinics = listClinicCatalog();
  const summary = computeClinicSummary(state);
  const firstReadyNode = getFrontierNodes(state.mastery)[0] ?? KNOWLEDGE_GRAPH[0]!;
  const pct =
    summary.totalClinics > 0
      ? Math.round((summary.completedClinics / summary.totalClinics) * 100)
      : 0;

  return (
    <div className="mx-auto w-full min-w-0 max-w-3xl space-y-6 pb-16 sm:pb-12" data-testid="clinic-directory">
      {/* Unboxed Editorial Masthead directly on stationery canvas */}
      <header className="border-b border-[var(--hairline)] pb-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="os-kicker text-[var(--muted)]">Units 1–9 · Common Mistakes</p>
            <h1 className="atelier-serif mt-1 text-3xl font-normal tracking-tight text-[var(--ink)] sm:text-[2.25rem]">
              Spot the Mistake
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[var(--muted)]">
              Inspect a worked solution like real paper, catch the faulty step, and repair the exact answer.
            </p>
          </div>
          <Link
            href="/review"
            className="atelier-press inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] shadow-[var(--sheet-shadow)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
          >
            Back to Review
          </Link>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <span className="atelier-serif tabular text-xl text-[var(--ink)]">
              {summary.completedClinics} / {summary.totalClinics} Cleared
            </span>
            <span className="tabular font-mono text-xs text-[var(--muted)]">
              · {summary.unlockedClinics} unlocked
            </span>
          </div>
          {summary.recommendedClinic ? (
            <Link
              href={summary.recommendedClinic.href}
              data-testid="clinic-directory-recommended-cta"
              className="atelier-press inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>
                {summary.recommendedClinic.matchesActiveSlip
                  ? "Fix Recent Mistake →"
                  : summary.recommendedClinic.completed
                    ? "Practice Again →"
                    : "Start Next Exercise →"}
              </span>
            </Link>
          ) : (
            <Link
              href={`/session/${firstReadyNode.id}`}
              data-testid="clinic-directory-day0-cta"
              className="atelier-press inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>Start {firstReadyNode.shortTitle} →</span>
            </Link>
          )}
        </div>

        {summary.unlockedClinics === 0 ? (
          <p className="mt-2.5 text-xs text-[var(--muted)]">
            Exercises unlock automatically as you reach each topic on your course path.
          </p>
        ) : null}

        <div
          className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--sunken)]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label="Spot the Mistake completion progress"
        >
          <div
            className="malex-progress-glide h-full rounded-full bg-[var(--progress-fill)]"
            style={{ width: `${pct}%` }}
          />
        </div>
      </header>

      <section
        aria-label="All 12 Spot the Mistake exercises"
        className="atelier-ledger overflow-hidden"
      >
        <ul className="divide-y divide-[var(--hairline)]">
          {clinics.map((clinic) => {
            const unlocked = isClinicUnlocked(clinic, state);
            const rec = getClinicCompletion(state, clinic.slug);
            const linkedNode = getNode(clinic.nodeId);
            return (
              <li key={clinic.slug}>
                <Link
                  href={
                    unlocked
                      ? `/session/clinic/${encodeURIComponent(clinic.slug)}`
                      : `/session/${encodeURIComponent(clinic.nodeId)}`
                  }
                  data-testid={`clinic-dir-item-${clinic.slug}`}
                  data-unlocked={unlocked ? "true" : "false"}
                  data-completed={rec ? "true" : "false"}
                  className="group flex min-h-20 flex-col gap-3 px-5 py-4 transition-colors hover:bg-[var(--surface-2)]/65 sm:flex-row sm:items-center sm:justify-between sm:gap-5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent-text)]">
                        Unit {clinic.tier} · {clinic.flawTag}
                      </span>
                      {rec ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_8%,var(--surface))] px-2 py-0.5 font-mono text-[10px] text-[var(--ok)]">
                          <CheckCircle2 className="h-3 w-3" aria-hidden />
                          <span>Cleared · {rec.bestAccuracyPct}%</span>
                        </span>
                      ) : !unlocked ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted)]">
                          <Lock className="h-3 w-3" aria-hidden />
                          <span>Unlock {linkedNode?.shortTitle ?? clinic.nodeId}</span>
                        </span>
                      ) : null}
                    </div>
                    <p className="atelier-serif text-[17px] font-normal leading-snug text-[var(--ink)]">
                      {clinic.title}
                    </p>
                    <p className="text-xs leading-relaxed text-[var(--muted)]">
                      <MathText text={clinic.subtitle} />
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-1.5">
                    <span
                      data-testid={`clinic-preview-${clinic.slug}`}
                      className="inline-flex max-w-full items-center overflow-x-auto rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ochre)_28%,var(--hairline))] bg-[var(--shelf)] px-3 py-1.5 text-xs text-[var(--ink)] transition-colors group-hover:border-[color-mix(in_srgb,var(--ochre)_52%,var(--hairline))]"
                    >
                      <MathText text={clinic.previewMath} />
                    </span>
                    <span className="shrink-0 text-xs font-medium text-[var(--accent-text)] transition-transform group-hover:translate-x-0.5">
                      {rec ? "Practice Again →" : unlocked ? "Inspect →" : "Study Topic →"}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
