import { createTextStreamResponse, streamText, toTextStream } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildCopilotSystemPrompt,
  buildDeterministicCopilotReply,
  checkCopilotRateLimit,
} from "@/features/deltamu/copilotEngine";
import { getNode } from "@/features/deltamu/graph";

export const dynamic = "force-dynamic";

const PRIMARY_MODEL = process.env.AI_GATEWAY_MODEL || "anthropic/claude-haiku-4.5";
const FALLBACK_MODELS = ["google/gemini-2.5-flash"];

const CopilotRequestSchema = z.object({
  nodeId: z.string().min(1).max(80),
  problemPrompt: z.string().min(1).max(600),
  problemHint: z.string().max(400).optional(),
  firstStep: z.string().max(400).optional(),
  userDraft: z.string().max(160).optional(),
  matchedSlipDiagnosis: z.string().max(400).optional(),
  consecutiveMisses: z.number().int().min(0).max(20).optional(),
  hintTier: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
  persona: z.enum(["coach", "feynman", "socratic", "speedrun"]).default("coach"),
  question: z.string().min(1).max(600),
});

function clientKeyFromRequest(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "anon";
  return request.headers.get("x-real-ip")?.trim() || "anon";
}

function deterministicTextStream(text: string): ReadableStream<string> {
  const chunks = text.match(/.{1,48}(\s|$)|\S+/g) ?? [text];
  let index = 0;
  return new ReadableStream<string>({
    pull(controller) {
      if (index < chunks.length) {
        controller.enqueue(chunks[index]!);
        index += 1;
      } else {
        controller.close();
      }
    },
  });
}

export async function POST(request: Request) {
  const rate = checkCopilotRateLimit(clientKeyFromRequest(request));
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many Co-Pilot requests. Pause a moment and try again." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Expected a JSON body." }, { status: 400 });
  }

  const parsed = CopilotRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid Co-Pilot request payload." },
      { status: 400 },
    );
  }

  const input = parsed.data;
  const deterministicReply = buildDeterministicCopilotReply(input);
  const hasGatewayAuth = Boolean(
    process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN,
  );

  if (!hasGatewayAuth || process.env.VITEST) {
    return createTextStreamResponse({
      stream: deterministicTextStream(deterministicReply),
      headers: { "X-Malex-Copilot-Mode": "deterministic" },
    });
  }

  const node = getNode(input.nodeId);
  const groundedUserPrompt = [
    `Topic: ${node ? `${node.title} (Tier ${node.tier})` : input.nodeId}`,
    node?.formula ? `Core formula: ${node.formula}` : null,
    `Active problem: ${input.problemPrompt}`,
    input.problemHint ? `Problem hint: ${input.problemHint}` : null,
    input.hintTier === 2 && input.firstStep ? `Opening step only: ${input.firstStep}` : null,
    input.userDraft ? `Learner draft: ${input.userDraft}` : null,
    input.matchedSlipDiagnosis ? `Detected misconception: ${input.matchedSlipDiagnosis}` : null,
    input.consecutiveMisses ? `Consecutive misses: ${input.consecutiveMisses}` : null,
    `Learner ask: ${input.question}`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const result = streamText({
      model: PRIMARY_MODEL,
      system: buildCopilotSystemPrompt(input.persona, input.hintTier),
      prompt: groundedUserPrompt,
      maxOutputTokens: 260,
      providerOptions: {
        gateway: {
          models: FALLBACK_MODELS,
          caching: "auto",
        },
      },
    });

    return createTextStreamResponse({
      stream: toTextStream({ stream: result.stream }),
      headers: { "X-Malex-Copilot-Mode": "gateway" },
    });
  } catch {
    return createTextStreamResponse({
      stream: deterministicTextStream(deterministicReply),
      headers: { "X-Malex-Copilot-Mode": "deterministic" },
    });
  }
}
