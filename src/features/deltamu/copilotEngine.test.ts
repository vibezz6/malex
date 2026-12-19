import { describe, expect, it } from "vitest";
import katex from "katex";
import { createInitialState } from "./mastery";
import {
  awardCodexPinXp,
  buildCopilotInlineActions,
  buildCopilotSystemPrompt,
  buildDeterministicCopilotReply,
  buildProposedCodexPin,
  checkCopilotRateLimit,
  CODEX_PIN_XP,
  resetCopilotRateLimitForTests,
  sanitizeStreamingMath,
} from "./copilotEngine";

function assertBalancedKatex(text: string) {
  let i = 0;
  while (i < text.length) {
    if (text[i] === "$") {
      const end = text.indexOf("$", i + 1);
      expect(end, `balanced $ in "${text}"`).toBeGreaterThan(i);
      const expr = text.slice(i + 1, end);
      expect(() =>
        katex.renderToString(expr, { throwOnError: true, strict: "ignore" }),
      ).not.toThrow();
      i = end + 1;
    } else {
      i += 1;
    }
  }
}

describe("P2.1 Socratic AI Co-Pilot engine", () => {
  it("builds anti-spoiler replies across all 4 personas and 3 hint tiers with clean KaTeX", () => {
    const personas = ["coach", "feynman", "socratic", "speedrun"] as const;
    const tiers = [1, 2, 3] as const;

    for (const persona of personas) {
      for (const hintTier of tiers) {
        const reply = buildDeterministicCopilotReply({
          nodeId: "two-step-equations",
          problemPrompt: "Solve $5x - 3 = 32$ for $x$.",
          problemHint: "Undo $-3$ first, then divide by $5$.",
          firstStep: "Add $3$ to both sides: $5x = 35$.",
          userDraft: "5.8",
          hintTier,
          persona,
          question: "I am stuck on the first move.",
        });
        expect(reply.length).toBeGreaterThan(20);
        // Never leaks canonical answer 7 directly as "= 7"
        expect(reply).not.toContain("x = 7");
        assertBalancedKatex(sanitizeStreamingMath(reply));
      }
    }
  });

  it("strips a trailing unclosed $ during mid-stream token rendering", () => {
    expect(sanitizeStreamingMath("Add $5$ to get $4x")).toBe("Add $5$ to get 4x");
    expect(sanitizeStreamingMath("Add $5$ to get $4x = 24$")).toBe("Add $5$ to get $4x = 24$");
  });

  it("enforces anti-spoiler rules in the AI Gateway system prompt", () => {
    const p1 = buildCopilotSystemPrompt("socratic", 1);
    const p3 = buildCopilotSystemPrompt("speedrun", 3);
    expect(p1).toContain("TIER 1 (NUDGE)");
    expect(buildCopilotSystemPrompt("coach", 2)).toContain("NEVER reveal");
    expect(p1.toLowerCase()).toContain("never give the final answer");
    expect(p3).toContain("ANALOGOUS TWIN");
    expect(p3).toContain("3 ultra-short bullet points");
  });

  it("proposes concise Codex pins and awards +5 XP idempotently", () => {
    const pin = buildProposedCodexPin(
      "two-step-equations",
      "Undo addition or subtraction before dividing by the coefficient. Then verify by plugging back in.",
    );
    expect(pin).toContain("Undo addition or subtraction");

    const init = createInitialState(1_000);
    const first = awardCodexPinXp(init, "two-step-equations", "pin-abc", 2_000);
    expect(first.awarded).toBe(true);
    expect(first.state.lifetimeXp).toBe(CODEX_PIN_XP);

    const dup = awardCodexPinXp(first.state, "two-step-equations", "pin-abc", 3_000);
    expect(dup.awarded).toBe(false);
    expect(dup.state.lifetimeXp).toBe(CODEX_PIN_XP);
  });

  it("builds Concept Lab and Prerequisite inline actions when available", () => {
    const actions = buildCopilotInlineActions("one-step-equations");
    expect(actions.some((a) => a.kind === "concept-lab" && a.href.includes("/labs?lab="))).toBe(true);
    expect(actions.some((a) => a.kind === "prerequisite" && a.href.includes("/session/"))).toBe(true);
  });

  it("enforces sliding-window rate limits cleanly", () => {
    resetCopilotRateLimitForTests();
    for (let i = 0; i < 3; i += 1) {
      expect(checkCopilotRateLimit("ip-test", 10_000 + i * 100, 3, 60_000).allowed).toBe(true);
    }
    const blocked = checkCopilotRateLimit("ip-test", 10_500, 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
    // Recovers after window slides past
    expect(checkCopilotRateLimit("ip-test", 80_000, 3, 60_000).allowed).toBe(true);
  });
});
