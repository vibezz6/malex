import { createHash } from "node:crypto";
import { createGateway, tool, type streamText } from "ai";
import { z } from "zod";
import { hasConceptLab } from "./conceptLabRegistry";
import { sanitizeStreamingMath, type CopilotToolDirective } from "./copilotEngine";
import { getNode, getPrerequisites } from "./graph";

export const DEFAULT_PRIMARY_MODEL = "anthropic/claude-haiku-4.5";
export const FALLBACK_MODELS = ["google/gemini-2.5-flash"];

const SYMBOL_FOR_REQ_CONTEXT = Symbol.for("@vercel/request-context");
const MAX_GATEWAY_TAGS = 10;
const MAX_GATEWAY_TAG_LEN = 64;

export function clientKeyFromRequest(request: Request, scope: "copilot" | "mentor"): string {
  const vercelFwd = request.headers.get("x-vercel-forwarded-for");
  const fwd = vercelFwd || request.headers.get("x-forwarded-for");
  const ip = fwd ? fwd.split(",")[0]?.trim() || "anon" : request.headers.get("x-real-ip")?.trim() || "anon";
  return `${scope}:${ip}`;
}

/**
 * Opaque per-client safety identifier (<= 64 chars, zero PII) forwarded by AI Gateway
 * to providers so abuse isolation never affects unrelated learners.
 */
export function buildGatewaySafetyIdentifier(clientKey: string): string {
  const digest = createHash("sha256").update(clientKey).digest("hex").slice(0, 32);
  return `malex_${digest}`;
}

/**
 * Builds AI Gateway providerOptions with model fallbacks, prompt caching, sanitized
 * reporting tags (<= 10 tags, 1..64 chars), and an opaque safetyIdentifier.
 */
export function buildGatewayProviderOptions(params: {
  clientKey: string;
  tags: readonly string[];
}): {
  models: string[];
  caching: "auto";
  tags: string[];
  safetyIdentifier: string;
} {
  const seen = new Set<string>();
  const cleanTags: string[] = [];
  for (const raw of params.tags) {
    if (cleanTags.length >= MAX_GATEWAY_TAGS) break;
    const tag = raw.trim().slice(0, MAX_GATEWAY_TAG_LEN);
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    cleanTags.push(tag);
  }
  return {
    models: FALLBACK_MODELS,
    caching: "auto",
    tags: cleanTags,
    safetyIdentifier: buildGatewaySafetyIdentifier(params.clientKey),
  };
}

function getRequestContextOidcToken(): string | undefined {
  const globals = globalThis as typeof globalThis & {
    [SYMBOL_FOR_REQ_CONTEXT]?: {
      get?: () => { headers?: Record<string, string | undefined> } | undefined;
    };
  };
  return globals[SYMBOL_FOR_REQ_CONTEXT]?.get?.()?.headers?.["x-vercel-oidc-token"]?.trim() || undefined;
}

export function resolveMalexGatewayModel(request: Request): {
  configured: boolean;
  model: Parameters<typeof streamText>[0]["model"];
} {
  const primaryModel = process.env.AI_GATEWAY_MODEL?.trim() || DEFAULT_PRIMARY_MODEL;
  const apiKey = process.env.AI_GATEWAY_API_KEY?.trim();
  if (apiKey) {
    return { configured: true, model: primaryModel };
  }

  const headerOidcToken = request.headers.get("x-vercel-oidc-token")?.trim();
  if (headerOidcToken) {
    const requestGateway = createGateway({
      apiKey: headerOidcToken,
      headers: {
        "ai-gateway-auth-method": "oidc",
        "x-vercel-oidc-token": headerOidcToken,
      },
    });
    return { configured: true, model: requestGateway(primaryModel) };
  }

  const runtimeOidcToken = getRequestContextOidcToken() || process.env.VERCEL_OIDC_TOKEN?.trim();
  if (runtimeOidcToken) {
    return { configured: true, model: primaryModel };
  }

  return { configured: false, model: primaryModel };
}

function cleanSingleLine(text: string, maxLen: number): string {
  const normalized = sanitizeStreamingMath(text.replace(/\s+/g, " ").trim());
  if (normalized.length <= maxLen) return normalized;
  return `${normalized.slice(0, maxLen - 3).trim()}...`;
}

/**
 * Build AI SDK v7 structured Co-Pilot tools grounded against Malex's live 90-node
 * knowledge graph and 42 Concept Labs so the LLM can never hallucinate broken routes.
 */
export function buildCopilotTools(activeNodeId: string) {
  const activeNode = getNode(activeNodeId);
  const activePrereqs = activeNode ? getPrerequisites(activeNode.id) : [];

  return {
    openConceptLab: tool({
      description:
        "Recommend opening a specific interactive Concept Lab when visual intuition will unlock the learner's stuck step.",
      inputSchema: z.object({
        nodeId: z
          .string()
          .min(1)
          .max(80)
          .describe("Malex knowledge nodeId whose interactive Concept Lab fits the misconception."),
        reason: z
          .string()
          .min(4)
          .max(140)
          .describe("Short calm 1-line reason why this visual lab illuminates the current step."),
      }),
      execute: async ({ nodeId, reason }) => {
        const requested = getNode(nodeId.trim());
        const target =
          requested && hasConceptLab(requested.id)
            ? requested
            : activeNode && hasConceptLab(activeNode.id)
              ? activeNode
              : null;
        if (!target) {
          return { ok: false as const, directive: null };
        }
        const directive: CopilotToolDirective = {
          kind: "open-concept-lab",
          nodeId: target.id,
          title: target.shortTitle,
          href: `/labs?lab=${encodeURIComponent(target.id)}`,
          reason: cleanSingleLine(reason, 130),
        };
        return { ok: true as const, directive };
      },
    }),

    highlightPrerequisite: tool({
      description:
        "Point the learner to a specific foundational prerequisite skill when repeated misses stem from an earlier gap.",
      inputSchema: z.object({
        prereqId: z
          .string()
          .min(1)
          .max(80)
          .describe("Knowledge nodeId of the prerequisite topic to review briefly."),
        reason: z
          .string()
          .min(4)
          .max(140)
          .describe("Short 1-line explanation of how this prerequisite unlocks the active step."),
      }),
      execute: async ({ prereqId, reason }) => {
        const trimmed = prereqId.trim();
        const directPrereq = activePrereqs.find((p) => p.id === trimmed);
        const target = directPrereq ?? getNode(trimmed) ?? activePrereqs[0] ?? null;
        if (!target || target.id === activeNodeId) {
          return { ok: false as const, directive: null };
        }
        const directive: CopilotToolDirective = {
          kind: "highlight-prerequisite",
          prereqId: target.id,
          title: target.shortTitle,
          href: `/session/${encodeURIComponent(target.id)}`,
          reason: cleanSingleLine(reason, 130),
        };
        return { ok: true as const, directive };
      },
    }),

    proposeCodexPin: tool({
      description:
        "Draft a concise, spoiler-free 1-sentence general rule or Aha! takeaway the learner can save to their Study Notes.",
      inputSchema: z.object({
        note: z
          .string()
          .min(8)
          .max(190)
          .describe("Self-contained 1-sentence conceptual takeaway without revealing the live problem's final answer."),
      }),
      execute: async ({ note }) => {
        const cleaned = cleanSingleLine(note, 185);
        if (!cleaned) {
          return { ok: false as const, directive: null };
        }
        const directive: CopilotToolDirective = {
          kind: "propose-codex-pin",
          note: cleaned,
        };
        return { ok: true as const, directive };
      },
    }),
  };
}

/** Extract a validated CopilotToolDirective from an AI SDK v7 `tool-result` stream part. */
export function extractDirectiveFromToolResultPart(part: {
  type: string;
  output?: unknown;
}): CopilotToolDirective | null {
  if (part.type !== "tool-result" || !part.output || typeof part.output !== "object") {
    return null;
  }
  const output = part.output as { ok?: unknown; directive?: unknown };
  if (output.ok !== true || !output.directive || typeof output.directive !== "object") {
    return null;
  }
  const d = output.directive as Record<string, unknown>;
  if (
    d.kind === "open-concept-lab" &&
    typeof d.nodeId === "string" &&
    typeof d.title === "string" &&
    typeof d.href === "string" &&
    typeof d.reason === "string"
  ) {
    return { kind: "open-concept-lab", nodeId: d.nodeId, title: d.title, href: d.href, reason: d.reason };
  }
  if (
    d.kind === "highlight-prerequisite" &&
    typeof d.prereqId === "string" &&
    typeof d.title === "string" &&
    typeof d.href === "string" &&
    typeof d.reason === "string"
  ) {
    return {
      kind: "highlight-prerequisite",
      prereqId: d.prereqId,
      title: d.title,
      href: d.href,
      reason: d.reason,
    };
  }
  if (d.kind === "propose-codex-pin" && typeof d.note === "string" && d.note.trim().length > 0) {
    return { kind: "propose-codex-pin", note: d.note };
  }
  return null;
}

/** Keep at most one directive per kind (max 3 total) so Co-Pilot stays Whisper-Clean. */
export function dedupeDirectives(list: CopilotToolDirective[]): CopilotToolDirective[] {
  const byKind = new Map<CopilotToolDirective["kind"], CopilotToolDirective>();
  for (const item of list) {
    if (!byKind.has(item.kind)) {
      byKind.set(item.kind, item);
    }
  }
  return [...byKind.values()];
}
