"use client";

import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { computeClinicSummary } from "./clinicRegistry";
import { getFrontierNodes, getNode } from "./graph";
import { getTotalLabMissionProgress } from "./labMissionRegistry";
import { computeMultistepSummary, pickScheduledMultistepTask } from "./multistepRegistry";
import { getNextReadySentinel, SENTINEL_BOSS_SEGMENTS, SENTINEL_CREST_XP } from "./sentinels";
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
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;

interface StudyDeckCard {
  id: string;
  category: string;
  tone: "accent" | "ochre" | "ok" | "muted";
  title: string;
  subtitle: string;
  meta: string;
  href: string;
  ctaLabel: string;
  featured?: boolean;
  testId?: string;
}

function nextDailyGoal(current: number): number {
  const index = DAILY_XP_GOALS.indexOf(current as (typeof DAILY_XP_GOALS)[number]);
  if (index === -1) return DAILY_XP_GOALS[0];
  return DAILY_XP_GOALS[(index + 1) % DAILY_XP_GOALS.length]!;
}

export function TodayFeedClient() {
  const { state, ready, syncMode, retrySync, commitState } = useDeltaMuState();
  const now = ready ? Date.now() : 0;

  if (!ready) {
    return <div className="mx-auto min-h-[70vh] max-w-3xl" aria-busy="true" />;
  }

  const stats = getDailyStats(state, now);
  const summary = summarizeDailyQueue(state, now);
  const eta = computeCourseProgressAndEta(state, now);
  const frontier = getFrontierNodes(state.mastery);
  const dueNodes = getDueReviewNodes(state, now);
  const compressedReview = buildCompressedReviewPlan(state, now);
  const quizStatus = getCumulativeQuizStatus(state);
  const openSlips = activeMistakeSlips(state);
  const firstSlipNode = openSlips[0] ? getNode(openSlips[0].nodeId) : undefined;
  const readySentinel = getNextReadySentinel(state);
  const scheduledMultistep = pickScheduledMultistepTask(state, now);
  const clinicSummary = computeClinicSummary(state);
  const multistepSummary = computeMultistepSummary(state);
  const labProgress = getTotalLabMissionProgress(state);

  const deck: StudyDeckCard[] = [];
  const usedNodeIds = new Set<string>();

  // 1. Open Mistake Repair (elevated first when recurring slips exist)
  if (openSlips.length > 0) {
    const countLabel =
      openSlips.length === 1 ? "1 recurring mistake" : `${openSlips.length} recurring mistakes`;
    deck.push({
      id: "deck-repair",
      category: firstSlipNode ? `Repair · Unit ${ROMAN[firstSlipNode.tier]}` : "Repair",
      tone: "ochre",
      title: firstSlipNode ? `Repair: ${firstSlipNode.title}` : "Mistake Repair",
      subtitle: `Clear ${countLabel} unassisted to lock in the method.`,
      meta: `~${Math.max(3, openSlips.length * 3)} min · +15 XP`,
      href: "/session/slips",
      ctaLabel: "Start Repair →",
      featured: true,
      testId: "today-task-repair",
    });
  }

  // 2. Next Frontier Lesson
  const primaryLesson = frontier[0];
  if (primaryLesson) {
    usedNodeIds.add(primaryLesson.id);
    const rec = state.mastery[primaryLesson.id];
    const progress = rec?.status === "learning" ? rec.masteryScore : 0;
    deck.push({
      id: `deck-lesson-${primaryLesson.id}`,
      category:
        progress > 0
          ? `Lesson · Unit ${ROMAN[primaryLesson.tier]} · ${progress}%`
          : `Lesson · Unit ${ROMAN[primaryLesson.tier]}`,
      tone: "accent",
      title: primaryLesson.title,
      subtitle: primaryLesson.idea,
      meta: `~6 min · +${primaryLesson.xpValue + 16} XP`,
      href: `/session/${primaryLesson.id}`,
      ctaLabel: progress > 0 ? "Continue Lesson →" : "Start Lesson →",
      featured: deck.length === 0,
      testId: "today-task-lesson",
    });
  }

  // 3. Always-On FIRe-Compressed Spaced Review (when due topics exist)
  const hasDueReview = Boolean(compressedReview && dueNodes.length > 0);
  if (hasDueReview && compressedReview) {
    const isCompressed = compressedReview.compressedCount > 0;
    const singleDue = dueNodes.length === 1 ? dueNodes[0] : null;
    const count = compressedReview.nodeIds.length;
    deck.push({
      id: "deck-review",
      category: isCompressed ? "Review · FIRe Compressed" : "Spaced Review",
      tone: "ochre",
      title: singleDue
        ? `Review: ${singleDue.node.title}`
        : isCompressed
          ? "Compressed Spaced Review"
          : "Interleaved Spaced Review",
      subtitle: isCompressed
        ? `${count} high-leverage ${count === 1 ? "problem refreshes" : "problems refresh"} all ${compressedReview.totalSkillsRefreshed} due topics.`
        : singleDue
          ? `Memory retention ~${Math.round(singleDue.retrievability * 100)}% · keep this foundation sharp.`
          : `${dueNodes.length} due topics mixed weakest memory first.`,
      meta: `~${compressedReview.estMinutes} min · +${singleDue ? 12 : 30} XP`,
      href: singleDue ? `/session/${singleDue.node.id}?mode=review` : "/session/review",
      ctaLabel: "Start Review →",
      featured: deck.length === 0,
      testId: "today-task-review",
    });
  }

  // 4. Unit Mastery Exam (when ready) OR Due Cumulative Quiz
  if (readySentinel) {
    deck.push({
      id: `deck-unit-exam-${readySentinel.tier}`,
      category: `Unit ${readySentinel.sentinel.roman} Mastery Exam`,
      tone: "ochre",
      title: readySentinel.sentinel.shortTitle,
      subtitle: `${SENTINEL_BOSS_SEGMENTS} closed-book synthesis problems · ${readySentinel.sentinel.synthesisChallengeFocus}`,
      meta: `~8 min · +${SENTINEL_CREST_XP} XP`,
      href: readySentinel.href,
      ctaLabel: "Start Exam →",
      featured: deck.length === 0,
      testId: "today-task-quiz",
    });
  } else if (quizStatus.eligible && quizStatus.due) {
    deck.push({
      id: "deck-cumulative-quiz",
      category: "Cumulative Quiz · Scheduled",
      tone: "accent",
      title: "Cumulative Quiz (5 Problems)",
      subtitle: `Scheduled recall check across your ${stats.masteredCount} mastered topics · calm whole-quiz timer.`,
      meta: "~6 min · +30 XP",
      href: "/session/quiz",
      ctaLabel: "Start Quiz →",
      featured: deck.length === 0 || (openSlips.length === 0 && dueNodes.length === 0),
      testId: "today-task-quiz",
    });
  }

  // 4b. Unlocked Multistep Synthesis (Part a -> b -> c) across Tiers IV–IX
  if (scheduledMultistep) {
    deck.push({
      id: `deck-multistep-${scheduledMultistep.task.slug}`,
      category:
        scheduledMultistep.reason === "refresh"
          ? `Multistep Refresh · Unit ${ROMAN[scheduledMultistep.task.tier]}`
          : `Multistep · Unit ${ROMAN[scheduledMultistep.task.tier]}`,
      tone: "accent",
      title: scheduledMultistep.task.title,
      subtitle: `${scheduledMultistep.task.subtitle} Connects ${scheduledMultistep.prereqLabels.join(", ")}.`,
      meta: `Parts a→b→c · ~${scheduledMultistep.task.estMinutes} min · +${scheduledMultistep.task.xpReward} XP`,
      href: scheduledMultistep.href,
      ctaLabel: "Start Multistep →",
      featured: deck.length === 0,
      testId: "today-task-multistep",
    });
  }

  // 4c. Optional Cumulative Quiz (when eligible but not yet due) & Clear Review Status
  if (!readySentinel && quizStatus.eligible && !quizStatus.due) {
    deck.push({
      id: "deck-cumulative-quiz",
      category: "Cumulative Quiz",
      tone: "muted",
      title: "Cumulative Quiz (5 Problems)",
      subtitle: `Mixed recall check across ${stats.masteredCount} mastered topics · next scheduled in ${quizStatus.xpUntilNextQuiz} XP.`,
      meta: "~6 min · +25 XP",
      href: "/session/quiz",
      ctaLabel: "Start Quiz →",
      featured: deck.length === 0,
      testId: "today-task-quiz",
    });
  }

  if (!hasDueReview && stats.masteredCount > 0) {
    const nextUpcoming = summary.upcomingReviews[0];
    deck.push({
      id: "deck-review-clear",
      category: "Spaced Review · Up to date",
      tone: "ok",
      title: "Memory Queue Clear",
      subtitle: nextUpcoming
        ? `All mastered topics are holding steady · next due: ${nextUpcoming.title}.`
        : "All mastered topics are holding steady · inspect retention curve anytime.",
      meta: `${stats.masteredCount} tracked`,
      href: "/review",
      ctaLabel: "View Review →",
      testId: "today-task-review",
    });
  }

  // 5. Placement Diagnostic (for early learners) or Second Frontier Lesson (keeps deck balanced at 3–4 cards)
  if (!state.diagnosticCompletedAt && stats.masteredCount < 3 && deck.length < 4) {
    deck.push({
      id: "deck-placement",
      category: "Placement",
      tone: "muted",
      title: "Placement Diagnostic",
      subtitle: "Already know the basics? Place directly into your true starting unit in ~5 minutes.",
      meta: "~5 min · adaptive",
      href: "/diagnostic",
      ctaLabel: "Take Placement →",
      testId: "today-task-placement",
    });
  }

  const secondLesson = frontier.find((node) => !usedNodeIds.has(node.id));
  if (secondLesson && deck.length < 4) {
    const rec = state.mastery[secondLesson.id];
    const progress = rec?.status === "learning" ? rec.masteryScore : 0;
    deck.push({
      id: `deck-lesson-${secondLesson.id}`,
      category: `Lesson · Unit ${ROMAN[secondLesson.tier]}`,
      tone: "muted",
      title: secondLesson.title,
      subtitle: secondLesson.idea,
      meta: `~6 min · +${secondLesson.xpValue + 16} XP`,
      href: `/session/${secondLesson.id}`,
      ctaLabel: progress > 0 ? "Continue Lesson →" : "Start Lesson →",
    });
  }

  if (deck.length < 3) {
    deck.push({
      id: "deck-map",
      category: "Curriculum",
      tone: "muted",
      title: "Foundations → Calculus I Map",
      subtitle: "Inspect all 82 course topics across Units I–IX and see how prerequisites connect.",
      meta: `${eta.masteredTopics}/${eta.totalTopics} mastered`,
      href: "/map?view=tree",
      ctaLabel: "Open Map →",
    });
  }

  // Ensure exactly one card carries primary solid button emphasis
  const primaryIdx = deck.findIndex((c) => c.featured);
  const featuredIndex = primaryIdx === -1 ? 0 : primaryIdx;

  return (
    <div className="mx-auto w-full max-w-3xl min-w-0 space-y-5 pb-10">
      {/* Course Progress, Daily XP Pace & Estimated Calculus I Completion */}
      <section
        aria-label="Course progress and pace"
        className="min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)] sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="os-kicker text-[var(--muted)]">{eta.courseTitle}</p>
            <h1 className="atelier-serif mt-1 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
              Today&rsquo;s Study
            </h1>
            <p className="mt-1 text-xs text-[var(--muted)]">
              <span>{eta.currentUnitTitle}</span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span className="tabular font-mono text-[var(--ink)]">
                {eta.masteredTopics} / {eta.totalTopics}
              </span>{" "}
              topics mastered ({eta.pct}%)
            </p>
          </div>

          <div
            data-testid="today-calculus-eta"
            className="min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-2.5 text-left sm:text-right"
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
              Est. Calculus I Completion
            </p>
            <p className="atelier-serif mt-0.5 text-xl font-normal tracking-tight text-[var(--ink)]">
              {eta.estimatedCompletionLabel}
            </p>
            <p className="tabular font-mono text-[10px] text-[var(--muted)]">
              {eta.remainingTopics === 0
                ? "All 82 course topics mastered"
                : eta.usingGoalPace
                  ? `At ${eta.paceXpPerDay} XP/day goal`
                  : `At ${eta.paceXpPerDay} XP/day recent pace`}
            </p>
          </div>
        </div>

        <div
          className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--sunken)]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={eta.pct}
          aria-label="Foundations to Calculus I course progress"
        >
          <div
            className="h-full rounded-full bg-[var(--progress-fill)] transition-all duration-300"
            style={{ width: `${eta.pct}%` }}
          />
        </div>

        <div className="mt-4 flex min-w-0 flex-wrap items-center gap-3 border-t border-[var(--hairline)] pt-3.5">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
            <span>Daily pace</span>
            {summary.todayXp >= summary.dailyGoalXp ? (
              <span
                data-testid="today-daily-goal-met"
                className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ok)]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                <span>Met</span>
              </span>
            ) : null}
          </span>
          <div
            className="h-1.5 min-w-[80px] flex-1 overflow-hidden rounded-full bg-[var(--sunken)]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={summary.xpProgressPct}
            aria-label="Daily XP goal progress"
          >
            <div
              className="h-full rounded-full bg-[var(--ok)] transition-all duration-300"
              style={{ width: `${summary.xpProgressPct}%` }}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              const nextGoal = nextDailyGoal(state.dailyGoalXp);
              commitState({ ...state, dailyGoalXp: nextGoal, updatedAt: Date.now() });
            }}
            title="Click to adjust daily XP goal"
            aria-label={`Daily goal ${summary.todayXp} of ${summary.dailyGoalXp} XP. Click to cycle target.`}
            className="tabular inline-flex min-h-11 shrink-0 items-center rounded-md border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-1 font-mono text-xs text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] sm:min-h-8 sm:px-2.5"
          >
            <span className="font-semibold text-[var(--ink)]">{summary.todayXp}</span>
            <span> / {summary.dailyGoalXp} XP</span>
          </button>
        </div>
      </section>

      {/* Clean 3–4 Card Study Task Deck */}
      <section aria-label="Study tasks" className="min-w-0 space-y-3">
        {deck.slice(0, 4).map((card, index) => {
          const isPrimary = index === featuredIndex;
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
              className={
                isPrimary
                  ? "min-w-0 rounded-[var(--radius-lg)] border border-[color-mix(in_srgb,var(--accent)_38%,var(--hairline))] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)] sm:p-6"
                  : "min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)] transition-colors hover:border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] sm:px-6 sm:py-5"
              }
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${dotToneClass}`} aria-hidden="true" />
                    <span className="os-kicker text-[var(--muted)]">{card.category}</span>
                    <span className="text-[var(--hairline)]" aria-hidden="true">
                      ·
                    </span>
                    <span className="tabular font-mono text-[11px] text-[var(--muted)]">
                      {card.meta}
                    </span>
                  </div>
                  <h2 className="atelier-serif mt-1.5 text-xl font-normal leading-snug tracking-tight text-[var(--ink)] sm:text-2xl">
                    {card.title}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                    <MathText text={card.subtitle} />
                  </p>
                </div>

                <Link
                  href={card.href}
                  className={
                    isPrimary
                      ? "inline-flex min-h-11 shrink-0 items-center justify-center rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                      : "inline-flex min-h-11 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-4 py-2 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  }
                >
                  {card.ctaLabel}
                </Link>
              </div>
            </article>
          );
        })}
      </section>

      {/* Quiet 1-Row Depth Studio Strip (1-tap access without cluttering the 4-card queue) */}
      <nav
        aria-label="Depth practice modes"
        data-testid="today-depth-shelf"
        className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)]/80 px-4 py-2.5"
      >
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
          Depth Studio
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            href="/labs"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] sm:min-h-9"
          >
            <span>Concept Labs</span>
            <span className="tabular font-mono text-[10px] text-[var(--muted)]">
              {labProgress.completed}/{labProgress.total}
            </span>
          </Link>
          <Link
            href="/map?view=tree&filter=has-multistep"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] sm:min-h-9"
          >
            <span>Multistep</span>
            <span className="tabular font-mono text-[10px] text-[var(--muted)]">
              {multistepSummary.completedMultisteps}/{multistepSummary.totalMultisteps}
            </span>
          </Link>
          <Link
            href="/session/clinic"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] sm:min-h-9"
          >
            <span>Flaw Clinics</span>
            <span className="tabular font-mono text-[10px] text-[var(--muted)]">
              {clinicSummary.completedClinics}/{clinicSummary.totalClinics}
            </span>
          </Link>
        </div>
      </nav>

      <footer className="flex flex-wrap items-center justify-between gap-3 px-1 pt-1 text-xs text-[var(--muted)]">
        <span className="tabular">
          {eta.masteredTopics} / {eta.totalTopics} Foundations → Calculus I topics
          {stats.streakDays > 0 ? ` · ${stats.streakDays}d active` : ""}
        </span>
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href="/character"
            className="inline-flex min-h-11 items-center underline-offset-4 transition-colors hover:text-[var(--ink)] hover:underline sm:min-h-8"
          >
            View Progress
          </Link>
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
