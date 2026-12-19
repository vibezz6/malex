import { getKnowledgePoints } from "./curriculumEnrichment";
import { hasConceptLab } from "./conceptLabMath";
import { getNode, getPrerequisites } from "./graph";
import type { DeltaMuState } from "./types";

export type CopilotPersona = "coach" | "feynman" | "socratic" | "speedrun";
export type CopilotHintTier = 1 | 2 | 3;

export const COPILOT_PERSONAS: ReadonlyArray<{
  id: CopilotPersona;
  label: string;
  tagline: string;
}> = [
  { id: "coach", label: "Coach", tagline: "Calm mentor beside you" },
  { id: "feynman", label: "Feynman", tagline: "Visual & physical intuition" },
  { id: "socratic", label: "Socratic", tagline: "Questions only, zero handouts" },
  { id: "speedrun", label: "Speedrun", tagline: "Crisp 3-bullet scan" },
];

export const CODEX_PIN_XP = 5;

export interface CopilotRequestInput {
  nodeId: string;
  problemPrompt: string;
  problemHint?: string;
  firstStep?: string;
  userDraft?: string;
  matchedSlipDiagnosis?: string;
  consecutiveMisses?: number;
  hintTier: CopilotHintTier;
  persona: CopilotPersona;
  question: string;
}

export interface CopilotInlineAction {
  kind: "concept-lab" | "prerequisite";
  label: string;
  href: string;
}

/** Sanitize unbalanced `$` delimiters so streaming chunks never cause a KaTeX error. */
export function sanitizeStreamingMath(text: string): string {
  const cleaned = text.replace(/\\\$/g, "");
  const count = (cleaned.match(/\$/g) ?? []).length;
  if (count % 2 === 0) return text;
  const lastIdx = text.lastIndexOf("$");
  if (lastIdx === -1) return text;
  return text.slice(0, lastIdx) + text.slice(lastIdx + 1);
}

/**
 * Build an anti-spoiler system prompt for Vercel AI Gateway streaming.
 * Strictly forbids revealing the final numeric/algebraic answer to the active problem.
 */
export function buildCopilotSystemPrompt(
  persona: CopilotPersona,
  hintTier: CopilotHintTier,
): string {
  const personaVoice: Record<CopilotPersona, string> = {
    coach:
      "Speak like a calm, sharp Math Academy mentor beside the learner — warm, concise, zero fluff, zero condescension.",
    feynman:
      "Explain through crisp physical, geometric, or everyday intuition (Richard Feynman style) before symbols.",
    socratic:
      "Respond ONLY with 1–2 razor-sharp guiding questions that help the learner discover the next move themselves.",
    speedrun:
      "Use 3 ultra-short bullet points (ADHD-friendly, scannable in 5 seconds, no prose paragraphs).",
  };

  const tierRule: Record<CopilotHintTier, string> = {
    1: "TIER 1 (NUDGE): Point to the core invariant or first decision only. Do NOT perform any calculation or show the final answer.",
    2: "TIER 2 (GUIDED STEP): Walk through ONLY the first transformation step clearly, then ask the learner to finish the rest. NEVER reveal the final answer.",
    3: "TIER 3 (ANALOGOUS TWIN): Solve a DIFFERENT example with fresh numbers using the same method, then invite the learner to apply that exact pattern to their own problem. NEVER solve or state the final answer to their live problem.",
  };

  return [
    "You are Malex Co-Pilot, an anti-spoiler mathematical mastery tutor.",
    personaVoice[persona],
    tierRule[hintTier],
    "Formatting rules: Use balanced inline $...$ LaTeX for math expressions (never leave an unclosed $). Stay under 115 words. Never give the final answer to the learner's active problem.",
  ].join(" ");
}

/**
 * Grounded, 100% offline-safe deterministic coaching reply for any of the 63 nodes.
 * Used when AI Gateway keys aren't configured or as an automatic zero-error fallback.
 */
export function buildDeterministicCopilotReply(input: CopilotRequestInput): string {
  const node = getNode(input.nodeId);
  const kps = node ? (getKnowledgePoints(node.id) ?? []) : [];
  const kp1 = kps[0];
  const kp2 = kps[1] ?? kp1;
  const formula = node?.formula
    ? node.formula.includes("$")
      ? node.formula
      : `$${node.formula}$`
    : null;
  const prereqs = node ? getPrerequisites(node.id) : [];

  const draft = input.userDraft?.trim();
  const slip = input.matchedSlipDiagnosis?.trim();
  const hint = input.problemHint?.trim();
  const firstStep = input.firstStep?.trim();

  // Tier 3: Analogous Twin (uses a curated different-numbers worked example)
  if (input.hintTier === 3) {
    const twinPool = [kp2?.workedExample, kp1?.workedExample, kps[2]?.workedExample, ...(node?.workedExamples ?? [])].filter(Boolean);
    const twinEx = twinPool.find((ex) => ex && ex.prompt.trim() !== input.problemPrompt.trim()) ?? twinPool[0];
    if (twinEx) {
      const stepLines = twinEx.steps.slice(0, 3).join(" ");
      if (input.persona === "speedrun") {
        return [
          `• Analogous twin: ${twinEx.prompt}`,
          `• Moves: ${stepLines}`,
          `• Twin result: $${twinEx.answer.replace(/^\$|\$$/g, "")}$ — now apply the exact same move to your live problem.`,
        ].join("\n");
      }
      if (input.persona === "socratic") {
        return `Compare with a twin problem: ${twinEx.prompt} Notice how it opens: ${twinEx.steps[0] ?? node?.idea ?? ""} Which matching piece in your live problem plays that same role?`;
      }
      return `Here is an analogous twin (different numbers, same move): ${twinEx.prompt} ${stepLines} Now mirror that exact first step on your active problem.`;
    }
  }

  // Tier 2: Guided Step (shows first transformation only, never final answer)
  if (input.hintTier === 2) {
    const leadStep = firstStep || hint || node?.idea || "Identify the operation holding the target expression together.";
    if (input.persona === "speedrun") {
      return [
        `• Step 1 move: ${leadStep}`,
        formula ? `• Anchor tool: ${formula}` : `• Focus: isolate one clean transformation at a time.`,
        `• Your turn: carry out that step and type your simplified result.`,
      ].join("\n");
    }
    if (input.persona === "socratic") {
      return `${slip ? `${slip} ` : ""}Look closely at the opening move: ${hint || node?.idea || ""} What expression do you get right after doing just that first step?`;
    }
    if (input.persona === "feynman") {
      return `Think of what the expression is physically doing: ${node?.idea ?? ""} For Step 1, ${leadStep} Stop right there and see what simplifies before touching anything else.`;
    }
    return `${slip ? `Catching the slip: ${slip} ` : ""}Let's walk Step 1 together: ${leadStep} Now finish the remaining arithmetic from there.`;
  }

  // Tier 1: Nudge (pure conceptual direction, zero spoiler)
  const coreIdea = kp1?.intuition || node?.idea || "Break the expression into one clean reversible move.";
  if (input.persona === "speedrun") {
    return [
      `• Core rule: ${coreIdea}`,
      hint ? `• First move: ${hint}` : formula ? `• Anchor: ${formula}` : `• Check signs and operations before computing.`,
      slip
        ? `• Watch out: ${slip}`
        : draft
          ? `• Re-check your draft (${draft}) against the rule above.`
          : `• Write Step 1 on paper, then simplify.`,
    ].join("\n");
  }

  if (input.persona === "socratic") {
    if (slip) {
      return `${slip} Looking back at the prompt, which single operation should happen first to avoid that trap?`;
    }
    if (draft) {
      return `You wrote \`${draft}\`. Before checking the arithmetic, what rule in ${node?.shortTitle ?? "this topic"} decides the very first move here?`;
    }
    return `${hint ? `${hint} ` : ""}Which operation or relationship in this prompt has to be handled first before you simplify?`;
  }

  if (input.persona === "feynman") {
    const bridge = prereqs[0]
      ? ` This builds directly on ${prereqs[0].shortTitle}.`
      : "";
    return `Picture what is actually happening: ${coreIdea}${bridge} ${hint ?? "Try applying that intuition to just the first piece of the problem."}`;
  }

  // Default: Coach
  if (slip) {
    return `Good catch pausing here. ${slip} ${hint ? `Next nudge: ${hint}` : "Try just the first clean move from the top."}`;
  }
  if (input.consecutiveMisses && input.consecutiveMisses >= 2 && prereqs[0]) {
    return `Let's slow down and steady the base (${prereqs[0].shortTitle}). ${hint ?? coreIdea} Try just Step 1 cleanly.`;
  }
  return `${hint ?? coreIdea}${formula ? ` Keep ${formula} in view as your anchor.` : ""} What does Step 1 look like?`;
}

/** Extract a concise, self-contained 1-sentence Aha! takeaway suitable for pinning to Codex. */
export function buildProposedCodexPin(
  nodeId: string,
  reply: string,
  matchedSlipDiagnosis?: string,
): string {
  const node = getNode(nodeId);
  const prefix = node ? `${node.shortTitle}: ` : "";
  const source = (matchedSlipDiagnosis?.trim() || reply)
    .replace(/\s+/g, " ")
    .replace(/^•\s*/, "")
    .trim();
  const firstSentence = source.match(/^[^.!?]+[.!?]/)?.[0]?.trim() ?? source;
  const body = firstSentence.length > 180 ? `${firstSentence.slice(0, 177).trim()}...` : firstSentence;
  return `${prefix}${body}`;
}

/** Build inline contextual actions (Concept Lab & Prerequisite jump) for the Co-Pilot drawer. */
export function buildCopilotInlineActions(nodeId: string): CopilotInlineAction[] {
  const actions: CopilotInlineAction[] = [];
  if (hasConceptLab(nodeId)) {
    actions.push({
      kind: "concept-lab",
      label: "Open Concept Lab",
      href: `/labs?lab=${encodeURIComponent(nodeId)}`,
    });
  }
  const prereqs = getPrerequisites(nodeId);
  if (prereqs[0]) {
    actions.push({
      kind: "prerequisite",
      label: `Prereq: ${prereqs[0].shortTitle}`,
      href: `/session/${prereqs[0].id}`,
    });
  }
  return actions;
}

/**
 * Idempotently award +5 XP when a learner pins an Aha! breakthrough to their Mathematical Codex.
 */
export function awardCodexPinXp(
  state: DeltaMuState,
  nodeId: string,
  pinKey: string,
  now = Date.now(),
): { state: DeltaMuState; awarded: boolean } {
  const eventId = `ev-codex-pin-${pinKey.slice(0, 48)}`;
  if (state.events.some((ev) => ev.id === eventId)) {
    return { state, awarded: false };
  }
  const safeNodeId = getNode(nodeId) ? nodeId : "place-value";
  const prevEventsXp = state.events.reduce((sum, ev) => sum + ev.xpEarned, 0);
  const nextLifetimeXp = Math.max(state.lifetimeXp ?? 0, prevEventsXp) + CODEX_PIN_XP;

  const event = {
    id: eventId,
    nodeId: safeNodeId,
    kind: "lesson" as const,
    correct: true,
    responseMs: 1000,
    fluency: "steady" as const,
    xpEarned: CODEX_PIN_XP,
    createdAt: now,
  };

  return {
    awarded: true,
    state: {
      ...state,
      events: [event, ...state.events].slice(0, 500),
      lifetimeXp: nextLifetimeXp,
      updatedAt: now,
    },
  };
}

/** Lightweight sliding-window rate limiter for POST /api/mentor/stream (20 req / 60s per key). */
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 20;
const rateBuckets = new Map<string, number[]>();

export function checkCopilotRateLimit(
  clientKey: string,
  now = Date.now(),
  limit = RATE_LIMIT_MAX,
  windowMs = RATE_WINDOW_MS,
): { allowed: boolean; retryAfterSec: number } {
  const cutoff = now - windowMs;
  const prev = (rateBuckets.get(clientKey) ?? []).filter((ts) => ts > cutoff);
  if (prev.length >= limit) {
    const oldest = prev[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateBuckets.set(clientKey, prev);
    return { allowed: false, retryAfterSec };
  }
  prev.push(now);
  rateBuckets.set(clientKey, prev);

  // Keep memory strictly bounded across long-lived warm serverless instances
  if (rateBuckets.size > 500) {
    for (const [k, list] of rateBuckets) {
      if (list.every((ts) => ts <= cutoff)) rateBuckets.delete(k);
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function resetCopilotRateLimitForTests(): void {
  rateBuckets.clear();
}
