import { metric } from "@vercel/functions";
import { generateText } from "ai";
import { NextResponse } from "next/server";
import { checkCopilotRateLimit } from "@/features/deltamu/copilotEngine";
import {
  clientKeyFromRequest,
  FALLBACK_MODELS,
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
      abortSignal: controller.signal,
      providerOptions: {
        gateway: {
          models: FALLBACK_MODELS,
          caching: "auto",
        },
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
  const rate = checkCopilotRateLimit(clientKeyFromRequest(request, "mentor"));
  if (!rate.allowed) {
    metric("mentor.requests", 1, { mode: "rejected", outcome: "rate_limited", style: "unknown" });
    metric("mentor.duration_ms", Math.round(performance.now() - startedAt), {
      mode: "rejected",
      outcome: "rate_limited",
    });
    return NextResponse.json(
      { ok: false, error: "Too many mentor requests. Pause a moment and try again." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    metric("mentor.requests", 1, { mode: "rejected", outcome: "bad_request", style: "unknown" });
    metric("mentor.duration_ms", Math.round(performance.now() - startedAt), {
      mode: "rejected",
      outcome: "bad_request",
    });
    return NextResponse.json({ ok: false, error: "Expected a JSON body." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    metric("mentor.requests", 1, { mode: "rejected", outcome: "bad_request", style: "unknown" });
    metric("mentor.duration_ms", Math.round(performance.now() - startedAt), {
      mode: "rejected",
      outcome: "bad_request",
    });
    return NextResponse.json({ ok: false, error: "Expected a JSON body." }, { status: 400 });
  }

  const rawQuestion = (body as { question?: unknown }).question;
  if (typeof rawQuestion !== "string" || rawQuestion.trim().length === 0) {
    metric("mentor.requests", 1, { mode: "rejected", outcome: "bad_request", style: "unknown" });
    metric("mentor.duration_ms", Math.round(performance.now() - startedAt), {
      mode: "rejected",
      outcome: "bad_request",
    });
    return NextResponse.json({ ok: false, error: "Question is required." }, { status: 400 });
  }

  const question = rawQuestion.trim().slice(0, MENTOR_QUESTION_MAX);
  const record = body as { state?: unknown; mentorMode?: unknown; pinnedNodeId?: unknown };
  const state = readState(record.state);
  const mentorMode = parseMentorMode(record.mentorMode);
  const pinnedNodeId = typeof record.pinnedNodeId === "string" ? record.pinnedNodeId : undefined;
  const deterministic = answerMentorQuery({ question, state, mentorMode, pinnedNodeId });
  const { response: result, fallback } = await maybeEnhance(
    request,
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

  return NextResponse.json({ ok: true, ...result });
}
