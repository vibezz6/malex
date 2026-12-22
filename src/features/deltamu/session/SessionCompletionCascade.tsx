"use client";

import Link from "next/link";
import { ArrowRight, Award, CheckCircle2, Sparkles, Swords } from "lucide-react";
import { TierSingularity } from "../CommandVisuals";
import { getDependents } from "../graph";
import { computeOperativeProfile } from "../operative";
import {
  getTierSentinelProgress,
  SENTINEL_BOSS_SEGMENTS,
  SENTINEL_CREST_XP,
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
    <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
      <section className="mx-auto w-full min-w-0 max-w-[620px] rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-7 shadow-[var(--sheet-shadow)] sm:p-9">
        <div className="inline-flex items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--ok)_30%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_8%,var(--surface))] px-3 py-1 text-xs font-medium text-[var(--ok)]">
          <CheckCircle2 className="h-4 w-4" aria-hidden />
          <span>Slip Repair Complete</span>
        </div>
        <h1 className="atelier-serif mt-3 text-3xl font-normal tracking-tight text-[var(--ink)]">
          Slip repair complete
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {remaining === 0 ? "No recurring slips left." : `${remaining} still open.`}
        </p>
        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3.5 text-center">
            <div className="text-xs text-[var(--muted)]">XP Earned</div>
            <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--accent-text)]">
              +{sessionXp}
            </div>
          </div>
          <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3.5 text-center">
            <div className="text-xs text-[var(--muted)]">Accuracy</div>
            <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--ink)]">
              {acc}%
            </div>
          </div>
          <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3.5 text-center">
            <div className="text-xs text-[var(--muted)]">Problems</div>
            <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--ink)]">
              {sessionTotal}
            </div>
          </div>
        </div>
        <FireCreditNote nodeIds={fireSummary} details={fireDetailsSummary} />
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/today"
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <span>Back to Today</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <Link
            href="/map"
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
          >
            <span>Knowledge Map</span>
          </Link>
          {remaining > 0 ? (
            <Link
              href="/session/slips"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
            >
              <span>Repair slips</span>
            </Link>
          ) : null}
        </div>
      </section>
    </div>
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
    !isQuiz && !isInterleaved && !bridgeSlug && node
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
          label: `Challenge Tier ${sentinelReadyFork.sentinel.roman} Sentinel (+${SENTINEL_CREST_XP} XP)`,
        }
      : !isQuiz && nextSkill
        ? openSlipCount > 0
          ? {
              href: "/session/slips",
              label: `Clear ${openSlipCount} Open ${openSlipCount === 1 ? "Slip" : "Slips"} (+15 XP)`,
            }
          : allDueReviews.length >= 2
            ? {
                href: "/session/review",
                label: `3-Min FIRe Sweep (${Math.min(5, allDueReviews.length)} due)`,
              }
            : null
        : null;
  const hasCustomPrimaryCta = isInterleaved || nextDueReviews.length > 0 || nextSkill !== null;

  return (
    <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
      <section className="mx-auto w-full min-w-0 max-w-[620px] rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-7 shadow-[var(--sheet-shadow)] sm:p-9">
        <div className="inline-flex items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--ok)_30%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_8%,var(--surface))] px-3 py-1 text-xs font-medium text-[var(--ok)]">
          <CheckCircle2 className="h-4 w-4" aria-hidden />
          <span>
            {isBoss
              ? bossDefeated
                ? `Tier ${activeSentinel?.roman ?? quizTier} Sentinel Defeated`
                : `Tier ${activeSentinel?.roman ?? quizTier} Sentinel Held`
              : isQuiz
                ? "Mastery Quiz Complete"
                : isInterleaved
                  ? "Interleaved Review Complete"
                  : bridgeSlug
                    ? "Calculus 1 Bridge Complete"
                    : isTransfer
                      ? "Structural Transfer Complete"
                      : isReview
                        ? "Spaced Review Complete"
                        : "Concept Mastered"}
          </span>
        </div>

        <h1 className="atelier-serif mt-3 text-3xl font-normal tracking-tight text-[var(--ink)] sm:text-[2.125rem]">
          {isBoss
            ? bossDefeated
              ? activeSentinel?.shortTitle ?? "Tier Sentinel Cleared"
              : `${activeSentinel?.shortTitle ?? "Tier Sentinel"} · Regroup`
            : isQuiz
              ? "Mixed Check Done"
              : isInterleaved
                ? "Review queue updated"
                : activeBridge?.title ?? node?.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          {isBoss
            ? bossDefeated
              ? `You shattered ${sessionCorrect}/${SENTINEL_BOSS_SEGMENTS} shield segments unassisted across all 3 synthesis phases.${bossCrestAwardedXp > 0 ? ` +${bossCrestAwardedXp} XP Tier Crest sealed to your Codex.` : " Tier Crest already sealed on record."}`
              : `You shattered ${sessionCorrect}/${SENTINEL_BOSS_SEGMENTS} segments (need ${SENTINEL_PASS_THRESHOLD}/${SENTINEL_BOSS_SEGMENTS} to claim the Tier Crest). Repair the missed synthesis topics below and challenge again.`
            : isQuiz
              ? "Your FSRS retention intervals have been updated across the tested topics."
              : isInterleaved
                ? "Stability and due dates were updated for each topic in this sitting."
                : bridgeSlug
                  ? "You connected foundational structure directly into Calculus 1 — saved to your mastery record."
                  : isTransfer
                    ? "You solved inverted and structural variations of this concept — saved to your mastery record."
                    : isReview
                      ? stillMastered
                        ? "Memory stability extended — this concept won't interrupt you until it starts to fade."
                        : "Review finished — give this one another quick pass soon to lock it back into mastered memory."
                      : "You proved speed and accuracy on fresh problems."}
        </p>

        {depthClearedKind && depthSummary ? (
          <div
            data-testid="completion-depth-cleared"
            aria-label={depthClearedKind === "bridge" ? "Bridge Cleared" : "Transfer Cleared"}
            className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_7%,var(--surface))] px-4 py-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--ok)]" aria-hidden />
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ok)]">
                  {depthClearedKind === "bridge" ? "Bridge Cleared" : "Transfer Cleared"}
                </p>
                <p className="tabular mt-0.5 text-xs text-[var(--muted)]">
                  {depthClearedKind === "bridge"
                    ? `${depthSummary.completedBridges} / ${depthSummary.totalBridges} Calculus 1 Bridges cleared · Best ${depthCompletionRecord?.bestAccuracyPct ?? acc}% accuracy`
                    : `${depthSummary.completedTransferHubs} / ${depthSummary.totalTransferHubs} Structural Transfer Hubs cleared · Best ${depthCompletionRecord?.bestAccuracyPct ?? acc}% accuracy`}
                </p>
              </div>
            </div>
            <Link
              href="/character"
              className="shrink-0 font-mono text-[11px] font-medium text-[var(--accent-text)] underline-offset-4 hover:underline"
            >
              View Depth →
            </Link>
          </div>
        ) : null}

        {isBoss && operativeProfile ? (
          <div
            aria-label="Tier Sentinel Crest status"
            className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface-2)]/80 px-4 py-3.5"
          >
            <div className="flex min-w-0 items-center gap-3">
              <Award
                className={bossDefeated ? "h-5 w-5 shrink-0 text-[var(--ok)]" : "h-5 w-5 shrink-0 text-[var(--ochre)]"}
                aria-hidden
              />
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink)]">
                  {bossDefeated ? `Tier ${activeSentinel?.roman} Crest Sealed` : `Tier ${activeSentinel?.roman} Crest · ${sessionCorrect}/${SENTINEL_PASS_THRESHOLD} needed`}
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  Operative Rank · {operativeProfile.rankTitle}
                </p>
              </div>
            </div>
            <TierSingularity
              activeTier={quizTier && quizTier <= 9 ? quizTier : undefined}
              states={operativeProfile.tierProgress.map((t) => t.state)}
            />
          </div>
        ) : null}

        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-4 text-center">
            <div className="text-xs text-[var(--muted)]">XP Earned</div>
            <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--accent-text)]">
              +{sessionXp}
            </div>
          </div>
          <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-4 text-center">
            <div className="text-xs text-[var(--muted)]">Accuracy</div>
            <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--ink)]">
              {acc}%
            </div>
          </div>
          <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-4 text-center">
            <div className="text-xs text-[var(--muted)]">Problems</div>
            <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--ink)]">
              {sessionTotal}
            </div>
          </div>
        </div>

        <FireCreditNote nodeIds={fireSummary} details={fireDetailsSummary} />
        <QuizDiagnosticBreakdown topics={quizTopics} />

        {transferOption || bridgeOption ? (
          <div
            data-testid="completion-deepen-mastery"
            className="mt-5 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface-2)]/70 p-4"
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
              Deepen Mastery · Optional Challenge
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
              {transferOption ? (
                <Link
                  href={`/session/${transferOption.nodeId}?mode=review&transfer=1`}
                  data-testid="completion-transfer-link"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--accent-text)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
                >
                  <span>
                    {transferOptionCompleted ? "✓ " : ""}Structural Transfer Drill →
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
                    {bridgeOptionCompleted ? "✓ " : ""}Calculus 1 Bridge: {bridgeOption.title} →
                  </span>
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}

        {!isQuiz && !isReview && unlocked.length > 0 ? (
          <div className="mt-5">
            <p className="text-xs font-medium text-[var(--muted)]">
              Unlocked Next
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {unlocked.map((d) => (
                <Link
                  key={d.id}
                  href={`/session/${d.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)]"
                >
                  <Sparkles className="h-3 w-3 text-[var(--accent)]" aria-hidden />
                  <span>{d.shortTitle}</span>
                </Link>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center gap-3">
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

          {hasCustomPrimaryCta ? (
            <Link
              href="/today"
              className="inline-flex min-h-11 items-center px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
            >
              <span>Bank Progress &amp; Today</span>
            </Link>
          ) : null}

          {isBoss && !bossDefeated && quizTier ? (
            <Link
              href={`/session/quiz?tier=${quizTier}&boss=1`}
              onClick={onRetryBoss}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_40%,var(--hairline))] bg-[var(--accent-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-text)] transition-colors hover:border-[var(--accent)]"
            >
              <Swords className="h-4 w-4" aria-hidden />
              <span>Retry Sentinel</span>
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

          <Link
            href="/map"
            className="inline-flex min-h-11 items-center px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            <span>Knowledge Map</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
