import { getKnowledgePoints } from "./curriculumEnrichment";
import { getNode, getPrerequisites } from "./graph";
import type {
  CopilotHintTier,
  CopilotPersona,
  CopilotRequestInput,
} from "./copilotClient";

export {
  awardCodexPinXp,
  buildCopilotInlineActions,
  buildProposedCodexPin,
  CODEX_PIN_XP,
  COPILOT_PERSONAS,
  COPILOT_TOOLS_CLOSE,
  COPILOT_TOOLS_MARKER,
  encodeCopilotDirectivesFrame,
  extractCopilotDirectives,
  sanitizeStreamingMath,
  type CopilotHintTier,
  type CopilotInlineAction,
  type CopilotPersona,
  type CopilotRequestInput,
  type CopilotToolDirective,
  type CopilotWeakPrereq,
} from "./copilotClient";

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
    "Optional tools: call openConceptLab if a visual lab unlocks intuition, highlightPrerequisite if a shaky foundation is blocking the step, or proposeCodexPin for a crisp 1-sentence general takeaway — then ALWAYS still write your short coaching reply.",
    "Formatting rules: Use balanced inline $...$ LaTeX for math expressions (never leave an unclosed $). Stay under 115 words. Never give the final answer to the learner's active problem.",
  ].join(" ");
}

/**
 * Grounded, 100% offline-safe deterministic coaching reply for any of the 90 nodes.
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
          `• Similar example: ${twinEx.prompt}`,
          `• Moves: ${stepLines}`,
          `• Example result: $${twinEx.answer.replace(/^\$|\$$/g, "")}$ — now apply the exact same move to your live problem.`,
        ].join("\n");
      }
      if (input.persona === "socratic") {
        return `Compare with a similar example: ${twinEx.prompt} Notice how it opens: ${twinEx.steps[0] ?? node?.idea ?? ""} Which matching piece in your live problem plays that same role?`;
      }
      return `Here is a similar worked example (different numbers, same move): ${twinEx.prompt} ${stepLines} Now mirror that exact first step on your active problem.`;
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
      return `You wrote ${draft}. Before checking the arithmetic, what rule in ${node?.shortTitle ?? "this topic"} decides the very first move here?`;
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
  const latestStep = input.stepsPadRows?.map((r) => r.trim()).filter(Boolean).at(-1);
  const weakPrereq = input.weakPrerequisites?.[0];
  if (input.consecutiveMisses && input.consecutiveMisses >= 2 && (weakPrereq || prereqs[0])) {
    const baseLabel = weakPrereq?.title ?? prereqs[0]!.shortTitle;
    return `Let's slow down and steady the base (${baseLabel}). ${hint ?? coreIdea} Try just Step 1 cleanly.`;
  }
  if (latestStep && !slip) {
    return `Looking at your step (${latestStep}): ${hint ?? coreIdea} Check that exact transformation before moving to the next line.`;
  }
  return `${hint ?? coreIdea}${formula ? ` Keep ${formula} in view as your anchor.` : ""} What does Step 1 look like?`;
}

/** Dual-window (burst + sliding window) rate limiter for AI mentor/tutor endpoints. */
export const RATE_WINDOW_MS = 60_000;
export const RATE_LIMIT_MAX = 20;
export const BURST_WINDOW_MS = 10_000;
export const BURST_LIMIT_MAX = 8;

export interface CopilotRateLimitResult {
  allowed: boolean;
  retryAfterSec: number;
  limit: number;
  remaining: number;
  resetAtSec: number;
  policy: "burst" | "window";
  burstLimit: number;
  burstRemaining: number;
}

const rateBuckets = new Map<string, number[]>();

export function checkCopilotRateLimit(
  clientKey: string,
  now = Date.now(),
  limit = RATE_LIMIT_MAX,
  windowMs = RATE_WINDOW_MS,
  burstLimit = BURST_LIMIT_MAX,
  burstWindowMs = BURST_WINDOW_MS,
): CopilotRateLimitResult {
  const effectiveBurstLimit = Math.max(1, Math.min(limit, burstLimit));
  const effectiveBurstWindow = Math.min(windowMs, burstWindowMs);
  const cutoff = now - windowMs;
  const burstCutoff = now - effectiveBurstWindow;

  const prev = (rateBuckets.get(clientKey) ?? []).filter((ts) => ts > cutoff);
  const burstHits = prev.filter((ts) => ts > burstCutoff);

  if (prev.length >= limit) {
    const oldest = prev[0] ?? now;
    const resetAtMs = oldest + windowMs;
    const retryAfterSec = Math.max(1, Math.ceil((resetAtMs - now) / 1000));
    rateBuckets.set(clientKey, prev);
    return {
      allowed: false,
      retryAfterSec,
      limit,
      remaining: 0,
      resetAtSec: Math.ceil(resetAtMs / 1000),
      policy: "window",
      burstLimit: effectiveBurstLimit,
      burstRemaining: Math.max(0, effectiveBurstLimit - burstHits.length),
    };
  }

  if (burstHits.length >= effectiveBurstLimit) {
    const oldestBurst = burstHits[0] ?? now;
    const resetAtMs = oldestBurst + effectiveBurstWindow;
    const retryAfterSec = Math.max(1, Math.ceil((resetAtMs - now) / 1000));
    rateBuckets.set(clientKey, prev);
    return {
      allowed: false,
      retryAfterSec,
      limit: effectiveBurstLimit,
      remaining: 0,
      resetAtSec: Math.ceil(resetAtMs / 1000),
      policy: "burst",
      burstLimit: effectiveBurstLimit,
      burstRemaining: 0,
    };
  }

  prev.push(now);
  rateBuckets.set(clientKey, prev);

  // Keep memory strictly bounded across long-lived warm serverless instances
  if (rateBuckets.size > 500) {
    for (const [k, list] of rateBuckets) {
      if (list.every((ts) => ts <= cutoff)) rateBuckets.delete(k);
    }
  }

  const oldest = prev[0] ?? now;
  const nextBurstCount = burstHits.length + 1;
  return {
    allowed: true,
    retryAfterSec: 0,
    limit,
    remaining: Math.max(0, limit - prev.length),
    resetAtSec: Math.ceil((oldest + windowMs) / 1000),
    policy: "window",
    burstLimit: effectiveBurstLimit,
    burstRemaining: Math.max(0, effectiveBurstLimit - nextBurstCount),
  };
}

export function rateLimitHeaders(rate: CopilotRateLimitResult): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(rate.limit),
    "X-RateLimit-Remaining": String(rate.remaining),
    "X-RateLimit-Reset": String(rate.resetAtSec),
    "X-RateLimit-Policy":
      rate.policy === "burst"
        ? `${rate.burstLimit};w=${Math.round(BURST_WINDOW_MS / 1000)}`
        : `${rate.limit};w=${Math.round(RATE_WINDOW_MS / 1000)}`,
  };
  if (!rate.allowed) {
    headers["Retry-After"] = String(rate.retryAfterSec);
  }
  return headers;
}

export function resetCopilotRateLimitForTests(): void {
  rateBuckets.clear();
}
