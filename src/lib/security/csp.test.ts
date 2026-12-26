import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy, buildSecurityHeaders, PERMISSIONS_POLICY } from "./csp";

describe("Security headers & CSP builder", () => {
  it("builds a strict production CSP without unsafe-eval or preview domains", () => {
    const csp = buildContentSecurityPolicy({
      isDev: false,
      isPreview: false,
      isVercel: true,
      supabaseUrl: "https://demo-project.supabase.co",
    });
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-src 'none'");
    expect(csp).toContain("connect-src 'self' https://demo-project.supabase.co wss://demo-project.supabase.co");
    expect(csp).toContain("img-src 'self' data: blob: https://demo-project.supabase.co");
    expect(csp).toContain("upgrade-insecure-requests");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).not.toContain("vercel.live");
  });

  it("allows Vercel Preview Toolbar origins only on preview deployments", () => {
    const csp = buildContentSecurityPolicy({
      isDev: false,
      isPreview: true,
      isVercel: true,
    });
    expect(csp).toContain("script-src 'self' 'unsafe-inline' https://vercel.live");
    expect(csp).toContain("frame-src https://vercel.live");
    expect(csp).toContain("wss://ws-us3.pusher.com");
    expect(csp).not.toContain("'unsafe-eval'");
  });

  it("omits upgrade-insecure-requests and HSTS on local HTTP builds and ignores invalid Supabase URLs", () => {
    const headers = buildSecurityHeaders({
      isDev: false,
      isPreview: false,
      isVercel: false,
      supabaseUrl: "javascript:alert(1)",
    });
    const byKey = new Map(headers.map((h) => [h.key, h.value]));
    const csp = byKey.get("Content-Security-Policy") ?? "";
    expect(csp).not.toContain("upgrade-insecure-requests");
    expect(csp).not.toContain("javascript:");
    expect(byKey.get("Permissions-Policy")).toBe(PERMISSIONS_POLICY);
    expect(byKey.has("Strict-Transport-Security")).toBe(false);
  });

  it("includes HSTS on production Vercel deployments", () => {
    const headers = buildSecurityHeaders({
      isDev: false,
      isPreview: false,
      isVercel: true,
    });
    const hsts = headers.find((h) => h.key === "Strict-Transport-Security")?.value;
    expect(hsts).toContain("max-age=63072000");
  });
});
