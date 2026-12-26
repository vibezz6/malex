"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { prefetchStudyTopic, scheduleIdlePrefetch } from "./adaptivePrefetch";
import { computeClinicSummary } from "./clinicRegistry";
import { FormulaClauses } from "./FormulaClauses";
import { getFrontierNodes, getNode } from "./graph";
import { computeMultistepSummary, pickScheduledMultistepTask } from "./multistepRegistry";
import { getNextReadySentinel, SENTINEL_BOSS_SEGMENTS } from "./sentinels";
import { activeMistakeSlips } from "./storage";
import {
  buildCompressedReviewPlan,
  computeCourseProgressAndEta,
  getCumulativeQuizStatus,
  getDailyStats,
  getDueReviewNodes,
  summarizeDailyQueue,
} from "./taskFeed";
import { useDeltaMuState } from "./useDeltaMuState";

const DAILY_XP_GOALS = [15, 30, 50, 75, 100] as const;

const ROMAN_TO_ARABIC: Record<string, string> = {
  I: "1",
  II: "2",
  III: "3",
  IV: "4",
  V: "5",
  VI: "6",
  VII: "7",
  VIII: "8",
  IX: "9",
  X: "10",
};

function toPlainUnitTitle(raw: string): string {
  return raw.replace(/\bUnit (X|IX|VIII|VII|VI|V|IV|III|II|I)\b/g, (_, r: string) => {
    return `Unit ${ROMAN_TO_ARABIC[r] ?? r}`;
  });
}

interface StudyDeckCard {
  id: string;
  category: string;
  tone: "accent" | "ochre" | "ok" | "muted";
  title: string;
  subtitle: string;
  meta: string;
  href: string;
  ctaLabel: string;
  formula?: string;
  progressPct?: number;
  featured?: boolean;
  testId?: string;
  prefetchNodeId?: string;
}

function nextDailyGoal(current: number): number {
  const index = DAILY_XP_GOALS.indexOf(current as (typeof DAILY_XP_GOALS)[number]);
  if (index === -1) return DAILY_XP_GOALS[0];
  return DAILY_XP_GOALS[(index + 1) % DAILY_XP_GOALS.length]!;
}

export function TodayFeedClient() {
  const { state, ready, syncMode, retrySync, commitState } = useDeltaMuState();
  const now = ready ? Date.now() : 0;

  const frontier = ready ? getFrontierNodes(state.mastery) : [];
  const dueNodes = ready ? getDueReviewNodes(state, now) : [];
  const compressedReview = ready ? buildCompressedReviewPlan(state, now) : null;
  const openSlips = ready ? activeMistakeSlips(state) : [];
  const firstSlipNode = openSlips[0] ? getNode(openSlips[0].nodeId) : undefined;
  const readySentinel = ready ? getNextReadySentinel(state) : null;

  const idlePrimaryNodeId =
    firstSlipNode?.id ??
    frontier[0]?.id ??
    compressedReview?.nodeIds[0] ??
    dueNodes[0]?.node.id ??
    readySentinel?.sentinel.activeBossNodeIds[0];
  const idleSecondaryNodeId =
    (idlePrimaryNodeId !== frontier[0]?.id ? frontier[0]?.id : undefined) ??
    (idlePrimaryNodeId !== dueNodes[0]?.node.id ? (compressedReview?.nodeIds[0] ?? dueNodes[0]?.node.id) : undefined) ??
    frontier.find((n) => n.id !== idlePrimaryNodeId)?.id;

  // Warm-prefetch top queued study topics during browser idle time so entering a session is instant.
  useEffect(() => {
    if (!ready || !idlePrimaryNodeId) return;
    return scheduleIdlePrefetch(
      () => {
        prefetchStudyTopic(idlePrimaryNodeId, { includeLab: true, includeTransfer: true });
        if (idleSecondaryNodeId && idleSecondaryNodeId !== idlePrimaryNodeId) {
          prefetchStudyTopic(idleSecondaryNodeId, { includeLab: false });
        }
      },
      { dwellMs: 800 },
    );
  }, [idlePrimaryNodeId, idleSecondaryNodeId, ready]);

  if (!ready) {
    return <div className="mx-auto min-h-[70vh] max-w-3xl" aria-busy="true" />;
  }

  const stats = getDailyStats(state, now);
  const summary = summarizeDailyQueue(state, now);
  const eta = computeCourseProgressAndEta(state, now);
  const unitHeading = toPlainUnitTitle(eta.currentUnitTitle);
  const hideFarFutureEta = eta.estimatedDaysRemaining > 210 && eta.masteredTopics < 5;
  const showCompletionEta = (eta.masteredTopics > 0 || !eta.usingGoalPace) && !hideFarFutureEta;

  const quizStatus = getCumulativeQuizStatus(state);
  const scheduledMultistep = pickScheduledMultistepTask(state, now);
  const clinicSummary = computeClinicSummary(state);
  const multistepSummary = computeMultistepSummary(state);

  const deck: StudyDeckCard[] = [];
  const usedNodeIds = new Set<string>();

  // 1. Open Mistake Repair (first when recurring slips exist)
  if (openSlips.length > 0) {
    const leadSlip = openSlips[0]!;
    const diagnosedSlip = leadSlip.diagnosis?.trim();
    const countLabel =
      openSlips.length === 1 ? "1 recent mistake" : `${openSlips.length} recent mistakes`;
    const slipMeta =
      openSlips.length > 1
        ? `${openSlips.length} slips · ~${Math.max(3, openSlips.length * 3)} min`
        : `~${Math.max(3, openSlips.length * 3)} min`;
    deck.push({
      id: "deck-repair",
      category: firstSlipNode ? `Practice Mistakes · Unit ${firstSlipNode.tier}` : "Practice Mistakes",
      tone: "ochre",
      title: firstSlipNode ? `Fix mistakes in ${firstSlipNode.title}` : "Practice Mistakes",
      subtitle: diagnosedSlip
        ? diagnosedSlip
        : `Work through ${countLabel} on your own to lock in the method.`,
      meta: slipMeta,
      href: "/session/slips",
      ctaLabel: "Practice Mistakes →",
      formula: firstSlipNode?.formula,
      featured: true,
      testId: "today-task-repair",
      prefetchNodeId: firstSlipNode?.id,
    });
  }

  // 2. Next Ready Lesson
  const primaryLesson = frontier[0];
  if (primaryLesson) {
    usedNodeIds.add(primaryLesson.id);
    const rec = state.mastery[primaryLesson.id];
    const progress = rec?.status === "learning" ? rec.masteryScore : 0;
    deck.push({
      id: `deck-lesson-${primaryLesson.id}`,
      category:
        progress > 0
          ? `Unit ${primaryLesson.tier} · ${progress}% done`
          : `Unit ${primaryLesson.tier} · Next Lesson`,
      tone: "accent",
      title: primaryLesson.title,
      subtitle: primaryLesson.idea,
      meta: "~6 min",
      href: `/session/${primaryLesson.id}`,
      ctaLabel: progress > 0 ? "Continue Lesson →" : "Start Lesson →",
      formula: primaryLesson.formula,
      progressPct: progress > 0 ? progress : undefined,
      featured: deck.length === 0,
      testId: "today-task-lesson",
      prefetchNodeId: primaryLesson.id,
    });
  }

  // 3. Smart Review (when due topics exist)
  const hasDueReview = Boolean(compressedReview && dueNodes.length > 0);
  if (hasDueReview && compressedReview) {
    const isCompressed = compressedReview.compressedCount > 0;
    const singleDue = dueNodes.length === 1 ? dueNodes[0] : null;
    const count = compressedReview.nodeIds.length;
    deck.push({
      id: "deck-review",
      category: "Smart Review",
      tone: "ochre",
      title: singleDue ? `Review: ${singleDue.node.title}` : "Smart Review",
      subtitle: isCompressed
        ? `${count} quick ${count === 1 ? "problem refreshes" : "problems refresh"} all ${compressedReview.totalSkillsRefreshed} due skills.`
        : singleDue
          ? "A quick refresher keeps this skill sharp before it fades."
          : `${dueNodes.length} due skills mixed together, starting with what fades soonest.`,
      meta: `~${compressedReview.estMinutes} min`,
      href: singleDue ? `/session/${singleDue.node.id}?mode=review` : "/session/review",
      ctaLabel: "Start Review →",
      formula: singleDue?.node.formula,
      featured: deck.length === 0,
      testId: "today-task-review",
      prefetchNodeId: singleDue?.node.id ?? compressedReview.nodeIds[0],
    });
  }

  // 4. Unit Check (when ready) OR Scheduled Mixed Quiz
  if (readySentinel) {
    deck.push({
      id: `deck-unit-exam-${readySentinel.tier}`,
      category: `Unit ${readySentinel.tier} Mastery Check`,
      tone: "ochre",
      title: readySentinel.sentinel.shortTitle,
      subtitle: `${SENTINEL_BOSS_SEGMENTS} closed-book problems covering everything in Unit ${readySentinel.tier}.`,
      meta: "~8 min",
      href: readySentinel.href,
      ctaLabel: "Start Check →",
      featured: deck.length === 0,
      testId: "today-task-quiz",
      prefetchNodeId: readySentinel.sentinel.activeBossNodeIds[0],
    });
  } else if (quizStatus.eligible && quizStatus.due) {
    deck.push({
      id: "deck-cumulative-quiz",
      category: "Mixed Quiz",
      tone: "accent",
      title: "Cumulative Quiz (5 Problems)",
      subtitle: `A quick recall check across your ${stats.masteredCount} mastered topics.`,
      meta: "~6 min",
      href: "/session/quiz",
      ctaLabel: "Start Quiz →",
      featured: deck.length === 0 || (openSlips.length === 0 && dueNodes.length === 0),
      testId: "today-task-quiz",
    });
  }

  // 5. Unlocked Multi-Step Problem (when scheduled)
  if (scheduledMultistep) {
    deck.push({
      id: `deck-multistep-${scheduledMultistep.task.slug}`,
      category: `Unit ${scheduledMultistep.task.tier} · Multi-Step`,
      tone: "accent",
      title: scheduledMultistep.task.title,
      subtitle: `${scheduledMultistep.task.subtitle} Connects ${scheduledMultistep.prereqLabels.join(", ")}.`,
      meta: `Parts a→b→c · ~${scheduledMultistep.task.estMinutes} min`,
      href: scheduledMultistep.href,
      ctaLabel: "Start Multi-Step →",
      featured: deck.length === 0,
      testId: "today-task-multistep",
    });
  }

  // 6. Optional Cumulative Quiz (when eligible but not yet due)
  if (!readySentinel && quizStatus.eligible && !quizStatus.due && deck.length < 3) {
    deck.push({
      id: "deck-cumulative-quiz",
      category: "Mixed Quiz",
      tone: "muted",
      title: "Cumulative Quiz (5 Problems)",
      subtitle: `A mixed recall check across your ${stats.masteredCount} mastered topics.`,
      meta: "~6 min",
      href: "/session/quiz",
      ctaLabel: "Start Quiz →",
      featured: deck.length === 0,
      testId: "today-task-quiz",
    });
  }

  // 7. Placement Check (calm secondary option for new learners)
  if (!state.diagnosticCompletedAt && stats.masteredCount < 3 && deck.length < 3) {
    deck.push({
      id: "deck-placement",
      category: "Optional · ~3 min",
      tone: "muted",
      title: "Already know the basics?",
      subtitle: "Take a quick placement check to jump straight to your starting unit.",
      meta: "Adaptive",
      href: "/diagnostic",
      ctaLabel: "Take Placement →",
      testId: "today-task-placement",
    });
  }

  // 8. Second Ready Lesson (only when learner has started and room remains)
  const secondLesson = frontier.find((node) => !usedNodeIds.has(node.id));
  if (secondLesson && stats.masteredCount > 0 && deck.length < 3) {
    const rec = state.mastery[secondLesson.id];
    const progress = rec?.status === "learning" ? rec.masteryScore : 0;
    deck.push({
      id: `deck-lesson-${secondLesson.id}`,
      category: `Unit ${secondLesson.tier} · Up Next`,
      tone: "muted",
      title: secondLesson.title,
      subtitle: secondLesson.idea,
      meta: "~6 min",
      href: `/session/${secondLesson.id}`,
      ctaLabel: progress > 0 ? "Continue Lesson →" : "Start Lesson →",
      prefetchNodeId: secondLesson.id,
    });
  }

  const primaryIdx = deck.findIndex((c) => c.featured);
  const featuredIndex = primaryIdx === -1 ? 0 : primaryIdx;
  const heroCard = deck[featuredIndex] ?? null;
  const secondaryCards = deck.filter((_, i) => i !== featuredIndex).slice(0, 3);

  // Progressive disclosure: only show unlocked extra practice once learner has mastered >= 1 topic
  const extraPracticeLinks =
    stats.masteredCount > 0
      ? [
          { href: "/labs", label: "Visuals" },
          ...(multistepSummary.unlockedMultisteps > 0
            ? [{ href: "/map?view=tree&filter=has-multistep", label: "Multi-Step" }]
            : []),
          ...(clinicSummary.unlockedClinics > 0
            ? [{ href: "/session/clinic", label: "Spot the Mistake" }]
            : []),
        ]
      : [];

  const dailyGoalMet = summary.todayXp >= summary.dailyGoalXp;
  const xpRemainingToGoal = Math.max(0, summary.dailyGoalXp - summary.todayXp);

  return (
    <div className="mx-auto w-full max-w-3xl min-w-0 space-y-4 pb-20 sm:space-y-7 sm:pb-12">
      {/* Unboxed Editorial Masthead directly on stationery canvas */}
      <section
        aria-label="Course progress and pace"
        data-testid="today-header"
        className="min-w-0 border-b border-[var(--hairline)] pb-3.5 sm:pb-5"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <h1 className="atelier-serif text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-[2.25rem]">
              Today
            </h1>
            <p className="mt-0.5 text-xs text-[var(--muted)] sm:mt-1 sm:text-sm">
              <span className="font-medium text-[var(--ink)]">{unitHeading}</span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span className="tabular">
                {eta.masteredTopics} of {eta.totalTopics} topics
              </span>
              {eta.masteredTopics > 0 ? (
                <span className="tabular text-[var(--muted)]"> ({eta.pct}%)</span>
              ) : null}
              <span className="hidden text-[var(--muted)] sm:inline"> · Calculus Track</span>
            </p>
          </div>

          {showCompletionEta ? (
            <div
              data-testid="today-calculus-eta"
              className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs sm:block sm:rounded-[var(--radius-lg)] sm:border sm:border-[var(--hairline)] sm:bg-[var(--shelf)] sm:px-3.5 sm:py-2 sm:text-right"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                Est. completion
              </p>
              <p className="atelier-serif whitespace-nowrap text-sm font-medium tracking-tight text-[var(--ink)] sm:mt-0.5 sm:text-lg sm:font-normal">
                {eta.estimatedCompletionLabel}
              </p>
              <p className="tabular font-mono text-[10px] text-[var(--muted)]">
                {eta.remainingTopics === 0
                  ? "All 82 Calculus Track topics mastered"
                  : eta.usingGoalPace
                    ? `${eta.paceXpPerDay} XP/day goal`
                    : `${eta.paceXpPerDay} XP/day pace`}
              </p>
            </div>
          ) : null}
        </div>

        <div className="mt-3 flex min-w-0 flex-wrap items-center gap-2.5 sm:mt-4 sm:gap-3">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
            <span>Daily pace</span>
            {dailyGoalMet ? (
              <span
                data-testid="today-daily-goal-met"
                className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--ok)_12%,var(--surface))] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ok)]"
              >
                <CheckCircle2 className="h-3 w-3" aria-hidden />
                <span>Met</span>
              </span>
            ) : null}
          </span>
          <div
            className="h-2 min-w-[80px] flex-1 overflow-hidden rounded-full bg-[var(--sunken)]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={summary.xpProgressPct}
            aria-label="Daily pace progress"
          >
            <div
              className={`malex-progress-glide h-full rounded-full ${
                dailyGoalMet
                  ? "malex-rail-pulse bg-[var(--ok)]"
                  : "bg-[var(--progress-fill)]"
              }`}
              style={{ width: `${summary.xpProgressPct}%` }}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              const nextGoal = nextDailyGoal(state.dailyGoalXp);
              commitState({ ...state, dailyGoalXp: nextGoal, updatedAt: Date.now() });
            }}
            title="Click to adjust daily goal"
            aria-label={`Daily goal ${summary.todayXp} of ${summary.dailyGoalXp} XP. Click to change target.`}
            className={`atelier-press tabular inline-flex min-h-11 shrink-0 items-center rounded-md border px-3 py-1 font-mono text-xs transition-colors sm:min-h-8 sm:px-2.5 ${
              dailyGoalMet
                ? "border-[color-mix(in_srgb,var(--ok)_40%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_8%,var(--surface))] text-[var(--ok)] hover:border-[var(--ok)]"
                : "border-[var(--hairline)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
            }`}
          >
            <span className={dailyGoalMet ? "font-semibold text-[var(--ok)]" : "font-semibold text-[var(--ink)]"}>
              {summary.todayXp}
            </span>
            <span className="mx-1">/</span>
            <span>{summary.dailyGoalXp} XP</span>
          </button>
        </div>

        {summary.todayXp > 0 ? (
          <p
            data-testid="today-pace-momentum"
            className="mt-1.5 text-[11px] text-[var(--muted)]"
          >
            {dailyGoalMet
              ? `Daily goal reached${stats.streakDays > 1 ? ` · ${stats.streakDays}-day rhythm` : ""} — keep the flow going while you’re warm.`
              : `${xpRemainingToGoal} XP to today’s goal — one quick session keeps your momentum rolling.`}
          </p>
        ) : null}
      </section>

      {/* ONE Unmistakable Elevated Hero Focus Sheet */}
      {heroCard ? (
        <section aria-label="Next step" className="min-w-0">
          <article
            data-testid={heroCard.testId}
            className={`atelier-hero-sheet min-w-0 overflow-hidden border-t-2 p-5 sm:p-8 ${
              heroCard.tone === "ochre"
                ? "border-t-[color-mix(in_srgb,var(--ochre)_65%,var(--hairline))]"
                : "border-t-[color-mix(in_srgb,var(--accent)_65%,var(--hairline))]"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    heroCard.tone === "ochre" ? "bg-[var(--ochre)]" : "bg-[var(--accent)]"
                  }`}
                  aria-hidden="true"
                />
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--accent-text)]">
                  {heroCard.category}
                </span>
              </div>
              <span className="tabular font-mono text-[11px] text-[var(--muted)]">
                {heroCard.meta}
              </span>
            </div>

            <h2 className="atelier-serif mt-3 text-2xl font-normal leading-snug tracking-tight text-[var(--ink)] sm:text-[2rem]">
              {heroCard.title}
            </h2>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[var(--muted)]">
              <MathText text={heroCard.subtitle} />
            </p>

            {heroCard.formula ? (
              <div
                data-testid="today-hero-formula"
                className="mt-5 min-w-0 max-w-full overflow-x-auto rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--hairline)_80%,transparent)] bg-[var(--shelf)] px-4 py-3 text-center text-sm text-[var(--ink)] sm:text-[15px]"
              >
                <FormulaClauses
                  formula={heroCard.formula}
                  display
                  className="flex min-w-0 flex-wrap items-baseline justify-center gap-x-5 gap-y-1.5 text-base text-[var(--ink)]"
                />
              </div>
            ) : null}

            {heroCard.progressPct && heroCard.progressPct > 0 ? (
              <div className="mt-4 flex items-center gap-2.5">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-[var(--sunken)]">
                  <div
                    className="malex-progress-glide h-full rounded-full bg-[var(--progress-fill)]"
                    style={{ width: `${heroCard.progressPct}%` }}
                  />
                </div>
                <span className="tabular shrink-0 font-mono text-[10px] text-[var(--muted)]">
                  {heroCard.progressPct}% complete
                </span>
              </div>
            ) : null}

            <div className="mt-6">
              <Link
                href={heroCard.href}
                data-prefetch-node={heroCard.prefetchNodeId}
                onPointerEnter={() => {
                  if (heroCard.prefetchNodeId) {
                    prefetchStudyTopic(heroCard.prefetchNodeId, { includeLab: true, includeTransfer: true });
                  }
                }}
                onFocus={() => {
                  if (heroCard.prefetchNodeId) {
                    prefetchStudyTopic(heroCard.prefetchNodeId, { includeLab: true, includeTransfer: true });
                  }
                }}
                className="atelier-press inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-color)] sm:w-auto"
              >
                <span>{heroCard.ctaLabel.replace(/\s*→$/, "")}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
              </Link>
            </div>
          </article>
        </section>
      ) : null}

      {/* Quiet Hairline-Divided Stationery Ledger for Secondary Tasks */}
      {secondaryCards.length > 0 ? (
        <section aria-label="Up next" className="min-w-0">
          <div className="mb-2.5 flex items-baseline justify-between px-0.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
              Also on your desk
            </p>
            <span className="tabular font-mono text-[10px] text-[var(--muted)]">
              {secondaryCards.length} {secondaryCards.length === 1 ? "item" : "items"}
            </span>
          </div>
          <div
            data-testid="today-secondary-ledger"
            className="atelier-ledger divide-y divide-[var(--hairline)] overflow-hidden"
          >
            {secondaryCards.map((card) => {
              const dotToneClass =
                card.tone === "ochre"
                  ? "bg-[var(--ochre)]"
                  : card.tone === "ok"
                    ? "bg-[var(--ok)]"
                    : card.tone === "accent"
                      ? "bg-[var(--accent)]"
                      : "bg-[var(--muted)]";

              return (
                <article
                  key={card.id}
                  data-testid={card.testId}
                  className="min-w-0 px-5 py-4 transition-colors hover:bg-[var(--surface-2)]/45 sm:px-6 sm:py-4.5"
                >
                  <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotToneClass}`}
                          aria-hidden="true"
                        />
                        <span className="font-medium">{card.category}</span>
                        {card.meta ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular font-mono text-[11px]">{card.meta}</span>
                          </>
                        ) : null}
                      </div>
                      <h2 className="atelier-serif mt-1 text-lg font-normal leading-snug tracking-tight text-[var(--ink)] sm:text-[1.2rem]">
                        {card.title}
                      </h2>
                      <p className="mt-0.5 text-sm leading-relaxed text-[var(--muted)]">
                        <MathText text={card.subtitle} />
                      </p>
                    </div>

                    <Link
                      href={card.href}
                      data-prefetch-node={card.prefetchNodeId}
                      onPointerEnter={() => {
                        if (card.prefetchNodeId) {
                          prefetchStudyTopic(card.prefetchNodeId, { includeLab: true });
                        }
                      }}
                      onFocus={() => {
                        if (card.prefetchNodeId) {
                          prefetchStudyTopic(card.prefetchNodeId, { includeLab: true });
                        }
                      }}
                      className="atelier-press inline-flex min-h-11 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-4 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface)] hover:text-[var(--accent-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-color)] sm:min-h-10 sm:text-sm"
                    >
                      {card.ctaLabel}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Quiet Supporting Shelf: Extra Practice links appear naturally once topics unlock */}
      {extraPracticeLinks.length > 0 ? (
        <nav
          aria-label="Extra practice"
          data-testid="today-extra-practice"
          className="atelier-shelf flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
        >
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
            Extra practice
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {extraPracticeLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="atelier-press inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] sm:min-h-9"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      ) : null}

      <footer className="flex flex-wrap items-center justify-between gap-3 px-0.5 pt-1 text-xs text-[var(--muted)]">
        <span className="tabular">
          {eta.masteredTopics} of {eta.totalTopics} Calculus Track topics mastered · +8 Unit 10 Linear Algebra
          {stats.streakDays > 0 ? ` · ${stats.streakDays}d active` : ""}
        </span>
        <div className="flex flex-wrap items-center gap-4">
          {state.diagnosticCompletedAt ? (
            <Link
              href="/diagnostic"
              className="inline-flex min-h-11 items-center underline-offset-4 transition-colors hover:text-[var(--ink)] hover:underline sm:min-h-8"
            >
              Retake Placement
            </Link>
          ) : null}
          <SyncStatus syncMode={syncMode} onRetry={() => void retrySync()} />
        </div>
      </footer>
    </div>
  );
}

function SyncStatus({
  syncMode,
  onRetry,
}: {
  syncMode: "checking" | "local" | "cloud" | "syncing" | "error";
  onRetry: () => void;
}) {
  if (syncMode === "error") {
    return (
      <div className="flex items-center gap-2">
        <span>Sync paused</span>
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[var(--ink)] hover:border-[var(--accent)]"
        >
          Retry
        </button>
      </div>
    );
  }
  return (
    <span>
      {syncMode === "cloud" || syncMode === "syncing"
        ? syncMode === "syncing"
          ? "Syncing…"
          : "Cloud synced"
        : "Saved locally"}
    </span>
  );
}
