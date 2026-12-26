export interface SecurityHeaderOptions {
  isDev?: boolean;
  isPreview?: boolean;
  isVercel?: boolean;
  supabaseUrl?: string | null;
}

export interface SecurityHeaderEntry {
  key: string;
  value: string;
}

export const PERMISSIONS_POLICY =
  "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()";

function parseSupabaseOrigins(rawUrl?: string | null): { http: string; ws: string } | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    const wsProtocol = parsed.protocol === "https:" ? "wss:" : "ws:";
    return {
      http: parsed.origin,
      ws: `${wsProtocol}//${parsed.host}`,
    };
  } catch {
    return null;
  }
}

/**
 * Builds a strict, practical Content-Security-Policy compatible with Next.js App Router,
 * inline theme bootstrap, KaTeX, self-hosted next/font, Supabase (when configured),
 * Vercel Web Analytics/Speed Insights ('self'), and Vercel Preview Toolbar (previews only).
 */
export function buildContentSecurityPolicy(options: SecurityHeaderOptions = {}): string {
  const isDev = Boolean(options.isDev);
  const isPreview = Boolean(options.isPreview);
  const isVercel = Boolean(options.isVercel);
  const supabase = parseSupabaseOrigins(options.supabaseUrl);

  const scriptSrc = ["'self'", "'unsafe-inline'"];
  if (isDev) scriptSrc.push("'unsafe-eval'");
  if (isPreview) scriptSrc.push("https://vercel.live");

  const styleSrc = ["'self'", "'unsafe-inline'"];
  if (isPreview) styleSrc.push("https://vercel.live");

  const imgSrc = ["'self'", "data:", "blob:"];
  if (supabase) imgSrc.push(supabase.http);
  if (isPreview) imgSrc.push("https://vercel.live", "https://vercel.com");

  const fontSrc = ["'self'", "data:"];
  if (isPreview) fontSrc.push("https://vercel.live", "https://assets.vercel.com");

  const connectSrc = ["'self'"];
  if (supabase) connectSrc.push(supabase.http, supabase.ws);
  if (isDev) connectSrc.push("ws://127.0.0.1:*", "ws://localhost:*");
  if (isPreview) connectSrc.push("https://vercel.live", "wss://ws-us3.pusher.com");

  const frameSrc = isPreview ? ["https://vercel.live"] : ["'none'"];

  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    `script-src ${scriptSrc.join(" ")}`,
    `style-src ${styleSrc.join(" ")}`,
    `img-src ${imgSrc.join(" ")}`,
    `font-src ${fontSrc.join(" ")}`,
    `connect-src ${connectSrc.join(" ")}`,
    `frame-src ${frameSrc.join(" ")}`,
    "manifest-src 'self'",
    "worker-src 'self' blob:",
  ];

  // Upgrade insecure requests only on HTTPS Vercel deployments so local HTTP next start / E2E work cleanly.
  if (isVercel && !isDev) {
    directives.push("upgrade-insecure-requests");
  }

  return directives.join("; ");
}

export function buildSecurityHeaders(options: SecurityHeaderOptions = {}): SecurityHeaderEntry[] {
  const headers: SecurityHeaderEntry[] = [
    { key: "Content-Security-Policy", value: buildContentSecurityPolicy(options) },
    { key: "Permissions-Policy", value: PERMISSIONS_POLICY },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  ];

  if (options.isVercel && !options.isDev) {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload",
    });
  }

  return headers;
}
