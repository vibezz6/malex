import path from "node:path";
import type { NextConfig } from "next";
import { buildSecurityHeaders } from "./src/lib/security/csp";

// PREP_LOOK=1 uses .next-look so 8081 can stay open while Patrick uses 8080.
const look = process.env.PREP_LOOK === "1";

const SECURITY_HEADERS = buildSecurityHeaders({
  isDev: process.env.NODE_ENV !== "production",
  isPreview: process.env.VERCEL_ENV === "preview",
  isVercel: process.env.VERCEL === "1",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
});

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  ...(look ? { distDir: ".next-look" } : {}),
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: SECURITY_HEADERS,
      },
    ];
  },
};

export default nextConfig;
