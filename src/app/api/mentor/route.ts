import { metric } from "@vercel/functions";
import { generateText } from "ai";
import { NextResponse } from "next/server";
import { rateLimitHeaders } from "@/features/deltamu/copilotEngine";
import { checkDistributedAiRateLimit } from "@/lib/security/rateLimit";
import {
  buildGatewayProviderOptions,
  clientKeyFromRequest,
  resolveMalexGatewayModel,
} from "@/features/deltamu/copilotTools";
import {
  answerMentorQuery,
  MENTOR_QUESTION_MAX,
  parseMentorMode,
  type MentorQueryResult,
  type MentorStyleMode,
} from "@/features/deltamu/mentorEngine";
import { createInitialState } from "@/features/deltamu/mastery";
import { parseDeltaMuBackupJson } from "@/features/deltamu/storage";
import type { DeltaMuState } from "@/features/deltamu/types";

export const dynamic = "force-dynamic";
const GATEWAY_TIMEOUT_MS = 6000;
const MAX_MENTOR_BODY_BYTES = 262_144;

type MentorResponse = Omit<MentorQueryResult, "mode"> & {
  mode: "deterministic" | "gateway";
};

function readState(value: unknown): DeltaMuState {
  const parsed = parseDeltaMuBackupJson(value);
  return parsed ?? createInitialState();
}

function safeEnhancement(text: string): string | null {
  const reply = text.trim();
  if (!reply || reply.length > 2000) return null;
  // Allow balanced inline $...$ math; only reject unbalanced stray $ delimiters.
  const dollarCount = (reply.match(/\$/g) ?? []).length;
  if (dollarCount % 2 !== 0) return null;
  return reply;
}

function gatewaySystemPrompt(mentorMode?: MentorStyleMode): string {
  const guard =
    "Do not add facts, node ids, or formulas that are not in the source. Stay under 120 words.";
  if (mentorMode === "socratic") {
    return `You are a math mentor in Socratic mode. Rewrite the grounded reply as one calm question that points at the idea without giving the final answer. ${guard}`;
  }
  if (mentorMode === "walkthrough") {
    return `You are a math mentor in walkthrough mode. Rewrite the grounded reply as a short ordered sequence of moves. ${guard}`;
  }
  if (mentorMode === "diagnose") {
    return `You are a math mentor in diagnosis mode. Rewrite the grounded reply so it names the slip and the repair. ${guard}`;
  }
  if (mentorMode === "quiz") {
    return `You are a math mentor in quiz mode. Rewrite the grounded reply as one check question and do not reveal the answer. ${guard}`;
  }
  return `You are a math mentor. Rewrite the grounded reply in a calm, short voice. ${guard}`;
}

async function maybeEnhance(
  request: Request,
  clientKey: string,
  result: MentorQueryResult,
  question: string,
  mentorMode?: MentorStyleMode,
): Promise<{ response: MentorResponse; fallback: boolean }> {
  const gatewayTarget = resolveMalexGatewayModel(request);
  if (!gatewayTarget.configured) {
    return { response: result, fallback: false };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GATEWAY_TIMEOUT_MS);
  const combinedSignal =
    typeof AbortSignal.any === "function" && request.signal
      ? AbortSignal.any([request.signal, controller.signal])
      : controller.signal;
  try {
    const generated = await generateText({
      model: gatewayTarget.model,
      system: gatewaySystemPrompt(mentorMode),
      prompt: JSON.stringify({
        question,
        mentorMode: mentorMode ?? "default",
        reply: result.reply,
        citedNodes: result.citedNodes,
      }),
      maxOutputTokens: 240,
      maxRetries: 1,
      abortSignal: combinedSignal,
      providerOptions: {
        gateway: buildGatewayProviderOptions({
          clientKey,
          tags: ["app:malex", "feature:mentor", `style:${mentorMode ?? "default"}`],
        }),
      },
    });

    const reply = safeEnhancement(generated.text ?? "");
    if (!reply) {
      return { response: result, fallback: true };
    }
    return { response: { ...result, reply, richReply: reply, mode: "gateway" }, fallback: false };
  } catch {
    return { response: result, fallback: true };
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: Request) {
  const startedAt = performance.now();
  const clientKey = clientKeyFromRequest(request, "mentor");
  const rlStartedAt = performance.now();
  const rate = await checkDistributedAiRateLimit(clientKey);
  metric("ai.rate_limit.check", 1, {
    scope: "mentor",
    backend: rate.backend,
    outcome: rate.allowed ? "allowed" : rate.policy,
  });
  metric("ai.rate_limit.duration_ms", Math.round(performance.now() - rlStartedAt), {
    scope: "mentor",
    backend: rate.backend,
  });
  const rlHeaders = rateLimitHeaders(rate);
  if (!rate.allowed) {
    metric("mentor.requests", 1, {
      mode: "rejected",
      outcome: "rate_limited",
      reason: rate.policy,
      style: "unknown",
    });
    metric("mentor.duration_ms", Math.round(performance.now() - startedAt), {
      mode: "rejected",
      outcome: "rate_limited",
    });
    return NextResponse.json(
      {
        ok: false,
        error: "Too many mentor requests. Pause a moment and try again.",
        retryAfterSec: rate.retryAfterSec,
      },
      { status: 429, headers: rlHeaders },
    );
  }

  let rawText = "";
  try {
    rawText = await request.text();
  } catch {
    metric("mentor.requests", 1, { mode: "rejected", outcome: "bad_request", style: "unknown" });
    metric("mentor.duration_ms", Math.round(performance.now() - startedAt), {
      mode: "rejected",
      outcome: "bad_request",
    });
    return NextResponse.json(
      { ok: false, error: "Expected a JSON body." },
      { status: 400, headers: rlHeaders },
    );
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_MENTOR_BODY_BYTES) {
    metric("mentor.requests", 1, {
      mode: "rejected",
      outcome: "payload_too_large",
      style: "unknown",
    });
    metric("mentor.duration_ms", Math.round(performance.now() - startedAt), {
      mode: "rejected",
      outcome: "payload_too_large",
    });
    return NextResponse.json(
      { ok: false, error: "Mentor request payload is too large." },
      { status: 413, headers: rlHeaders },
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(rawText);
  } catch {
    metric("mentor.requests", 1, { mode: "rejected", outcome: "bad_request", style: "unknown" });
    metric("mentor.duration_ms", Math.round(performance.now() - startedAt), {
      mode: "rejected",
      outcome: "bad_request",
    });
    return NextResponse.json(
      { ok: false, error: "Expected a JSON body." },
      { status: 400, headers: rlHeaders },
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    metric("mentor.requests", 1, { mode: "rejected", outcome: "bad_request", style: "unknown" });
    metric("mentor.duration_ms", Math.round(performance.now() - startedAt), {
      mode: "rejected",
      outcome: "bad_request",
    });
    return NextResponse.json(
      { ok: false, error: "Expected a JSON body." },
      { status: 400, headers: rlHeaders },
    );
  }

  const rawQuestion = (body as { question?: unknown }).question;
  if (typeof rawQuestion !== "string" || rawQuestion.trim().length === 0) {
    metric("mentor.requests", 1, { mode: "rejected", outcome: "bad_request", style: "unknown" });
    metric("mentor.duration_ms", Math.round(performance.now() - startedAt), {
      mode: "rejected",
      outcome: "bad_request",
    });
    return NextResponse.json(
      { ok: false, error: "Question is required." },
      { status: 400, headers: rlHeaders },
    );
  }

  const question = rawQuestion.trim().slice(0, MENTOR_QUESTION_MAX);
  const record = body as { state?: unknown; mentorMode?: unknown; pinnedNodeId?: unknown };
  const state = readState(record.state);
  const mentorMode = parseMentorMode(record.mentorMode);
  const pinnedNodeId = typeof record.pinnedNodeId === "string" ? record.pinnedNodeId : undefined;
  const deterministic = answerMentorQuery({ question, state, mentorMode, pinnedNodeId });
  const { response: result, fallback } = await maybeEnhance(
    request,
    clientKey,
    deterministic,
    question,
    mentorMode,
  );
  const outcome = fallback ? "fallback" : "success";
  metric("mentor.requests", 1, {
    mode: result.mode,
    outcome,
    style: mentorMode ?? "default",
  });
  metric("mentor.duration_ms", Math.round(performance.now() - startedAt), {
    mode: result.mode,
    outcome,
  });

  return NextResponse.json({ ok: true, ...result }, { headers: rlHeaders });
}
