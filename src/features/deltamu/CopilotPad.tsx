"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, BookmarkCheck, BookmarkPlus, Send, ShieldCheck, Sparkles } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { pinNote, saveNote } from "@/features/prep/study";
import {
  buildCopilotInlineActions,
  buildProposedCodexPin,
  COPILOT_PERSONAS,
  extractCopilotDirectives,
  sanitizeStreamingMath,
  type CopilotHintTier,
  type CopilotPersona,
  type CopilotToolDirective,
  type CopilotWeakPrereq,
} from "./copilotClient";
import { playCorrectChime } from "./soundEngine";
import {
  formatRateLimitCountdown,
  parseTutorRateLimit,
  useRateLimitCooldown,
} from "./tutorRateLimit";
import type { GeneratedProblem, KnowledgeNode } from "./types";

export interface CopilotSessionContext {
  node: KnowledgeNode;
  problem: GeneratedProblem;
  userDraft: string;
  stepsPadRows?: string[];
  weakPrerequisites?: CopilotWeakPrereq[];
  matchedSlipDiagnosis?: string;
  consecutiveMisses: number;
}

interface CopilotMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  tier?: CopilotHintTier;
  persona?: CopilotPersona;
  streaming?: boolean;
  mode?: "gateway" | "deterministic";
}

const LADDER_ACTIONS: ReadonlyArray<{
  tier: CopilotHintTier;
  label: string;
  question: string;
  assistNote: string;
}> = [
  {
    tier: 1,
    label: "1 · Nudge",
    question: "Give me a gentle nudge on how to start without spoiling the steps.",
    assistNote: "No penalty",
  },
  {
    tier: 2,
    label: "2 · First Step",
    question: "Walk me through just Step 1 cleanly without revealing the final answer.",
    assistNote: "Guided",
  },
  {
    tier: 3,
    label: "3 · Similar Example",
    question: "Show me a worked example with different numbers using the same method.",
    assistNote: "Guided",
  },
];

export function CopilotPad({
  context,
  onAssist,
  onCodexPin,
  onOpenLabTab,
}: {
  context: CopilotSessionContext;
  onAssist?: (tier: CopilotHintTier) => void;
  onCodexPin?: (pinText: string, pinKey: string) => void;
  onOpenLabTab?: () => void;
}) {
  const [persona, setPersona] = useState<CopilotPersona>("coach");
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [pinnedIds, setPinnedIds] = useState<Record<string, boolean>>({});
  const { cooldownSec, startCooldown } = useRateLimitCooldown();
  const abortRef = useRef<AbortController | null>(null);
  const activeContextKey = `${context.node.id}:${context.problem.id}`;
  const prevContextKeyRef = useRef<string>(activeContextKey);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const inlineActions = useMemo(
    () => buildCopilotInlineActions(context.node.id),
    [context.node.id],
  );

  useEffect(() => {
    if (prevContextKeyRef.current !== activeContextKey) {
      prevContextKeyRef.current = activeContextKey;
      abortRef.current?.abort();
      abortRef.current = null;
      setStreaming(false);
      setErrorText(null);
      setMessages((prev) =>
        prev.filter((m) => !(m.streaming && m.text.trim().length === 0)),
      );
    }
  }, [activeContextKey]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
  }, [messages]);

  async function askCopilot(promptText: string, hintTier: CopilotHintTier, displayLabel?: string) {
    const trimmed = promptText.trim();
    if (!trimmed || streaming || cooldownSec > 0) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (hintTier >= 2) {
      onAssist?.(hintTier);
    }

    const userMsgId = `u-${Date.now().toString(36)}`;
    const assistantMsgId = `a-${(Date.now() + 1).toString(36)}`;

    setErrorText(null);
    setStreaming(true);
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: "user", text: displayLabel ?? trimmed, tier: hintTier },
      { id: assistantMsgId, role: "assistant", text: "", tier: hintTier, persona, streaming: true },
    ]);

    try {
      const response = await fetch("/api/mentor/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          nodeId: context.node.id,
          problemPrompt: context.problem.prompt,
          problemHint: context.problem.hint,
          firstStep: context.problem.steps[0],
          userDraft: context.userDraft.trim() || undefined,
          stepsPadRows:
            context.stepsPadRows && context.stepsPadRows.length > 0
              ? context.stepsPadRows.slice(0, 8)
              : undefined,
          weakPrerequisites:
            context.weakPrerequisites && context.weakPrerequisites.length > 0
              ? context.weakPrerequisites.slice(0, 4)
              : undefined,
          matchedSlipDiagnosis: context.matchedSlipDiagnosis,
          consecutiveMisses: context.consecutiveMisses,
          hintTier,
          persona,
          question: trimmed,
        }),
      });

      if (!response.ok) {
        const errPayload = (await response.json().catch(() => null)) as {
          error?: string;
          retryAfterSec?: unknown;
        } | null;
        const parsed = parseTutorRateLimit(response, errPayload);
        if (parsed.isRateLimited) {
          startCooldown(parsed.retryAfterSec);
          setErrorText(null);
          setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId));
          return;
        }
        throw new Error(parsed.message);
      }

      const modeHeader = response.headers.get("X-Malex-Copilot-Mode");
      const mode: "gateway" | "deterministic" =
        modeHeader === "gateway" ? "gateway" : "deterministic";

      if (!response.body) {
        const fullText = await response.text();
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId ? { ...m, text: fullText, streaming: false, mode } : m,
          ),
        );
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        const snap = accumulated;
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantMsgId ? { ...m, text: snap, mode } : m)),
        );
      }
      accumulated += decoder.decode();

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? { ...m, text: accumulated.trim(), streaming: false, mode }
            : m,
        ),
      );
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") {
        setMessages((prev) =>
          prev.filter((m) => !(m.id === assistantMsgId && m.text.trim().length === 0)),
        );
        return;
      }
      setErrorText(err instanceof Error ? err.message : "Could not reach Math Tutor right now.");
      setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId));
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setStreaming(false);
      }
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (!q || streaming || cooldownSec > 0) return;
    setQuestion("");
    // Free-form questions use Tier 2 (guided coaching) and mark assisted so mastery stays honest
    void askCopilot(q, 2);
  }

  function handlePinAha(msg: CopilotMessage, cleanText: string, proposedNote?: string) {
    if (pinnedIds[msg.id]) return;
    const pinText = proposedNote
      ? `${context.node.shortTitle}: ${proposedNote}`
      : buildProposedCodexPin(context.node.id, cleanText, context.matchedSlipDiagnosis);
    const saved = saveNote(pinText, null, context.node.id);
    pinNote(saved);
    setPinnedIds((prev) => ({ ...prev, [msg.id]: true }));
    playCorrectChime(3, true);
    onCodexPin?.(pinText, msg.id);
  }

  return (
    <div className="flex min-w-0 flex-col gap-3" aria-label="Math Tutor">
      {/* Header + hints-only guarantee */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink)]">
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
          <span>Math Tutor</span>
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted)]">
          <ShieldCheck className="h-3 w-3 text-[var(--ok)]" aria-hidden />
          <span>Hints only</span>
        </span>
      </div>

      {/* Coaching style selector */}
      <div
        role="group"
        aria-label="Tutor style"
        className="grid grid-cols-4 gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-1"
      >
        {COPILOT_PERSONAS.map((item) => {
          const active = persona === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              title={item.tagline}
              onClick={() => setPersona(item.id)}
              className={
                active
                  ? "min-h-11 rounded-[calc(var(--radius)-2px)] border border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] bg-[var(--surface)] px-1.5 text-[11px] font-semibold text-[var(--accent-text)] shadow-2xs sm:min-h-8"
                  : "min-h-11 rounded-[calc(var(--radius)-2px)] border border-transparent px-1.5 text-[11px] font-medium text-[var(--muted)] hover:text-[var(--ink)] sm:min-h-8"
              }
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Anti-spoiler 3-tier ladder */}
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Hint ladder">
        {LADDER_ACTIONS.map((action) => (
          <button
            key={action.tier}
            type="button"
            disabled={streaming || cooldownSec > 0}
            onClick={() => void askCopilot(action.question, action.tier, action.label)}
            className="flex min-h-11 flex-col items-start justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-2.5 py-1.5 text-left transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface)] disabled:cursor-not-allowed disabled:opacity-55"
          >
            <span className="text-[11px] font-semibold text-[var(--ink)]">{action.label}</span>
            <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-[var(--muted)]">
              {action.assistNote}
            </span>
          </button>
        ))}
      </div>

      {/* Streaming message thread */}
      <div className="max-h-[19rem] min-h-[7.5rem] space-y-2.5 overflow-y-auto rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/70 p-3">
        {messages.length === 0 ? (
          <div className="space-y-1.5 py-2 text-xs leading-relaxed text-[var(--muted)]">
            <p className="font-medium text-[var(--ink)]">
              Helping with {context.node.shortTitle} (Unit {context.node.tier})
            </p>
            <p>
              Tap <strong className="text-[var(--ink)]">1 · Nudge</strong> for a gentle push, or
              ask for Step 1 or a similar worked example.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.role === "user") {
              return (
                <div key={msg.id} className="flex justify-end">
                  <span className="max-w-[88%] rounded-[var(--radius)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent-text)]">
                    {msg.text}
                  </span>
                </div>
              );
            }
            const isPinned = Boolean(pinnedIds[msg.id]);
            const { cleanText, directives } = extractCopilotDirectives(msg.text);
            const lines = cleanText.split("\n").filter((line) => line.trim().length > 0);
            const actionDirectives = directives.filter(
              (d): d is Extract<CopilotToolDirective, { kind: "open-concept-lab" | "highlight-prerequisite" }> =>
                d.kind === "open-concept-lab" || d.kind === "highlight-prerequisite",
            );
            const codexProposal = directives.find(
              (d): d is Extract<CopilotToolDirective, { kind: "propose-codex-pin" }> =>
                d.kind === "propose-codex-pin",
            );
            return (
              <div
                key={msg.id}
                className="space-y-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] p-3 text-xs leading-relaxed text-[var(--ink)]"
              >
                {lines.length === 0 && msg.streaming ? (
                  <p className="font-mono text-[11px] text-[var(--muted)]">Thinking...</p>
                ) : (
                  <div className="space-y-1.5">
                    {lines.map((line, idx) => (
                      <p key={idx} className="break-words">
                        <MathText text={sanitizeStreamingMath(line)} />
                      </p>
                    ))}
                  </div>
                )}

                {actionDirectives.length > 0 ? (
                  <div className="space-y-1.5 pt-1">
                    {actionDirectives.map((dir) => {
                      const canSwitchLabTab =
                        dir.kind === "open-concept-lab" &&
                        dir.nodeId === context.node.id &&
                        Boolean(onOpenLabTab);
                      const label =
                        dir.kind === "open-concept-lab"
                          ? `Open Visual · ${dir.title}`
                          : `Review Earlier Topic · ${dir.title}`;
                      return (
                        <div
                          key={`${dir.kind}-${dir.href}`}
                          data-testid="copilot-tool-directive"
                          data-directive-kind={dir.kind}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_28%,var(--hairline))] bg-[var(--surface-2)] px-2.5 py-1.5"
                        >
                          <p className="min-w-0 flex-1 text-[11px] text-[var(--muted)]">
                            <MathText text={sanitizeStreamingMath(dir.reason)} />
                          </p>
                          {canSwitchLabTab ? (
                            <button
                              type="button"
                              onClick={() => onOpenLabTab?.()}
                              className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-[var(--accent-soft)] px-3 text-[11px] font-semibold text-[var(--accent-text)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] sm:min-h-8 sm:px-2.5"
                            >
                              <span>{label}</span>
                            </button>
                          ) : (
                            <Link
                              href={dir.href}
                              className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-[var(--accent-soft)] px-3 text-[11px] font-semibold text-[var(--accent-text)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] sm:min-h-8 sm:px-2.5"
                            >
                              <span>{label}</span>
                              <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden />
                            </Link>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : null}

                {codexProposal && !msg.streaming ? (
                  <p
                    data-testid="copilot-codex-proposal"
                    className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-2.5 py-1.5 text-[11px] text-[var(--muted)]"
                  >
                    <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent-text)]">
                      Suggested Study Note ·{" "}
                    </span>
                    <MathText text={sanitizeStreamingMath(codexProposal.note)} />
                  </p>
                ) : null}

                {!msg.streaming && cleanText.length > 0 ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] pt-2">
                    <button
                      type="button"
                      onClick={() => handlePinAha(msg, cleanText, codexProposal?.note)}
                      disabled={isPinned}
                      className={
                        isPinned
                          ? "inline-flex min-h-11 items-center gap-1 rounded-[var(--radius)] bg-[color-mix(in_srgb,var(--ok)_12%,var(--surface))] px-3 text-[11px] font-medium text-[var(--ok)] sm:min-h-8 sm:px-2.5"
                          : "inline-flex min-h-11 items-center gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 text-[11px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] sm:min-h-8 sm:px-2.5"
                      }
                    >
                      {isPinned ? (
                        <>
                          <BookmarkCheck className="h-3.5 w-3.5 shrink-0" aria-hidden />
                          <span>Saved to Notes</span>
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="h-3.5 w-3.5 shrink-0" aria-hidden />
                          <span>Save to Notes</span>
                        </>
                      )}
                    </button>
                    {msg.mode === "gateway" ? (
                      <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
                        Live AI
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })
        )}
        <div ref={threadEndRef} />
      </div>

      {cooldownSec > 0 ? (
        <p
          role="alert"
          aria-live="polite"
          data-testid="copilot-rate-limit-notice"
          className="rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ochre)_42%,var(--hairline))] bg-[color-mix(in_srgb,var(--ochre)_8%,var(--surface))] px-3 py-2 text-xs leading-relaxed text-[var(--ink)]"
        >
          {formatRateLimitCountdown(cooldownSec)}
        </p>
      ) : errorText ? (
        <p role="alert" className="text-xs text-[var(--warn)]">
          {errorText}
        </p>
      ) : null}

      {/* Inline contextual tools: Concept Lab (in-place tab switch when available) + Prerequisite */}
      {inlineActions.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {inlineActions.map((act) =>
            act.kind === "concept-lab" && onOpenLabTab ? (
              <button
                key={act.href}
                type="button"
                onClick={onOpenLabTab}
                className="inline-flex min-h-11 items-center gap-1 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-3 text-[11px] font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] sm:min-h-8 sm:px-2.5"
              >
                <span>{act.label}</span>
              </button>
            ) : (
              <Link
                key={act.href}
                href={act.href}
                className="inline-flex min-h-11 items-center gap-1 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-3 text-[11px] font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] sm:min-h-8 sm:px-2.5"
              >
                <span>{act.label}</span>
                <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden />
              </Link>
            ),
          )}
        </div>
      ) : null}

      {/* Free-form Socratic input */}
      <form onSubmit={handleFormSubmit} className="flex items-center gap-1.5">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          disabled={streaming}
          placeholder="Ask why a step works..."
          aria-label="Ask Tutor a question"
          className="atelier-field min-h-11 min-w-0 flex-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--focus-color)] focus:bg-[var(--surface)] focus:outline-none sm:min-h-10"
        />
        <button
          type="submit"
          disabled={streaming || cooldownSec > 0 || !question.trim()}
          aria-label="Send question to Tutor"
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[var(--radius)] bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-10 sm:min-w-10"
        >
          <Send className="h-3.5 w-3.5" aria-hidden />
        </button>
      </form>
    </div>
  );
}
