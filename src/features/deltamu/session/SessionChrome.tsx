"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { Flame, MoreHorizontal } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { getNode } from "../graph";
import type { MathKeypadMode } from "../MathKeypad";
import type { SessionKeyTarget } from "../sessionKeys";
import type { QuizTopicDiagnostic } from "../taskFeed";
import type { CommonTrapNote, FireCreditDetail, GeneratedProblem } from "../types";

const MATH_SYNTAX_PATTERN = /[\\^/_*+()=<>√π]|sqrt|pi/i;

export function shouldShowAnswerPreview(value: string): boolean {
  return MATH_SYNTAX_PATTERN.test(value);
}

const NUMERIC_FORMAT_CONSTRAINTS = new Set([
  "simplified-fraction",
  "decimal",
  "place-sum",
  "evaluated-integer",
  "evaluated-decimal",
]);

/**
 * Context-aware keypad selector driven by the expected answer shape & format constraint
 * rather than blindly dumping 16 algebra/trig symbols onto simple numeric answers at Tier 3+.
 */
const NUMERIC_TUPLE_RE =
  /^\(\s*-?\d+(?:\.\d+|\/\d+)?\s*(?:,\s*-?\d+(?:\.\d+|\/\d+)?\s*)+\)$/;

export function keypadModeForProblem(
  tier: number | undefined,
  problem: GeneratedProblem,
): MathKeypadMode {
  void tier;
  const answer = (problem.answer ?? "").trim();
  if (NUMERIC_TUPLE_RE.test(answer)) return "tuple";

  const needsAdvanced =
    /sin|cos|tan|ln|log|∞|±|\bi\b|e\^|[|,]/i.test(answer) ||
    problem.formatConstraint === "standard-complex" ||
    problem.formatConstraint === "exact-trig" ||
    problem.formatConstraint === "exact-radian";
  if (needsAdvanced) return "full";

  const needsAlgebra =
    /[a-zA-Z^√π<>≥≤=:]/.test(answer) ||
    (problem.formatConstraint !== undefined &&
      !NUMERIC_FORMAT_CONSTRAINTS.has(problem.formatConstraint));
  if (needsAlgebra) return "algebra";

  return "arithmetic";
}

export function describeKeyTarget(target: EventTarget | null): SessionKeyTarget | null {
  if (!(target instanceof HTMLElement)) return null;
  const insideLinkOrButton = target.closest("a, button") !== null;
  const insideWorkbench = target.closest("[data-workbench]") !== null;
  const insideFlagNote = target.closest("[data-flag-note]") !== null;
  if (target instanceof HTMLInputElement) {
    return {
      tagName: target.tagName,
      inputType: target.type,
      isContentEditable: target.isContentEditable,
      insideLinkOrButton,
      insideWorkbench,
      insideFlagNote,
    };
  }
  return {
    tagName: target.tagName,
    isContentEditable: target.isContentEditable,
    insideLinkOrButton,
    insideWorkbench,
    insideFlagNote,
  };
}

export function FlagProblemBar({
  flagged,
  note,
  noteStatus,
  onNoteChange,
  onSaveNote,
}: {
  flagged: boolean;
  note: string;
  noteStatus: string | null;
  onFlag: () => void;
  onNoteChange: (value: string) => void;
  onSaveNote: () => void;
}) {
  if (!flagged) return null;

  return (
    <div
      data-flag-problem=""
      className="mt-5 flex min-w-0 max-w-full flex-wrap items-center gap-2 border-t border-[var(--hairline)] pt-4"
    >
      <p aria-live="polite" className="text-xs font-medium text-[var(--muted)]">
        Flagged
      </p>
      <input
        type="text"
        data-flag-note="true"
        aria-label="Flag note"
        placeholder="Optional note (what looked off?)"
        maxLength={160}
        value={note}
        onChange={(event) => onNoteChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          event.stopPropagation();
          onSaveNote();
        }}
        className="atelier-field min-h-10 min-w-0 w-full max-w-full flex-1 basis-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--focus-color)] focus:outline-none sm:basis-64 sm:w-auto"
      />
      <button
        type="button"
        onClick={onSaveNote}
        className="inline-flex min-h-10 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] tablet-touch:min-h-11"
      >
        Save note
      </button>
      {noteStatus ? (
        <p aria-live="polite" className="text-xs text-[var(--muted)]">
          {noteStatus}
        </p>
      ) : null}
    </div>
  );
}

export interface StudioMobileAction {
  id: string;
  label: string;
  icon: ReactNode;
  active?: boolean;
  onClick: () => void;
}

export function StudioHud({
  progressPct,
  segmentedKp = false,
  flowBadge,
  exitHref = "/today",
  exitLabel = "← Today",
  exitAria = "Today",
  timerBadge,
  desktopActions,
  mobileActions,
}: {
  progressPct: number;
  segmentedKp?: boolean;
  flowBadge?: ReactNode;
  exitHref?: string;
  exitLabel?: string;
  exitAria?: string;
  timerBadge?: ReactNode;
  desktopActions?: ReactNode;
  mobileActions?: StudioMobileAction[];
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pendingFocusRef = useRef<number | null>(null);
  const clampedPct = Math.max(0, Math.min(100, Math.round(progressPct)));

  useEffect(() => {
    if (!menuOpen) {
      pendingFocusRef.current = null;
      return;
    }
    const targetIdx = pendingFocusRef.current;
    if (targetIdx !== null) {
      pendingFocusRef.current = null;
      const items = itemRefs.current.filter((el): el is HTMLButtonElement => el !== null);
      if (items.length > 0) {
        const idx = targetIdx < 0 ? items.length - 1 : Math.min(targetIdx, items.length - 1);
        items[idx]?.focus();
      }
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const focusToolsItem = (index: number) => {
    const items = itemRefs.current.filter((el): el is HTMLButtonElement => el !== null);
    if (items.length === 0) return;
    items[((index % items.length) + items.length) % items.length]?.focus();
  };

  const handleToolsTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (menuOpen) focusToolsItem(0);
      else {
        pendingFocusRef.current = 0;
        setMenuOpen(true);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (menuOpen) focusToolsItem(-1);
      else {
        pendingFocusRef.current = -1;
        setMenuOpen(true);
      }
    }
  };

  const handleToolsMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = itemRefs.current.filter((el): el is HTMLButtonElement => el !== null);
    if (items.length === 0) return;
    const currentIdx = items.findIndex((el) => el === document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusToolsItem(currentIdx < 0 ? 0 : currentIdx + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      focusToolsItem(currentIdx < 0 ? items.length - 1 : currentIdx - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusToolsItem(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusToolsItem(items.length - 1);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setMenuOpen(false);
      triggerRef.current?.focus();
    } else if (event.key === "Tab") {
      setMenuOpen(false);
    }
  };

  itemRefs.current = [];

  return (
    <div className="flex h-12 w-full min-w-0 flex-nowrap items-center justify-between gap-2.5 sm:gap-4">
      <Link
        href={exitHref}
        aria-label={exitAria}
        className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[var(--radius)] px-2 text-sm font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] sm:min-h-10 sm:min-w-0 sm:justify-start tablet-touch:min-h-11 tablet-touch:min-w-11"
      >
        <span className="sm:hidden" aria-hidden>
          ←
        </span>
        <span className="hidden sm:inline">{exitLabel}</span>
      </Link>

      <div className="mx-auto flex min-w-0 flex-1 max-w-md items-center gap-2.5">
        <div
          role="progressbar"
          aria-label="Session mastery progress"
          aria-valuenow={clampedPct}
          aria-valuemin={0}
          aria-valuemax={100}
          className="relative h-2 min-w-16 flex-1 overflow-hidden rounded-full bg-[var(--sunken)]"
        >
          <div
            className={clampedPct > 0 ? "malex-rail-pulse malex-progress-glide h-full rounded-full bg-[var(--ok)]" : "malex-progress-glide h-full rounded-full bg-[var(--ok)]"}
            style={{ width: `${Math.max(clampedPct > 0 ? 6 : 0, clampedPct)}%` }}
          />
          {segmentedKp ? (
            <>
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-[35%] w-0.5 bg-[var(--bg)]/80"
              />
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-[75%] w-0.5 bg-[var(--bg)]/80"
              />
            </>
          ) : null}
        </div>
        <span className="tabular shrink-0 font-mono text-xs text-[var(--muted)]">
          {clampedPct}%
        </span>
        {flowBadge}
        {timerBadge}
      </div>

      <div className="flex shrink-0 items-center justify-end gap-1">
        {desktopActions ? (
          <div className="hidden shrink-0 flex-nowrap items-center gap-1 sm:flex">
            {desktopActions}
          </div>
        ) : null}

        {mobileActions && mobileActions.length > 0 ? (
          <div ref={menuRef} className="relative sm:hidden">
            <button
              ref={triggerRef}
              type="button"
              aria-label="Session tools"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              onKeyDown={handleToolsTriggerKeyDown}
              className={
                menuOpen
                  ? "inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_40%,var(--hairline))] bg-[var(--accent-soft)] px-3 text-xs font-medium text-[var(--accent-text)]"
                  : "inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
              }
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden />
              <span>Tools</span>
            </button>
            {menuOpen ? (
              <div
                role="menu"
                aria-label="Session tools"
                onKeyDown={handleToolsMenuKeyDown}
                className="malex-menu-enter overscroll-contain absolute right-0 top-full z-[var(--z-popover)] mt-1.5 w-44 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-1.5 shadow-[var(--sheet-hero-shadow)]"
              >
                {mobileActions.map((action, idx) => (
                  <button
                    key={action.id}
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    type="button"
                    role="menuitem"
                    tabIndex={-1}
                    onClick={() => {
                      setMenuOpen(false);
                      action.onClick();
                    }}
                    className={
                      action.active
                        ? "flex min-h-10 w-full items-center gap-2 rounded-[var(--radius)] bg-[var(--accent-soft)] px-3 text-left text-xs font-medium text-[var(--accent-text)]"
                        : "flex min-h-10 w-full items-center gap-2 rounded-[var(--radius)] px-3 text-left text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-2)]"
                    }
                  >
                    {action.icon}
                    <span>{action.label}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function refreshedMemoryTitles(nodeIds: string[]): string[] {
  return nodeIds
    .map((id) => getNode(id)?.shortTitle)
    .filter((title): title is string => Boolean(title));
}

export function refreshedMemoryLine(nodeIds: string[]): string | null {
  const titles = refreshedMemoryTitles(nodeIds);
  if (titles.length === 0) return null;
  return `Refreshed earlier memory: ${titles.join(", ")}.`;
}

export function CommonTrapCallout({ trap }: { trap?: CommonTrapNote }) {
  if (!trap) return null;
  return (
    <div className="mt-4 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ochre)_35%,var(--hairline))] bg-[var(--surface-2)]/70 p-3.5">
      <p className="text-[11px] font-medium tracking-[0.02em] text-[var(--ochre)]">
        <span className="uppercase tracking-[0.12em]">Common Mistake</span>
        {" · "}
        <span className="normal-case font-semibold">
          <MathText text={trap.title} />
        </span>
      </p>
      <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink)]">
        <span className="font-semibold">Watch out: </span>
        <MathText text={trap.wrongMove} /> — <MathText text={trap.whyItFails} />
      </p>
      <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
        <span className="font-semibold text-[var(--ok)]">Fix: </span>
        <MathText text={trap.fix} />
      </p>
    </div>
  );
}

export function FireCreditNote({
  nodeIds,
  details,
}: {
  nodeIds: string[];
  details?: FireCreditDetail[];
}) {
  const titles = refreshedMemoryTitles(nodeIds);
  const validDetails = details && details.length > 0 ? details : [];
  const refreshedCount = validDetails.length > 0 ? validDetails.length : titles.length || nodeIds.length;
  if (refreshedCount <= 0) return null;

  const heading =
    refreshedCount === 1
      ? "Also refreshed 1 earlier skill"
      : `Also refreshed ${refreshedCount} earlier skills`;

  const totalSavedMin = Math.round(
    validDetails.reduce((sum, item) => sum + item.savedReviewMinutes, 0),
  );
  const clearedCount = validDetails.filter((item) => item.clearedFromDue).length;

  return (
    <div
      data-testid="session-refreshed-skills"
      className="mt-5 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface-2)]/80 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink)]">
          <Flame className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden />
          <span>{heading}</span>
        </div>
        {totalSavedMin > 0 ? (
          <span className="tabular rounded-full border border-[color-mix(in_srgb,var(--ok)_30%,var(--hairline))] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ok)]">
            Saved ~{totalSavedMin} min{clearedCount > 0 ? ` · ${clearedCount} due cleared` : ""}
          </span>
        ) : null}
      </div>
      {validDetails.length > 0 ? (
        <ul className="mt-3 space-y-1.5">
          {validDetails.slice(0, 6).map((item, idx) => (
            <li
              key={item.nodeId}
              style={{ animationDelay: `${idx * 45}ms` }}
              className="malex-fire-cascade flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs"
            >
              <span className="font-medium text-[var(--ink)]">{item.title}</span>
              <span className="tabular flex items-center gap-2 font-mono text-[11px] text-[var(--muted)]">
                {item.deltaDays > 0 ? (
                  <span className="text-[var(--ok)]">+{item.deltaDays}d memory</span>
                ) : null}
                {item.clearedFromDue ? (
                  <span className="rounded-full bg-[color-mix(in_srgb,var(--ok)_12%,var(--surface))] px-2 py-0.5 text-[10px] font-semibold text-[var(--ok)]">
                    Cleared
                  </span>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      ) : titles.length > 0 ? (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {titles.map((title) => (
            <span
              key={title}
              className="inline-flex items-center rounded-full border border-[color-mix(in_srgb,var(--accent)_25%,var(--hairline))] bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--accent-text)]"
            >
              {title}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

const QUIZ_BAND_LABEL: Record<QuizTopicDiagnostic["band"], string> = {
  "needs-repair": "Needs Repair",
  steady: "Steady",
  fast: "Fast",
};

const QUIZ_BAND_CLASS: Record<QuizTopicDiagnostic["band"], string> = {
  "needs-repair": "text-[var(--warn)]",
  steady: "text-[var(--muted)]",
  fast: "text-[var(--ok)]",
};

export function QuizDiagnosticBreakdown({
  topics,
}: {
  topics: QuizTopicDiagnostic[];
}) {
  if (topics.length === 0) return null;
  return (
    <section
      className="mt-5 min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface-2)]/70 p-4"
      aria-label="Mastery Exam Diagnostic Breakdown"
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
        Topic Breakdown
      </p>
      <ul className="mt-3 space-y-2">
        {topics.map((topic) => (
          <li
            key={topic.nodeId}
            className="flex min-w-0 flex-col gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="break-words text-sm font-semibold text-[var(--ink)]">{topic.title}</p>
              <p className="tabular mt-0.5 font-mono text-xs text-[var(--muted)]">
                {(topic.avgResponseMs / 1000).toFixed(1)}s · {topic.correct}/{topic.attempts}
              </p>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span
                className={`font-mono text-[11px] uppercase tracking-[0.1em] ${QUIZ_BAND_CLASS[topic.band]}`}
              >
                {QUIZ_BAND_LABEL[topic.band]}
              </span>
              <Link
                href={topic.href}
                className="inline-flex min-h-10 items-center rounded-[var(--radius)] bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] tablet-touch:min-h-11"
              >
                {topic.band === "needs-repair" ? "Repair Now →" : "Practice"}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
