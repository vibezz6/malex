"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import Link from "next/link";
import { MathText } from "@/features/stem/desk/StemMath";
import { getNode } from "../graph";
import {
  inlineMathCopy,
  readableMath,
  type MentorCitedNode,
  type MentorStyleMode,
  type MentorSuggestedAction,
} from "../mentorEngine";
import { FormulaClauses } from "../FormulaClauses";
import type { KnowledgeNode } from "../types";

export const MODE_LABEL: Record<MentorStyleMode, string> = {
  socratic: "Explanation",
  walkthrough: "Walkthrough",
  diagnose: "Mistake Check",
  quiz: "Practice",
};

export interface ThreadCitedNode extends MentorCitedNode {
  formula: string | null;
}

export interface ThreadMessage {
  id: string;
  role: "user" | "mentor";
  text: string;
  citedNodes?: ThreadCitedNode[];
  suggestedActions?: MentorSuggestedAction[];
  formula?: string | null;
  formulaLabel?: string | null;
  derivationSteps?: string[];
  mentorMode?: MentorStyleMode;
}

export const PILL_SECONDARY =
  "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9";

export const PILL_ACCENT =
  "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-text)] outline-none transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9";

function displaySteps(message: ThreadMessage): string[] {
  const citedId = message.citedNodes?.[0]?.id;
  const fromGraph = citedId ? getNode(citedId)?.workedExamples[0]?.steps.slice(0, 3) : undefined;
  if (fromGraph && fromGraph.length > 0) return [...fromGraph];
  return message.derivationSteps ?? [];
}

function codexText(text: string, steps: string[] | undefined): string {
  const parts = [readableMath(text)];
  if (steps && steps.length > 0) {
    parts.push(steps.map((step, index) => `${index + 1}. ${readableMath(step)}`).join("\n"));
  }
  return parts.filter((part) => part.length > 0).join("\n\n");
}

function DerivationStrip({ steps }: { steps: string[] }) {
  if (steps.length === 0) return null;
  return (
    <ol className="grid min-w-0 gap-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/70 p-4 sm:grid-cols-3">
      {steps.map((step, index) => (
        <li key={`${index}-${step.slice(0, 24)}`} className="min-w-0">
          <span className="font-mono text-[10px] tracking-[0.14em] text-[var(--accent-text)]">
            {String(index + 1).padStart(2, "0")}
          </span>
          <p className="mt-1 break-words text-sm leading-relaxed text-[var(--ink)]">
            <MathText text={inlineMathCopy(step)} />
          </p>
        </li>
      ))}
    </ol>
  );
}

export function CopyFormulaButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  async function copyFormula() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      try {
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        ok = document.execCommand("copy");
        document.body.removeChild(area);
      } catch {
        ok = false;
      }
    }
    if (!ok) return;
    setCopied(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <>
      <button
        type="button"
        aria-label="Copy formula"
        className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[var(--radius)] px-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] outline-none transition-colors hover:bg-[var(--surface)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9 sm:min-w-0"
        onClick={() => void copyFormula()}
      >
        {copied ? "Copied" : "Copy"}
      </button>
      <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {copied ? "Formula copied to clipboard." : ""}
      </span>
    </>
  );
}

export function FormulaWell({ formula, label }: { formula: string; label: string }) {
  return (
    <div className="min-w-0 overflow-x-auto rounded-[var(--radius)] border-l-2 border-[var(--accent)] bg-[var(--surface-2)] px-4 py-3">
      <FormulaClauses
        formula={formula}
        className="atelier-serif flex min-w-0 flex-wrap items-baseline gap-x-5 gap-y-2 text-lg text-[var(--ink)] sm:text-xl"
      />
      <span className="mt-1.5 flex items-center justify-between gap-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
          {label}
        </span>
        <CopyFormulaButton text={formula} />
      </span>
    </div>
  );
}

export interface MentorMessageCardProps {
  message: ThreadMessage;
  focusNode: KnowledgeNode;
  isLatestUserTurn: boolean;
  latestTurnRef: RefObject<HTMLElement | null>;
  isSaved: boolean;
  onSimplerHint: () => void;
  onSaveNote: (body: string, topicId: string, messageId: string) => void;
}

export function MentorMessageCard({
  message,
  focusNode,
  isLatestUserTurn,
  latestTurnRef,
  isSaved,
  onSimplerHint,
  onSaveNote,
}: MentorMessageCardProps) {
  if (message.role === "user") {
    return (
      <article
        ref={isLatestUserTurn ? latestTurnRef : undefined}
        className="ml-auto min-w-0 max-w-[85%] scroll-mt-20 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface-2)] px-4 py-3"
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
          You
        </p>
        <p className="atelier-serif mt-1 break-words text-base leading-relaxed text-[var(--ink)]">
          <MathText text={inlineMathCopy(message.text)} />
        </p>
      </article>
    );
  }

  const primaryCited = message.citedNodes?.[0];
  const primaryNode = primaryCited ? getNode(primaryCited.id) : focusNode;
  const practiceHref = primaryNode
    ? `/session/${primaryNode.id}`
    : (message.suggestedActions?.[0]?.href ?? "/today");
  const practiceLabel = primaryNode
    ? `Practice ${primaryNode.shortTitle} →`
    : (message.suggestedActions?.[0]?.label ?? "Practice topic →");

  return (
    <article className="min-w-0 space-y-4 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)] sm:p-6">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
        Math Tutor
        {message.mentorMode ? ` · ${MODE_LABEL[message.mentorMode]}` : ""}
      </p>
      <p className="break-words text-sm leading-relaxed text-[var(--ink)]">
        <MathText text={inlineMathCopy(message.text)} />
      </p>
      {message.formula ? (
        <FormulaWell formula={message.formula} label={message.formulaLabel ?? "Core formula"} />
      ) : null}
      <DerivationStrip steps={displaySteps(message)} />

      <div className="flex flex-wrap items-center gap-2 pt-1" aria-label="Quick follow-up actions">
        <button type="button" className={PILL_SECONDARY} onClick={onSimplerHint}>
          Simpler hint
        </button>

        {isSaved ? (
          <>
            <Link href="/notebook?tab=notes" className={PILL_SECONDARY}>
              Saved to Notes
            </Link>
            <span role="status" aria-live="polite" className="sr-only">
              Saved to My Notes.
            </span>
          </>
        ) : (
          <button
            type="button"
            aria-pressed={false}
            className={PILL_SECONDARY}
            onClick={() => {
              const body = codexText(message.text, message.derivationSteps).trim();
              if (!body) return;
              onSaveNote(body, message.citedNodes?.[0]?.id ?? focusNode.id, message.id);
            }}
          >
            Save to Notes
          </button>
        )}

        <Link href={practiceHref} className={PILL_ACCENT}>
          {practiceLabel}
        </Link>
      </div>
    </article>
  );
}
