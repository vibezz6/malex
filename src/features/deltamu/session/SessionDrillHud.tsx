"use client";

import {
  BookOpen,
  Flag,
  PenTool,
  Sparkles,
  Timer,
  Volume2,
  VolumeX,
} from "lucide-react";
import { preloadCopilotPad, ScratchpadToggle } from "../MathWorkbench";
import { formatQuizCountdown, type WholeQuizClock } from "../quizClock";
import { KeyboardShortcutsPopover } from "./KeyboardShortcutsPopover";
import { StudioHud, type StudioMobileAction } from "./SessionChrome";

export interface SessionDrillHudProps {
  progressPct: number;
  segmentedKp: boolean;
  isQuiz: boolean;
  wholeClock: WholeQuizClock;
  canViewExamples: boolean;
  canUseCopilot: boolean;
  canFlagProblem: boolean;
  tutorDrawerOpen: boolean;
  scratchpadDrawerActive: boolean;
  soundMuted: boolean;
  onOpenExamples: () => void;
  onToggleTutor: () => void;
  onToggleScratchpad: () => void;
  onToggleSound: () => void;
  onFlagProblem: () => void;
  shortcutsOpen?: boolean;
  onShortcutsOpenChange?: (next: boolean) => void;
}

export function SessionDrillHud({
  progressPct,
  segmentedKp,
  isQuiz,
  wholeClock,
  canViewExamples,
  canUseCopilot,
  canFlagProblem,
  tutorDrawerOpen,
  scratchpadDrawerActive,
  soundMuted,
  onOpenExamples,
  onToggleTutor,
  onToggleScratchpad,
  onToggleSound,
  onFlagProblem,
  shortcutsOpen = false,
  onShortcutsOpenChange,
}: SessionDrillHudProps) {
  const mobileActions: StudioMobileAction[] = [
    {
      id: "scratchpad",
      label: scratchpadDrawerActive ? "Hide Scratchpad" : "Scratchpad",
      icon: <PenTool className="h-3.5 w-3.5 shrink-0" aria-hidden />,
      active: scratchpadDrawerActive,
      onClick: onToggleScratchpad,
    },
    ...(canUseCopilot
      ? [
          {
            id: "copilot",
            label: "Math Tutor",
            icon: <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />,
            active: tutorDrawerOpen,
            onClick: onToggleTutor,
          },
        ]
      : []),
    ...(canViewExamples
      ? [
          {
            id: "examples",
            label: "View Examples",
            icon: <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden />,
            onClick: onOpenExamples,
          },
        ]
      : []),
    ...(canFlagProblem
      ? [
          {
            id: "flag",
            label: "Flag problem",
            icon: <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden />,
            onClick: onFlagProblem,
          },
        ]
      : []),
  ];

  return (
    <StudioHud
      progressPct={progressPct}
      segmentedKp={segmentedKp}
      timerBadge={
        isQuiz ? (
          <span
            role="timer"
            aria-label="Quiz time remaining"
            title={
              wholeClock.overtime
                ? "Over suggested quiz time — finish at your own pace"
                : "Whole-quiz suggested time remaining"
            }
            className={
              wholeClock.overtime
                ? "tabular inline-flex shrink-0 items-center gap-1 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ochre)_45%,var(--hairline))] bg-[var(--surface)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--ochre)]"
                : wholeClock.urgent
                  ? "tabular inline-flex shrink-0 items-center gap-1 rounded-[var(--radius)] border border-[var(--ochre)] bg-[var(--surface)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--ochre)]"
                  : "tabular inline-flex shrink-0 items-center gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--ink)]"
            }
          >
            <Timer className="h-3 w-3" aria-hidden />
            {wholeClock.overtime ? "Overtime" : formatQuizCountdown(wholeClock.remainingMs)}
          </span>
        ) : undefined
      }
      desktopActions={
        <>
          {canViewExamples ? (
            <button
              type="button"
              onClick={onOpenExamples}
              aria-label="View Examples"
              className="inline-flex min-h-9 shrink-0 items-center rounded-[var(--radius)] px-2.5 text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] tablet-touch:min-h-11 tablet-touch:min-w-11"
            >
              Examples
            </button>
          ) : null}
          {canUseCopilot ? (
            <button
              type="button"
              onPointerEnter={preloadCopilotPad}
              onFocus={preloadCopilotPad}
              onClick={onToggleTutor}
              aria-label="Open Tutor"
              aria-pressed={tutorDrawerOpen}
              className={
                tutorDrawerOpen
                  ? "inline-flex min-h-9 shrink-0 items-center gap-1 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_40%,var(--hairline))] bg-[var(--accent-soft)] px-2.5 text-xs font-medium text-[var(--accent-text)] transition-colors tablet-touch:min-h-11 tablet-touch:min-w-11"
                  : "inline-flex min-h-9 shrink-0 items-center gap-1 rounded-[var(--radius)] px-2.5 text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] tablet-touch:min-h-11 tablet-touch:min-w-11"
              }
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>Tutor</span>
            </button>
          ) : null}
          <ScratchpadToggle pressed={scratchpadDrawerActive} onClick={onToggleScratchpad} />
          {onShortcutsOpenChange ? (
            <KeyboardShortcutsPopover
              open={shortcutsOpen}
              onOpenChange={onShortcutsOpenChange}
              isQuiz={isQuiz}
            />
          ) : null}
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundMuted ? "Unmute studio audio" : "Mute studio audio"}
            title={soundMuted ? "Unmute chimes" : "Mute chimes"}
            className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-[var(--radius)] px-2 text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] tablet-touch:min-h-11 tablet-touch:min-w-11"
          >
            {soundMuted ? (
              <VolumeX className="h-3.5 w-3.5 shrink-0" aria-hidden />
            ) : (
              <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
            )}
          </button>
          {canFlagProblem ? (
            <button
              type="button"
              onClick={onFlagProblem}
              aria-label="Flag problem"
              className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-[var(--radius)] px-2 text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] tablet-touch:min-h-11 tablet-touch:min-w-11"
            >
              <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden />
            </button>
          ) : null}
        </>
      }
      mobileActions={mobileActions}
    />
  );
}
