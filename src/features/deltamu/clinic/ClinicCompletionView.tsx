"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { prefetchStudyTopic, scheduleIdlePrefetch } from "../adaptivePrefetch";
import { computeClinicSummary } from "../clinicRegistry";
import type { GeneratedClinicProblem } from "../clinicTypes";
import { getFrontierNodes } from "../graph";
import { AtelierCompletionSheet } from "../session/AtelierCompletionSheet";
import { FireCreditNote } from "../session/SessionChrome";
import { getDailyStats, getDueReviewNodes } from "../taskFeed";
import type { DeltaMuState, FireCreditDetail } from "../types";

export interface ClinicCompletionSummary {
  xpEarned: number;
  accuracyPct: number;
  spottedClean: boolean;
  repairedClean: boolean;
  fireCreditedNodeIds: string[];
  fireDetails: FireCreditDetail[];
}

export function ClinicCompletionView({
  state,
  problem,
  completion,
  onFreshVariation,
}: {
  state: DeltaMuState;
  problem: GeneratedClinicProblem;
  completion: ClinicCompletionSummary;
  onFreshVariation: () => void;
}) {
  const dailyStats = getDailyStats(state);
  const summaryAfter = computeClinicSummary(state);
  const nextRec =
    summaryAfter.recommendedClinic && summaryAfter.recommendedClinic.slug !== problem.slug
      ? summaryAfter.recommendedClinic
      : null;
  const dueReviews = getDueReviewNodes(state);
  const nextLesson = getFrontierNodes(state.mastery)[0] ?? null;

  const primaryNext = nextRec
    ? {
        href: nextRec.href,
        label: `Next: ${nextRec.flawTag}`,
        kicker: `Next Recommended Step · Unit ${nextRec.tier}`,
        detail: nextRec.title,
        prefetchNodeId: nextRec.nodeId,
      }
    : dueReviews.length >= 2
      ? {
          href: "/session/review",
          label: `Start Smart Review (${Math.min(5, dueReviews.length)} due)`,
          kicker: "Next Recommended Step · Smart Review",
          detail: "Keep your mastered skills fresh in one quick sitting",
          prefetchNodeId: dueReviews[0]?.node.id,
        }
      : dueReviews.length === 1
        ? {
            href: `/session/${dueReviews[0]!.node.id}?mode=review`,
            label: `Next Review: ${dueReviews[0]!.node.shortTitle}`,
            kicker: "Next Recommended Step · Smart Review",
            detail: `Unit ${dueReviews[0]!.node.tier} · ${dueReviews[0]!.node.title}`,
            prefetchNodeId: dueReviews[0]!.node.id,
          }
        : nextLesson
          ? {
              href: `/session/${nextLesson.id}`,
              label: `Next: ${nextLesson.shortTitle}`,
              kicker: `Next Recommended Step · Unit ${nextLesson.tier}`,
              detail: nextLesson.title,
              prefetchNodeId: nextLesson.id,
            }
          : {
              href: "/review",
              label: "Back to Review",
              kicker: "All Exercises Cleared",
              detail: undefined,
              prefetchNodeId: undefined,
            };

  useEffect(() => {
    if (!primaryNext.prefetchNodeId) return;
    return scheduleIdlePrefetch(
      () => prefetchStudyTopic(primaryNext.prefetchNodeId, { includeLab: true }),
      { dwellMs: 300 },
    );
  }, [primaryNext.prefetchNodeId]);

  const warmNext = () => {
    if (primaryNext.prefetchNodeId) {
      prefetchStudyTopic(primaryNext.prefetchNodeId, { includeLab: true });
    }
  };

  return (
    <AtelierCompletionSheet
      testId="clinic-complete"
      badge={`Mistake Fixed · Unit ${problem.tier}`}
      title={problem.title}
      subtitle={
        problem.tier >= 7 ? (
          <MathText text={problem.calcImpact} />
        ) : (
          "You spotted the wrong step and worked out the right answer."
        )
      }
      metrics={[
        { label: "XP Earned", value: `+${completion.xpEarned}`, accent: true },
        { label: "Clean Accuracy", value: `${completion.accuracyPct}%` },
        {
          label: "Cleared",
          value: `${summaryAfter.completedClinics} / ${summaryAfter.totalClinics}`,
        },
      ]}
      dailyProgress={{
        todayXp: Math.max(dailyStats.todayXp, completion.xpEarned),
        dailyGoalXp: dailyStats.dailyGoalXp,
        sessionXp: completion.xpEarned,
        streakDays: dailyStats.streakDays,
      }}
      actions={
        <>
          <Link
            href={primaryNext.href}
            data-testid="completion-next-step"
            data-prefetch-node={primaryNext.prefetchNodeId}
            onPointerEnter={warmNext}
            onFocus={warmNext}
            className="atelier-press inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)] sm:min-h-11 sm:w-auto"
          >
            <span className="truncate">{primaryNext.label}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
          </Link>
          <button
            type="button"
            onClick={onFreshVariation}
            className="atelier-press inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden />
            <span>Try Another Variation</span>
          </button>
          <Link
            href="/session/clinic"
            className="inline-flex min-h-11 items-center px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            All Exercises
          </Link>
          <Link
            href="/today"
            className="inline-flex min-h-11 items-center px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            Today
          </Link>
        </>
      }
    >
      <FireCreditNote
        nodeIds={completion.fireCreditedNodeIds}
        details={completion.fireDetails}
      />
      {primaryNext.detail ? (
        <div
          data-testid="completion-next-preview"
          className="mt-5 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_30%,var(--hairline))] bg-[var(--accent-soft)]/50 px-4 py-3"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
            {primaryNext.kicker}
          </p>
          <p className="mt-1 text-sm font-medium text-[var(--ink)]">{primaryNext.detail}</p>
        </div>
      ) : null}
    </AtelierCompletionSheet>
  );
}
