"use client";

import type { ReactNode } from "react";
import { Award, CheckCircle2 } from "lucide-react";

export interface CompletionMetric {
  label: string;
  value: string;
  accent?: boolean;
}

/**
 * Calm, shared mastery completion sheet used across Lesson/Review/Exam,
 * Slip Repair, Multistep Synthesis, and Algebraic Flaw Clinic sessions.
 * Reduced-motion safe (via CSS media query) and 0ms input-lock.
 */
export function AtelierCompletionSheet({
  testId,
  badge,
  badgeTone = "ok",
  title,
  subtitle,
  metrics,
  children,
  actions,
}: {
  testId?: string;
  badge: string;
  badgeTone?: "ok" | "ochre";
  title: ReactNode;
  subtitle: ReactNode;
  metrics: readonly CompletionMetric[];
  children?: ReactNode;
  actions: ReactNode;
}) {
  const badgeClasses =
    badgeTone === "ochre"
      ? "border-[color-mix(in_srgb,var(--ochre)_35%,var(--hairline))] bg-[color-mix(in_srgb,var(--ochre)_8%,var(--surface))] text-[var(--ochre)]"
      : "border-[color-mix(in_srgb,var(--ok)_30%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_8%,var(--surface))] text-[var(--ok)]";

  return (
    <div className="min-h-dvh bg-[var(--bg)] px-4 py-10 sm:py-12">
      <section
        data-testid={testId}
        className="malex-card-enter mx-auto w-full min-w-0 max-w-[620px] rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-9"
      >
        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${badgeClasses}`}
        >
          {badgeTone === "ochre" ? (
            <Award className="h-3.5 w-3.5 shrink-0" aria-hidden />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
          )}
          <span>{badge}</span>
        </div>

        <h1 className="atelier-serif mt-3.5 text-3xl font-normal tracking-tight text-[var(--ink)] sm:text-[2.125rem]">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{subtitle}</p>

        <dl
          data-testid="completion-metrics-ledger"
          className="mt-6 grid grid-cols-3 divide-x divide-[var(--hairline)] border-y border-[var(--hairline)] py-4"
        >
          {metrics.map((metric) => (
            <div key={metric.label} className="px-2 text-center first:pl-0 last:pr-0 sm:px-4">
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                {metric.label}
              </dt>
              <dd
                className={`atelier-serif tabular mt-1 text-2xl font-normal ${
                  metric.accent ? "text-[var(--accent-text)]" : "text-[var(--ink)]"
                }`}
              >
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>

        {children}

        <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-[var(--hairline)] pt-5">
          {actions}
        </div>
      </section>
    </div>
  );
}
