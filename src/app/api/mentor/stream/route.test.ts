import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  extractCopilotDirectives,
  resetCopilotRateLimitForTests,
} from "@/features/deltamu/copilotEngine";

const { streamTextMock, createGatewayMock, mockGatewayModelFactory, metricMock } = vi.hoisted(
  () => {
    const modelFactory = vi.fn((modelId: string) => ({ __mockGatewayModel: modelId }));
    return {
      streamTextMock: vi.fn(),
      createGatewayMock: vi.fn(() => modelFactory),
      mockGatewayModelFactory: modelFactory,
      metricMock: vi.fn(),
    };
  },
);

vi.mock("ai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("ai")>();
  return {
    ...actual,
    streamText: streamTextMock,
    createGateway: createGatewayMock,
  };
});

vi.mock("@vercel/functions", () => ({
  metric: metricMock,
}));

import { POST } from "./route";

const SYMBOL_FOR_REQ_CONTEXT = Symbol.for("@vercel/request-context");

const BASE_BODY = {
  nodeId: "two-step-equations",
  problemPrompt: "Solve $3x - 7 = 14$ for $x$.",
  problemHint: "Add $7$ to both sides first.",
  firstStep: "Add $7$ to both sides: $3x = 21$.",
  hintTier: 2 as const,
  persona: "coach" as const,
  question: "Walk me through step 1",
};

function makeRequest(headers: Record<string, string> = {}, body: unknown = BASE_BODY) {
  return new Request("http://localhost/api/mentor/stream", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": "10.0.0.1",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

function makePartStream(
  parts: Array<{ type: string; text?: string; error?: unknown; output?: unknown }>,
  failAfterEmit?: Error,
): ReadableStream<{ type: string; text?: string; error?: unknown; output?: unknown }> {
  let idx = 0;
  return new ReadableStream({
    pull(controller) {
      if (idx < parts.length) {
        controller.enqueue(parts[idx]!);
        idx += 1;
        return;
      }
      if (failAfterEmit) {
        controller.error(failAfterEmit);
        return;
      }
      controller.close();
    },
  });
}

describe("POST /api/mentor/stream", () => {
  beforeEach(() => {
    resetCopilotRateLimitForTests();
    streamTextMock.mockReset();
    createGatewayMock.mockClear();
    mockGatewayModelFactory.mockClear();
    metricMock.mockClear();
    vi.stubEnv("AI_GATEWAY_API_KEY", "");
    vi.stubEnv("VERCEL_OIDC_TOKEN", "");
    vi.stubEnv("AI_GATEWAY_MODEL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  vi.stubEnv("SUPABASE_RATE_LIMIT_ENABLED", "");
    delete (globalThis as Record<symbol, unknown>)[SYMBOL_FOR_REQ_CONTEXT];
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    delete (globalThis as Record<symbol, unknown>)[SYMBOL_FOR_REQ_CONTEXT];
  });

  it("returns 400 on invalid JSON or missing fields", async () => {
    const badJson = new Request("http://localhost/api/mentor/stream", {
      method: "POST",
      body: "{bad",
    });
    expect((await POST(badJson)).status).toBe(400);

    const missingFields = new Request("http://localhost/api/mentor/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nodeId: "place-value" }),
    });
    expect((await POST(missingFields)).status).toBe(400);
  });

  it("streams a grounded Socratic coaching response in offline/deterministic mode without calling gateway", async () => {
    const res = await POST(makeRequest({ "x-vercel-oidc-token": "   " }));
    expect(res.status).toBe(200);
    expect(res.headers.get("X-Malex-Copilot-Mode")).toBe("deterministic");
    expect(streamTextMock).not.toHaveBeenCalled();
    const text = await res.text();
    expect(text).toContain("3x = 21");
    expect(text).not.toContain("x = 7");
  });

  it("authenticates via x-vercel-oidc-token header and streams live gateway text", async () => {
    streamTextMock.mockReturnValue({
      stream: makePartStream([
        { type: "start" },
        { type: "text-delta", text: "Start by adding $7$ " },
        { type: "text-delta", text: "to both sides so $3x$ stands alone." },
        { type: "finish" },
      ]),
    });

    const res = await POST(makeRequest({ "x-vercel-oidc-token": "oidc-jwt-token-123" }));
    expect(res.status).toBe(200);
    expect(res.headers.get("X-Malex-Copilot-Mode")).toBe("gateway");
    expect(createGatewayMock).toHaveBeenCalledWith({
      apiKey: "oidc-jwt-token-123",
      headers: {
        "ai-gateway-auth-method": "oidc",
        "x-vercel-oidc-token": "oidc-jwt-token-123",
      },
    });
    expect(mockGatewayModelFactory).toHaveBeenCalledWith("anthropic/claude-haiku-4.5");
    expect(streamTextMock).toHaveBeenCalledWith(
      expect.objectContaining({
        model: { __mockGatewayModel: "anthropic/claude-haiku-4.5" },
        maxOutputTokens: 260,
        providerOptions: {
          gateway: expect.objectContaining({
            models: ["google/gemini-2.5-flash"],
            caching: "auto",
            tags: ["app:malex", "feature:tutor", "persona:coach", "hint:t2"],
            safetyIdentifier: expect.stringMatching(/^malex_[a-f0-9]{32}$/),
          }),
        },
      }),
    );

    const text = await res.text();
    expect(text).toBe("Start by adding $7$ to both sides so $3x$ stands alone.");
  });

  it("prefers AI_GATEWAY_API_KEY over x-vercel-oidc-token header when both are present", async () => {
    vi.stubEnv("AI_GATEWAY_API_KEY", "vck_live_test_key");
    vi.stubEnv("AI_GATEWAY_MODEL", "openai/gpt-5-mini");
    streamTextMock.mockReturnValue({
      stream: makePartStream([{ type: "text-delta", text: "Undo the subtraction first." }]),
    });

    const res = await POST(makeRequest({ "x-vercel-oidc-token": "oidc-header-token" }));
    expect(res.status).toBe(200);
    expect(res.headers.get("X-Malex-Copilot-Mode")).toBe("gateway");
    expect(createGatewayMock).not.toHaveBeenCalled();
    expect(streamTextMock).toHaveBeenCalledWith(
      expect.objectContaining({ model: "openai/gpt-5-mini" }),
    );
    expect(await res.text()).toBe("Undo the subtraction first.");
  });

  it("supports VERCEL_OIDC_TOKEN env and Vercel request-context OIDC token", async () => {
    vi.stubEnv("VERCEL_OIDC_TOKEN", "env-oidc-token");
    streamTextMock.mockReturnValue({
      stream: makePartStream([{ type: "text-delta", text: "Isolate the $3x$ term first." }]),
    });

    const envRes = await POST(makeRequest({ "x-forwarded-for": "10.0.0.2" }));
    expect(envRes.headers.get("X-Malex-Copilot-Mode")).toBe("gateway");
    expect(await envRes.text()).toBe("Isolate the $3x$ term first.");

    vi.stubEnv("VERCEL_OIDC_TOKEN", "");
    (globalThis as Record<symbol, unknown>)[SYMBOL_FOR_REQ_CONTEXT] = {
      get: () => ({ headers: { "x-vercel-oidc-token": "ctx-oidc-token" } }),
    };
    streamTextMock.mockReturnValue({
      stream: makePartStream([{ type: "text-delta", text: "What undoes $-7$?" }]),
    });

    const ctxRes = await POST(makeRequest({ "x-forwarded-for": "10.0.0.3" }));
    expect(ctxRes.headers.get("X-Malex-Copilot-Mode")).toBe("gateway");
    expect(await ctxRes.text()).toBe("What undoes $-7$?");
  });

  it.each([
    ["401 Unauthorized error part", makePartStream([{ type: "start" }, { type: "error", error: Object.assign(new Error("Unauthorized"), { statusCode: 401 }) }])],
    ["402 Payment Required error part", makePartStream([{ type: "error", error: Object.assign(new Error("Insufficient funds"), { statusCode: 402 }) }])],
    ["429 Rate Limited error part", makePartStream([{ type: "error", error: Object.assign(new Error("Rate limited"), { statusCode: 429 }) }])],
    ["network stream rejection", makePartStream([], new Error("ECONNRESET"))],
    ["empty gateway completion", makePartStream([{ type: "start" }, { type: "finish" }])],
  ])("falls back cleanly to deterministic coaching on pre-chunk %s", async (_label, failingStream) => {
    streamTextMock.mockReturnValue({ stream: failingStream });

    const res = await POST(makeRequest({ "x-vercel-oidc-token": "oidc-jwt-token" }));
    expect(res.status).toBe(200);
    expect(res.headers.get("X-Malex-Copilot-Mode")).toBe("deterministic");
    const text = await res.text();
    expect(text).toContain("3x = 21");
    expect(text).not.toContain("x = 7");
  });

  it("falls back cleanly when streamText throws synchronously", async () => {
    streamTextMock.mockImplementation(() => {
      throw new Error("Gateway unavailable");
    });

    const res = await POST(makeRequest({ "x-vercel-oidc-token": "oidc-jwt-token" }));
    expect(res.status).toBe(200);
    expect(res.headers.get("X-Malex-Copilot-Mode")).toBe("deterministic");
    const text = await res.text();
    expect(text).toContain("3x = 21");
  });

  it("recovers gracefully on mid-stream error part or read rejection without breaking the stream", async () => {
    streamTextMock.mockReturnValue({
      stream: makePartStream([
        { type: "text-delta", text: "First, undo $-7$." },
        { type: "error", error: new Error("upstream reset") },
      ]),
    });

    const errPartRes = await POST(makeRequest({ "x-vercel-oidc-token": "oidc-jwt-token" }));
    expect(errPartRes.status).toBe(200);
    expect(errPartRes.headers.get("X-Malex-Copilot-Mode")).toBe("gateway");
    const errPartText = await errPartRes.text();
    expect(errPartText).toContain("First, undo $-7$.");
    expect(errPartText).toContain("3x = 21");

    streamTextMock.mockReturnValue({
      stream: makePartStream([{ type: "text-delta", text: "Look at the $-7$ term." }], new Error("socket hang up")),
    });

    const rejectRes = await POST(
      makeRequest({ "x-vercel-oidc-token": "oidc-jwt-token", "x-forwarded-for": "10.0.0.4" }),
    );
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.headers.get("X-Malex-Copilot-Mode")).toBe("gateway");
    const rejectText = await rejectRes.text();
    expect(rejectText).toContain("Look at the $-7$ term.");
    expect(rejectText).toContain("3x = 21");
  });

  it("rejects oversized stream request bodies with 413 before JSON parsing", async () => {
    const huge = new Request("http://localhost/api/mentor/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.0.88" },
      body: JSON.stringify({ ...BASE_BODY, question: "x".repeat(20_000) }),
    });
    const res = await POST(huge);
    expect(res.status).toBe(413);
    expect(res.headers.get("X-RateLimit-Limit")).toBe("20");
  });

  it("enforces burst and sliding-window rate limits with consistent X-RateLimit-* headers", async () => {
    const makeRateReq = (ip: string) =>
      makeRequest(
        { "x-forwarded-for": ip },
        {
          nodeId: "place-value",
          problemPrompt: "What is the value of $8$ in $865$?",
          hintTier: 1,
          persona: "speedrun",
          question: "Quick nudge",
        },
      );

    for (let i = 0; i < 8; i += 1) {
      const ok = await POST(makeRateReq("10.0.0.99"));
      expect(ok.status).toBe(200);
      expect(ok.headers.get("X-RateLimit-Remaining")).toBe(String(20 - (i + 1)));
    }
    const burstLimited = await POST(makeRateReq("10.0.0.99"));
    expect(burstLimited.status).toBe(429);
    expect(burstLimited.headers.get("X-RateLimit-Policy")).toBe("8;w=10");
    expect(Number(burstLimited.headers.get("Retry-After"))).toBeGreaterThan(0);
    const burstBody = (await burstLimited.json()) as { retryAfterSec?: number };
    expect(burstBody.retryAfterSec).toBeGreaterThan(0);
    expect(metricMock).toHaveBeenCalledWith("ai.rate_limit.check", 1, {
      scope: "copilot",
      backend: "memory",
      outcome: "burst",
    });

    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
      for (let i = 0; i < 20; i += 1) {
        if (i === 8 || i === 16) vi.advanceTimersByTime(11_000);
        expect((await POST(makeRateReq("10.0.0.98"))).status).toBe(200);
      }
      const windowLimited = await POST(makeRateReq("10.0.0.98"));
      expect(windowLimited.status).toBe(429);
      expect(windowLimited.headers.get("X-RateLimit-Policy")).toBe("20;w=60");
    } finally {
      vi.useRealTimers();
    }
  });

  it("passes AI SDK v7 tools + StepsPad/weakPrerequisites context, appends directives frame, and emits custom metrics", async () => {
    streamTextMock.mockReturnValue({
      stream: makePartStream([
        { type: "start" },
        {
          type: "tool-result",
          output: {
            ok: true,
            directive: {
              kind: "open-concept-lab",
              nodeId: "two-step-equations",
              title: "Two-Step Equations",
              href: "/labs?lab=two-step-equations",
              reason: "Tilt the balance scale to see why undoing -7 first keeps both sides level.",
            },
          },
        },
        {
          type: "tool-result",
          output: {
            ok: true,
            directive: {
              kind: "propose-codex-pin",
              note: "Undo addition/subtraction before dividing by the variable's coefficient.",
            },
          },
        },
        { type: "text-delta", text: "Add $7$ to both sides first so $3x$ stands alone." },
        { type: "finish" },
      ]),
    });

    const res = await POST(
      makeRequest(
        { "x-vercel-oidc-token": "oidc-tool-jwt", "x-forwarded-for": "10.0.0.77" },
        {
          ...BASE_BODY,
          stepsPadRows: ["3x - 7 = 14", "3x = 7"],
          weakPrerequisites: [{ id: "one-step-equations", title: "One-Step Equations" }],
        },
      ),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("X-Malex-Copilot-Mode")).toBe("gateway");

    const callArg = streamTextMock.mock.calls[0]?.[0] as {
      prompt?: string;
      tools?: Record<string, unknown>;
      stopWhen?: unknown;
    };
    expect(callArg.prompt).toContain("Learner StepsPad work: 3x - 7 = 14 -> 3x = 7");
    expect(callArg.prompt).toContain("Shaky prerequisites: One-Step Equations (one-step-equations)");
    expect(Object.keys(callArg.tools ?? {}).sort()).toEqual([
      "highlightPrerequisite",
      "openConceptLab",
      "proposeCodexPin",
    ]);
    expect(typeof callArg.stopWhen).toBe("function");

    const raw = await res.text();
    const { cleanText, directives } = extractCopilotDirectives(raw);
    expect(cleanText).toBe("Add $7$ to both sides first so $3x$ stands alone.");
    expect(directives).toHaveLength(2);
    expect(directives[0]).toMatchObject({
      kind: "open-concept-lab",
      nodeId: "two-step-equations",
      href: "/labs?lab=two-step-equations",
    });
    expect(directives[1]).toMatchObject({
      kind: "propose-codex-pin",
      note: "Undo addition/subtraction before dividing by the variable's coefficient.",
    });

    expect(metricMock).toHaveBeenCalledWith("copilot.tool_calls", 2, { outcome: "success" });
    expect(metricMock).toHaveBeenCalledWith("copilot.requests", 1, {
      mode: "gateway",
      outcome: "success",
      hint_tier: "2",
    });
    expect(metricMock).toHaveBeenCalledWith(
      "copilot.duration_ms",
      expect.any(Number),
      { mode: "gateway", outcome: "success" },
    );
  });
});
