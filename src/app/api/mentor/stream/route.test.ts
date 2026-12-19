import { beforeEach, describe, expect, it } from "vitest";
import { resetCopilotRateLimitForTests } from "@/features/deltamu/copilotEngine";
import { POST } from "./route";

describe("POST /api/mentor/stream", () => {
  beforeEach(() => {
    resetCopilotRateLimitForTests();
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

  it("streams a grounded Socratic coaching response in offline/deterministic mode", async () => {
    const req = new Request("http://localhost/api/mentor/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.0.1" },
      body: JSON.stringify({
        nodeId: "two-step-equations",
        problemPrompt: "Solve $3x - 7 = 14$ for $x$.",
        problemHint: "Add $7$ to both sides first.",
        firstStep: "Add $7$ to both sides: $3x = 21$.",
        hintTier: 2,
        persona: "coach",
        question: "Walk me through step 1",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("X-Malex-Copilot-Mode")).toBe("deterministic");
    const text = await res.text();
    expect(text).toContain("3x = 21");
    expect(text).not.toContain("x = 7");
  });

  it("rate limits excessive requests from the same IP with 429", async () => {
    const makeReq = () =>
      new Request("http://localhost/api/mentor/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.0.99" },
        body: JSON.stringify({
          nodeId: "place-value",
          problemPrompt: "What is the value of $8$ in $865$?",
          hintTier: 1,
          persona: "speedrun",
          question: "Quick nudge",
        }),
      });

    for (let i = 0; i < 20; i += 1) {
      expect((await POST(makeReq())).status).toBe(200);
    }
    const limited = await POST(makeReq());
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("Retry-After"))).toBeGreaterThan(0);
  });
});
