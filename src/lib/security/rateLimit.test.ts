import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetCopilotRateLimitForTests } from "@/features/deltamu/copilotEngine";
import { checkDistributedAiRateLimit, hashRateLimitKey } from "./rateLimit";

describe("Distributed AI Rate Limiter (Upstash / Supabase / Memory fallback)", () => {
  beforeEach(() => {
    resetCopilotRateLimitForTests();
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    vi.stubEnv("SUPABASE_RATE_LIMIT_ENABLED", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("hashes client keys with SHA-256 without leaking raw IP addresses", () => {
    const key = hashRateLimitKey("copilot:203.0.113.42");
    expect(key).toMatch(/^malex:rl:[a-f0-9]{32}$/);
    expect(key).not.toContain("203.0.113.42");
  });

  it("uses the in-memory dual-window fallback with $0 external calls when unconfigured", async () => {
    const fetchMock = vi.fn();
    const res = await checkDistributedAiRateLimit("copilot:10.0.0.1", {
      now: 100_000,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(res.allowed).toBe(true);
    expect(res.backend).toBe("memory");
    expect(res.fallbackReason).toBe("unconfigured");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("uses Upstash Redis REST atomic EVAL when configured and enforces burst & window rejections", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io/");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "upstash-secret-token");
    const now = 1_700_000_000_000;

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ result: [1, "window", 3, 2, now - 4000] }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ result: [0, "burst", 8, 8, now - 3000] }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ result: [0, "window", 20, 4, now - 45000] }), { status: 200 }),
      );

    const allowed = await checkDistributedAiRateLimit("copilot:198.51.100.7", {
      now,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(allowed.allowed).toBe(true);
    expect(allowed.backend).toBe("upstash");
    expect(allowed.remaining).toBe(17);
    expect(allowed.burstRemaining).toBe(6);

    // Ensure raw IP never left the server
    const sentBody = String(fetchMock.mock.calls[0]?.[1]?.body ?? "");
    expect(sentBody).not.toContain("198.51.100.7");
    expect(sentBody).toContain(hashRateLimitKey("copilot:198.51.100.7"));

    const burstDenied = await checkDistributedAiRateLimit("copilot:198.51.100.7", {
      now,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(burstDenied.allowed).toBe(false);
    expect(burstDenied.backend).toBe("upstash");
    expect(burstDenied.policy).toBe("burst");
    expect(burstDenied.retryAfterSec).toBe(7);

    const windowDenied = await checkDistributedAiRateLimit("copilot:198.51.100.7", {
      now,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(windowDenied.allowed).toBe(false);
    expect(windowDenied.backend).toBe("upstash");
    expect(windowDenied.policy).toBe("window");
    expect(windowDenied.retryAfterSec).toBe(15);
  });

  it("falls back gracefully to in-memory limiter if Upstash errors or times out", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "upstash-secret-token");

    const errorFetch = vi.fn().mockResolvedValue(new Response("boom", { status: 500 }));
    const errRes = await checkDistributedAiRateLimit("mentor:10.0.1.1", {
      now: 100_000,
      fetchImpl: errorFetch as unknown as typeof fetch,
    });
    expect(errRes.allowed).toBe(true);
    expect(errRes.backend).toBe("memory");
    expect(errRes.fallbackReason).toBe("error");

    const timeoutFetch = vi.fn().mockRejectedValue(Object.assign(new Error("aborted"), { name: "AbortError" }));
    const timeoutRes = await checkDistributedAiRateLimit("mentor:10.0.1.2", {
      now: 100_000,
      fetchImpl: timeoutFetch as unknown as typeof fetch,
    });
    expect(timeoutRes.allowed).toBe(true);
    expect(timeoutRes.backend).toBe("memory");
    expect(timeoutRes.fallbackReason).toBe("timeout");
  });

  it("supports opt-in Supabase RPC rate limiting only when SUPABASE_RATE_LIMIT_ENABLED=1", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://proj.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "svc-secret");

    const fetchMock = vi.fn();
    // Flag unset -> stays strictly in-memory
    const offRes = await checkDistributedAiRateLimit("mentor:10.0.2.1", {
      now: 200_000,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(offRes.backend).toBe("memory");
    expect(fetchMock).not.toHaveBeenCalled();

    // Flag enabled -> calls RPC and honors allowed + 429 payloads
    vi.stubEnv("SUPABASE_RATE_LIMIT_ENABLED", "1");
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            allowed: true,
            remaining: 19,
            reset_at_sec: 260,
            policy: "window",
            burst_remaining: 7,
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            allowed: false,
            retry_after_sec: 9,
            remaining: 0,
            reset_at_sec: 209,
            policy: "burst",
            burst_remaining: 0,
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(new Response("rpc missing", { status: 404 }));

    const ok = await checkDistributedAiRateLimit("mentor:10.0.2.2", {
      now: 200_000,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(ok.allowed).toBe(true);
    expect(ok.backend).toBe("supabase");
    expect(ok.remaining).toBe(19);

    const blocked = await checkDistributedAiRateLimit("mentor:10.0.2.2", {
      now: 200_000,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.backend).toBe("supabase");
    expect(blocked.policy).toBe("burst");
    expect(blocked.retryAfterSec).toBe(9);

    // Missing RPC falls back cleanly to memory
    const fallback = await checkDistributedAiRateLimit("mentor:10.0.2.3", {
      now: 200_000,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(fallback.allowed).toBe(true);
    expect(fallback.backend).toBe("memory");
    expect(fallback.fallbackReason).toBe("error");
  });
});
