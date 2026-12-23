export interface QuizCountdown {
  remainingMs: number;
  expired: boolean;
  urgent: boolean;
}

export interface WholeQuizClock {
  remainingMs: number;
  elapsedMs: number;
  overtime: boolean;
  urgent: boolean;
}

/** Enough time for a fast or steady solve; stuck attempts still expire. */
export function quizQuestionLimitMs(targetSeconds: number): number {
  return Math.max(30, Math.round(Math.max(10, targetSeconds) * 2)) * 1000;
}

export function quizCountdown(params: {
  startedAt: number;
  limitMs: number;
  now: number;
}): QuizCountdown {
  const elapsed = Math.max(0, params.now - params.startedAt);
  const remainingMs = Math.max(0, params.limitMs - elapsed);
  const expired = remainingMs === 0;
  const urgent = remainingMs > 0 && remainingMs <= 5_000;
  return { remainingMs, expired, urgent };
}

/**
 * Calm whole-quiz time budget across an entire Cumulative Quiz or Unit Mastery Exam.
 * Replaces per-question sudden-death cutoffs so learners can pace across multi-step problems.
 */
export function quizSessionLimitMs(
  targetSecondsList: readonly number[],
  options?: { isUnitExam?: boolean },
): number {
  const baseSec = targetSecondsList.reduce(
    (sum, sec) => sum + Math.max(45, Math.round(Math.max(15, sec) * 2.5)),
    0,
  );
  const minSec = options?.isUnitExam ? 480 : 300;
  const maxSec = options?.isUnitExam ? 1200 : 900;
  return Math.min(maxSec, Math.max(minSec, baseSec)) * 1000;
}

/**
 * Calm whole-quiz countdown: marks the final 60 seconds as urgent and transitions
 * cleanly into overtime without auto-failing the learner mid-problem.
 */
export function wholeQuizCountdown(params: {
  startedAt: number;
  limitMs: number;
  now: number;
}): WholeQuizClock {
  const elapsedMs = Math.max(0, params.now - params.startedAt);
  const remainingMs = Math.max(0, params.limitMs - elapsedMs);
  const overtime = elapsedMs >= params.limitMs;
  const urgent = !overtime && remainingMs <= 60_000;
  return { remainingMs, elapsedMs, overtime, urgent };
}

/** Ceil to whole seconds and render `m:ss` (for example `0:36`, `1:30`). */
export function formatQuizCountdown(remainingMs: number): string {
  const totalSeconds = Math.ceil(Math.max(0, remainingMs) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
