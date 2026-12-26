"use client";

import { useCallback, useEffect, useState } from "react";

const MIN_RETRY_AFTER_SEC = 1;
const MAX_RETRY_AFTER_SEC = 120;
const DEFAULT_RETRY_AFTER_SEC = 10;

export interface ParsedTutorRateLimit {
  isRateLimited: boolean;
  retryAfterSec: number;
  message: string;
}

/** Parse Retry-After header (numeric seconds or HTTP-date) or JSON retryAfterSec cleanly. */
export function parseRetryAfterSeconds(
  retryAfterHeader: string | null,
  bodyRetryAfterSec?: unknown,
  now = Date.now(),
): number {
  if (retryAfterHeader) {
    const trimmed = retryAfterHeader.trim();
    if (/^\d+$/.test(trimmed)) {
      const parsed = Number.parseInt(trimmed, 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        return Math.min(MAX_RETRY_AFTER_SEC, Math.max(MIN_RETRY_AFTER_SEC, parsed));
      }
    } else {
      const parsedDate = Date.parse(trimmed);
      if (Number.isFinite(parsedDate)) {
        const diffSec = Math.ceil((parsedDate - now) / 1000);
        if (diffSec > 0) {
          return Math.min(MAX_RETRY_AFTER_SEC, Math.max(MIN_RETRY_AFTER_SEC, diffSec));
        }
      }
    }
  }
  if (typeof bodyRetryAfterSec === "number" && Number.isFinite(bodyRetryAfterSec) && bodyRetryAfterSec > 0) {
    return Math.min(MAX_RETRY_AFTER_SEC, Math.max(MIN_RETRY_AFTER_SEC, Math.ceil(bodyRetryAfterSec)));
  }
  return DEFAULT_RETRY_AFTER_SEC;
}

/** Plain-English calm mentor copy for rate-limit cooldown banners. */
export function formatRateLimitCountdown(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  if (clamped <= 0) {
    return "Ready whenever you are — try sending again.";
  }
  if (clamped === 1) {
    return "You're asking fast — pause for 1 second, then try again.";
  }
  return `You're asking fast — pause for ${clamped} seconds, then try again.`;
}

export function parseTutorRateLimit(
  response: Pick<Response, "status" | "headers">,
  payload?: { error?: string; retryAfterSec?: unknown } | null,
  now = Date.now(),
): ParsedTutorRateLimit {
  if (response.status !== 429) {
    return {
      isRateLimited: false,
      retryAfterSec: 0,
      message: payload?.error || `Request failed (${response.status})`,
    };
  }
  const retryAfterSec = parseRetryAfterSeconds(
    response.headers.get("Retry-After"),
    payload?.retryAfterSec,
    now,
  );
  return {
    isRateLimited: true,
    retryAfterSec,
    message: formatRateLimitCountdown(retryAfterSec),
  };
}

/**
 * Live 1-second cooldown hook for 429 Retry-After UX.
 * Cleans up its timer automatically on unmount or when reaching 0.
 */
export function useRateLimitCooldown(): {
  cooldownSec: number;
  startCooldown: (seconds: number) => void;
  clearCooldown: () => void;
} {
  const [cooldownSec, setCooldownSec] = useState(0);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const id = window.setInterval(() => {
      setCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1_000);
    return () => window.clearInterval(id);
  }, [cooldownSec]);

  const startCooldown = useCallback((seconds: number) => {
    const clamped = Math.min(MAX_RETRY_AFTER_SEC, Math.max(MIN_RETRY_AFTER_SEC, Math.ceil(seconds)));
    setCooldownSec(clamped);
  }, []);

  const clearCooldown = useCallback(() => {
    setCooldownSec(0);
  }, []);

  return { cooldownSec, startCooldown, clearCooldown };
}
