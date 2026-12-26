"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDialogFocus } from "@/lib/a11y/useDialogFocus";
import { MathText } from "@/features/stem/desk/StemMath";
import { saveNote } from "@/features/prep/study";
import {
  getFrontierNodes,
  getNode,
  getNodeStatus,
  KNOWLEDGE_GRAPH,
} from "./graph";
import {
  inlineMathCopy,
  readableMath,
  toPlainMath,
  type MentorCitedNode,
  type MentorStyleMode,
  type MentorSuggestedAction,
} from "./mentorEngine";
import { useOptionalDeltaMuContext } from "./DeltaMuContext";
import { FormulaClauses } from "./FormulaClauses";
import { summarizeRecurringMisconceptions } from "./misconceptionSummary";
import { activeMistakeSlips } from "./storage";
import {
  formatRateLimitCountdown,
  parseTutorRateLimit,
  useRateLimitCooldown,
} from "./tutorRateLimit";
import type { DeltaMuState, KnowledgeNode } from "./types";
import { useDeltaMuState } from "./useDeltaMuState";

const THREAD_KEY = "deltamu.mentor.thread.v1";

const MODE_LABEL: Record<MentorStyleMode, string> = {
  socratic: "Explanation",
  walkthrough: "Walkthrough",
  diagnose: "Mistake Check",
  quiz: "Practice",
};

interface ThreadCitedNode extends MentorCitedNode {
  formula: string | null;
}

interface ThreadMessage {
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

function mentorContext(state: DeltaMuState) {
  const masteredIds = Object.values(state.mastery)
    .filter((record) => record.status === "mastered")
    .map((record) => record.nodeId);
  const slips = activeMistakeSlips(state);
  const openSlips = slips.map((slip) => ({
    nodeId: slip.nodeId,
    patternId: slip.patternId,
    diagnosis: toPlainMath(slip.diagnosis),
  }));
  const recentMissNodeIds: string[] = [];
  for (const event of [...state.events].reverse()) {
    if (event.correct || recentMissNodeIds.includes(event.nodeId)) continue;
    recentMissNodeIds.push(event.nodeId);
    if (recentMissNodeIds.length >= 8) break;
  }
  const frontierNodeIds = getFrontierNodes(state.mastery)
    .slice(0, 8)
    .map((node) => node.id);
  return { masteredIds, openSlips, recentMissNodeIds, frontierNodeIds };
}

function readThread(): ThreadMessage[] {
  try {
    const raw = sessionStorage.getItem(THREAD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isThreadMessage).map((message, index) => ({
      ...message,
      id: message.id || `restored-${index}`,
    }));
  } catch {
    return [];
  }
}

function isThreadMessage(value: unknown): value is ThreadMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as ThreadMessage;
  return (message.role === "user" || message.role === "mentor") && typeof message.text === "string";
}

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

function CopyFormulaButton({ text }: { text: string }) {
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

function FormulaWell({ formula, label }: { formula: string; label: string }) {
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

const BASE_MATH_SYMBOLS: { symbol: string; label: string }[] = [
  { symbol: "^", label: "Insert exponent" },
  { symbol: "√", label: "Insert square root" },
  { symbol: "÷", label: "Insert divide" },
  { symbol: "π", label: "Insert pi" },
  { symbol: "≤", label: "Insert less than or equal" },
];

const CALC_MATH_SYMBOL = { symbol: "∫", label: "Insert integral" };

const PILL_SECONDARY =
  "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9";

const PILL_ACCENT =
  "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-text)] outline-none transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9";

export function MentorClient() {
  const context = useOptionalDeltaMuContext();
  const local = useDeltaMuState();
  const { state, ready } = context ?? local;
  const searchParams = useSearchParams();
  const topicQuery = searchParams.get("topic") ?? searchParams.get("node");
  const [messages, setMessages] = useState<ThreadMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [mentorMode, setMentorMode] = useState<MentorStyleMode>("socratic");
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [topicQueryText, setTopicQueryText] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [railOpen, setRailOpen] = useState(false);
  const [showLocked, setShowLocked] = useState(false);
  const [lastFailed, setLastFailed] = useState<{
    text: string;
    mode: MentorStyleMode;
    rateLimited?: boolean;
  } | null>(null);
  const { cooldownSec, startCooldown, clearCooldown } = useRateLimitCooldown();
  const abortRef = useRef<AbortController | null>(null);
  const prevPinnedRef = useRef<string | null>(null);
  const threadRef = useRef<HTMLDivElement | null>(null);
  const latestTurnRef = useRef<HTMLElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const railRef = useRef<HTMLElement | null>(null);

  useDialogFocus({
    open: railOpen,
    containerRef: railRef,
    onClose: () => setRailOpen(false),
    lockScroll: false,
    trapFocus: true,
    restoreFocus: true,
  });

  useEffect(() => {
    setMessages(readThread());
    setHydrated(true);
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (prevPinnedRef.current !== pinnedId) {
      prevPinnedRef.current = pinnedId;
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
        setPending(false);
      }
    }
  }, [pinnedId]);

  useEffect(() => {
    const area = textareaRef.current;
    if (!area) return;
    area.style.height = "auto";
    area.style.height = `${Math.min(area.scrollHeight, 120)}px`;
  }, [question]);

  useEffect(() => {
    const pane = threadRef.current;
    if (!pane) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior: ScrollBehavior = reduceMotion ? "auto" : "smooth";
    const turnEl = latestTurnRef.current;
    if (turnEl && messages.length > 0 && !pending) {
      if (pane.scrollHeight > pane.clientHeight + 2) {
        const paneRect = pane.getBoundingClientRect();
        const turnRect = turnEl.getBoundingClientRect();
        const turnTop = Math.max(0, pane.scrollTop + (turnRect.top - paneRect.top) - 12);
        const remaining = pane.scrollHeight - turnTop;
        const targetTop = remaining > pane.clientHeight ? turnTop : pane.scrollHeight;
        pane.scrollTo({ top: targetTop, behavior });
      } else if (typeof turnEl.scrollIntoView === "function") {
        turnEl.scrollIntoView({ behavior, block: "start" });
      }
      return;
    }
    pane.scrollTo({ top: pane.scrollHeight, behavior });
  }, [messages, pending]);

  useEffect(() => {
    if (!topicQuery) return;
    const node = getNode(topicQuery);
    if (node) setPinnedId(node.id);
  }, [topicQuery]);

  useEffect(() => {
    if (!hydrated) return;
    sessionStorage.setItem(THREAD_KEY, JSON.stringify(messages));
  }, [hydrated, messages]);

  const slips = useMemo(() => (ready ? activeMistakeSlips(state) : []), [ready, state]);
  const recurringMisconceptions = useMemo(
    () => (ready ? summarizeRecurringMisconceptions(state, 4) : null),
    [ready, state],
  );
  const frontier = ready ? getFrontierNodes(state.mastery) : [];
  const pinned = pinnedId ? getNode(pinnedId) : undefined;
  const focusNode = pinned ?? frontier[0] ?? KNOWLEDGE_GRAPH[0]!;
  const repairIds = useMemo(() => new Set(slips.map((slip) => slip.nodeId)), [slips]);

  const topicGroups = useMemo(() => {
    const needle = topicQueryText.trim().toLowerCase();
    const matches = needle
      ? KNOWLEDGE_GRAPH.filter((node) => {
          const haystack = `${node.title} ${node.shortTitle} ${node.id}`.toLowerCase();
          return haystack.includes(needle);
        })
      : KNOWLEDGE_GRAPH;
    const isShownUnlocked = (node: KnowledgeNode) =>
      repairIds.has(node.id) || getNodeStatus(node.id, state.mastery) !== "locked";
    const unlocked = matches.filter(isShownUnlocked);
    const locked = needle || showLocked ? matches.filter((node) => !isShownUnlocked(node)) : [];
    return { unlocked, locked };
  }, [topicQueryText, showLocked, state.mastery, repairIds]);

  function insertSymbol(symbol: string) {
    const area = textareaRef.current;
    const start = area?.selectionStart ?? question.length;
    const end = area?.selectionEnd ?? question.length;
    const next = `${question.slice(0, start)}${symbol}${question.slice(end)}`;
    setQuestion(next);
    window.requestAnimationFrame(() => {
      const node = textareaRef.current;
      if (!node) return;
      node.focus();
      const caret = start + symbol.length;
      node.setSelectionRange(caret, caret);
    });
  }

  async function transmit(
    text: string,
    mode: MentorStyleMode = mentorMode,
    pinId: string | null = pinnedId,
    isRetry = false,
  ) {
    const trimmed = text.trim();
    if (!trimmed || pending || cooldownSec > 0) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setQuestion("");
    setError("");
    setLastFailed(null);
    setPending(true);
    if (!isRetry) {
      const userId = `user-${Date.now()}`;
      setMessages((current) => [...current, { id: userId, role: "user", text: inlineMathCopy(trimmed) }]);
    }
    try {
      const response = await fetch("/api/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          question: trimmed,
          state,
          mentorMode: mode,
          ...(pinId ? { pinnedNodeId: pinId } : {}),
          ...mentorContext(state),
        }),
      });
      const body = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        retryAfterSec?: unknown;
        reply?: string;
        richReply?: string;
        formula?: string | null;
        derivationSteps?: unknown;
        mentorMode?: MentorStyleMode;
        citedNodes?: MentorCitedNode[];
        suggestedActions?: MentorSuggestedAction[];
      } | null;
      if (response.status === 429) {
        const parsed = parseTutorRateLimit(response, body);
        startCooldown(parsed.retryAfterSec);
        setError("");
        setLastFailed({ text: trimmed, mode, rateLimited: true });
        return;
      }
      if (!response.ok || !body?.ok || typeof body.reply !== "string") {
        throw new Error(typeof body?.error === "string" ? body.error : "The tutor could not answer right now.");
      }
      const citedNodes = (body.citedNodes ?? []).map((node) => ({
        ...node,
        formula: getNode(node.id)?.formula ?? null,
      }));
      const top = citedNodes[0] ? getNode(citedNodes[0].id) : undefined;
      const formula =
        typeof body.formula === "string" && body.formula.length > 0 && !body.formula.includes("$")
          ? body.formula
          : top?.formula && !top.formula.includes("$")
            ? top.formula
            : null;
      const derivationSteps = Array.isArray(body.derivationSteps)
        ? body.derivationSteps
            .filter((step): step is string => typeof step === "string")
            .map((step) => readableMath(step))
        : [];
      setMessages((current) => [
        ...current,
        {
          id: `mentor-${Date.now()}`,
          role: "mentor",
          text: inlineMathCopy(typeof body.richReply === "string" && body.richReply.trim().length > 0 ? body.richReply : (body.reply ?? "")),
          citedNodes,
          formula,
          formulaLabel: top?.shortTitle ?? "Core formula",
          derivationSteps,
          mentorMode: body.mentorMode ?? mode,
          suggestedActions: (body.suggestedActions ?? []).map((action) => ({
            label: toPlainMath(action.label),
            href: action.href,
          })),
        },
      ]);
    } catch (cause) {
      if ((cause as { name?: string })?.name === "AbortError") return;
      const message = cause instanceof Error ? cause.message : "The tutor could not answer right now.";
      setError(toPlainMath(message));
      setLastFailed({ text: trimmed, mode });
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setPending(false);
      }
    }
  }

  if (!ready) {
    return <div className="min-h-[50vh]" aria-busy="true" />;
  }

  const references = formulaCards(focusNode);
  const workedExample = focusNode.workedExamples[0] ?? null;
  const focusSlip = slips.find((slip) => slip.nodeId === focusNode.id) ?? slips[0] ?? null;
  const topicCount = topicGroups.unlocked.length + topicGroups.locked.length;
  const mathSymbols = focusNode.tier >= 7 ? [...BASE_MATH_SYMBOLS, CALC_MATH_SYMBOL] : BASE_MATH_SYMBOLS;

  const starters: { label: string; prompt: string; mode: MentorStyleMode }[] = [
    {
      label: "Explain this simply",
      prompt: `Explain ${focusNode.shortTitle} simply`,
      mode: "socratic",
    },
    {
      label: "Walk through an example",
      prompt: `Walk through an example of ${focusNode.shortTitle}`,
      mode: "walkthrough",
    },
    {
      label: "Give me one practice problem",
      prompt: `Give me one practice problem on ${focusNode.shortTitle}`,
      mode: "quiz",
    },
  ];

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
            onClick={() => {
              setPinnedId(isPinned ? null : node.id);
              if (!isPinned) setRailOpen(false);
            }}
          >
            {isPinned ? "Selected" : "Choose"}
          </button>
        </span>
      </li>
    );
  };

  const hasConversation =
    messages.length > 0 ||
    Boolean(recurringMisconceptions && recurringMisconceptions.items.length > 0);

  return (
    <div
      className={
        hasConversation
          ? "mx-auto flex min-h-0 w-full min-w-0 max-w-3xl flex-col lg:h-[calc(100dvh-6rem)] lg:max-h-[calc(100dvh-6rem)]"
          : "mx-auto flex min-h-0 w-full min-w-0 max-w-3xl flex-col"
      }
    >
      {/* Clean Header: Math Tutor · Active Topic */}
      <header className="shrink-0 space-y-3 border-b border-[var(--hairline)] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="atelier-serif truncate text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
              Math Tutor · {focusNode.shortTitle}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
              <span className="font-mono text-[11px]">Unit {focusNode.tier}</span>
              <span aria-hidden>·</span>
              <button
                type="button"
                onClick={() => setRailOpen((open) => !open)}
                className="inline-flex min-h-11 items-center px-1 -mx-1 font-medium text-[var(--accent-text)] underline-offset-4 outline-none hover:underline focus-visible:shadow-[var(--focus-ring)] sm:min-h-8 sm:mx-0 sm:px-0"
              >
                Change topic
              </button>
              {pinned ? (
                <button
                  type="button"
                  aria-label="Reset selected topic"
                  className="inline-flex min-h-11 min-w-11 items-center justify-center px-1.5 text-[var(--muted)] underline-offset-4 outline-none hover:text-[var(--ink)] hover:underline focus-visible:shadow-[var(--focus-ring)] sm:min-h-8 sm:min-w-0 sm:px-0"
                  onClick={() => setPinnedId(null)}
                >
                  (Reset)
                </button>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {messages.length > 0 ? (
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-[var(--radius)] px-3 text-xs text-[var(--muted)] outline-none transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
                onClick={() => {
                  abortRef.current?.abort();
                  abortRef.current = null;
                  setPending(false);
                  setMessages([]);
                  setError("");
                  setLastFailed(null);
                  clearCooldown();
                }}
              >
                Clear chat
              </button>
            ) : null}
            <button
              type="button"
              aria-expanded={railOpen}
              aria-controls="mentor-formula-drawer"
              className={
                railOpen
                  ? "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-[var(--accent)] bg-[var(--accent-soft)] px-3.5 text-xs font-medium text-[var(--accent-text)] outline-none focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
                  : "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
              }
              onClick={() => setRailOpen((open) => !open)}
            >
              Formulas &amp; Topics
            </button>
          </div>
        </div>

        {/* Collapsible Reference & Topic Picker Drawer */}
        {railOpen ? (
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
                onClick={() => setRailOpen(false)}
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
                    onClick={() => setShowLocked((value) => !value)}
                  >
                    {showLocked ? "Unlocked only" : "Show locked topics"}
                  </button>
                </div>
              </div>
              <input
                type="search"
                value={topicQueryText}
                onChange={(event) => setTopicQueryText(event.target.value)}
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
        ) : null}
      </header>

      {/* Single-column calm conversation stream */}
      <section
        className={
          hasConversation
            ? "flex min-h-0 min-w-0 flex-1 flex-col"
            : "flex min-h-0 min-w-0 flex-col"
        }
        aria-label="Tutor conversation"
      >
        <div
          ref={threadRef}
          id="mentor-thread"
          className={
            hasConversation
              ? "min-h-0 min-w-0 flex-1 overflow-y-auto py-5"
              : "min-h-0 min-w-0 py-5"
          }
        >
          <div className="min-w-0 space-y-5" aria-live="polite">
            {/* Calm Greeting Card */}
            <article
              data-testid="tutor-welcome-card"
              className="atelier-shelf min-w-0 space-y-4 p-5 sm:p-6"
            >
              <p className="atelier-serif text-xl leading-snug tracking-tight text-[var(--ink)] sm:text-2xl">
                Stuck on a step? Ask a question or paste a problem.
              </p>
              <p className="text-sm leading-relaxed text-[var(--muted)]">
                <MathText text={inlineMathCopy(focusNode.idea)} />
              </p>
              {focusNode.tier >= 7 && focusNode.calculusBridge ? (
                <blockquote className="rounded-[var(--radius)] border-l-2 border-[var(--accent)] bg-[var(--surface-2)] px-4 py-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                    Calculus connection
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--ink)]">
                    <MathText text={inlineMathCopy(focusNode.calculusBridge)} />
                  </p>
                </blockquote>
              ) : null}

              {messages.length === 0 ? (
                <div className="flex flex-wrap items-center gap-2 pt-1" aria-label="Starter prompts">
                  {starters.map((starter) => (
                    <button
                      key={starter.label}
                      type="button"
                      className="inline-flex min-h-11 items-center rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-4 py-2 text-left text-xs font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9"
                      onClick={() => {
                        setMentorMode(starter.mode);
                        void transmit(starter.prompt, starter.mode);
                      }}
                    >
                      {starter.label}
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center gap-3 border-t border-[var(--hairline)] pt-3 text-xs">
                <Link
                  href={`/session/${focusNode.id}`}
                  className="inline-flex min-h-11 items-center font-medium text-[var(--accent-text)] underline-offset-4 hover:underline sm:min-h-9"
                >
                  Practice {focusNode.shortTitle} →
                </Link>
              </div>
            </article>

            {/* Recurring Mistakes (only when learner has open slips) */}
            {recurringMisconceptions && recurringMisconceptions.items.length > 0 ? (
              <section
                aria-label="Recurring mistakes"
                data-testid="mentor-recurring-misconceptions"
                className="min-w-0 space-y-3.5 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)] sm:p-6"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--warn)]">
                      Needs Practice · {recurringMisconceptions.totalOpenCount} open
                    </p>
                    <h2 className="atelier-serif mt-1 text-xl tracking-tight text-[var(--ink)]">
                      Recurring Mistakes
                    </h2>
                  </div>
                  <Link
                    href="/session/slips"
                    className="inline-flex min-h-11 items-center font-mono text-[11px] font-medium text-[var(--accent-text)] underline-offset-4 hover:underline sm:min-h-9"
                  >
                    Practice All →
                  </Link>
                </div>

                <ul className="space-y-2.5">
                  {recurringMisconceptions.items.map((item) => (
                    <li
                      key={item.key}
                      data-testid={`misconception-item-${item.nodeId}-${item.patternId}`}
                      className="min-w-0 space-y-2.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/70 p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="truncate text-sm font-semibold text-[var(--ink)]">
                            {item.nodeTitle}
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-[var(--muted)]">
                            Unit {item.tier}
                          </span>
                        </div>
                        <span className="tabular shrink-0 rounded-full border border-[color-mix(in_srgb,var(--warn)_35%,var(--hairline))] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[10px] font-medium text-[var(--warn)]">
                          {item.openCount}× open
                        </span>
                      </div>

                      <p className="text-xs leading-relaxed text-[var(--ink)]">
                        <MathText text={inlineMathCopy(item.diagnosis)} />
                      </p>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={item.repairHref} className={PILL_ACCENT}>
                          Practice Topic →
                        </Link>
                        {item.labHref ? (
                          <Link href={item.labHref} className={PILL_SECONDARY}>
                            Open Visual →
                          </Link>
                        ) : null}
                        <button
                          type="button"
                          className={PILL_SECONDARY}
                          onClick={() => {
                            setPinnedId(item.nodeId);
                            setMentorMode("diagnose");
                            void transmit(
                              `Help me fix my recurring mistake on ${item.nodeTitle}`,
                              "diagnose",
                              item.nodeId,
                            );
                          }}
                        >
                          Ask Tutor
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {/* Conversation Messages */}
            {messages.map((message, messageIndex) => {
              const isLatestUserTurn =
                message.role === "user" &&
                (messageIndex === messages.length - 1 ||
                  (messageIndex === messages.length - 2 && messages[messages.length - 1]?.role === "mentor"));
              if (message.role === "user") {
                return (
                  <article
                    key={message.id}
                    ref={isLatestUserTurn ? latestTurnRef : undefined}
                    className="ml-auto min-w-0 max-w-[85%] scroll-mt-20 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface-2)] px-4 py-3"
                  >
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                      You
                    </p>
                    <p className="atelier-serif mt-1 text-base leading-relaxed break-words text-[var(--ink)]">
                      <MathText text={inlineMathCopy(message.text)} />
                    </p>
                  </article>
                );
              }

              const primaryCited = message.citedNodes?.[0];
              const primaryNode = primaryCited ? getNode(primaryCited.id) : focusNode;
              const practiceHref = primaryNode
                ? `/session/${primaryNode.id}`
                : message.suggestedActions?.[0]?.href ?? "/today";
              const practiceLabel = primaryNode
                ? `Practice ${primaryNode.shortTitle} →`
                : message.suggestedActions?.[0]?.label ?? "Practice topic →";
              const isSaved = savedIds.includes(message.id);

              return (
                <article
                  key={message.id}
                  className="min-w-0 space-y-4 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)] sm:p-6"
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                    Math Tutor
                    {message.mentorMode ? ` · ${MODE_LABEL[message.mentorMode]}` : ""}
                  </p>
                  <p className="text-sm leading-relaxed break-words text-[var(--ink)]">
                    <MathText text={inlineMathCopy(message.text)} />
                  </p>
                  {message.formula ? (
                    <FormulaWell formula={message.formula} label={message.formulaLabel ?? "Core formula"} />
                  ) : null}
                  <DerivationStrip steps={displaySteps(message)} />

                  <div className="flex flex-wrap items-center gap-2 pt-1" aria-label="Quick follow-up actions">
                    <button
                      type="button"
                      className={PILL_SECONDARY}
                      onClick={() => {
                        setMentorMode("socratic");
                        void transmit("Show a simpler hint", "socratic");
                      }}
                    >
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
                          saveNote(body, null, message.citedNodes?.[0]?.id ?? focusNode.id);
                          setSavedIds((current) => [...current, message.id]);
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
            })}

            {pending ? (
              <p
                role="status"
                className="flex items-center gap-2 px-1 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)] motion-reduce:animate-none"
                />
                Math Tutor · Thinking…
              </p>
            ) : null}

            {cooldownSec > 0 ? (
              <div
                role="alert"
                aria-live="polite"
                data-testid="mentor-rate-limit-notice"
                className="flex flex-wrap items-center gap-3 rounded-[var(--radius-lg)] border border-[color-mix(in_srgb,var(--ochre)_42%,var(--hairline))] bg-[var(--surface)] px-4 py-3 shadow-[var(--sheet-shadow)]"
              >
                <p className="min-w-0 flex-1 text-sm text-[var(--ink)]">
                  {formatRateLimitCountdown(cooldownSec)}
                </p>
                {lastFailed ? (
                  <button
                    type="button"
                    disabled
                    className="tabular inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 font-mono text-xs text-[var(--muted)] disabled:cursor-not-allowed sm:min-h-9 sm:min-w-0"
                  >
                    Retry in {cooldownSec}s
                  </button>
                ) : null}
              </div>
            ) : lastFailed?.rateLimited && !error ? (
              <div
                role="status"
                aria-live="polite"
                data-testid="mentor-rate-limit-ready"
                className="flex flex-wrap items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-3 shadow-[var(--sheet-shadow)]"
              >
                <p className="min-w-0 flex-1 text-sm text-[var(--muted)]">
                  {formatRateLimitCountdown(0)}
                </p>
                <button
                  type="button"
                  className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9 sm:min-w-0"
                  onClick={() => void transmit(lastFailed.text, lastFailed.mode, pinnedId, true)}
                >
                  Retry
                </button>
              </div>
            ) : error ? (
              <div
                role="alert"
                className="flex flex-wrap items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--warn)]/40 bg-[var(--surface)] px-4 py-3 shadow-[var(--sheet-shadow)]"
              >
                <p className="min-w-0 flex-1 text-sm text-[var(--warn)]">{error}</p>
                {lastFailed ? (
                  <button
                    type="button"
                    className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-9 sm:min-w-0"
                    onClick={() => void transmit(lastFailed.text, lastFailed.mode, pinnedId, true)}
                  >
                    Retry
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        {/* Calm Bottom Composer */}
        <div className="shrink-0 space-y-2.5 border-t border-[var(--hairline)] pt-3 pb-24 sm:pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div role="group" aria-label="Math symbols" className="flex flex-wrap items-center gap-1">
              {mathSymbols.map((entry) => (
                <button
                  key={entry.symbol}
                  type="button"
                  aria-label={entry.label}
                  title={entry.label}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] text-sm text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface-2)] focus-visible:shadow-[var(--focus-ring)] sm:h-9 sm:w-9"
                  onClick={() => insertSymbol(entry.symbol)}
                >
                  {entry.symbol}
                </button>
              ))}
            </div>
            <p className="hidden text-[11px] text-[var(--muted)] sm:block">
              Enter to send · Shift+Enter for newline
            </p>
          </div>

          <form
            aria-label="Ask Math Tutor"
            className="atelier-hero-sheet atelier-focus-host flex min-w-0 items-end gap-2 p-2 transition-colors"
            onSubmit={(event) => {
              event.preventDefault();
              void transmit(question);
            }}
          >
            <label htmlFor="mentor-question" className="sr-only">
              Ask Math Tutor
            </label>
            <textarea
              ref={textareaRef}
              id="mentor-question"
              name="question"
              rows={1}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void transmit(question);
                }
              }}
              placeholder="Ask or paste a problem…"
              data-focus-host="true"
              className="atelier-field max-h-[120px] min-h-11 w-full min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-2.5 py-2.5 text-sm leading-6 text-[var(--ink)] outline-none placeholder:text-[var(--muted)] sm:min-h-10 sm:py-2"
            />
            <button
              type="submit"
              disabled={pending || cooldownSec > 0}
              aria-busy={pending || undefined}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius)] bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)] outline-none transition-colors hover:bg-[var(--accent-hover)] focus-visible:shadow-[var(--focus-ring)] disabled:cursor-not-allowed disabled:opacity-55 sm:min-h-10"
            >
              Send<span aria-hidden="true">→</span>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
