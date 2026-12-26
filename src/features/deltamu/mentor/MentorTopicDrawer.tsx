"use client";

import type { RefObject } from "react";
import Link from "next/link";
import { MathText } from "@/features/stem/desk/StemMath";
import { getNode, getNodeStatus } from "../graph";
import { inlineMathCopy } from "../mentorEngine";
import { FormulaClauses } from "../FormulaClauses";
import type { DeltaMuState, KnowledgeNode, MistakeSlip } from "../types";
import { CopyFormulaButton } from "./MentorMessageCard";

function formulaCards(node: KnowledgeNode | undefined): { id: string; label: string; formula: string }[] {
  if (!node) return [];
  const cards: { id: string; label: string; formula: string }[] = [];
  if (node.formula) cards.push({ id: node.id, label: node.shortTitle, formula: node.formula });
  for (const prerequisiteId of node.prerequisites) {
    const prerequisite = getNode(prerequisiteId);
    if (!prerequisite?.formula) continue;
    cards.push({ id: prerequisite.id, label: prerequisite.shortTitle, formula: prerequisite.formula });
  }
  return cards;
}

export interface MentorTopicDrawerProps {
  railRef: RefObject<HTMLElement | null>;
  focusNode: KnowledgeNode;
  focusSlip: MistakeSlip | null;
  state: DeltaMuState;
  pinnedId: string | null;
  repairIds: ReadonlySet<string>;
  topicQueryText: string;
  showLocked: boolean;
  topicGroups: {
    unlocked: KnowledgeNode[];
    locked: KnowledgeNode[];
  };
  onTopicQueryChange: (value: string) => void;
  onToggleShowLocked: () => void;
  onSelectTopic: (nodeId: string, isPinned: boolean) => void;
  onClose: () => void;
}

export function MentorTopicDrawer({
  railRef,
  focusNode,
  focusSlip,
  state,
  pinnedId,
  repairIds,
  topicQueryText,
  showLocked,
  topicGroups,
  onTopicQueryChange,
  onToggleShowLocked,
  onSelectTopic,
  onClose,
}: MentorTopicDrawerProps) {
  const references = formulaCards(focusNode);
  const workedExample = focusNode.workedExamples[0] ?? null;
  const topicCount = topicGroups.unlocked.length + topicGroups.locked.length;

  const renderTopicItem = (node: KnowledgeNode) => {
    const status = getNodeStatus(node.id, state.mastery);
    const repair = repairIds.has(node.id);
    const tone = repair
      ? "text-[var(--warn)]"
      : status === "locked"
        ? "text-[var(--muted)]"
        : status === "available" || status === "learning"
          ? "text-[var(--accent-text)]"
          : "text-[var(--ink)]";
    const badge = repair
      ? "Needs practice"
      : status === "locked"
        ? "Locked"
        : status === "mastered"
          ? "Mastered"
          : "Ready";
    const isPinned = pinnedId === node.id;
    return (
      <li
        key={node.id}
        className={`flex min-w-0 items-center justify-between gap-2 rounded-[var(--radius)] px-2.5 py-1.5 ${
          isPinned ? "bg-[var(--accent-soft)]" : "hover:bg-[var(--surface-2)]"
        }`}
      >
        <span className={`min-w-0 truncate text-sm ${tone}`}>{node.shortTitle}</span>
        <span className="flex shrink-0 items-center gap-2">
          <span className={`font-mono text-[10px] ${tone}`}>{badge}</span>
          <button
            type="button"
            aria-pressed={isPinned}
            aria-label={isPinned ? `Selected ${node.shortTitle}` : `Select ${node.shortTitle}`}
            className={
              isPinned
                ? "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-[var(--accent)] px-3 font-mono text-[10px] text-[var(--accent-fg)] outline-none focus-visible:shadow-[var(--focus-ring)] sm:min-h-9 sm:min-w-0 sm:px-2.5"
                : "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-[10px] text-[var(--muted)] outline-none hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9 sm:min-w-0 sm:px-2.5"
            }
            onClick={() => onSelectTopic(node.id, isPinned)}
          >
            {isPinned ? "Selected" : "Choose"}
          </button>
        </span>
      </li>
    );
  };

  return (
    <aside
      ref={railRef}
      id="mentor-formula-drawer"
      role="dialog"
      aria-modal="false"
      tabIndex={-1}
      className="overscroll-contain max-h-[48vh] space-y-5 overflow-y-auto rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4 shadow-[var(--sheet-shadow)] outline-none sm:p-5"
      aria-label="Formulas and topic picker"
    >
      <div className="flex items-center justify-between gap-3 border-b border-[var(--hairline)] pb-2.5">
        <p className="os-kicker text-[var(--muted)]">Formulas &amp; Topics</p>
        <button
          type="button"
          aria-label="Close formulas and topics"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base text-[var(--muted)] outline-none transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:h-8 sm:w-8"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      {focusSlip ? (
        <section
          aria-label="Active mistake"
          className="space-y-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3.5"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--warn)]">
            Recent mistake
          </p>
          <p className="text-sm leading-relaxed text-[var(--ink)]">
            <MathText text={inlineMathCopy(focusSlip.diagnosis)} />
          </p>
          <Link
            href="/session/slips"
            className="inline-flex min-h-11 items-center text-xs font-medium text-[var(--accent-text)] underline underline-offset-4 sm:min-h-9"
          >
            Practice Mistakes →
          </Link>
        </section>
      ) : null}

      <div className="grid gap-5 md:grid-cols-2">
        <section className="space-y-2.5" aria-label="Key formulas">
          <h2 className="os-kicker text-[var(--muted)]">Key formula</h2>
          {references.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">This topic has no stored formula yet.</p>
          ) : (
            <ul className="space-y-2">
              {references.map((card) => (
                <li
                  key={card.id}
                  className="min-w-0 overflow-x-auto rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                      {card.label}
                    </p>
                    <CopyFormulaButton text={card.formula} />
                  </div>
                  <FormulaClauses
                    formula={card.formula}
                    className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1.5 text-base text-[var(--ink)]"
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        {workedExample ? (
          <section className="space-y-2.5" aria-label="Worked example">
            <h2 className="os-kicker text-[var(--muted)]">Worked example</h2>
            <p className="text-sm font-medium leading-relaxed text-[var(--ink)]">
              <MathText text={inlineMathCopy(workedExample.prompt)} />
            </p>
            <ol className="space-y-2">
              {workedExample.steps.slice(0, 3).map((step, index) => (
                <li key={`${index}-${step.slice(0, 24)}`} className="flex min-w-0 gap-2.5">
                  <span className="shrink-0 font-mono text-[10px] leading-5 tracking-[0.14em] text-[var(--accent-text)]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <p className="min-w-0 break-words text-sm leading-relaxed text-[var(--ink)]">
                    <MathText text={inlineMathCopy(step)} />
                  </p>
                </li>
              ))}
            </ol>
          </section>
        ) : null}
      </div>

      <section
        className="space-y-2.5 border-t border-[var(--hairline)] pt-4"
        aria-label="Choose a topic"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="os-kicker text-[var(--muted)]">Choose a topic</h2>
          <div className="flex items-center gap-3">
            <span className="font-mono text-[10px] text-[var(--muted)]">
              {`${topicCount} ${topicCount === 1 ? "topic" : "topics"}`}
            </span>
            <button
              type="button"
              aria-pressed={showLocked}
              className="inline-flex min-h-11 items-center font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] underline underline-offset-4 outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-8"
              onClick={onToggleShowLocked}
            >
              {showLocked ? "Unlocked only" : "Show locked topics"}
            </button>
          </div>
        </div>
        <input
          type="search"
          value={topicQueryText}
          onChange={(event) => onTopicQueryChange(event.target.value)}
          placeholder="Search topics…"
          aria-label="Search topics"
          className="atelier-field min-h-11 w-full min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--focus-color)] focus:bg-[var(--surface)] sm:min-h-10"
        />
        {topicGroups.unlocked.length + topicGroups.locked.length === 0 ? (
          <p className="px-2 py-2 text-sm text-[var(--muted)]">No matching topics.</p>
        ) : (
          <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
            <ul className="space-y-1">{topicGroups.unlocked.map(renderTopicItem)}</ul>
            {topicGroups.locked.length > 0 ? (
              <>
                <p className="pt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                  Upcoming
                </p>
                <ul className="space-y-1">{topicGroups.locked.map(renderTopicItem)}</ul>
              </>
            ) : null}
          </div>
        )}
      </section>
    </aside>
  );
}
