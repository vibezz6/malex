// @vitest-environment jsdom
import { createRef } from "react";
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { INITIAL_FLOW_COMBO } from "../flowCombo";
import { getNode } from "../graph";
import { createKpGateState } from "../kpGate";
import { createInitialState, MASTERY_THRESHOLD } from "../mastery";
import { createEmptyMathDoc } from "../mathInputModel";
import { SENTINEL_BOSS_SEGMENTS, SENTINEL_CREST_XP } from "../sentinels";
import type { DeltaMuState, FireCreditDetail, GeneratedProblem, NodeMastery } from "../types";
import { SessionDrillAnswerArea } from "./SessionDrillAnswerArea";
import { SessionDrillFeedbackPanel } from "./SessionDrillFeedbackPanel";
import {
  EmptyInterleavedReviewState,
  EmptySlipsRepairState,
  TopicNotFoundState,
} from "./SessionEmptyStates";
import {
  evaluateSessionSubmission,
  formatFeedbackDeltaLabel,
  mergeFireDetails,
  type FeedbackState,
} from "./sessionGrading";
import {
  computeSessionProgress,
  useSessionExamController,
} from "./useSessionExamController";
import { useSessionRecoveryController } from "./useSessionRecoveryController";

const SAMPLE_PROBLEM: GeneratedProblem = {
  id: "fraction-add-sub-ctrl-1",
  nodeId: "fraction-add-sub",
  prompt: "Add and simplify: $\\frac{1}{4} + \\frac{1}{4}$.",
  answer: "1/2",
  acceptableAnswers: ["1/2"],
  choices: ["1/2", "1/4", "2/8", "3/4"],
  hint: "Add numerators over the shared denominator, then reduce.",
  steps: [
    "Add numerators: $\\frac{1+1}{4} = \\frac{2}{4}$.",
    "Divide top and bottom by $2$: $\\frac{1}{2}$.",
  ],
  targetSeconds: 20,
  formatConstraint: "simplified-fraction",
  patternId: "same-denom-add",
  mistakePatterns: [
    {
      id: "added-denominators",
      answer: "2/8",
      diagnosis: "Keep the shared denominator instead of adding $4 + 4$.",
    },
  ],
};

function makeMastered(nodeId: string, now: number, overrides: Partial<NodeMastery> = {}): NodeMastery {
  return {
    nodeId,
    status: "mastered",
    masteryScore: 100,
    stabilityDays: 10,
    reps: 4,
    lapses: 0,
    lastReviewedAt: now - 2 * 86_400_000,
    dueAt: now + 5 * 86_400_000,
    avgResponseMs: 6000,
    updatedAt: now - 2 * 86_400_000,
    everMastered: true,
    ...overrides,
  };
}

describe("Wave 2 PR 1 — SessionPlayer Modular Controllers & Presenters", () => {
  beforeEach(() => {
    vi.useRealTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  describe("sessionGrading pure engine", () => {
    it("returns a zero-penalty format-nudge before grading equivalent unsimplified input on lessons", () => {
      const state = createInitialState(10_000);
      const res = evaluateSessionSubmission({
        state,
        activeNodeId: "fraction-add-sub",
        problem: SAMPLE_PROBLEM,
        rawInput: "2/4",
        timedOut: false,
        formatNudgeUsed: false,
        responseMs: 6_000,
        mode: "lesson",
        isQuiz: false,
        isReview: false,
        isInterleaved: false,
        isSlips: false,
        isBoss: false,
        quizTier: undefined,
        bridgeSlug: undefined,
        transfer: false,
        depthCompletionRecorded: false,
        guideCursor: 0,
        copilotAssisted: false,
        flowCombo: INITIAL_FLOW_COMBO,
        kpGate: createKpGateState(0),
        pendingReclaim: false,
        consecutiveUnassistedMisses: 0,
        sessionTotal: 0,
        sessionCorrect: 0,
        now: 20_000,
      });

      expect(res.kind).toBe("format-nudge");
      if (res.kind === "format-nudge") {
        expect(res.message).toMatch(/lowest terms/i);
      }

      // Second attempt or quiz mode grades directly without nudging
      const quizRes = evaluateSessionSubmission({
        state,
        activeNodeId: "fraction-add-sub",
        problem: SAMPLE_PROBLEM,
        rawInput: "2/4",
        timedOut: false,
        formatNudgeUsed: false,
        responseMs: 6_000,
        mode: "quiz",
        isQuiz: true,
        isReview: false,
        isInterleaved: false,
        isSlips: false,
        isBoss: false,
        quizTier: undefined,
        bridgeSlug: undefined,
        transfer: false,
        depthCompletionRecorded: false,
        guideCursor: 0,
        copilotAssisted: false,
        flowCombo: INITIAL_FLOW_COMBO,
        kpGate: createKpGateState(0),
        pendingReclaim: false,
        consecutiveUnassistedMisses: 0,
        sessionTotal: 0,
        sessionCorrect: 0,
        now: 20_000,
      });
      expect(quizRes.kind).toBe("graded");
      if (quizRes.kind === "graded") {
        expect(quizRes.correct).toBe(false);
      }
    });

    it("grades clean unassisted solves, records mistake slips on misses, and triggers prerequisite rescue after 2 unassisted misses", () => {
      const now = 100_000_000;
      const state = createInitialState(now);
      state.mastery["fraction-meaning"] = makeMastered("fraction-meaning", now);

      // Miss #1 matching mistake pattern -> records slip, no rescue yet
      const miss1 = evaluateSessionSubmission({
        state,
        activeNodeId: "fraction-add-sub",
        problem: SAMPLE_PROBLEM,
        rawInput: "2/8",
        timedOut: false,
        formatNudgeUsed: false,
        responseMs: 9_000,
        mode: "lesson",
        isQuiz: false,
        isReview: false,
        isInterleaved: false,
        isSlips: false,
        isBoss: false,
        quizTier: undefined,
        bridgeSlug: undefined,
        transfer: false,
        depthCompletionRecorded: false,
        guideCursor: 0,
        copilotAssisted: false,
        flowCombo: INITIAL_FLOW_COMBO,
        kpGate: createKpGateState(0),
        pendingReclaim: false,
        consecutiveUnassistedMisses: 0,
        sessionTotal: 0,
        sessionCorrect: 0,
        now,
      });
      expect(miss1.kind).toBe("graded");
      if (miss1.kind !== "graded") throw new Error("expected graded");
      expect(miss1.correct).toBe(false);
      expect(miss1.nextUnassistedMisses).toBe(1);
      expect(miss1.rescueTarget).toBeNull();
      expect(miss1.persisted.mistakeHistory).toHaveLength(1);
      expect(miss1.persisted.mistakeHistory[0]?.patternId).toBe("added-denominators");

      // Miss #2 unassisted -> triggers Prereq Rescue targeting fraction-meaning
      const miss2 = evaluateSessionSubmission({
        state: miss1.persisted,
        activeNodeId: "fraction-add-sub",
        problem: SAMPLE_PROBLEM,
        rawInput: "2/8",
        timedOut: false,
        formatNudgeUsed: false,
        responseMs: 10_000,
        mode: "lesson",
        isQuiz: false,
        isReview: false,
        isInterleaved: false,
        isSlips: false,
        isBoss: false,
        quizTier: undefined,
        bridgeSlug: undefined,
        transfer: false,
        depthCompletionRecorded: false,
        guideCursor: 0,
        copilotAssisted: false,
        flowCombo: miss1.nextFlow,
        kpGate: miss1.nextKpGate ?? createKpGateState(0),
        pendingReclaim: false,
        consecutiveUnassistedMisses: miss1.nextUnassistedMisses,
        sessionTotal: 1,
        sessionCorrect: 0,
        now: now + 5_000,
      });
      expect(miss2.kind).toBe("graded");
      if (miss2.kind !== "graded") throw new Error("expected graded");
      expect(miss2.nextUnassistedMisses).toBe(2);
      expect(miss2.rescueTarget?.targetNode.id).toBe("fraction-meaning");

      // Clean reclaim solve -> clears 1 slip count and awards reclaim bonus
      const hit = evaluateSessionSubmission({
        state: miss2.persisted,
        activeNodeId: "fraction-add-sub",
        problem: SAMPLE_PROBLEM,
        rawInput: "1/2",
        timedOut: false,
        formatNudgeUsed: false,
        responseMs: 8_000,
        mode: "lesson",
        isQuiz: false,
        isReview: false,
        isInterleaved: false,
        isSlips: false,
        isBoss: false,
        quizTier: undefined,
        bridgeSlug: undefined,
        transfer: false,
        depthCompletionRecorded: false,
        guideCursor: 0,
        copilotAssisted: false,
        flowCombo: miss2.nextFlow,
        kpGate: miss2.nextKpGate ?? createKpGateState(0),
        pendingReclaim: true,
        consecutiveUnassistedMisses: 2,
        sessionTotal: 2,
        sessionCorrect: 0,
        now: now + 10_000,
      });
      expect(hit.kind).toBe("graded");
      if (hit.kind !== "graded") throw new Error("expected graded");
      expect(hit.correct).toBe(true);
      expect(hit.feedback.reclaimed).toBe(true);
      expect(hit.persisted.mistakeHistory[0]?.repaired).toBe(1);
    });

    it("awards Sentinel Boss crest XP on passing final segment and records transfer/bridge depth completions", () => {
      const now = 200_000_000;
      const state = createInitialState(now);
      state.mastery["place-value"] = makeMastered("place-value", now);

      const bossFinish = evaluateSessionSubmission({
        state,
        activeNodeId: "place-value",
        problem: { ...SAMPLE_PROBLEM, nodeId: "place-value", answer: "40", acceptableAnswers: ["40"] },
        rawInput: "40",
        timedOut: false,
        formatNudgeUsed: false,
        responseMs: 6_000,
        mode: "quiz",
        isQuiz: true,
        isReview: false,
        isInterleaved: false,
        isSlips: false,
        isBoss: true,
        quizTier: 1,
        bridgeSlug: undefined,
        transfer: false,
        depthCompletionRecorded: false,
        guideCursor: 0,
        copilotAssisted: false,
        flowCombo: INITIAL_FLOW_COMBO,
        kpGate: createKpGateState(100),
        pendingReclaim: false,
        consecutiveUnassistedMisses: 0,
        sessionTotal: SENTINEL_BOSS_SEGMENTS - 1,
        sessionCorrect: SENTINEL_BOSS_SEGMENTS - 1,
        now,
      });

      expect(bossFinish.kind).toBe("graded");
      if (bossFinish.kind !== "graded") throw new Error("expected graded");
      expect(bossFinish.crestXpAwarded).toBe(SENTINEL_CREST_XP);
      expect(bossFinish.soundCues.some((c) => c.kind === "mastery")).toBe(true);
      expect(bossFinish.persisted.earnedBadges?.["sentinel-tier-1"]).toBe(now);

      const transferFinish = evaluateSessionSubmission({
        state,
        activeNodeId: "place-value",
        problem: { ...SAMPLE_PROBLEM, nodeId: "place-value", answer: "40", acceptableAnswers: ["40"] },
        rawInput: "40",
        timedOut: false,
        formatNudgeUsed: false,
        responseMs: 7_000,
        mode: "review",
        isQuiz: false,
        isReview: true,
        isInterleaved: false,
        isSlips: false,
        isBoss: false,
        quizTier: undefined,
        bridgeSlug: undefined,
        transfer: true,
        depthCompletionRecorded: false,
        guideCursor: 0,
        copilotAssisted: false,
        flowCombo: INITIAL_FLOW_COMBO,
        kpGate: createKpGateState(100),
        pendingReclaim: false,
        consecutiveUnassistedMisses: 0,
        sessionTotal: 2,
        sessionCorrect: 2,
        now,
      });
      expect(transferFinish.kind).toBe("graded");
      if (transferFinish.kind !== "graded") throw new Error("expected graded");
      expect(transferFinish.depthCompletionRecordedNow).toBe(true);
      expect(transferFinish.persisted.completedTransfers?.["place-value"]).toBeTruthy();
    });

    it("merges FIRe credit details across repeated solves and formats plain-English delta labels", () => {
      const first: FireCreditDetail[] = [
        {
          nodeId: "place-value",
          title: "Place Value",
          weight: 0.8,
          stabilityBefore: 4.0,
          stabilityAfter: 5.5,
          deltaDays: 1.5,
          wasDueBefore: true,
          clearedFromDue: false,
          savedReviewMinutes: 1.5,
        },
      ];
      const second: FireCreditDetail[] = [
        {
          nodeId: "place-value",
          title: "Place Value",
          weight: 0.8,
          stabilityBefore: 5.5,
          stabilityAfter: 7.2,
          deltaDays: 1.7,
          wasDueBefore: false,
          clearedFromDue: true,
          savedReviewMinutes: 3.0,
        },
      ];
      const merged = mergeFireDetails(first, second);
      expect(merged).toHaveLength(1);
      expect(merged[0]!.stabilityBefore).toBe(4.0);
      expect(merged[0]!.stabilityAfter).toBe(7.2);
      expect(merged[0]!.deltaDays).toBe(3.2);
      expect(merged[0]!.wasDueBefore).toBe(true);
      expect(merged[0]!.clearedFromDue).toBe(true);
      expect(merged[0]!.savedReviewMinutes).toBe(3.0);

      const baseFeedback: FeedbackState = {
        correct: true,
        fluency: "fast",
        xpEarned: 5,
        masteryDelta: 25,
        responseSec: 5.2,
        userAnswer: "1/2",
        fireCredited: [],
        assisted: false,
      };
      expect(formatFeedbackDeltaLabel({ feedback: baseFeedback, isQuiz: false, isReview: false }))
        .toBe("+25% mastery · Fast pace");
      expect(
        formatFeedbackDeltaLabel({
          feedback: { ...baseFeedback, assisted: true, masteryDelta: 10 },
          isQuiz: false,
          isReview: false,
        }),
      ).toBe("Guided solve · Try one on your own");
      expect(
        formatFeedbackDeltaLabel({
          feedback: { ...baseFeedback, correct: false, scheduledForReview: true },
          isQuiz: true,
          isReview: false,
        }),
      ).toBe("Scheduled for review");
    });
  });

  describe("useSessionExamController & progress math", () => {
    it("computes progress and goal completion accurately for every session mode", () => {
      expect(
        computeSessionProgress({
          isQuiz: true,
          isReview: false,
          isInterleaved: false,
          isSlips: false,
          quizTargetCount: 5,
          reviewNodesCount: 0,
          slipTargetsCount: 0,
          sessionTotal: 5,
          sessionCorrect: 4,
          hasFeedback: true,
          masteryPct: 0,
          activeNodeMasteryScore: 0,
        }),
      ).toEqual({ progressValue: 100, problemOrdinal: 0, goalReached: true });

      expect(
        computeSessionProgress({
          isQuiz: false,
          isReview: false,
          isInterleaved: false,
          isSlips: false,
          quizTargetCount: 5,
          reviewNodesCount: 0,
          slipTargetsCount: 0,
          sessionTotal: 3,
          sessionCorrect: 3,
          hasFeedback: true,
          masteryPct: MASTERY_THRESHOLD,
          activeNodeMasteryScore: MASTERY_THRESHOLD,
        }).goalReached,
      ).toBe(true);
    });

    it("tracks whole-quiz countdown cleanly and transitions into overtime without failing", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-06-01T12:00:00Z"));
      const state = createInitialState(Date.now());
      state.mastery["place-value"] = makeMastered("place-value", Date.now());

      const { result } = renderHook(() =>
        useSessionExamController({
          mode: "quiz",
          nodeId: undefined,
          tier: 1,
          comeback: false,
          boss: true,
          state,
          ready: true,
          phase: "drill",
          questionIndex: 0,
        }),
      );

      expect(result.current.isBoss).toBe(true);
      expect(result.current.quizTargetCount).toBe(SENTINEL_BOSS_SEGMENTS);
      expect(result.current.wholeClock.overtime).toBe(false);
      const initialRemaining = result.current.wholeClock.remainingMs;

      act(() => {
        vi.advanceTimersByTime(2_000);
      });
      expect(result.current.wholeClock.remainingMs).toBeLessThan(initialRemaining);

      // Advance past total limit -> enters calm overtime
      act(() => {
        vi.advanceTimersByTime(initialRemaining + 5_000);
      });
      expect(result.current.wholeClock.overtime).toBe(true);

      // Restart clock resets back out of overtime
      act(() => {
        result.current.restartQuizClock();
      });
      expect(result.current.wholeClock.overtime).toBe(false);
    });
  });

  describe("useSessionRecoveryController", () => {
    it("commits prerequisite rescue completion (+8 XP) and clears consecutive misses", () => {
      const now = 300_000_000;
      const state = createInitialState(now);
      state.mastery["place-value"] = makeMastered("place-value", now, {
        stabilityDays: 4,
        needsRepair: true,
      });

      let latestState: DeltaMuState = state;
      const commitState = vi.fn((next: DeltaMuState) => {
        latestState = next;
      });
      const addXp = vi.fn();

      const { result } = renderHook(() =>
        useSessionRecoveryController({
          state,
          commitState,
          onAddSessionXp: addXp,
          seedBase: 42,
          questionIndex: 0,
          questionDifficulty: 2,
          transfer: false,
          bridgeSlug: undefined,
          questionAutoTransfer: false,
          clearSubmitGesture: vi.fn(),
          onResetDrillForTwin: vi.fn(),
        }),
      );

      act(() => {
        result.current.recordMiss(2, null);
      });
      expect(result.current.consecutiveMisses).toBe(1);
      expect(result.current.consecutiveUnassistedMisses).toBe(2);

      act(() => {
        result.current.handleRescueComplete({
          prereqNodeId: "place-value",
          totalResponseMs: 18_000,
        });
      });

      expect(commitState).toHaveBeenCalledTimes(1);
      expect(addXp).toHaveBeenCalledWith(8);
      expect(result.current.consecutiveMisses).toBe(0);
      expect(result.current.consecutiveUnassistedMisses).toBe(0);
      expect(latestState.mastery["place-value"]?.needsRepair).toBeUndefined();
    });
  });

  describe("Extracted drill presenters & empty states", () => {
    it("renders SessionDrillAnswerArea and SessionDrillFeedbackPanel cleanly with zero KaTeX errors or stray $", () => {
      const node = getNode("fraction-add-sub")!;
      const onSubmit = vi.fn();
      const onFreshTwin = vi.fn();
      const onSaveTakeaway = vi.fn();

      const { rerender } = render(
        <SessionDrillAnswerArea
          problem={SAMPLE_PROBLEM}
          questionIndex={0}
          activeNode={node}
          isQuiz={false}
          isBoss={false}
          activeSentinel={null}
          activeBossSlot={undefined}
          synthesizedSkills={[]}
          synthesisSource={null}
          quizOutcomes={[]}
          sessionTotal={0}
          hasFeedback={false}
          feedbackCorrect={false}
          codexAhaText="Reduce fractions by dividing top and bottom by their GCF."
          showCodexAha={true}
          onHideCodexAha={vi.fn()}
          transferTag={null}
          showHint={true}
          onToggleHint={vi.fn()}
          guideCursor={0}
          onAdvanceGuide={vi.fn()}
          onStartGuide={vi.fn()}
          onApplyStepAnswer={vi.fn()}
          answerMode="choice"
          mathDoc={createEmptyMathDoc()}
          typed=""
          onMathDocChange={vi.fn()}
          inputRef={createRef<HTMLInputElement>()}
          useThumbPad={false}
          onToggleThumbPad={vi.fn()}
          formatCue="Write a fraction in lowest terms."
          formatNudge={null}
          keypadMode="arithmetic"
          functionsPinned={null}
          onFunctionsPinnedChange={vi.fn()}
          onInsertToken={vi.fn()}
          onBackspaceToken={vi.fn()}
          onSubmitAnswer={onSubmit}
        />,
      );

      expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
      expect(document.body.textContent ?? "").not.toContain("$");
      fireEvent.click(screen.getByRole("button", { name: /Option 1: 1\/2/i }));
      expect(onSubmit).toHaveBeenCalledWith("1/2");

      const wrongFeedback: FeedbackState = {
        correct: false,
        fluency: "steady",
        xpEarned: 0,
        masteryDelta: 0,
        responseSec: 8.4,
        userAnswer: "2/8",
        fireCredited: [],
        assisted: false,
      };

      rerender(
        <SessionDrillFeedbackPanel
          problem={SAMPLE_PROBLEM}
          activeNode={node}
          answerMode="type"
          feedback={wrongFeedback}
          deltaLabel="Let's lock this in"
          flowCombo={INITIAL_FLOW_COMBO}
          isQuiz={false}
          canUseCopilot={true}
          stepCursor={1}
          onAdvanceStep={vi.fn()}
          onShowAllSteps={vi.fn()}
          onOpenCopilot={vi.fn()}
          savedTakeawayKey={null}
          onSaveTakeaway={onSaveTakeaway}
          activeRescueTarget={null}
          rescueSalt={1}
          seedBase={1}
          onRescueComplete={vi.fn()}
          onReturnFromRescue={vi.fn()}
          goalReached={false}
          nextBtnRef={createRef<HTMLButtonElement>()}
          isSubmitGestureActive={() => false}
          onFreshTwin={onFreshTwin}
          onNextProblem={vi.fn()}
        />,
      );

      expect(screen.getByTestId("session-wrong-comparison")).toBeTruthy();
      expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
      expect(document.body.textContent ?? "").not.toContain("$");
      fireEvent.click(screen.getByTestId("session-save-takeaway-btn"));
      expect(onSaveTakeaway).toHaveBeenCalledTimes(1);
      fireEvent.click(screen.getByTestId("session-fresh-variation-btn"));
      expect(onFreshTwin).toHaveBeenCalledTimes(1);
    });

    it("renders all three SessionEmptyStates with clear navigation links", () => {
      const { rerender } = render(<EmptyInterleavedReviewState />);
      expect(screen.getByText(/Nothing is ready to mix yet/i)).toBeTruthy();

      rerender(<EmptySlipsRepairState />);
      expect(screen.getByText(/No recurring slips to repair/i)).toBeTruthy();

      rerender(<TopicNotFoundState />);
      expect(screen.getByText(/Topic not found/i)).toBeTruthy();
    });
  });
});
