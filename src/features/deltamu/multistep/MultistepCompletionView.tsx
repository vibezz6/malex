"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";
import { prefetchStudyTopic, scheduleIdlePrefetch } from "../adaptivePrefetch";
import { getFrontierNodes, getNode } from "../graph";
import { pickScheduledMultistepTask } from "../multistepRegistry";
import type { GeneratedMultistepTask } from "../multistepTypes";
import { AtelierCompletionSheet } from "../session/AtelierCompletionSheet";
import { FireCreditNote } from "../session/SessionChrome";
import { getDailyStats, getDueReviewNodes } from "../taskFeed";
import type { DeltaMuState, FireCreditDetail } from "../types";

export interface MultistepCompletionSummary {
  xpEarned: number;
  cleanParts: number;
  accuracyPct: number;
  assisted: boolean;
  fireCreditedNodeIds: string[];
  fireDetails: FireCreditDetail[];
}

export function MultistepCompletionView({
  state,
  task,
  completion,
  onFreshVariation,
}: {
  state: DeltaMuState;
  task: GeneratedMultistepTask;
  completion: MultistepCompletionSummary;
  onFreshVariation: () => void;
}) {
  const dailyStats = getDailyStats(state);
  const nextScheduled = pickScheduledMultistepTask(state);
  const nextMultistep =
    nextScheduled && nextScheduled.task.slug !== task.slug ? nextScheduled : null;
  const dueReviews = getDueReviewNodes(state);
  const nextLesson = getFrontierNodes(state.mastery)[0] ?? null;

  const primaryNext = nextMultistep
    ? {
        href: nextMultistep.href,
        label: `Next Multi-Step: ${nextMultistep.task.title}`,
        kicker: `Next Recommended Step · Unit ${nextMultistep.task.tier}`,
        detail: nextMultistep.task.subtitle,
        prefetchNodeId: nextMultistep.task.primaryNodeId,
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
              href: "/today",
              label: "Back to Today",
              kicker: "All Caught Up",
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
      testId="multistep-complete"
      badge={`Multi-Step Complete · Unit ${task.tier}`}
      title={task.title}
      subtitle={
        completion.assisted
          ? "You worked through all three parts. Try a fresh variation on your own anytime to lock it in."
          : "You solved all three parts cleanly — every connected skill has been refreshed."
      }
      metrics={[
        { label: "XP Earned", value: `+${completion.xpEarned}`, accent: true },
        { label: "Parts Cleared", value: "3 / 3" },
        { label: "Clean Accuracy", value: `${completion.accuracyPct}%` },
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
          {primaryNext.href !== "/today" ? (
            <Link
              href="/today"
              className="inline-flex min-h-11 items-center px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
            >
              <span>Back to Today</span>
            </Link>
          ) : null}
          <Link
            href="/map?view=tree&filter=has-multistep"
            data-testid="multistep-browse-map-link"
            className="inline-flex min-h-11 items-center px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            More Multi-Step Problems
          </Link>
        </>
      }
    >
      <div className="mt-5 flex flex-wrap gap-1.5">
        {task.synthesizedNodeIds.map((nodeId) => (
          <span
            key={nodeId}
            className="inline-flex items-center rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-1 text-xs font-medium text-[var(--ink)]"
          >
            {getNode(nodeId)?.shortTitle ?? nodeId}
          </span>
        ))}
      </div>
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
