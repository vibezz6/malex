"use client";

import { useCallback, useEffect, useMemo, useRef, type RefObject } from "react";
import { sessionKeyAction, type SessionPhase } from "../sessionKeys";
import { describeKeyTarget } from "./SessionChrome";
import type { FeedbackState } from "./sessionGrading";

export interface SubmitGestureLatch {
  markSubmitted: () => void;
  clear: () => void;
  isActive: () => boolean;
}

/**
 * Prevents a held or rebounding Enter keypress that submitted an answer from
 * immediately advancing past the feedback banner on the same gesture.
 */
export function useSubmitGestureLatch(): SubmitGestureLatch {
  const submitGestureRef = useRef(false);
  const submitGestureFrameRef = useRef<number | null>(null);

  const clear = useCallback(() => {
    submitGestureRef.current = false;
    if (submitGestureFrameRef.current !== null) {
      cancelAnimationFrame(submitGestureFrameRef.current);
      submitGestureFrameRef.current = null;
    }
  }, []);

  const markSubmitted = useCallback(() => {
    submitGestureRef.current = true;
  }, []);

  const isActive = useCallback(() => submitGestureRef.current, []);

  useEffect(() => {
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key !== "Enter") return;
      if (submitGestureFrameRef.current !== null) {
        cancelAnimationFrame(submitGestureFrameRef.current);
      }
      submitGestureFrameRef.current = requestAnimationFrame(() => {
        submitGestureFrameRef.current = null;
        submitGestureRef.current = false;
      });
    };
    const onBlur = () => {
      clear();
    };
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      if (submitGestureFrameRef.current !== null) {
        cancelAnimationFrame(submitGestureFrameRef.current);
        submitGestureFrameRef.current = null;
      }
    };
  }, [clear]);

  return useMemo(() => ({ markSubmitted, clear, isActive }), [clear, isActive, markSubmitted]);
}

export interface UseSessionKeyboardArgs {
  disabled: boolean;
  latch: SubmitGestureLatch;
  phase: SessionPhase;
  feedback: Pick<FeedbackState, "correct" | "assisted"> | null;
  answerMode: "type" | "choice";
  choices: readonly string[];
  isQuiz: boolean;
  typed: string;
  inputRef: RefObject<HTMLInputElement | null>;
  nextBtnRef: RefObject<HTMLButtonElement | null>;
  focusAnswerRef: RefObject<boolean>;
  onSubmitAnswer: (rawInput: string) => void;
  onFreshTwin: () => void;
  onNextProblem: () => void;
  onContinueInterlude: () => void;
  onToggleHint: () => void;
  onGuideStep?: () => void;
  onToggleScratchpad: () => void;
  onToggleTutor?: () => void;
  onToggleVisual?: () => void;
  onToggleReference?: () => void;
  onToggleShortcuts?: () => void;
}

/**
 * Owns unified studio keyboard shortcuts across SessionPlayer, MultistepPlayer,
 * and ClinicPlayer (Enter check/advance/retry, 1-4 choices, H hint, G guided step,
 * S scratchpad, T tutor, V visual, E reference/examples, ? shortcuts) and focus handoff.
 */
export function useSessionKeyboard({
  disabled,
  latch,
  phase,
  feedback,
  answerMode,
  choices,
  isQuiz,
  typed,
  inputRef,
  nextBtnRef,
  focusAnswerRef,
  onSubmitAnswer,
  onFreshTwin,
  onNextProblem,
  onContinueInterlude,
  onToggleHint,
  onGuideStep,
  onToggleScratchpad,
  onToggleTutor,
  onToggleVisual,
  onToggleReference,
  onToggleShortcuts,
}: UseSessionKeyboardArgs): void {
  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const action = sessionKeyAction({
        key: e.key,
        metaKey: e.metaKey,
        ctrlKey: e.ctrlKey,
        altKey: e.altKey,
        repeat: e.repeat,
        isComposing: e.isComposing,
        phase,
        hasFeedback: feedback !== null,
        answerMode,
        choiceCount: choices.length,
        target: describeKeyTarget(e.target),
        advanceArmed: !latch.isActive(),
        hintsEnabled: !isQuiz,
      });
      if (action === "ignore") return;
      e.preventDefault();
      if (action === "check") {
        if (typed.trim()) {
          latch.markSubmitted();
          onSubmitAnswer(typed);
        }
        return;
      }
      if (action === "advance") {
        if (latch.isActive()) return;
        const recoveryPrimary =
          !isQuiz && Boolean(feedback && (!feedback.correct || feedback.assisted));
        if (recoveryPrimary) {
          onFreshTwin();
        } else {
          onNextProblem();
        }
        return;
      }
      if (action === "continueInterlude") {
        onContinueInterlude();
        return;
      }
      if (action === "hint") {
        onToggleHint();
        return;
      }
      if (action === "guide") {
        onGuideStep?.();
        return;
      }
      if (action === "toggleScratchpad") {
        onToggleScratchpad();
        return;
      }
      if (action === "toggleTutor") {
        onToggleTutor?.();
        return;
      }
      if (action === "toggleVisual") {
        onToggleVisual?.();
        return;
      }
      if (action === "toggleReference") {
        onToggleReference?.();
        return;
      }
      if (action === "toggleShortcuts") {
        onToggleShortcuts?.();
        return;
      }
      const choice = choices[action.choice];
      if (choice !== undefined) onSubmitAnswer(choice);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    answerMode,
    choices,
    disabled,
    feedback,
    isQuiz,
    latch,
    onContinueInterlude,
    onFreshTwin,
    onGuideStep,
    onNextProblem,
    onSubmitAnswer,
    onToggleHint,
    onToggleReference,
    onToggleScratchpad,
    onToggleShortcuts,
    onToggleTutor,
    onToggleVisual,
    phase,
    typed,
  ]);

  useEffect(() => {
    if (!focusAnswerRef.current || answerMode !== "type") return;
    const el = inputRef.current;
    if (!el) return;
    focusAnswerRef.current = false;
    el.focus();
  }, [answerMode, focusAnswerRef, inputRef, phase, typed]);

  useEffect(() => {
    if (phase === "drill" && feedback) {
      nextBtnRef.current?.focus({ preventScroll: true });
    }
  }, [feedback, nextBtnRef, phase]);
}
