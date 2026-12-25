import { hasConceptLab } from "./conceptLabRegistry";
import { getNode, getPrerequisites } from "./graph";
import type { DeltaMuState } from "./types";

export type CopilotPersona = "coach" | "feynman" | "socratic" | "speedrun";
export type CopilotHintTier = 1 | 2 | 3;

export const COPILOT_PERSONAS: ReadonlyArray<{
  id: CopilotPersona;
  label: string;
  tagline: string;
}> = [
  { id: "coach", label: "Calm", tagline: "Step-by-step guidance" },
  { id: "feynman", label: "Visual", tagline: "Intuition & plain examples" },
  { id: "socratic", label: "Guided", tagline: "Short questions to help you spot it" },
  { id: "speedrun", label: "Brief", tagline: "Quick 3-bullet scan" },
];

export const CODEX_PIN_XP = 5;

export interface CopilotWeakPrereq {
  id: string;
  title: string;
}

export interface CopilotRequestInput {
  nodeId: string;
  problemPrompt: string;
  problemHint?: string;
  firstStep?: string;
  userDraft?: string;
  stepsPadRows?: string[];
  weakPrerequisites?: CopilotWeakPrereq[];
  matchedSlipDiagnosis?: string;
  consecutiveMisses?: number;
  hintTier: CopilotHintTier;
  persona: CopilotPersona;
  question: string;
}

export type CopilotToolDirective =
  | {
      kind: "open-concept-lab";
      nodeId: string;
      title: string;
      href: string;
      reason: string;
    }
  | {
      kind: "highlight-prerequisite";
      prereqId: string;
      title: string;
      href: string;
      reason: string;
    }
  | {
      kind: "propose-codex-pin";
      note: string;
    };

export const COPILOT_TOOLS_MARKER = "[[MALEX_TOOLS:";
export const COPILOT_TOOLS_CLOSE = ":::MALEX_TOOLS]]";

function isValidCopilotDirective(value: unknown): value is CopilotToolDirective {
  if (!value || typeof value !== "object") return false;
  const rec = value as Record<string, unknown>;
  if (rec.kind === "open-concept-lab") {
    return (
      typeof rec.nodeId === "string" &&
      typeof rec.title === "string" &&
      typeof rec.href === "string" &&
      rec.href.startsWith("/labs") &&
      typeof rec.reason === "string"
    );
  }
  if (rec.kind === "highlight-prerequisite") {
    return (
      typeof rec.prereqId === "string" &&
      typeof rec.title === "string" &&
      typeof rec.href === "string" &&
      rec.href.startsWith("/session/") &&
      typeof rec.reason === "string"
    );
  }
  if (rec.kind === "propose-codex-pin") {
    return typeof rec.note === "string" && rec.note.trim().length > 0;
  }
  return false;
}

/** Append validated tool directives as a compact trailer that degrades cleanly on text streams. */
export function encodeCopilotDirectivesFrame(directives: CopilotToolDirective[]): string {
  const valid = directives.filter(isValidCopilotDirective).slice(0, 3);
  if (valid.length === 0) return "";
  return "\n" + COPILOT_TOOLS_MARKER + JSON.stringify(valid) + COPILOT_TOOLS_CLOSE;
}

/**
 * Strip complete or mid-stream partial `[[MALEX_TOOLS:...]]` frames from streamed text
 * so raw JSON markers never flicker in the learner UI while extracting structured directives.
 */
export function extractCopilotDirectives(rawText: string): {
  cleanText: string;
  directives: CopilotToolDirective[];
} {
  const markerIdx = rawText.indexOf(COPILOT_TOOLS_MARKER);
  if (markerIdx !== -1) {
    const cleanText = rawText.slice(0, markerIdx).trimEnd();
    const afterMarker = rawText.slice(markerIdx + COPILOT_TOOLS_MARKER.length);
    const closeIdx = afterMarker.indexOf(COPILOT_TOOLS_CLOSE);
    if (closeIdx === -1) {
      return { cleanText, directives: [] };
    }
    const jsonSlice = afterMarker.slice(0, closeIdx);
    try {
      const parsed: unknown = JSON.parse(jsonSlice);
      if (Array.isArray(parsed)) {
        return {
          cleanText,
          directives: parsed.filter(isValidCopilotDirective).slice(0, 3),
        };
      }
    } catch {
      return { cleanText, directives: [] };
    }
    return { cleanText, directives: [] };
  }

  const maxPrefix = Math.min(rawText.length, COPILOT_TOOLS_MARKER.length - 1);
  for (let len = maxPrefix; len >= 2; len -= 1) {
    if (COPILOT_TOOLS_MARKER.startsWith(rawText.slice(rawText.length - len))) {
      return {
        cleanText: rawText.slice(0, rawText.length - len).trimEnd(),
        directives: [],
      };
    }
  }

  return { cleanText: rawText, directives: [] };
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
      label: "Open Visual",
      href: `/labs?lab=${encodeURIComponent(nodeId)}`,
    });
  }
  const prereqs = getPrerequisites(nodeId);
  if (prereqs[0]) {
    actions.push({
      kind: "prerequisite",
      label: `Earlier: ${prereqs[0].shortTitle}`,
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
