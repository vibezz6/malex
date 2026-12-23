import { describe, expect, it } from "vitest";
import { formatQuizCountdown, quizCountdown, quizQuestionLimitMs, quizSessionLimitMs, wholeQuizCountdown } from "./quizClock";

describe("quizQuestionLimitMs", () => {
  it("doubles the target and keeps both floors", () => {
    expect(quizQuestionLimitMs(18)).toBe(36_000);
    expect(quizQuestionLimitMs(34)).toBe(68_000);
    expect(quizQuestionLimitMs(16)).toBe(32_000);
    expect(quizQuestionLimitMs(15)).toBe(30_000);
    expect(quizQuestionLimitMs(10)).toBe(30_000);
    expect(quizQuestionLimitMs(5)).toBe(30_000);
    expect(quizQuestionLimitMs(0)).toBe(30_000);
    expect(quizQuestionLimitMs(15.4)).toBe(31_000);
  });
});

describe("quizCountdown", () => {
  const startedAt = 1_000_000;
  const limitMs = 36_000;

  it("starts full, marks the last five seconds, and expires at zero", () => {
    expect(quizCountdown({ startedAt, limitMs, now: startedAt })).toEqual({
      remainingMs: 36_000,
      expired: false,
      urgent: false,
    });
    expect(quizCountdown({ startedAt, limitMs, now: startedAt + 10_000 })).toEqual({
      remainingMs: 26_000,
      expired: false,
      urgent: false,
    });
    expect(quizCountdown({ startedAt, limitMs, now: startedAt + 31_000 })).toEqual({
      remainingMs: 5_000,
      expired: false,
      urgent: true,
    });
    expect(quizCountdown({ startedAt, limitMs, now: startedAt + 35_999 })).toEqual({
      remainingMs: 1,
      expired: false,
      urgent: true,
    });
    expect(quizCountdown({ startedAt, limitMs, now: startedAt + 30_999 })).toEqual({
      remainingMs: 5_001,
      expired: false,
      urgent: false,
    });
    expect(quizCountdown({ startedAt, limitMs, now: startedAt + limitMs })).toEqual({
      remainingMs: 0,
      expired: true,
      urgent: false,
    });
    expect(quizCountdown({ startedAt, limitMs, now: startedAt + limitMs + 4_000 })).toEqual({
      remainingMs: 0,
      expired: true,
      urgent: false,
    });
  });

  it("clamps a negative elapsed back to the full limit", () => {
    expect(quizCountdown({ startedAt, limitMs, now: startedAt - 5_000 })).toEqual({
      remainingMs: limitMs,
      expired: false,
      urgent: false,
    });
  });
});

describe("formatQuizCountdown", () => {
  it("ceils milliseconds to m:ss", () => {
    expect(formatQuizCountdown(36_000)).toBe("0:36");
    expect(formatQuizCountdown(5_000)).toBe("0:05");
    expect(formatQuizCountdown(0)).toBe("0:00");
    expect(formatQuizCountdown(90_000)).toBe("1:30");
    expect(formatQuizCountdown(1)).toBe("0:01");
    expect(formatQuizCountdown(1_001)).toBe("0:02");
    expect(formatQuizCountdown(59_001)).toBe("1:00");
    expect(formatQuizCountdown(-500)).toBe("0:00");
  });
});

describe("whole-quiz calm timer (quizSessionLimitMs & wholeQuizCountdown)", () => {
  it("computes generous whole-quiz budgets for cumulative quizzes and unit exams", () => {
    const standard5 = quizSessionLimitMs([18, 20, 22, 24, 26]);
    expect(standard5).toBeGreaterThanOrEqual(300_000);
    expect(standard5).toBeLessThanOrEqual(900_000);

    const exam6 = quizSessionLimitMs([20, 25, 30, 35, 40, 45], { isUnitExam: true });
    expect(exam6).toBeGreaterThanOrEqual(480_000);
    expect(exam6).toBeLessThanOrEqual(1_200_000);
  });

  it("marks only the final 60s urgent and transitions to overtime without breaking", () => {
    const startedAt = 10_000_000;
    const limitMs = 360_000;
    expect(wholeQuizCountdown({ startedAt, limitMs, now: startedAt })).toEqual({
      remainingMs: 360_000,
      elapsedMs: 0,
      overtime: false,
      urgent: false,
    });
    expect(wholeQuizCountdown({ startedAt, limitMs, now: startedAt + 300_000 })).toEqual({
      remainingMs: 60_000,
      elapsedMs: 300_000,
      overtime: false,
      urgent: true,
    });
    expect(wholeQuizCountdown({ startedAt, limitMs, now: startedAt + 370_000 })).toEqual({
      remainingMs: 0,
      elapsedMs: 370_000,
      overtime: true,
      urgent: false,
    });
  });
});
