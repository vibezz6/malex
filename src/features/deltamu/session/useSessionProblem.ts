"use client";

import { useEffect, useRef, useState } from "react";
import type { DifficultyLevel } from "../difficulty";
import {
  loadProblemAsync,
  loadSentinelBossProblemAsync,
  loadTransferOrBridgeProblemAsync,
  preloadNodeBundle,
  tryGenerateLoadedProblem,
} from "../problemLoader";
import { drillProblemSeed } from "../quickCheckSeeds";
import type { SentinelBossSlot, SynthesizedSkillTag } from "../sentinels";
import type { TransferTagInfo } from "../transferRegistry";
import type { GeneratedProblem, MathTier } from "../types";

export const EMPTY_SESSION_PROBLEM: GeneratedProblem = {
  id: "empty",
  nodeId: "",
  prompt: "",
  answer: "",
  acceptableAnswers: [],
  choices: [],
  hint: "",
  steps: [],
  targetSeconds: 30,
};

export interface SessionProblemBundle {
  problem: GeneratedProblem;
  synthesizedSkills: SynthesizedSkillTag[];
  synthesisSource: "synthesis" | "fallback" | null;
  transferTag: TransferTagInfo | null;
}

const EMPTY_BUNDLE: SessionProblemBundle = {
  problem: EMPTY_SESSION_PROBLEM,
  synthesizedSkills: [],
  synthesisSource: null,
  transferTag: null,
};

const FORCED_OPENER_PATTERN: Record<string, string> = {
  "derivatives-power-chain": "difference-quotient",
  "limits-continuity": "canceled-limit",
  "definite-integrals": "ftc-both-bounds",
  "derivative-applications": "interval-extremum",
};

interface UseSessionProblemArgs {
  activeNodeId: string | undefined;
  nextQueuedNodeId?: string;
  seedBase: number;
  questionIndex: number;
  questionDifficulty: DifficultyLevel;
  mode: "lesson" | "review" | "quiz" | "slips";
  isBoss: boolean;
  quizTier: MathTier | undefined;
  activeBossSlot: SentinelBossSlot | undefined;
  isQuiz: boolean;
  isSlips: boolean;
  isInterleaved: boolean;
  pinnedPatternId: string | null | undefined;
  activeSlipPatternId: string | undefined;
  transfer: boolean;
  bridgeSlug: string | undefined;
  questionAutoTransfer: boolean;
}

function buildSyncFastPath(args: UseSessionProblemArgs): SessionProblemBundle | null {
  const {
    activeNodeId,
    seedBase,
    questionIndex,
    questionDifficulty,
    mode,
    isBoss,
    isQuiz,
    isSlips,
    isInterleaved,
    pinnedPatternId,
    activeSlipPatternId,
    transfer,
    bridgeSlug,
    questionAutoTransfer,
  } = args;

  if (!activeNodeId) return EMPTY_BUNDLE;
  if (isBoss || transfer || bridgeSlug || questionAutoTransfer) return null;

  const problemSeed = drillProblemSeed(seedBase, activeNodeId, questionIndex);
  const opensForcedPattern =
    !isQuiz &&
    !isSlips &&
    !isInterleaved &&
    ((mode === "lesson" && questionIndex === 0) ||
      (mode === "review" && questionIndex % 3 === 0));
  const patternId =
    (pinnedPatternId ?? undefined) ??
    (isSlips ? activeSlipPatternId : undefined) ??
    (opensForcedPattern ? FORCED_OPENER_PATTERN[activeNodeId] : undefined);

  const problem = tryGenerateLoadedProblem(activeNodeId, problemSeed, questionDifficulty, patternId);
  if (!problem) return null;
  return {
    problem,
    synthesizedSkills: [],
    synthesisSource: null,
    transferTag: null,
  };
}

/**
 * Lazily resolves the active session problem from unit/wave-partitioned async chunks
 * while keeping already-loaded chunks 100% synchronous (0ms) and preloading the next
 * queued topic in the background.
 */
export function useSessionProblem(args: UseSessionProblemArgs): {
  bundle: SessionProblemBundle;
  loading: boolean;
} {
  const syncBundle = buildSyncFastPath(args);
  const [asyncState, setAsyncState] = useState<{
    key: string;
    bundle: SessionProblemBundle;
  } | null>(null);
  const reqIdRef = useRef(0);

  const requestKey = [
    args.activeNodeId ?? "",
    args.seedBase,
    args.questionIndex,
    args.questionDifficulty,
    args.mode,
    args.isBoss ? `boss:${args.quizTier ?? ""}:${args.activeBossSlot?.segment ?? ""}` : "",
    (args.pinnedPatternId ?? undefined) ?? "",
    args.activeSlipPatternId ?? "",
    args.transfer || args.questionAutoTransfer ? "transfer" : "",
    args.bridgeSlug ?? "",
  ].join("|");

  // Warm the next queued node in the background so advancing is instant.
  useEffect(() => {
    if (args.nextQueuedNodeId) {
      preloadNodeBundle(args.nextQueuedNodeId);
    }
  }, [args.nextQueuedNodeId]);

  useEffect(() => {
    if (syncBundle !== null || !args.activeNodeId) return;

    const myReq = ++reqIdRef.current;
    let cancelled = false;

    const problemSeed = drillProblemSeed(args.seedBase, args.activeNodeId, args.questionIndex);
    const opensForcedPattern =
      !args.isQuiz &&
      !args.isSlips &&
      !args.isInterleaved &&
      ((args.mode === "lesson" && args.questionIndex === 0) ||
        (args.mode === "review" && args.questionIndex % 3 === 0));
    const patternId =
      args.pinnedPatternId ??
      (args.isSlips ? args.activeSlipPatternId : undefined) ??
      (opensForcedPattern ? FORCED_OPENER_PATTERN[args.activeNodeId] : undefined);

    const resolve = async (): Promise<SessionProblemBundle> => {
      if (args.isBoss && args.quizTier && args.activeBossSlot) {
        const bossResult = await loadSentinelBossProblemAsync({
          tier: args.quizTier,
          slot: args.activeBossSlot,
          seed: problemSeed,
        });
        return {
          problem: bossResult.problem,
          synthesizedSkills: bossResult.synthesizedSkills,
          synthesisSource: bossResult.source,
          transferTag: null,
        };
      }
      if (args.transfer || args.bridgeSlug || args.questionAutoTransfer) {
        const transferResult = await loadTransferOrBridgeProblemAsync({
          nodeId: args.activeNodeId!,
          seed: problemSeed,
          difficulty: args.questionDifficulty,
          patternId,
          transfer: args.transfer || args.questionAutoTransfer,
          bridgeSlug: args.bridgeSlug,
        });
        return {
          problem: transferResult.problem,
          synthesizedSkills: [],
          synthesisSource: null,
          transferTag: transferResult.tag,
        };
      }
      const problem = await loadProblemAsync(
        args.activeNodeId!,
        problemSeed,
        args.questionDifficulty,
        patternId,
      );
      return {
        problem,
        synthesizedSkills: [],
        synthesisSource: null,
        transferTag: null,
      };
    };

    void resolve().then((resolved) => {
      if (cancelled || reqIdRef.current !== myReq) return;
      setAsyncState({ key: requestKey, bundle: resolved });
    });

    return () => {
      cancelled = true;
    };
  }, [
    args.activeBossSlot,
    args.activeNodeId,
    args.activeSlipPatternId,
    args.bridgeSlug,
    args.isBoss,
    args.isInterleaved,
    args.isQuiz,
    args.isSlips,
    args.mode,
    args.pinnedPatternId,
    args.questionAutoTransfer,
    args.questionDifficulty,
    args.questionIndex,
    args.quizTier,
    args.seedBase,
    args.transfer,
    requestKey,
    syncBundle,
  ]);

  if (syncBundle !== null) {
    return { bundle: syncBundle, loading: false };
  }
  if (asyncState && asyncState.key === requestKey) {
    return { bundle: asyncState.bundle, loading: false };
  }
  return { bundle: EMPTY_BUNDLE, loading: Boolean(args.activeNodeId) };
}
