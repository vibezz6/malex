import { createHash, randomBytes } from "node:crypto";
import {
  BURST_LIMIT_MAX,
  BURST_WINDOW_MS,
  checkCopilotRateLimit,
  RATE_LIMIT_MAX,
  RATE_WINDOW_MS,
  type CopilotRateLimitResult,
} from "@/features/deltamu/copilotEngine";

export type RateLimitBackend = "upstash" | "supabase" | "memory";

export interface DistributedRateLimitResult extends CopilotRateLimitResult {
  backend: RateLimitBackend;
  fallbackReason?: "unconfigured" | "error" | "timeout";
}

export interface DistributedRateLimitOptions {
  now?: number;
  limit?: number;
  windowMs?: number;
  burstLimit?: number;
  burstWindowMs?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

const DEFAULT_BACKEND_TIMEOUT_MS = 1_200;

const UPSTASH_DUAL_WINDOW_LUA = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local windowMs = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local burstWindowMs = tonumber(ARGV[4])
local burstLimit = tonumber(ARGV[5])
local member = ARGV[6]

redis.call('ZREMRANGEBYSCORE', key, '-inf', now - windowMs)
local entries = redis.call('ZRANGE', key, 0, -1, 'WITHSCORES')
local total = #entries / 2
local burstCount = 0
local oldest = now
local oldestBurst = now
local burstCutoff = now - burstWindowMs

for i = 2, #entries, 2 do
  local score = tonumber(entries[i])
  if i == 2 then oldest = score end
  if score > burstCutoff then
    if burstCount == 0 then oldestBurst = score end
    burstCount = burstCount + 1
  end
end

if total >= limit then
  return {0, 'window', total, burstCount, oldest}
end
if burstCount >= burstLimit then
  return {0, 'burst', total, burstCount, oldestBurst}
end

redis.call('ZADD', key, now, member)
redis.call('PEXPIRE', key, windowMs + 1000)
if total == 0 then oldest = now end
return {1, 'window', total + 1, burstCount + 1, oldest}
`.trim();

/** Hash clientKey with SHA-256 so raw IP addresses are never persisted in external stores. */
export function hashRateLimitKey(clientKey: string): string {
  const digest = createHash("sha256").update(clientKey).digest("hex").slice(0, 32);
  return `malex:rl:${digest}`;
}

function isAbortError(cause: unknown): boolean {
  return Boolean(cause && typeof cause === "object" && (cause as { name?: string }).name === "AbortError");
}

async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function tryUpstashRateLimit(params: {
  url: string;
  token: string;
  hashedKey: string;
  now: number;
  limit: number;
  windowMs: number;
  burstLimit: number;
  burstWindowMs: number;
  timeoutMs: number;
  fetchImpl: typeof fetch;
}): Promise<DistributedRateLimitResult> {
  const member = `${params.now}-${randomBytes(4).toString("hex")}`;
  const endpoint = params.url.replace(/\/+$/, "");
  const response = await fetchWithTimeout(
    params.fetchImpl,
    endpoint,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        "EVAL",
        UPSTASH_DUAL_WINDOW_LUA,
        "1",
        params.hashedKey,
        String(params.now),
        String(params.windowMs),
        String(params.limit),
        String(params.burstWindowMs),
        String(params.burstLimit),
        member,
      ]),
    },
    params.timeoutMs,
  );

  if (!response.ok) {
    throw new Error(`Upstash REST status ${response.status}`);
  }

  const body = (await response.json()) as { result?: unknown; error?: string };
  if (body.error || !Array.isArray(body.result) || body.result.length < 5) {
    throw new Error(body.error || "Invalid Upstash rate-limit response");
  }

  const allowed = Number(body.result[0]) === 1;
  const policy: "burst" | "window" = body.result[1] === "burst" ? "burst" : "window";
  const totalCount = Math.max(0, Number(body.result[2]) || 0);
  const burstCount = Math.max(0, Number(body.result[3]) || 0);
  const anchorMs = Number(body.result[4]) || params.now;

  if (!allowed) {
    const activeWindow = policy === "burst" ? params.burstWindowMs : params.windowMs;
    const resetAtMs = anchorMs + activeWindow;
    const retryAfterSec = Math.max(1, Math.ceil((resetAtMs - params.now) / 1000));
    return {
      allowed: false,
      retryAfterSec,
      limit: policy === "burst" ? params.burstLimit : params.limit,
      remaining: 0,
      resetAtSec: Math.ceil(resetAtMs / 1000),
      policy,
      burstLimit: params.burstLimit,
      burstRemaining: policy === "burst" ? 0 : Math.max(0, params.burstLimit - burstCount),
      backend: "upstash",
    };
  }

  return {
    allowed: true,
    retryAfterSec: 0,
    limit: params.limit,
    remaining: Math.max(0, params.limit - totalCount),
    resetAtSec: Math.ceil((anchorMs + params.windowMs) / 1000),
    policy: "window",
    burstLimit: params.burstLimit,
    burstRemaining: Math.max(0, params.burstLimit - burstCount),
    backend: "upstash",
  };
}

async function trySupabaseRateLimit(params: {
  url: string;
  serviceKey: string;
  hashedKey: string;
  now: number;
  limit: number;
  windowMs: number;
  burstLimit: number;
  burstWindowMs: number;
  timeoutMs: number;
  fetchImpl: typeof fetch;
}): Promise<DistributedRateLimitResult> {
  const endpoint = `${params.url.replace(/\/+$/, "")}/rest/v1/rpc/check_ai_rate_limit`;
  const response = await fetchWithTimeout(
    params.fetchImpl,
    endpoint,
    {
      method: "POST",
      headers: {
        apikey: params.serviceKey,
        Authorization: `Bearer ${params.serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        p_client_key: params.hashedKey,
        p_now_ms: params.now,
        p_limit: params.limit,
        p_window_ms: params.windowMs,
        p_burst_limit: params.burstLimit,
        p_burst_window_ms: params.burstWindowMs,
      }),
    },
    params.timeoutMs,
  );

  if (!response.ok) {
    throw new Error(`Supabase RPC status ${response.status}`);
  }

  const raw = (await response.json()) as unknown;
  const row = (Array.isArray(raw) ? raw[0] : raw) as Record<string, unknown> | null;
  if (!row || typeof row.allowed !== "boolean") {
    throw new Error("Invalid Supabase rate-limit RPC payload");
  }

  const policy: "burst" | "window" = row.policy === "burst" ? "burst" : "window";
  const allowed = row.allowed;
  const retryAfterSec = allowed
    ? 0
    : Math.max(1, Math.ceil(Number(row.retry_after_sec) || 1));
  const limit = Number(row.limit_value) || (policy === "burst" ? params.burstLimit : params.limit);
  const remaining = allowed ? Math.max(0, Number(row.remaining) || 0) : 0;
  const resetAtSec =
    Number(row.reset_at_sec) ||
    Math.ceil((params.now + (policy === "burst" ? params.burstWindowMs : params.windowMs)) / 1000);
  const burstRemaining = Math.max(0, Number(row.burst_remaining) || 0);

  return {
    allowed,
    retryAfterSec,
    limit,
    remaining,
    resetAtSec,
    policy,
    burstLimit: params.burstLimit,
    burstRemaining,
    backend: "supabase",
  };
}

/**
 * Dual-window AI Tutor/Mentor rate limiter with $0 runtime spend by default.
 * Uses optional distributed backends when explicitly configured:
 * 1. Upstash Redis REST (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`)
 * 2. Opt-in Supabase RPC (`SUPABASE_RATE_LIMIT_ENABLED=1` + `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`)
 * 3. Clean in-memory dual-window fallback when absent or if a remote store errors/times out.
 */
export async function checkDistributedAiRateLimit(
  clientKey: string,
  options: DistributedRateLimitOptions = {},
): Promise<DistributedRateLimitResult> {
  const now = options.now ?? Date.now();
  const limit = options.limit ?? RATE_LIMIT_MAX;
  const windowMs = options.windowMs ?? RATE_WINDOW_MS;
  const effectiveBurstLimit = Math.max(1, Math.min(limit, options.burstLimit ?? BURST_LIMIT_MAX));
  const effectiveBurstWindow = Math.min(windowMs, options.burstWindowMs ?? BURST_WINDOW_MS);
  const timeoutMs = options.timeoutMs ?? DEFAULT_BACKEND_TIMEOUT_MS;
  const fetchImpl = options.fetchImpl ?? fetch;

  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  const supabaseEnabled =
    process.env.SUPABASE_RATE_LIMIT_ENABLED === "1" ||
    process.env.SUPABASE_RATE_LIMIT_ENABLED === "true";
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (upstashUrl && upstashToken) {
    try {
      return await tryUpstashRateLimit({
        url: upstashUrl,
        token: upstashToken,
        hashedKey: hashRateLimitKey(clientKey),
        now,
        limit,
        windowMs,
        burstLimit: effectiveBurstLimit,
        burstWindowMs: effectiveBurstWindow,
        timeoutMs,
        fetchImpl,
      });
    } catch (cause) {
      const local = checkCopilotRateLimit(
        clientKey,
        now,
        limit,
        windowMs,
        effectiveBurstLimit,
        effectiveBurstWindow,
      );
      return {
        ...local,
        backend: "memory",
        fallbackReason: isAbortError(cause) ? "timeout" : "error",
      };
    }
  }

  if (supabaseEnabled && supabaseUrl && supabaseServiceKey) {
    try {
      return await trySupabaseRateLimit({
        url: supabaseUrl,
        serviceKey: supabaseServiceKey,
        hashedKey: hashRateLimitKey(clientKey),
        now,
        limit,
        windowMs,
        burstLimit: effectiveBurstLimit,
        burstWindowMs: effectiveBurstWindow,
        timeoutMs,
        fetchImpl,
      });
    } catch (cause) {
      const local = checkCopilotRateLimit(
        clientKey,
        now,
        limit,
        windowMs,
        effectiveBurstLimit,
        effectiveBurstWindow,
      );
      return {
        ...local,
        backend: "memory",
        fallbackReason: isAbortError(cause) ? "timeout" : "error",
      };
    }
  }

  const local = checkCopilotRateLimit(
    clientKey,
    now,
    limit,
    windowMs,
    effectiveBurstLimit,
    effectiveBurstWindow,
  );
  return {
    ...local,
    backend: "memory",
    fallbackReason: "unconfigured",
  };
}
