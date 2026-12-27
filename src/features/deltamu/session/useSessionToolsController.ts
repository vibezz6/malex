"use client";

import { useCallback, useEffect, useState } from "react";
import { pinNote, readNotes, saveNote } from "@/features/prep/study";
import { awardCodexPinXp, CODEX_PIN_XP } from "../copilotClient";
import type { DifficultyLevel } from "../difficulty";
import {
  parseSeedFromProblemId,
  readFlaggedProblems,
  upsertFlaggedProblem,
} from "../flaggedProblems";
import { isSoundMuted, setSoundMuted } from "../soundEngine";
import type { DeltaMuState, GeneratedProblem, KnowledgeNode, StudyEvent } from "../types";
import type { WorkbenchTab } from "../workbenchPrefs";
import { EMPTY_SESSION_PROBLEM } from "./useSessionProblem";

export interface UseSessionToolsControllerArgs {
  state: DeltaMuState;
  commitState: (next: DeltaMuState, events?: StudyEvent[]) => void;
  onAddSessionXp: (xp: number) => void;
  activeNodeId: string | undefined;
  activeNode: KnowledgeNode | undefined;
  problem: GeneratedProblem;
  questionDifficulty: DifficultyLevel;
  typed: string;
  feedbackUserAnswer: string | null;
  isQuiz: boolean;
  scratchpadOpen: boolean;
  workbenchTab: WorkbenchTab;
  setScratchpadOpen: (open: boolean) => void;
  setWorkbenchTab: (tab: WorkbenchTab) => void;
  toggleScratchpad: () => void;
}

export interface SessionToolsController {
  soundMuted: boolean;
  toggleSoundMute: () => void;
  codexAhaText: string | null;
  showCodexAha: boolean;
  hideCodexAha: () => void;
  savedTakeawayKey: string | null;
  saveTakeaway: (takeawayKey: string, noteBody: string) => void;
  handleCodexPin: (pinText: string, pinKey: string) => void;
  flaggedIds: Set<string>;
  flagNoteDraft: string;
  flagNoteStatus: string | null;
  setFlagNoteDraft: (value: string) => void;
  setFlagNoteStatus: (status: string | null) => void;
  saveFlag: (note: string) => void;
  openCopilotDrawer: () => void;
  openExamplesDrawer: () => void;
  toggleTutorDrawer: () => void;
  toggleVisualDrawer: () => void;
  toggleReferenceDrawer: () => void;
  toggleScratchpadDrawer: () => void;
}

/**
 * Owns auxiliary study-studio tools: problem flagging, saved study notes & takeaways,
 * studio audio mute preference, and Scratchpad/Tutor/Examples drawer coordination.
 */
export function useSessionToolsController({
  state,
  commitState,
  onAddSessionXp,
  activeNodeId,
  activeNode,
  problem,
  questionDifficulty,
  typed,
  feedbackUserAnswer,
  isQuiz,
  scratchpadOpen,
  workbenchTab,
  setScratchpadOpen,
  setWorkbenchTab,
  toggleScratchpad,
}: UseSessionToolsControllerArgs): SessionToolsController {
  const [soundMuted, setSoundMutedState] = useState(false);
  const [codexAhaText, setCodexAhaText] = useState<string | null>(null);
  const [showCodexAha, setShowCodexAha] = useState(true);
  const [savedTakeawayKey, setSavedTakeawayKey] = useState<string | null>(null);
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(() => new Set());
  const [flagNoteDraft, setFlagNoteDraft] = useState("");
  const [flagNoteStatus, setFlagNoteStatus] = useState<string | null>(null);

  useEffect(() => {
    setSoundMutedState(isSoundMuted());
    setFlaggedIds(new Set(readFlaggedProblems().map((item) => item.id)));
  }, []);

  useEffect(() => {
    setFlagNoteDraft("");
    setFlagNoteStatus(null);
    setSavedTakeawayKey(null);
  }, [problem.id]);

  // Resurface learner's own pinned Codex Aha! note for the active node (hidden in timed quizzes)
  useEffect(() => {
    if (isQuiz || !activeNodeId) {
      setCodexAhaText(null);
      return;
    }
    const latest = readNotes().find((item) => item.topicId === activeNodeId);
    setCodexAhaText(latest?.text ?? null);
    setShowCodexAha(true);
  }, [activeNodeId, isQuiz]);

  const toggleSoundMute = useCallback(() => {
    setSoundMutedState((prev) => {
      const next = !prev;
      setSoundMuted(next);
      return next;
    });
  }, []);

  const hideCodexAha = useCallback(() => {
    setShowCodexAha(false);
  }, []);

  const saveFlag = useCallback(
    (note: string) => {
      if (!activeNodeId || problem.id === EMPTY_SESSION_PROBLEM.id) return;
      const difficulty = problem.difficulty ?? questionDifficulty;
      const next = upsertFlaggedProblem({
        id: problem.id,
        nodeId: problem.nodeId,
        patternId: problem.patternId ?? null,
        seed: parseSeedFromProblemId(problem.id, problem.nodeId, difficulty),
        difficulty,
        prompt: problem.prompt,
        answer: problem.answer,
        userAnswer: feedbackUserAnswer ?? typed,
        note,
        createdAt: Date.now(),
      });
      setFlaggedIds(new Set(next.map((item) => item.id)));
    },
    [activeNodeId, feedbackUserAnswer, problem, questionDifficulty, typed],
  );

  const handleCodexPin = useCallback(
    (pinText: string, pinKey: string) => {
      if (!activeNodeId) return;
      const outcome = awardCodexPinXp(state, activeNodeId, pinKey);
      if (outcome.awarded) {
        const latestEvent = outcome.state.events[0];
        commitState(outcome.state, latestEvent ? [latestEvent] : []);
        onAddSessionXp(CODEX_PIN_XP);
      }
      setCodexAhaText(pinText);
      setShowCodexAha(true);
    },
    [activeNodeId, commitState, onAddSessionXp, state],
  );

  const saveTakeaway = useCallback(
    (takeawayKey: string, noteBody: string) => {
      if (!activeNode) return;
      const pinText = `${activeNode.shortTitle}: ${noteBody}`;
      const saved = saveNote(pinText, null, activeNode.id);
      pinNote(saved);
      setSavedTakeawayKey(takeawayKey);
      setCodexAhaText(pinText);
      setShowCodexAha(true);
    },
    [activeNode],
  );

  const openCopilotDrawer = useCallback(() => {
    if (isQuiz) return;
    setScratchpadOpen(true);
    setWorkbenchTab("copilot");
  }, [isQuiz, setScratchpadOpen, setWorkbenchTab]);

  const openExamplesDrawer = useCallback(() => {
    setScratchpadOpen(true);
    setWorkbenchTab("reference");
  }, [setScratchpadOpen, setWorkbenchTab]);

  const toggleTutorDrawer = useCallback(() => {
    if (isQuiz) return;
    if (scratchpadOpen && workbenchTab === "copilot") {
      setScratchpadOpen(false);
    } else {
      setScratchpadOpen(true);
      setWorkbenchTab("copilot");
    }
  }, [isQuiz, scratchpadOpen, setScratchpadOpen, setWorkbenchTab, workbenchTab]);

  const toggleVisualDrawer = useCallback(() => {
    if (isQuiz) return;
    if (scratchpadOpen && workbenchTab === "lab") {
      setScratchpadOpen(false);
    } else {
      setScratchpadOpen(true);
      setWorkbenchTab("lab");
    }
  }, [isQuiz, scratchpadOpen, setScratchpadOpen, setWorkbenchTab, workbenchTab]);

  const toggleReferenceDrawer = useCallback(() => {
    if (isQuiz) return;
    if (scratchpadOpen && workbenchTab === "reference") {
      setScratchpadOpen(false);
    } else {
      setScratchpadOpen(true);
      setWorkbenchTab("reference");
    }
  }, [isQuiz, scratchpadOpen, setScratchpadOpen, setWorkbenchTab, workbenchTab]);

  const toggleScratchpadDrawer = useCallback(() => {
    if (scratchpadOpen && !isQuiz && workbenchTab === "copilot") {
      setWorkbenchTab("draw");
      return;
    }
    if (!scratchpadOpen && workbenchTab === "copilot") {
      setWorkbenchTab("draw");
      setScratchpadOpen(true);
      return;
    }
    toggleScratchpad();
  }, [isQuiz, scratchpadOpen, setScratchpadOpen, setWorkbenchTab, toggleScratchpad, workbenchTab]);

  return {
    soundMuted,
    toggleSoundMute,
    codexAhaText,
    showCodexAha,
    hideCodexAha,
    savedTakeawayKey,
    saveTakeaway,
    handleCodexPin,
    flaggedIds,
    flagNoteDraft,
    flagNoteStatus,
    setFlagNoteDraft,
    setFlagNoteStatus,
    saveFlag,
    openCopilotDrawer,
    openExamplesDrawer,
    toggleTutorDrawer,
    toggleVisualDrawer,
    toggleReferenceDrawer,
    toggleScratchpadDrawer,
  };
}
