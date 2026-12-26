import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetCopilotRateLimitForTests } from "@/features/deltamu/copilotEngine";
import { MENTOR_QUESTION_MAX } from "@/features/deltamu/mentorEngine";

const { generateTextMock, createGatewayMock, mockGatewayModelFactory, metricMock } = vi.hoisted(
  () => {
    const modelFactory = vi.fn((modelId: string) => ({ __mockGatewayModel: modelId }));
    return {
      generateTextMock: vi.fn(),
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
    generateText: generateTextMock,
    createGateway: createGatewayMock,
  };
});

vi.mock("@vercel/functions", () => ({
  metric: metricMock,
}));

import { POST } from "./route";

function post(body: unknown, headers: Record<string, string> = {}) {
  return POST(
    new Request("http://127.0.0.1/api/mentor", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "10.1.0.1",
        ...headers,
      },
      body: JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  resetCopilotRateLimitForTests();
  generateTextMock.mockReset();
  createGatewayMock.mockClear();
  mockGatewayModelFactory.mockClear();
  metricMock.mockClear();
  vi.stubEnv("AI_GATEWAY_API_KEY", "");
  vi.stubEnv("VERCEL_OIDC_TOKEN", "");
  vi.stubEnv("AI_GATEWAY_MODEL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  vi.stubEnv("SUPABASE_RATE_LIMIT_ENABLED", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("POST /api/mentor", () => {
  it("rejects a missing, blank, or non-JSON question", async () => {
    const missing = await post({});
    expect(missing.status).toBe(400);
    expect(await missing.json()).toMatchObject({ ok: false });

    const blank = await post({ question: "   " });
    expect(blank.status).toBe(400);

    const broken = await POST(
      new Request("http://127.0.0.1/api/mentor", {
        method: "POST",
        headers: { "x-forwarded-for": "10.1.0.2" },
        body: "not-json",
      }),
    );
    expect(broken.status).toBe(400);
    expect(metricMock).toHaveBeenCalledWith(
      "mentor.requests",
      1,
      expect.objectContaining({ mode: "rejected", outcome: "bad_request" }),
    );
  });

  it("answers from the graph and caps a long question in offline deterministic mode", async () => {
    const response = await post({
      question: `Explain place value ${"extra ".repeat(400)}`,
    });
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.ok).toBe(true);
    expect(body.mode).toBe("deterministic");
    expect(body.citedNodes[0]?.id).toBe("place-value");
    expect(body.reply.includes("$")).toBe(false);
    expect(generateTextMock).not.toHaveBeenCalled();
    expect(`Explain place value ${"extra ".repeat(400)}`.trim().length).toBeGreaterThan(
      MENTOR_QUESTION_MAX,
    );
    expect(metricMock).toHaveBeenCalledWith(
      "mentor.requests",
      1,
      expect.objectContaining({ mode: "deterministic", outcome: "success" }),
    );
  });

  it("falls back to the deterministic reply when AI SDK generateText fails", async () => {
    vi.stubEnv("AI_GATEWAY_API_KEY", "test-key");
    generateTextMock.mockRejectedValue(new Error("offline"));

    const response = await post({ question: "Explain place value" });
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.mode).toBe("deterministic");
    expect(body.citedNodes[0]?.id).toBe("place-value");
    expect(generateTextMock).toHaveBeenCalledTimes(1);
    const callArg = generateTextMock.mock.calls[0]?.[0] as { abortSignal?: unknown };
    expect(callArg.abortSignal).toBeInstanceOf(AbortSignal);
    expect(metricMock).toHaveBeenCalledWith(
      "mentor.requests",
      1,
      expect.objectContaining({ mode: "deterministic", outcome: "fallback" }),
    );
  });

  it("uses AI SDK v7 generateText with OIDC or API key and rejects unbalanced stray dollars", async () => {
    generateTextMock
      .mockResolvedValueOnce({
        text: "Place value scales by $10$ each column.",
      })
      .mockResolvedValueOnce({
        text: "Broken $10 unbalanced",
      });

    const enhanced = await (
      await post({ question: "Explain place value" }, { "x-vercel-oidc-token": "oidc-mentor-jwt" })
    ).json();
    expect(enhanced.mode).toBe("gateway");
    expect(enhanced.reply).toBe("Place value scales by $10$ each column.");
    expect(enhanced.citedNodes[0]?.id).toBe("place-value");
    expect(createGatewayMock).toHaveBeenCalledWith({
      apiKey: "oidc-mentor-jwt",
      headers: {
        "ai-gateway-auth-method": "oidc",
        "x-vercel-oidc-token": "oidc-mentor-jwt",
      },
    });
    expect(mockGatewayModelFactory).toHaveBeenCalledWith("anthropic/claude-haiku-4.5");
    expect(generateTextMock).toHaveBeenCalledWith(
      expect.objectContaining({
        providerOptions: {
          gateway: expect.objectContaining({
            models: ["google/gemini-2.5-flash"],
            caching: "auto",
            tags: ["app:malex", "feature:mentor", "style:default"],
            safetyIdentifier: expect.stringMatching(/^malex_[a-f0-9]{32}$/),
          }),
        },
      }),
    );

    const rejected = await (
      await post({ question: "Explain place value" }, { "x-vercel-oidc-token": "oidc-mentor-jwt" })
    ).json();
    expect(rejected.mode).toBe("deterministic");
    expect(rejected.reply.includes("$")).toBe(false);
  });

  it("accepts mentorMode and pinnedNodeId without putting dollars in the reply", async () => {
    const response = await post({
      question: "Explain place value",
      mentorMode: "quiz",
      pinnedNodeId: "quadratic-formula",
    });
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.ok).toBe(true);
    expect(body.mode).toBe("deterministic");
    expect(body.mentorMode).toBe("quiz");
    expect(body.citedNodes[0]?.id).toBe("quadratic-formula");
    expect(typeof body.formula).toBe("string");
    expect(body.formula.includes("$")).toBe(false);
    expect(Array.isArray(body.derivationSteps)).toBe(true);
    expect(body.reply.includes("$")).toBe(false);
    for (const step of body.derivationSteps as string[]) {
      expect(step.includes("$")).toBe(false);
    }

    const ignored = await (
      await post({
        question: "Explain place value",
        mentorMode: "freeform",
        pinnedNodeId: "not-a-node",
      })
    ).json();
    expect(ignored.citedNodes[0]?.id).toBe("place-value");
    expect(ignored.mentorMode).toBeUndefined();
    expect(ignored.reply.includes("$")).toBe(false);
  });

  it("rejects oversized request bodies with 413 before JSON parsing", async () => {
    const huge = await POST(
      new Request("http://127.0.0.1/api/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "10.1.0.77" },
        body: JSON.stringify({ question: "x".repeat(270_000) }),
      }),
    );
    expect(huge.status).toBe(413);
    expect(huge.headers.get("X-RateLimit-Limit")).toBe("20");
    expect(metricMock).toHaveBeenCalledWith(
      "mentor.requests",
      1,
      expect.objectContaining({ mode: "rejected", outcome: "payload_too_large" }),
    );
  });

  it("enforces burst and sliding-window rate limits per IP with consistent X-RateLimit-* headers", async () => {
    // 1. Burst window: 8 rapid requests pass, 9th returns 429 with burst policy
    for (let i = 0; i < 8; i += 1) {
      const ok = await post({ question: "Explain place value" }, { "x-forwarded-for": "10.1.0.99" });
      expect(ok.status).toBe(200);
      expect(ok.headers.get("X-RateLimit-Limit")).toBe("20");
      expect(ok.headers.get("X-RateLimit-Remaining")).toBe(String(20 - (i + 1)));
    }
    const burstBlocked = await post(
      { question: "Explain place value" },
      { "x-forwarded-for": "10.1.0.99" },
    );
    expect(burstBlocked.status).toBe(429);
    expect(Number(burstBlocked.headers.get("Retry-After"))).toBeGreaterThan(0);
    const burstBody = (await burstBlocked.json()) as { retryAfterSec?: number };
    expect(burstBody.retryAfterSec).toBeGreaterThan(0);
    expect(metricMock).toHaveBeenCalledWith("ai.rate_limit.check", 1, {
      scope: "mentor",
      backend: "memory",
      outcome: "burst",
    });
    expect(burstBlocked.headers.get("X-RateLimit-Policy")).toBe("8;w=10");
    expect(metricMock).toHaveBeenCalledWith(
      "mentor.requests",
      1,
      expect.objectContaining({ mode: "rejected", outcome: "rate_limited", reason: "burst" }),
    );

    // 2. Sliding 60s window across spaced bursts: 20 pass, 21st returns 429 with window policy
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
      for (let i = 0; i < 20; i += 1) {
        if (i === 8 || i === 16) vi.advanceTimersByTime(11_000);
        const ok = await post({ question: "Explain place value" }, { "x-forwarded-for": "10.1.0.98" });
        expect(ok.status).toBe(200);
      }
      const windowBlocked = await post(
        { question: "Explain place value" },
        { "x-forwarded-for": "10.1.0.98" },
      );
      expect(windowBlocked.status).toBe(429);
      expect(windowBlocked.headers.get("X-RateLimit-Policy")).toBe("20;w=60");
      expect(metricMock).toHaveBeenCalledWith(
        "mentor.requests",
        1,
        expect.objectContaining({ mode: "rejected", outcome: "rate_limited", reason: "window" }),
      );
    } finally {
      vi.useRealTimers();
    }
  });
});
