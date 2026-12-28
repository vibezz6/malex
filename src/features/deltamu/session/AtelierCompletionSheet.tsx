"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Award, CheckCircle2 } from "lucide-react";

export interface CompletionMetric {
  label: string;
  value: string;
  accent?: boolean;
}

export interface CompletionDailyProgress {
  todayXp: number;
  dailyGoalXp: number;
  sessionXp: number;
  streakDays?: number;
}

function CompletionDailyPaceBar({ progress }: { progress: CompletionDailyProgress }) {
  const goal = Math.max(1, progress.dailyGoalXp);
  const todayXp = Math.max(0, progress.todayXp);
  const sessionXp = Math.max(0, progress.sessionXp);
  const afterPct = Math.min(100, Math.round((todayXp / goal) * 100));
  const beforeXp = Math.max(0, todayXp - sessionXp);
  const beforePct = Math.min(100, Math.round((beforeXp / goal) * 100));
  const goalMet = todayXp >= goal;
  const remainingXp = Math.max(0, goal - todayXp);
  const streakDays = progress.streakDays ?? 0;

  const [displayPct, setDisplayPct] = useState(beforePct);

  useEffect(() => {
    if (beforePct === afterPct) {
      setDisplayPct(afterPct);
      return;
    }
    const raf = window.requestAnimationFrame(() => {
      setDisplayPct(afterPct);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [afterPct, beforePct]);

  return (
    <div
      data-testid="completion-daily-progress"
      className="mt-4 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/70 px-4 py-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink)]">
          <span>Daily pace</span>
          {goalMet ? (
            <span
              data-testid="completion-daily-goal-met"
              className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--ok)_12%,var(--surface))] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ok)]"
            >
              <CheckCircle2 className="h-3 w-3" aria-hidden />
              <span>Met</span>
            </span>
          ) : null}
        </span>
        <span className="tabular font-mono text-xs text-[var(--muted)]">
          <span className={goalMet ? "font-semibold text-[var(--ok)]" : "font-semibold text-[var(--ink)]"}>
            {todayXp}
          </span>
          <span className="mx-0.5"> / </span>
          <span>{goal} XP</span>
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="Daily XP progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={afterPct}
        className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--sunken)]"
      >
        <div
          className={
            goalMet
              ? "malex-progress-glide malex-rail-pulse h-full rounded-full bg-[var(--ok)]"
              : "malex-progress-glide h-full rounded-full bg-[var(--progress-fill)]"
          }
          style={{ width: `${displayPct}%` }}
        />
      </div>

      <p className="mt-2 text-xs text-[var(--muted)]">
        {goalMet
          ? `Daily goal reached${streakDays > 1 ? ` · ${streakDays}-day rhythm` : ""} — keep going while you’re warm.`
          : `${remainingXp} XP to today’s goal — one quick step keeps your momentum rolling.`}
      </p>
    </div>
  );
}

/**
 * Calm, museum-grade mastery arrival sheet used across Lesson/Review/Exam,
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
  dailyProgress,
  children,
  actions,
}: {
  testId?: string;
  badge: string;
  badgeTone?: "ok" | "ochre";
  title: ReactNode;
  subtitle: ReactNode;
  metrics: readonly CompletionMetric[];
  dailyProgress?: CompletionDailyProgress;
  children?: ReactNode;
  actions: ReactNode;
}) {
  const badgeClasses =
    badgeTone === "ochre"
      ? "border-[color-mix(in_srgb,var(--ochre)_35%,var(--hairline))] bg-[color-mix(in_srgb,var(--ochre)_8%,var(--surface))] text-[var(--ochre)]"
      : "border-[color-mix(in_srgb,var(--ok)_30%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_8%,var(--surface))] text-[var(--ok)]";

  const topRuleClass =
    badgeTone === "ochre"
      ? "border-t-[color-mix(in_srgb,var(--ochre)_65%,var(--hairline))]"
      : "border-t-[color-mix(in_srgb,var(--ok)_65%,var(--hairline))]";

  return (
    <div className="atelier-canvas min-h-dvh px-4 py-6 sm:py-14">
      <section
        data-testid={testId}
        className={`atelier-hero-sheet malex-card-enter mx-auto w-full min-w-0 max-w-[640px] overflow-hidden border-t-2 ${topRuleClass} p-5 sm:p-10`}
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

        <h1 className="atelier-serif mt-4 text-3xl font-normal leading-tight tracking-tight text-[var(--ink)] sm:text-[2.35rem]">
          {title}
        </h1>
        <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[var(--muted)] sm:text-[15px]">
          {subtitle}
        </p>

        <dl
          data-testid="completion-metrics-ledger"
          className="mt-6 grid grid-cols-3 divide-x divide-[var(--hairline)] rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--shelf)] py-3.5 sm:mt-7 sm:py-4"
        >
          {metrics.map((metric) => (
            <div key={metric.label} className="px-2 text-center sm:px-4">
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                {metric.label}
              </dt>
              <dd
                className={`atelier-serif tabular mt-1 text-2xl font-normal sm:text-[1.75rem] ${
                  metric.accent ? "text-[var(--accent-text)]" : "text-[var(--ink)]"
                }`}
              >
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>

        {dailyProgress ? <CompletionDailyPaceBar progress={dailyProgress} /> : null}

        {children}

        <div className="mt-7 flex flex-wrap items-center gap-2.5 border-t border-[var(--hairline)] pt-5 sm:mt-8 sm:gap-3 sm:pt-6">
          {actions}
        </div>
      </section>
    </div>
  );
}
