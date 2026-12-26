import { metric } from "@vercel/functions";
import { createTextStreamResponse, isStepCount, streamText } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildCopilotSystemPrompt,
  buildDeterministicCopilotReply,
  encodeCopilotDirectivesFrame,
  rateLimitHeaders,
  type CopilotToolDirective,
} from "@/features/deltamu/copilotEngine";
import { checkDistributedAiRateLimit } from "@/lib/security/rateLimit";
import {
  buildCopilotTools,
  buildGatewayProviderOptions,
  clientKeyFromRequest,
  dedupeDirectives,
  extractDirectiveFromToolResultPart,
  resolveMalexGatewayModel,
} from "@/features/deltamu/copilotTools";
import { getNode } from "@/features/deltamu/graph";

export const dynamic = "force-dynamic";
const MAX_STREAM_BODY_BYTES = 16_384;

const CopilotRequestSchema = z.object({
  nodeId: z.string().min(1).max(80),
  problemPrompt: z.string().min(1).max(600),
  problemHint: z.string().max(400).optional(),
  firstStep: z.string().max(400).optional(),
  userDraft: z.string().max(160).optional(),
  stepsPadRows: z.array(z.string().max(140)).max(8).optional(),
  weakPrerequisites: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        title: z.string().min(1).max(120),
      }),
    )
    .max(4)
    .optional(),
  matchedSlipDiagnosis: z.string().max(400).optional(),
  consecutiveMisses: z.number().int().min(0).max(20).optional(),
  hintTier: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
  persona: z.enum(["coach", "feynman", "socratic", "speedrun"]).default("coach"),
  question: z.string().min(1).max(600),
});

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

async function openResilientGatewayStream<T extends { type: string; output?: unknown }>(
  sourceStream: ReadableStream<T>,
  deterministicReply: string,
): Promise<{
  mode: "gateway" | "deterministic";
  fallback: boolean;
  stream: ReadableStream<string>;
}> {
  const reader = sourceStream.getReader();
  const collectedDirectives: CopilotToolDirective[] = [];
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
          fallback: true,
          stream: deterministicTextStream(deterministicReply),
        };
      }
      const directive = extractDirectiveFromToolResultPart(value);
      if (directive) {
        collectedDirectives.push(directive);
        continue;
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
      fallback: true,
      stream: deterministicTextStream(deterministicReply),
    };
  }

  if (firstChunk === null) {
    reader.releaseLock();
    const deduped = dedupeDirectives(collectedDirectives);
    if (deduped.length > 0) {
      metric("copilot.tool_calls", deduped.length, { outcome: "success" });
    }
    const trailer = encodeCopilotDirectivesFrame(deduped);
    return {
      mode: "deterministic",
      fallback: true,
      stream: deterministicTextStream(`${deterministicReply}${trailer}`),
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
            const deduped = dedupeDirectives(collectedDirectives);
            if (deduped.length > 0) {
              metric("copilot.tool_calls", deduped.length, { outcome: "success" });
              controller.enqueue(encodeCopilotDirectivesFrame(deduped));
            }
            controller.close();
            return;
          }
          if (value.type === "error") {
            finished = true;
            await reader.cancel().catch(() => {});
            const deduped = dedupeDirectives(collectedDirectives);
            const trailer = encodeCopilotDirectivesFrame(deduped);
            controller.enqueue(`\n\n${deterministicReply}${trailer}`);
            controller.close();
            return;
          }
          const directive = extractDirectiveFromToolResultPart(value);
          if (directive) {
            collectedDirectives.push(directive);
            continue;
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
        const deduped = dedupeDirectives(collectedDirectives);
        const trailer = encodeCopilotDirectivesFrame(deduped);
        controller.enqueue(`\n\n${deterministicReply}${trailer}`);
        controller.close();
      }
    },
    async cancel(reason) {
      finished = true;
      await reader.cancel(reason).catch(() => {});
    },
  });

  return { mode: "gateway", fallback: false, stream };
}

export async function POST(request: Request) {
  const startedAt = performance.now();
  const clientKey = clientKeyFromRequest(request, "copilot");
  const rlStartedAt = performance.now();
  const rate = await checkDistributedAiRateLimit(clientKey);
  metric("ai.rate_limit.check", 1, {
    scope: "copilot",
    backend: rate.backend,
    outcome: rate.allowed ? "allowed" : rate.policy,
  });
  metric("ai.rate_limit.duration_ms", Math.round(performance.now() - rlStartedAt), {
    scope: "copilot",
    backend: rate.backend,
  });
  const rlHeaders = rateLimitHeaders(rate);
  if (!rate.allowed) {
    metric("copilot.requests", 1, {
      mode: "rejected",
      outcome: "rate_limited",
      reason: rate.policy,
      hint_tier: "unknown",
    });
    metric("copilot.duration_ms", Math.round(performance.now() - startedAt), {
      mode: "rejected",
      outcome: "rate_limited",
    });
    return NextResponse.json(
      {
        ok: false,
        error: "Too many Math Tutor requests. Pause a moment and try again.",
        retryAfterSec: rate.retryAfterSec,
      },
      { status: 429, headers: rlHeaders },
    );
  }

  let rawText = "";
  try {
    rawText = await request.text();
  } catch {
    metric("copilot.requests", 1, { mode: "rejected", outcome: "bad_request", hint_tier: "unknown" });
    metric("copilot.duration_ms", Math.round(performance.now() - startedAt), {
      mode: "rejected",
      outcome: "bad_request",
    });
    return NextResponse.json(
      { ok: false, error: "Expected a JSON body." },
      { status: 400, headers: rlHeaders },
    );
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_STREAM_BODY_BYTES) {
    metric("copilot.requests", 1, {
      mode: "rejected",
      outcome: "payload_too_large",
      hint_tier: "unknown",
    });
    metric("copilot.duration_ms", Math.round(performance.now() - startedAt), {
      mode: "rejected",
      outcome: "payload_too_large",
    });
    return NextResponse.json(
      { ok: false, error: "Math Tutor request payload is too large." },
      { status: 413, headers: rlHeaders },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = JSON.parse(rawText);
  } catch {
    metric("copilot.requests", 1, { mode: "rejected", outcome: "bad_request", hint_tier: "unknown" });
    metric("copilot.duration_ms", Math.round(performance.now() - startedAt), {
      mode: "rejected",
      outcome: "bad_request",
    });
    return NextResponse.json(
      { ok: false, error: "Expected a JSON body." },
      { status: 400, headers: rlHeaders },
    );
  }

  const parsed = CopilotRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    metric("copilot.requests", 1, { mode: "rejected", outcome: "bad_request", hint_tier: "unknown" });
    metric("copilot.duration_ms", Math.round(performance.now() - startedAt), {
      mode: "rejected",
      outcome: "bad_request",
    });
    return NextResponse.json(
      { ok: false, error: "Invalid Math Tutor request payload." },
      { status: 400, headers: rlHeaders },
    );
  }

  const input = parsed.data;
  const hintTierTag = String(input.hintTier);
  const deterministicReply = buildDeterministicCopilotReply(input);
  const gatewayTarget = resolveMalexGatewayModel(request);

  if (!gatewayTarget.configured) {
    metric("copilot.requests", 1, {
      mode: "deterministic",
      outcome: "success",
      hint_tier: hintTierTag,
    });
    metric("copilot.duration_ms", Math.round(performance.now() - startedAt), {
      mode: "deterministic",
      outcome: "success",
    });
    return createTextStreamResponse({
      stream: deterministicTextStream(deterministicReply),
      headers: { ...rlHeaders, "X-Malex-Copilot-Mode": "deterministic" },
    });
  }

  const node = getNode(input.nodeId);
  const cleanSteps = input.stepsPadRows?.map((r) => r.trim()).filter(Boolean) ?? [];
  const weakPrereqSummary =
    input.weakPrerequisites && input.weakPrerequisites.length > 0
      ? input.weakPrerequisites.map((p) => `${p.title} (${p.id})`).join(", ")
      : null;

  const groundedUserPrompt = [
    `Topic: ${node ? `${node.title} (${node.id}, Tier ${node.tier})` : input.nodeId}`,
    node?.formula ? `Core formula: ${node.formula}` : null,
    `Active problem: ${input.problemPrompt}`,
    input.problemHint ? `Problem hint: ${input.problemHint}` : null,
    input.hintTier === 2 && input.firstStep ? `Opening step only: ${input.firstStep}` : null,
    input.userDraft ? `Learner draft: ${input.userDraft}` : null,
    cleanSteps.length > 0 ? `Learner StepsPad work: ${cleanSteps.join(" -> ")}` : null,
    weakPrereqSummary ? `Shaky prerequisites: ${weakPrereqSummary}` : null,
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
      tools: buildCopilotTools(input.nodeId),
      stopWhen: isStepCount(2),
      maxOutputTokens: 260,
      maxRetries: 1,
      abortSignal: request.signal,
      onError: () => {},
      providerOptions: {
        gateway: buildGatewayProviderOptions({
          clientKey,
          tags: [
            "app:malex",
            "feature:tutor",
            `persona:${input.persona}`,
            `hint:t${input.hintTier}`,
          ],
        }),
      },
    });

    const { mode, fallback, stream } = await openResilientGatewayStream(
      result.stream,
      deterministicReply,
    );
    const outcome = fallback ? "fallback" : "success";
    metric("copilot.requests", 1, { mode, outcome, hint_tier: hintTierTag });
    metric("copilot.duration_ms", Math.round(performance.now() - startedAt), { mode, outcome });

    return createTextStreamResponse({
      stream,
      headers: { ...rlHeaders, "X-Malex-Copilot-Mode": mode },
    });
  } catch {
    metric("copilot.requests", 1, {
      mode: "deterministic",
      outcome: "fallback",
      hint_tier: hintTierTag,
    });
    metric("copilot.duration_ms", Math.round(performance.now() - startedAt), {
      mode: "deterministic",
      outcome: "fallback",
    });
    return createTextStreamResponse({
      stream: deterministicTextStream(deterministicReply),
      headers: { ...rlHeaders, "X-Malex-Copilot-Mode": "deterministic" },
    });
  }
}
