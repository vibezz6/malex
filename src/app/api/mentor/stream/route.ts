import { createGateway, createTextStreamResponse, streamText } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildCopilotSystemPrompt,
  buildDeterministicCopilotReply,
  checkCopilotRateLimit,
} from "@/features/deltamu/copilotEngine";
import { getNode } from "@/features/deltamu/graph";

export const dynamic = "force-dynamic";

const DEFAULT_PRIMARY_MODEL = "anthropic/claude-haiku-4.5";
const FALLBACK_MODELS = ["google/gemini-2.5-flash"];
const SYMBOL_FOR_REQ_CONTEXT = Symbol.for("@vercel/request-context");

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

function getRequestContextOidcToken(): string | undefined {
  const globals = globalThis as typeof globalThis & {
    [SYMBOL_FOR_REQ_CONTEXT]?: {
      get?: () => { headers?: Record<string, string | undefined> } | undefined;
    };
  };
  return globals[SYMBOL_FOR_REQ_CONTEXT]?.get?.()?.headers?.["x-vercel-oidc-token"]?.trim() || undefined;
}

function resolveGatewayModel(request: Request): {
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

function readTextDelta(part: { type: string }): string | null {
  if (part.type !== "text-delta") return null;
  if ("text" in part && typeof part.text === "string" && part.text.length > 0) {
    return part.text;
  }
  return null;
}

async function openResilientGatewayStream<T extends { type: string }>(
  sourceStream: ReadableStream<T>,
  deterministicReply: string,
): Promise<{ mode: "gateway" | "deterministic"; stream: ReadableStream<string> }> {
  const reader = sourceStream.getReader();
  let firstChunk: string | null = null;

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) {
        break;
      }
      if (value.type === "error") {
        await reader.cancel().catch(() => {});
        return {
          mode: "deterministic",
          stream: deterministicTextStream(deterministicReply),
        };
      }
      const delta = readTextDelta(value);
      if (delta !== null) {
        firstChunk = delta;
        break;
      }
    }
  } catch {
    await reader.cancel().catch(() => {});
    return {
      mode: "deterministic",
      stream: deterministicTextStream(deterministicReply),
    };
  }

  if (firstChunk === null) {
    reader.releaseLock();
    return {
      mode: "deterministic",
      stream: deterministicTextStream(deterministicReply),
    };
  }

  let sentFirst = false;
  let finished = false;

  const stream = new ReadableStream<string>({
    async pull(controller) {
      if (!sentFirst) {
        sentFirst = true;
        controller.enqueue(firstChunk);
        return;
      }
      if (finished) {
        controller.close();
        return;
      }

      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) {
            finished = true;
            reader.releaseLock();
            controller.close();
            return;
          }
          if (value.type === "error") {
            finished = true;
            await reader.cancel().catch(() => {});
            controller.enqueue(`\n\n${deterministicReply}`);
            controller.close();
            return;
          }
          const delta = readTextDelta(value);
          if (delta !== null) {
            controller.enqueue(delta);
            return;
          }
        }
      } catch {
        finished = true;
        await reader.cancel().catch(() => {});
        controller.enqueue(`\n\n${deterministicReply}`);
        controller.close();
      }
    },
    async cancel(reason) {
      finished = true;
      await reader.cancel(reason).catch(() => {});
    },
  });

  return { mode: "gateway", stream };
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
  const gatewayTarget = resolveGatewayModel(request);

  if (!gatewayTarget.configured) {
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
      model: gatewayTarget.model,
      system: buildCopilotSystemPrompt(input.persona, input.hintTier),
      prompt: groundedUserPrompt,
      maxOutputTokens: 260,
      maxRetries: 1,
      abortSignal: request.signal,
      onError: () => {},
      providerOptions: {
        gateway: {
          models: FALLBACK_MODELS,
          caching: "auto",
        },
      },
    });

    const { mode, stream } = await openResilientGatewayStream(result.stream, deterministicReply);

    return createTextStreamResponse({
      stream,
      headers: { "X-Malex-Copilot-Mode": mode },
    });
  } catch {
    return createTextStreamResponse({
      stream: deterministicTextStream(deterministicReply),
      headers: { "X-Malex-Copilot-Mode": "deterministic" },
    });
  }
}
