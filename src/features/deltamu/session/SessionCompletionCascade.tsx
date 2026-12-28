"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Award, CheckCircle2 } from "lucide-react";
import { prefetchStudyTopic, scheduleIdlePrefetch } from "../adaptivePrefetch";
import {
  CALCULUS_TRACK_TIERS,
  getDependents,
  getFrontierNodes,
  getNode,
  getNodeStatus,
  KNOWLEDGE_GRAPH,
} from "../graph";
import {
  getTierSentinelProgress,
  SENTINEL_BOSS_SEGMENTS,
  SENTINEL_PASS_THRESHOLD,
  type ResolvedTierSentinel,
  type TierSentinelProgress,
} from "../sentinels";
import { activeMistakeSlips } from "../storage";
import {
  aggregateQuizDiagnostics,
  getDailyStats,
  getDueReviewNodes,
  type QuizTopicDiagnostic,
} from "../taskFeed";
import {
  computeTransferBridgeSummary,
  getBridgeCompletion,
  getCalculusBridgeCatalogBySlug,
  getCalculusBridgesForNode,
  getTransferCatalogForNode,
  getTransferCompletion,
  isBridgeCompleted,
  isTransferCompleted,
} from "../transferRegistry";
import type {
  DeltaMuState,
  FireCreditDetail,
  FluencyBand,
  KnowledgeNode,
  MathTier,
} from "../types";
import { AtelierCompletionSheet } from "./AtelierCompletionSheet";
import { FireCreditNote, QuizDiagnosticBreakdown } from "./SessionChrome";

export interface CompletionNextStep {
  href: string;
  label: string;
  kicker: string;
  detail?: string;
  prefetchNodeId?: string;
  includeTransfer?: boolean;
  isRetryBoss?: boolean;
}

type UnitStripState = "complete" | "active" | "locked";

function stageLabelForClearedUnit(clearedUnit: number): string {
  if (clearedUnit >= 8) return "Calculus I";
  if (clearedUnit >= 7) return "Trigonometry & Precalculus";
  if (clearedUnit >= 5) return "Algebra II";
  if (clearedUnit >= 4) return "Linear Equations & Geometry";
  if (clearedUnit >= 1) return "Fractions & Ratios";
  return "Foundations";
}

function computeBossUnitSummary(state: DeltaMuState): {
  stageLabel: string;
  states: UnitStripState[];
} {
  const rows = CALCULUS_TRACK_TIERS.map((tier) => {
    const nodes = KNOWLEDGE_GRAPH.filter((node) => node.tier === tier);
    const mastered = nodes.filter((node) => state.mastery[node.id]?.status === "mastered").length;
    const complete = nodes.length > 0 && mastered === nodes.length;
    return { tier, mastered, complete };
  });

  const earliestIncomplete = rows.findIndex((row) => !row.complete);
  const states: UnitStripState[] = rows.map((row, index) => {
    if (row.complete) return "complete";
    return row.mastered > 0 || index === earliestIncomplete ? "active" : "locked";
  });
  const clearedUnit = rows.reduce((highest, row) => (row.complete ? Math.max(highest, row.tier) : highest), 0);

  return {
    stageLabel: stageLabelForClearedUnit(clearedUnit),
    states,
  };
}

function UnitProgressStrip({
  activeUnit,
  states,
}: {
  activeUnit?: number;
  states: readonly UnitStripState[];
}) {
  return (
    <svg
      viewBox="0 0 156 28"
      className="h-7 w-[148px] max-w-full"
      role="img"
      aria-label="Unit mastery progress"
    >
      {states.map((unitState, index) => {
        const unit = index + 1;
        const x = 4 + index * 17;
        const active = unit === activeUnit;
        const fill =
          unitState === "complete"
            ? "var(--ok)"
            : unitState === "active"
              ? "var(--accent)"
              : unit === 9
                ? "var(--accent-soft)"
                : "var(--hairline)";
        return (
          <rect
            key={unit}
            x={x}
            y={active ? 12 : 16}
            width={active ? 13 : 11}
            height={active ? 8 : 4}
            rx={2}
            fill={fill}
          />
        );
      })}
      {activeUnit ? (
        <text
          x={4 + (activeUnit - 1) * 17}
          y={9}
          fill="var(--accent)"
          fontSize="8"
          fontFamily="var(--font-mono), ui-monospace, monospace"
        >
          U{activeUnit}
        </text>
      ) : null}
    </svg>
  );
}

export function resolveSlipsNextStep(state: DeltaMuState): CompletionNextStep {
  const openSlips = activeMistakeSlips(state);
  if (openSlips.length > 0) {
    const firstSlipNode = getNode(openSlips[0]!.nodeId);
    return {
      href: "/session/slips",
      label:
        openSlips.length === 1
          ? "Practice Remaining Mistake"
          : `Practice Remaining Mistakes (${openSlips.length})`,
      kicker: "Next Recommended Step",
      detail: firstSlipNode
        ? `Unit ${firstSlipNode.tier} · ${firstSlipNode.title}`
        : "Finish clearing your recent mistakes",
      prefetchNodeId: firstSlipNode?.id,
    };
  }

  const dueReviews = getDueReviewNodes(state);
  if (dueReviews.length === 1) {
    const firstDue = dueReviews[0]!;
    return {
      href: `/session/${firstDue.node.id}?mode=review`,
      label: `Next Review: ${firstDue.node.shortTitle}`,
      kicker: "Next Recommended Step · Smart Review",
      detail: `Unit ${firstDue.node.tier} · Keep this skill sharp before it fades`,
      prefetchNodeId: firstDue.node.id,
      includeTransfer: true,
    };
  }
  if (dueReviews.length >= 2) {
    const firstDue = dueReviews[0]!;
    return {
      href: "/session/review",
      label: `Start Smart Review (${Math.min(5, dueReviews.length)} due)`,
      kicker: "Next Recommended Step · Smart Review",
      detail: "Mix your due skills in one focused sitting",
      prefetchNodeId: firstDue.node.id,
      includeTransfer: true,
    };
  }

  const nextLesson = getFrontierNodes(state.mastery)[0];
  if (nextLesson) {
    return {
      href: `/session/${nextLesson.id}`,
      label: `Next: ${nextLesson.shortTitle}`,
      kicker: `Next Recommended Step · Unit ${nextLesson.tier}`,
      detail: nextLesson.title,
      prefetchNodeId: nextLesson.id,
    };
  }

  return {
    href: "/today",
    label: "Back to Today",
    kicker: "All Caught Up",
  };
}

export function resolveSessionNextStep({
  state,
  node,
  isQuiz,
  isBoss,
  bossDefeated,
  isReview,
  isInterleaved,
  quizTier,
  quizTopics,
  unlocked,
  sentinelReadyFork,
}: {
  state: DeltaMuState;
  node: KnowledgeNode | undefined;
  isQuiz: boolean;
  isBoss: boolean;
  bossDefeated: boolean;
  isReview: boolean;
  isInterleaved: boolean;
  quizTier: MathTier | undefined;
  quizTopics: QuizTopicDiagnostic[];
  unlocked: KnowledgeNode[];
  sentinelReadyFork: TierSentinelProgress | null;
}): CompletionNextStep {
  const allDueReviews = getDueReviewNodes(state).filter((d) => d.node.id !== node?.id);
  const openSlips = activeMistakeSlips(state);
  const frontier = getFrontierNodes(state.mastery).filter((n) => n.id !== node?.id);

  if (isBoss && !bossDefeated && quizTier) {
    const firstMissed = quizTopics.find((topic) => topic.band === "needs-repair");
    return {
      href: `/session/quiz?tier=${quizTier}&boss=1`,
      label: `Retake Unit ${quizTier} Check`,
      kicker: "Next Recommended Step",
      detail: firstMissed
        ? `Brush up on ${firstMissed.title} below, or retake when ready`
        : "Review the missed topics below and retake when ready",
      prefetchNodeId: firstMissed?.nodeId,
      isRetryBoss: true,
    };
  }

  if (isBoss && bossDefeated) {
    const nextUnitLesson =
      (quizTier ? frontier.find((n) => n.tier > quizTier) : undefined) ?? frontier[0];
    if (nextUnitLesson) {
      return {
        href: `/session/${nextUnitLesson.id}`,
        label: `Next: ${nextUnitLesson.shortTitle}`,
        kicker: `Next Recommended Step · Unit ${nextUnitLesson.tier}`,
        detail: nextUnitLesson.title,
        prefetchNodeId: nextUnitLesson.id,
      };
    }
    return {
      href: "/today",
      label: "Back to Today",
      kicker: "Unit Check Passed",
    };
  }

  if (isQuiz) {
    const firstMissed = quizTopics.find((topic) => topic.band === "needs-repair");
    if (firstMissed) {
      const missedNode = getNode(firstMissed.nodeId);
      return {
        href: firstMissed.href,
        label: `Repair: ${missedNode?.shortTitle ?? firstMissed.title}`,
        kicker: "Next Recommended Step · Quick Repair",
        detail: `Unit ${firstMissed.tier} · Lock in the topic you missed`,
        prefetchNodeId: firstMissed.nodeId,
      };
    }
    if (allDueReviews.length >= 2) {
      return {
        href: "/session/review",
        label: `Start Smart Review (${Math.min(5, allDueReviews.length)} due)`,
        kicker: "Next Recommended Step · Smart Review",
        detail: "Keep your mastered topics fresh in one short pass",
        prefetchNodeId: allDueReviews[0]?.node.id,
        includeTransfer: true,
      };
    }
    if (allDueReviews.length === 1) {
      const due = allDueReviews[0]!;
      return {
        href: `/session/${due.node.id}?mode=review`,
        label: `Next Review: ${due.node.shortTitle}`,
        kicker: "Next Recommended Step · Smart Review",
        detail: `Unit ${due.node.tier} · ${due.node.title}`,
        prefetchNodeId: due.node.id,
        includeTransfer: true,
      };
    }
    if (frontier[0]) {
      return {
        href: `/session/${frontier[0].id}`,
        label: `Next: ${frontier[0].shortTitle}`,
        kicker: `Next Recommended Step · Unit ${frontier[0].tier}`,
        detail: frontier[0].title,
        prefetchNodeId: frontier[0].id,
      };
    }
    return {
      href: "/today",
      label: "Back to Today",
      kicker: "Quiz Complete",
    };
  }

  if (isInterleaved) {
    if (openSlips.length > 0) {
      const firstSlipNode = getNode(openSlips[0]!.nodeId);
      return {
        href: "/session/slips",
        label: `Practice ${openSlips.length} Recent ${openSlips.length === 1 ? "Mistake" : "Mistakes"}`,
        kicker: "Next Recommended Step",
        detail: firstSlipNode ? `Unit ${firstSlipNode.tier} · ${firstSlipNode.title}` : undefined,
        prefetchNodeId: firstSlipNode?.id,
      };
    }
    if (allDueReviews.length >= 2) {
      return {
        href: "/session/review",
        label: `Continue Smart Review (${Math.min(5, allDueReviews.length)} due)`,
        kicker: "Next Recommended Step · Smart Review",
        detail: "Clear the next batch of due reviews",
        prefetchNodeId: allDueReviews[0]?.node.id,
        includeTransfer: true,
      };
    }
    if (allDueReviews.length === 1) {
      const due = allDueReviews[0]!;
      return {
        href: `/session/${due.node.id}?mode=review`,
        label: `Next Review: ${due.node.shortTitle}`,
        kicker: "Next Recommended Step · Smart Review",
        detail: `Unit ${due.node.tier} · ${due.node.title}`,
        prefetchNodeId: due.node.id,
        includeTransfer: true,
      };
    }
    if (frontier[0]) {
      return {
        href: `/session/${frontier[0].id}`,
        label: `Next: ${frontier[0].shortTitle}`,
        kicker: `Next Recommended Step · Unit ${frontier[0].tier}`,
        detail: frontier[0].title,
        prefetchNodeId: frontier[0].id,
      };
    }
    return {
      href: "/review",
      label: "Back to Review",
      kicker: "Review Queue Clear",
    };
  }

  if (isReview) {
    if (allDueReviews.length > 0) {
      const due = allDueReviews[0]!;
      return {
        href: `/session/${due.node.id}?mode=review`,
        label: `Next Review: ${due.node.shortTitle}`,
        kicker: "Next Recommended Step · Smart Review",
        detail: `Unit ${due.node.tier} · ${due.node.title}`,
        prefetchNodeId: due.node.id,
        includeTransfer: true,
      };
    }
    if (frontier[0]) {
      return {
        href: `/session/${frontier[0].id}`,
        label: `Next: ${frontier[0].shortTitle}`,
        kicker: `Next Recommended Step · Unit ${frontier[0].tier}`,
        detail: frontier[0].title,
        prefetchNodeId: frontier[0].id,
      };
    }
    return {
      href: "/today",
      label: "Back to Today",
      kicker: "Review Complete",
    };
  }

  // Standard Lesson completion
  const readyUnlocked = unlocked.filter((dep) => {
    const status = getNodeStatus(dep.id, state.mastery);
    return status === "available" || status === "learning";
  });
  const nextTopic = readyUnlocked[0] ?? unlocked[0] ?? null;

  if (readyUnlocked[0]) {
    return {
      href: `/session/${readyUnlocked[0].id}`,
      label: `Next: ${readyUnlocked[0].shortTitle}`,
      kicker: `Next Recommended Step · Unit ${readyUnlocked[0].tier}`,
      detail: readyUnlocked[0].title,
      prefetchNodeId: readyUnlocked[0].id,
    };
  }

  if (sentinelReadyFork) {
    return {
      href: sentinelReadyFork.href,
      label: `Take Unit ${sentinelReadyFork.sentinel.tier} Mastery Check`,
      kicker: "Next Recommended Step · Unit Check Ready",
      detail: sentinelReadyFork.sentinel.shortTitle,
      prefetchNodeId: sentinelReadyFork.sentinel.activeBossNodeIds[0],
    };
  }

  if (nextTopic) {
    return {
      href: `/session/${nextTopic.id}`,
      label: `Next: ${nextTopic.shortTitle}`,
      kicker: `Next Recommended Step · Unit ${nextTopic.tier}`,
      detail: nextTopic.title,
      prefetchNodeId: nextTopic.id,
    };
  }

  if (frontier[0]) {
    return {
      href: `/session/${frontier[0].id}`,
      label: `Next: ${frontier[0].shortTitle}`,
      kicker: `Next Recommended Step · Unit ${frontier[0].tier}`,
      detail: frontier[0].title,
      prefetchNodeId: frontier[0].id,
    };
  }

  return {
    href: "/today",
    label: "Back to Today",
    kicker: "All Caught Up",
  };
}

function usePrefetchCompletionStep(step: CompletionNextStep) {
  useEffect(() => {
    if (!step.prefetchNodeId) return;
    return scheduleIdlePrefetch(
      () => {
        prefetchStudyTopic(step.prefetchNodeId, {
          includeLab: true,
          includeTransfer: step.includeTransfer === true,
        });
      },
      { dwellMs: 300 },
    );
  }, [step.includeTransfer, step.prefetchNodeId]);
}

export function SlipsCompletionView({
  state,
  sessionTotal,
  sessionCorrect,
  sessionXp,
  fireSummary,
  fireDetailsSummary,
}: {
  state: DeltaMuState;
  sessionTotal: number;
  sessionCorrect: number;
  sessionXp: number;
  fireSummary: string[];
  fireDetailsSummary: FireCreditDetail[];
}) {
  const acc = sessionTotal > 0 ? Math.round((sessionCorrect / sessionTotal) * 100) : 100;
  const remaining = activeMistakeSlips(state).length;
  const dailyStats = getDailyStats(state);
  const nextStep = resolveSlipsNextStep(state);

  usePrefetchCompletionStep(nextStep);

  const warmNextStep = () => {
    if (nextStep.prefetchNodeId) {
      prefetchStudyTopic(nextStep.prefetchNodeId, {
        includeLab: true,
        includeTransfer: nextStep.includeTransfer === true,
      });
    }
  };

  return (
    <AtelierCompletionSheet
      testId="slips-completion-sheet"
      badge="Mistake Practice Complete"
      title="Mistake practice complete"
      subtitle={
        remaining === 0
          ? "All caught up on recent mistakes — ready to keep your streak moving."
          : `${remaining} ${remaining === 1 ? "mistake" : "mistakes"} still open.`
      }
      metrics={[
        { label: "XP Earned", value: `+${sessionXp}`, accent: true },
        { label: "Accuracy", value: `${acc}%` },
        { label: "Problems", value: String(sessionTotal) },
      ]}
      dailyProgress={{
        todayXp: Math.max(dailyStats.todayXp, sessionXp),
        dailyGoalXp: dailyStats.dailyGoalXp,
        sessionXp,
        streakDays: dailyStats.streakDays,
      }}
      actions={
        <>
          <Link
            href={nextStep.href}
            data-testid="completion-next-step"
            data-prefetch-node={nextStep.prefetchNodeId}
            onPointerEnter={warmNextStep}
            onFocus={warmNextStep}
            className="atelier-press inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)] sm:min-h-11 sm:w-auto"
          >
            <span>{nextStep.label}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
          </Link>
          {nextStep.href !== "/today" ? (
            <Link
              href="/today"
              className="inline-flex min-h-11 items-center px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
            >
              <span>Back to Today</span>
            </Link>
          ) : null}
          <Link
            href="/map"
            className="inline-flex min-h-11 items-center px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            <span>Course Map</span>
          </Link>
        </>
      }
    >
      <FireCreditNote nodeIds={fireSummary} details={fireDetailsSummary} />
      {nextStep.detail ? (
        <div
          data-testid="completion-next-preview"
          className="mt-5 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_30%,var(--hairline))] bg-[var(--accent-soft)]/50 px-4 py-3"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
            {nextStep.kicker}
          </p>
          <p className="mt-1 text-sm font-medium text-[var(--ink)]">{nextStep.detail}</p>
        </div>
      ) : null}
    </AtelierCompletionSheet>
  );
}

export function SessionCompletionView({
  state,
  node,
  isQuiz,
  isBoss,
  isReview,
  isInterleaved,
  isTransfer = false,
  bridgeSlug,
  quizTier,
  activeSentinel,
  bossCrestAwardedXp,
  sessionTotal,
  sessionCorrect,
  sessionXp,
  fireSummary,
  fireDetailsSummary,
  quizOutcomes,
  onRetryBoss,
}: {
  state: DeltaMuState;
  node: KnowledgeNode | undefined;
  isQuiz: boolean;
  isBoss: boolean;
  isReview: boolean;
  isInterleaved: boolean;
  isTransfer?: boolean;
  bridgeSlug?: string;
  quizTier: MathTier | undefined;
  activeSentinel: ResolvedTierSentinel | null;
  bossCrestAwardedXp: number;
  sessionTotal: number;
  sessionCorrect: number;
  sessionXp: number;
  fireSummary: string[];
  fireDetailsSummary: FireCreditDetail[];
  quizOutcomes: Array<{ nodeId: string; correct: boolean; responseMs: number; fluency: FluencyBand }>;
  onRetryBoss: () => void;
}) {
  const acc = sessionTotal > 0 ? Math.round((sessionCorrect / sessionTotal) * 100) : 100;
  const rawUnlocked = node ? getDependents(node.id) : [];
  const unlocked = [...rawUnlocked].sort((a, b) => {
    const aStatus = getNodeStatus(a.id, state.mastery);
    const bStatus = getNodeStatus(b.id, state.mastery);
    const aReady = aStatus === "available" || aStatus === "learning" ? 0 : 1;
    const bReady = bStatus === "available" || bStatus === "learning" ? 0 : 1;
    if (aReady !== bReady) return aReady - bReady;
    return a.tier - b.tier;
  });

  const stillMastered = node ? state.mastery[node.id]?.status === "mastered" : true;
  const quizTopics = isQuiz ? aggregateQuizDiagnostics(quizOutcomes) : [];
  const allDueReviews = getDueReviewNodes(state).filter((d) => d.node.id !== node?.id);
  const openSlipCount = activeMistakeSlips(state).length;
  const lessonTierSentinel =
    !isQuiz && !isReview && node ? getTierSentinelProgress(node.tier, state) : null;
  const sentinelReadyFork =
    lessonTierSentinel && lessonTierSentinel.status === "ready" ? lessonTierSentinel : null;
  const bossDefeated = isBoss && sessionCorrect >= SENTINEL_PASS_THRESHOLD;
  const bossUnitSummary = isBoss ? computeBossUnitSummary(state) : null;
  const dailyStats = getDailyStats(state);

  const nextStep = resolveSessionNextStep({
    state,
    node,
    isQuiz,
    isBoss,
    bossDefeated,
    isReview,
    isInterleaved,
    quizTier,
    quizTopics,
    unlocked,
    sentinelReadyFork,
  });

  usePrefetchCompletionStep(nextStep);

  const warmNextStep = () => {
    if (nextStep.prefetchNodeId) {
      prefetchStudyTopic(nextStep.prefetchNodeId, {
        includeLab: true,
        includeTransfer: nextStep.includeTransfer === true,
      });
    }
  };

  const activeBridge = bridgeSlug ? getCalculusBridgeCatalogBySlug(bridgeSlug) : null;
  const depthClearedKind = bridgeSlug ? "bridge" : isTransfer ? "transfer" : null;
  const depthSummary = depthClearedKind ? computeTransferBridgeSummary(state) : null;
  const depthCompletionRecord =
    depthClearedKind === "bridge" && bridgeSlug
      ? getBridgeCompletion(state, bridgeSlug)
      : depthClearedKind === "transfer" && node
        ? getTransferCompletion(state, node.id)
        : null;

  // Deepen Mastery active loop: surface Extra Challenge & Calculus Preview when relevant
  const transferOption =
    !isQuiz && !isInterleaved && !isTransfer && !bridgeSlug && node
      ? getTransferCatalogForNode(node.id)
      : null;
  const transferOptionCompleted =
    transferOption !== null && isTransferCompleted(state, transferOption.nodeId);
  const bridgeOption =
    !isQuiz && !isInterleaved && !bridgeSlug && node && node.tier >= 7
      ? (() => {
          const bridges = getCalculusBridgesForNode(node.id);
          return bridges.find((b) => !isBridgeCompleted(state, b.slug)) ?? bridges[0] ?? null;
        })()
      : null;
  const bridgeOptionCompleted =
    bridgeOption !== null && isBridgeCompleted(state, bridgeOption.slug);

  const secondaryRun =
    !isQuiz && sentinelReadyFork && nextStep.href !== sentinelReadyFork.href
      ? {
          href: sentinelReadyFork.href,
          label: `Take Unit ${sentinelReadyFork.sentinel.tier} Mastery Check`,
        }
      : !isQuiz && nextStep.href !== "/session/slips" && openSlipCount > 0
        ? {
            href: "/session/slips",
            label: `Practice ${openSlipCount} Recent ${openSlipCount === 1 ? "Mistake" : "Mistakes"}`,
          }
        : !isQuiz && nextStep.href !== "/session/review" && allDueReviews.length >= 2
          ? {
              href: "/session/review",
              label: `Quick Review (${Math.min(5, allDueReviews.length)} due)`,
            }
          : null;

  const completionBadge = isBoss
    ? bossDefeated
      ? `Unit ${activeSentinel?.tier ?? quizTier} Mastery Check Passed`
      : `Unit ${activeSentinel?.tier ?? quizTier} Mastery Check · Review Needed`
    : isQuiz
      ? "Mixed Quiz Complete"
      : isInterleaved
        ? "Smart Review Complete"
        : bridgeSlug
          ? "Calculus Preview Complete"
          : isTransfer
            ? "Extra Challenge Complete"
            : isReview
              ? "Smart Review Complete"
              : "Topic Mastered";

  const completionTitle = isBoss
    ? bossDefeated
      ? activeSentinel?.shortTitle ?? "Unit Mastery Exam Passed"
      : `${activeSentinel?.shortTitle ?? "Unit Mastery Exam"} · Review`
    : isQuiz
      ? "Cumulative Quiz Complete"
      : isInterleaved
        ? "Review queue updated"
        : activeBridge?.title ?? node?.title;

  const completionSubtitle = isBoss
    ? bossDefeated
      ? `You solved ${sessionCorrect}/${SENTINEL_BOSS_SEGMENTS} synthesis problems unassisted across all 3 exam sections.${bossCrestAwardedXp > 0 ? ` +${bossCrestAwardedXp} XP Unit Mastery recorded.` : " Unit Mastery already recorded."}`
      : `You solved ${sessionCorrect}/${SENTINEL_BOSS_SEGMENTS} problems (need ${SENTINEL_PASS_THRESHOLD}/${SENTINEL_BOSS_SEGMENTS} to pass). Review the missed topics below and retake when ready.`
    : isQuiz
      ? "Your review schedule has been updated across the tested topics."
      : isInterleaved
        ? "Your review schedule was updated for each topic in this sitting."
        : bridgeSlug
          ? "You connected this topic directly into Calculus — saved to your progress."
          : isTransfer
            ? "You solved deeper variations of this topic — saved to your progress."
            : isReview
              ? stillMastered
                ? "Memory stability extended — this concept won’t interrupt you until it starts to fade."
                : "Review finished — give this one another quick pass soon to lock it back into mastered memory."
              : "You proved speed and accuracy on fresh problems.";

  return (
    <AtelierCompletionSheet
      testId="session-completion-sheet"
      badge={completionBadge}
      badgeTone={isBoss && !bossDefeated ? "ochre" : "ok"}
      title={completionTitle}
      subtitle={completionSubtitle}
      metrics={[
        { label: "XP Earned", value: `+${sessionXp}`, accent: true },
        { label: "Accuracy", value: `${acc}%` },
        { label: "Problems", value: String(sessionTotal) },
      ]}
      dailyProgress={{
        todayXp: Math.max(dailyStats.todayXp, sessionXp),
        dailyGoalXp: dailyStats.dailyGoalXp,
        sessionXp,
        streakDays: dailyStats.streakDays,
      }}
      actions={
        <>
          <Link
            href={nextStep.href}
            onClick={nextStep.isRetryBoss ? onRetryBoss : undefined}
            data-testid="completion-next-step"
            data-prefetch-node={nextStep.prefetchNodeId}
            onPointerEnter={warmNextStep}
            onFocus={warmNextStep}
            className="atelier-press inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)] sm:min-h-11 sm:w-auto"
          >
            {nextStep.isRetryBoss ? <Award className="h-4 w-4 shrink-0" aria-hidden /> : null}
            <span>{nextStep.label}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
          </Link>

          {secondaryRun ? (
            <Link
              href={secondaryRun.href}
              className="atelier-press inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] bg-[var(--accent-soft)] px-4 py-2.5 text-sm font-medium text-[var(--accent-text)] transition-colors hover:border-[var(--accent)]"
            >
              <span>{secondaryRun.label}</span>
            </Link>
          ) : null}

          {isQuiz && sessionCorrect < sessionTotal && nextStep.href !== "/review" ? (
            <Link
              href="/review"
              className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
            >
              <span>Review missed topics</span>
            </Link>
          ) : null}

          {isInterleaved && nextStep.href !== "/review" ? (
            <Link
              href="/review"
              className="inline-flex min-h-11 items-center px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
            >
              <span>Back to Review</span>
            </Link>
          ) : null}

          {nextStep.href !== "/today" ? (
            <Link
              href="/today"
              className="inline-flex min-h-11 items-center px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
            >
              <span>Back to Today</span>
            </Link>
          ) : null}

          <Link
            href="/map"
            className="inline-flex min-h-11 items-center px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            <span>Course Map</span>
          </Link>
        </>
      }
    >
      {depthClearedKind && depthSummary ? (
        <div
          data-testid="completion-depth-cleared"
          aria-label={depthClearedKind === "bridge" ? "Calculus Preview Cleared" : "Extra Challenge Cleared"}
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_7%,var(--surface))] px-4 py-3"
        >
          <div className="flex min-w-0 items-center gap-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--ok)]" aria-hidden />
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ok)]">
                {depthClearedKind === "bridge" ? "Calculus Preview Cleared" : "Extra Challenge Cleared"}
              </p>
              <p className="tabular mt-0.5 text-xs text-[var(--muted)]">
                {depthClearedKind === "bridge"
                  ? `${depthSummary.completedBridges} / ${depthSummary.totalBridges} Calculus Previews cleared · Best ${depthCompletionRecord?.bestAccuracyPct ?? acc}% accuracy`
                  : `${depthSummary.completedTransferHubs} / ${depthSummary.totalTransferHubs} Extra Challenges cleared · Best ${depthCompletionRecord?.bestAccuracyPct ?? acc}% accuracy`}
              </p>
            </div>
          </div>
          <Link
            href="/character"
            className="shrink-0 font-mono text-[11px] font-medium text-[var(--accent-text)] underline-offset-4 hover:underline"
          >
            View Progress →
          </Link>
        </div>
      ) : null}

      {isBoss && bossUnitSummary ? (
        <div
          aria-label="Unit mastery exam result"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface-2)]/80 px-4 py-3.5"
        >
          <div className="flex min-w-0 items-center gap-3">
            <Award
              className={bossDefeated ? "h-5 w-5 shrink-0 text-[var(--ok)]" : "h-5 w-5 shrink-0 text-[var(--ochre)]"}
              aria-hidden
            />
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink)]">
                {bossDefeated
                  ? `Unit ${activeSentinel?.tier ?? quizTier} Check Passed`
                  : `Unit ${activeSentinel?.tier ?? quizTier} Check · ${sessionCorrect}/${SENTINEL_PASS_THRESHOLD} needed`}
              </p>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Current stage · {bossUnitSummary.stageLabel}
              </p>
            </div>
          </div>
          <UnitProgressStrip
            activeUnit={quizTier && quizTier <= 9 ? quizTier : undefined}
            states={bossUnitSummary.states}
          />
        </div>
      ) : null}

      <FireCreditNote nodeIds={fireSummary} details={fireDetailsSummary} />
      <QuizDiagnosticBreakdown topics={quizTopics} />

      {transferOption || bridgeOption ? (
        <div
          data-testid="completion-deepen-mastery"
          className="mt-5 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface-2)]/70 p-4"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
            Keep Going · Optional Practice
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
            {transferOption ? (
              <Link
                href={`/session/${transferOption.nodeId}?mode=review&transfer=1`}
                data-testid="completion-transfer-link"
                onPointerEnter={() =>
                  prefetchStudyTopic(transferOption.nodeId, { includeLab: false, includeTransfer: true })
                }
                onFocus={() =>
                  prefetchStudyTopic(transferOption.nodeId, { includeLab: false, includeTransfer: true })
                }
                className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--accent-text)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] sm:min-h-10"
              >
                <span>
                  {transferOptionCompleted ? "✓ " : ""}Extra Challenge →
                </span>
              </Link>
            ) : null}
            {bridgeOption ? (
              <Link
                href={`/session/${bridgeOption.calcNodeId}?mode=review&bridge=${encodeURIComponent(bridgeOption.slug)}`}
                data-testid="completion-bridge-link"
                onPointerEnter={() =>
                  prefetchStudyTopic(bridgeOption.calcNodeId, { includeLab: false, includeTransfer: true })
                }
                onFocus={() =>
                  prefetchStudyTopic(bridgeOption.calcNodeId, { includeLab: false, includeTransfer: true })
                }
                className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ochre)_35%,var(--hairline))] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--ochre)] transition-colors hover:border-[var(--ochre)] sm:min-h-10"
              >
                <span>
                  {bridgeOptionCompleted ? "✓ " : ""}Calculus Preview: {bridgeOption.title} →
                </span>
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}

      {!isQuiz && !isReview && unlocked.length > 0 ? (
        <div
          data-testid="completion-unlocked-next"
          className="mt-5 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--shelf)] p-4"
        >
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
              Unlocked Next on Course Map
            </p>
            <span className="tabular font-mono text-[10px] text-[var(--muted)]">
              {unlocked.length} {unlocked.length === 1 ? "topic" : "topics"}
            </span>
          </div>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {unlocked.slice(0, 4).map((d) => {
              const depStatus = getNodeStatus(d.id, state.mastery);
              const statusNote =
                depStatus === "available"
                  ? "Ready now"
                  : depStatus === "learning"
                    ? "In progress"
                    : "Up next";
              return (
                <Link
                  key={d.id}
                  href={`/session/${d.id}`}
                  data-prefetch-node={d.id}
                  onPointerEnter={() => prefetchStudyTopic(d.id, { includeLab: true })}
                  onFocus={() => prefetchStudyTopic(d.id, { includeLab: true })}
                  className="atelier-press group flex min-h-11 items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2 text-xs transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/40"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-[var(--ink)] group-hover:text-[var(--accent-text)]">
                      {d.shortTitle}
                    </span>
                    <span className="block font-mono text-[10px] text-[var(--muted)]">
                      Unit {d.tier} · {statusNote}
                    </span>
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 text-[var(--muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent-text)]"
                    aria-hidden
                  />
                </Link>
              );
            })}
          </div>
        </div>
      ) : nextStep.detail && nextStep.href !== "/today" ? (
        <div
          data-testid="completion-next-preview"
          className="mt-5 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_30%,var(--hairline))] bg-[var(--accent-soft)]/50 px-4 py-3"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
            {nextStep.kicker}
          </p>
          <p className="mt-1 text-sm font-medium text-[var(--ink)]">{nextStep.detail}</p>
        </div>
      ) : null}
    </AtelierCompletionSheet>
  );
}
