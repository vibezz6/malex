"use client";

import Link from "next/link";
import { ArrowRight, Award, CheckCircle2 } from "lucide-react";
import { TierSingularity } from "../CommandVisuals";
import { getDependents } from "../graph";
import { computeOperativeProfile } from "../operative";
import {
  getTierSentinelProgress,
  SENTINEL_BOSS_SEGMENTS,
  SENTINEL_PASS_THRESHOLD,
  type ResolvedTierSentinel,
} from "../sentinels";
import { activeMistakeSlips } from "../storage";
import { aggregateQuizDiagnostics, getDueReviewNodes } from "../taskFeed";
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
import type { DeltaMuState, FireCreditDetail, FluencyBand, KnowledgeNode, MathTier } from "../types";
import { AtelierCompletionSheet } from "./AtelierCompletionSheet";
import { FireCreditNote, QuizDiagnosticBreakdown } from "./SessionChrome";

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

  return (
    <AtelierCompletionSheet
      badge="Mistake Practice Complete"
      title="Mistake practice complete"
      subtitle={remaining === 0 ? "All caught up on recent mistakes." : `${remaining} still open.`}
      metrics={[
        { label: "XP Earned", value: `+${sessionXp}`, accent: true },
        { label: "Accuracy", value: `${acc}%` },
        { label: "Problems", value: String(sessionTotal) },
      ]}
      actions={
        <>
          <Link
            href="/today"
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <span>Back to Today</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          {remaining > 0 ? (
            <Link
              href="/session/slips"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
            >
              <span>Practice remaining mistakes</span>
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
  const unlocked = node ? getDependents(node.id) : [];
  const nextSkill = !isQuiz && !isReview && unlocked.length > 0 ? unlocked[0] : null;
  const stillMastered = node ? state.mastery[node.id]?.status === "mastered" : true;
  const quizTopics = isQuiz ? aggregateQuizDiagnostics(quizOutcomes) : [];
  const allDueReviews = getDueReviewNodes(state).filter((d) => d.node.id !== node?.id);
  const nextDueReviews = isReview && !isInterleaved ? allDueReviews : [];
  const openSlipCount = activeMistakeSlips(state).length;
  const lessonTierSentinel =
    !isQuiz && !isReview && node ? getTierSentinelProgress(node.tier, state) : null;
  const sentinelReadyFork =
    lessonTierSentinel && lessonTierSentinel.status === "ready" ? lessonTierSentinel : null;
  const bossDefeated = isBoss && sessionCorrect >= SENTINEL_PASS_THRESHOLD;
  const operativeProfile = isBoss ? computeOperativeProfile(state) : null;

  const activeBridge = bridgeSlug ? getCalculusBridgeCatalogBySlug(bridgeSlug) : null;
  const depthClearedKind = bridgeSlug ? "bridge" : isTransfer ? "transfer" : null;
  const depthSummary = depthClearedKind ? computeTransferBridgeSummary(state) : null;
  const depthCompletionRecord =
    depthClearedKind === "bridge" && bridgeSlug
      ? getBridgeCompletion(state, bridgeSlug)
      : depthClearedKind === "transfer" && node
        ? getTransferCompletion(state, node.id)
        : null;

  // Deepen Mastery active loop: surface Structural Transfer & Calculus 1 Bridge when relevant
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
    !isQuiz && sentinelReadyFork
      ? {
          href: sentinelReadyFork.href,
          label: `Take Unit ${sentinelReadyFork.sentinel.tier} Mastery Check`,
        }
      : !isQuiz && nextSkill
        ? openSlipCount > 0
          ? {
              href: "/session/slips",
              label: `Practice ${openSlipCount} Recent ${openSlipCount === 1 ? "Mistake" : "Mistakes"}`,
            }
          : allDueReviews.length >= 2
            ? {
                href: "/session/review",
                label: `Quick Review (${Math.min(5, allDueReviews.length)} due)`,
              }
            : null
        : null;
  const hasCustomPrimaryCta = isInterleaved || nextDueReviews.length > 0 || nextSkill !== null;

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
                ? "Memory stability extended — this concept won't interrupt you until it starts to fade."
                : "Review finished — give this one another quick pass soon to lock it back into mastered memory."
              : "You proved speed and accuracy on fresh problems.";

  return (
    <AtelierCompletionSheet
      badge={completionBadge}
      badgeTone={isBoss && !bossDefeated ? "ochre" : "ok"}
      title={completionTitle}
      subtitle={completionSubtitle}
      metrics={[
        { label: "XP Earned", value: `+${sessionXp}`, accent: true },
        { label: "Accuracy", value: `${acc}%` },
        { label: "Problems", value: String(sessionTotal) },
      ]}
      actions={
        <>
          {isInterleaved ? (
            <Link
              href="/review"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>Back to Review</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          ) : nextDueReviews.length > 0 ? (
            <Link
              href={`/session/${nextDueReviews[0].node.id}?mode=review`}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>Next Review: {nextDueReviews[0].node.shortTitle}</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          ) : nextSkill ? (
            <Link
              href={`/session/${nextSkill.id}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>Next: {nextSkill.shortTitle}</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          ) : (
            <Link
              href="/today"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>Back to Today</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          )}

          {secondaryRun ? (
            <Link
              href={secondaryRun.href}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] bg-[var(--accent-soft)] px-4 py-2.5 text-sm font-medium text-[var(--accent-text)] transition-colors hover:border-[var(--accent)]"
            >
              <span>{secondaryRun.label}</span>
            </Link>
          ) : null}

          {isBoss && !bossDefeated && quizTier ? (
            <Link
              href={`/session/quiz?tier=${quizTier}&boss=1`}
              onClick={onRetryBoss}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_40%,var(--hairline))] bg-[var(--accent-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-text)] transition-colors hover:border-[var(--accent)]"
            >
              <Award className="h-4 w-4" aria-hidden />
              <span>Retake Exam</span>
            </Link>
          ) : null}

          {isQuiz && sessionCorrect < sessionTotal ? (
            <Link
              href="/review"
              className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
            >
              <span>Review missed topics</span>
            </Link>
          ) : null}

          {hasCustomPrimaryCta ? (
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

        {isBoss && operativeProfile ? (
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
                  {bossDefeated ? `Unit ${activeSentinel?.tier} Check Passed` : `Unit ${activeSentinel?.tier} Check · ${sessionCorrect}/${SENTINEL_PASS_THRESHOLD} needed`}
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  Current stage · {operativeProfile.rankTitle}
                </p>
              </div>
            </div>
            <TierSingularity
              activeTier={quizTier && quizTier <= 9 ? quizTier : undefined}
              states={operativeProfile.tierProgress.map((t) => t.state)}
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
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--accent-text)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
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
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ochre)_35%,var(--hairline))] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--ochre)] transition-colors hover:border-[var(--ochre)]"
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
            className="mt-6 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--shelf)] p-4"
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
              {unlocked.slice(0, 4).map((d) => (
                <Link
                  key={d.id}
                  href={`/session/${d.id}`}
                  className="atelier-press group flex min-h-11 items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2 text-xs transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/40"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-[var(--ink)] group-hover:text-[var(--accent-text)]">
                      {d.shortTitle}
                    </span>
                    <span className="block font-mono text-[10px] text-[var(--muted)]">
                      Unit {d.tier}
                    </span>
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 text-[var(--muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent-text)]"
                    aria-hidden
                  />
                </Link>
              ))}
            </div>
          </div>
        ) : null}

    </AtelierCompletionSheet>
  );
}
