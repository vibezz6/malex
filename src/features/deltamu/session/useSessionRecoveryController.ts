"use client";

import { useCallback, useRef, useState } from "react";
import type { DifficultyLevel } from "../difficulty";
import {
  applyPrereqRescueCompletion,
  type PrereqRescueTarget,
} from "../prereqRescue";
import {
  loadFreshTransferTwinAsync,
  loadFreshTwinAsync,
  tryGenerateLoadedFreshTwin,
} from "../problemLoader";
import type { TransferTagInfo } from "../transferRegistry";
import type { DeltaMuState, GeneratedProblem, StudyEvent } from "../types";

export interface UseSessionRecoveryControllerArgs {
  state: DeltaMuState;
  commitState: (next: DeltaMuState, events?: StudyEvent[]) => void;
  onAddSessionXp: (xp: number) => void;
  seedBase: number;
  questionIndex: number;
  questionDifficulty: DifficultyLevel;
  transfer: boolean;
  bridgeSlug: string | undefined;
  questionAutoTransfer: boolean;
  clearSubmitGesture: () => void;
  onResetDrillForTwin: () => void;
}

export interface SessionRecoveryController {
  twin: GeneratedProblem | null;
  twinTransferTag: TransferTagInfo | null;
  pendingReclaim: boolean;
  consecutiveMisses: number;
  consecutiveUnassistedMisses: number;
  activeRescueTarget: PrereqRescueTarget | null;
  rescueSalt: number;
  consumePendingReclaim: () => void;
  recordHit: () => void;
  recordMiss: (nextUnassistedMisses: number, rescueTarget: PrereqRescueTarget | null) => void;
  launchFreshTwin: (activeProblem: GeneratedProblem, wasWrongAttempt: boolean) => void;
  handleRescueComplete: (payload: { prereqNodeId: string; totalResponseMs: number }) => void;
  handleReturnFromRescue: (activeProblem: GeneratedProblem, wasWrongAttempt: boolean) => void;
  clearForNextQuestion: () => void;
}

/**
 * Coordinates Fresh Variation (twin) generation, reclaim XP tracking,
 * consecutive-miss tracking, and the inline 60s Prerequisite Rescue side-quest.
 */
export function useSessionRecoveryController({
  state,
  commitState,
  onAddSessionXp,
  seedBase,
  questionIndex,
  questionDifficulty,
  transfer,
  bridgeSlug,
  questionAutoTransfer,
  clearSubmitGesture,
  onResetDrillForTwin,
}: UseSessionRecoveryControllerArgs): SessionRecoveryController {
  const [twin, setTwin] = useState<GeneratedProblem | null>(null);
  const [twinTransferTag, setTwinTransferTag] = useState<TransferTagInfo | null>(null);
  const [pendingReclaim, setPendingReclaim] = useState(false);
  const [consecutiveMisses, setConsecutiveMisses] = useState(0);
  const [consecutiveUnassistedMisses, setConsecutiveUnassistedMisses] = useState(0);
  const [activeRescueTarget, setActiveRescueTarget] = useState<PrereqRescueTarget | null>(null);
  const [rescueSalt, setRescueSalt] = useState(1);
  const twinSalt = useRef(0);
  const twinRequestId = useRef(0);

  const consumePendingReclaim = useCallback(() => {
    setPendingReclaim(false);
  }, []);

  const recordHit = useCallback(() => {
    setConsecutiveMisses(0);
    setConsecutiveUnassistedMisses(0);
    setActiveRescueTarget(null);
  }, []);

  const recordMiss = useCallback(
    (nextUnassistedMisses: number, rescueTarget: PrereqRescueTarget | null) => {
      setConsecutiveMisses((n) => n + 1);
      setConsecutiveUnassistedMisses(nextUnassistedMisses);
      if (rescueTarget) {
        setRescueSalt((s) => s + 1);
        setActiveRescueTarget(rescueTarget);
      }
    },
    [],
  );

  const launchFreshTwin = useCallback(
    (activeProblem: GeneratedProblem, wasWrongAttempt: boolean) => {
      clearSubmitGesture();
      setPendingReclaim(wasWrongAttempt);
      twinSalt.current += 1;
      const reqId = ++twinRequestId.current;
      const twinSeed = (seedBase + questionIndex * 7919 + twinSalt.current * 104729) >>> 0;
      const useTransfer = Boolean(transfer || bridgeSlug || questionAutoTransfer);
      const diff = activeProblem.difficulty ?? questionDifficulty;
      setActiveRescueTarget(null);
      onResetDrillForTwin();

      if (!useTransfer) {
        const syncTwin = tryGenerateLoadedFreshTwin(activeProblem, twinSeed);
        if (syncTwin) {
          setTwin(syncTwin);
          setTwinTransferTag(null);
          return;
        }
      }

      void (async () => {
        if (useTransfer) {
          const nextTransfer = await loadFreshTransferTwinAsync({
            currentPrompt: activeProblem.prompt,
            nodeId: activeProblem.nodeId,
            seed: twinSeed,
            difficulty: diff,
            transfer: transfer || questionAutoTransfer,
            bridgeSlug,
          });
          if (twinRequestId.current !== reqId) return;
          setTwin(nextTransfer.problem);
          setTwinTransferTag(nextTransfer.tag);
        } else {
          const next = await loadFreshTwinAsync(activeProblem, twinSeed);
          if (twinRequestId.current !== reqId) return;
          setTwin(next);
          setTwinTransferTag(null);
        }
      })();
    },
    [
      bridgeSlug,
      clearSubmitGesture,
      onResetDrillForTwin,
      questionAutoTransfer,
      questionDifficulty,
      questionIndex,
      seedBase,
      transfer,
    ],
  );

  const handleRescueComplete = useCallback(
    (payload: { prereqNodeId: string; totalResponseMs: number }) => {
      const result = applyPrereqRescueCompletion(state, payload);
      commitState(result.state, [result.event]);
      onAddSessionXp(result.xpAwarded);
      setConsecutiveMisses(0);
      setConsecutiveUnassistedMisses(0);
    },
    [commitState, onAddSessionXp, state],
  );

  const handleReturnFromRescue = useCallback(
    (activeProblem: GeneratedProblem, wasWrongAttempt: boolean) => {
      setActiveRescueTarget(null);
      setConsecutiveMisses(0);
      setConsecutiveUnassistedMisses(0);
      launchFreshTwin(activeProblem, wasWrongAttempt);
    },
    [launchFreshTwin],
  );

  const clearForNextQuestion = useCallback(() => {
    twinRequestId.current += 1;
    setTwin(null);
    setTwinTransferTag(null);
    setActiveRescueTarget(null);
  }, []);

  return {
    twin,
    twinTransferTag,
    pendingReclaim,
    consecutiveMisses,
    consecutiveUnassistedMisses,
    activeRescueTarget,
    rescueSalt,
    consumePendingReclaim,
    recordHit,
    recordMiss,
    launchFreshTwin,
    handleRescueComplete,
    handleReturnFromRescue,
    clearForNextQuestion,
  };
}
