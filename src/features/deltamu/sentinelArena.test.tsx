// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/session/quiz",
  useSearchParams: () => new URLSearchParams("tier=1&boss=1"),
}));

import { SessionPlayer } from "./SessionPlayer";
import { createInitialState } from "./mastery";
import { registerSentinelSynthesis, unregisterSentinelSynthesis } from "./sentinels";
import { writeLocalDeltaMuState } from "./storage";

function installMemoryStorage() {
  const make = (): Storage => {
    const map = new Map<string, string>();
    return {
      get length() {
        return map.size;
      },
      clear() {
        map.clear();
      },
      getItem(key) {
        return map.has(key) ? map.get(key)! : null;
      },
      key(idx) {
        return Array.from(map.keys())[idx] ?? null;
      },
      removeItem(key) {
        map.delete(key);
      },
      setItem(key, value) {
        map.set(key, String(value));
      },
    };
  };
  Object.defineProperty(window, "localStorage", { configurable: true, value: make() });
  Object.defineProperty(window, "sessionStorage", { configurable: true, value: make() });
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

describe("Tier Sentinel Synthesis Arena Hook (SessionPlayer)", () => {
  beforeEach(() => {
    installMemoryStorage();
    unregisterSentinelSynthesis(1);
    writeLocalDeltaMuState(createInitialState(Date.now()));
  });

  afterEach(() => {
    unregisterSentinelSynthesis(1);
    cleanup();
  });

  it("renders Whisper-Clean Cross-Concept Synthesis tag in fallback mode with closed-book rigor preserved", async () => {
    render(<SessionPlayer mode="quiz" tier={1} boss />);

    const tag = await screen.findByTestId("sentinel-synthesis-tag");
    expect(tag.getAttribute("data-synthesis-source")).toBe("fallback");
    expect(tag.textContent).toContain("Cross-Concept Synthesis");
    expect(tag.textContent).toContain("Order of Ops");
    expect(tag.textContent).toContain("Factors & GCF/LCM");
    expect(tag.textContent).toContain("Negatives");
    expect(tag.textContent).not.toMatch(/\b(GED|SAT|ACT|AP\s+Calc)\b/i);
    expect(screen.queryByRole("button", { name: "Open Co-Pilot" })).toBeNull();
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("pulls live synthesis boss problems when a Tier 1 synthesis generator is registered", async () => {
    registerSentinelSynthesis({
      tier: 1,
      slug: "tier1-live-arena-synthesis",
      synthesizedNodeIds: ["order-of-ops", "integers-negatives"],
      targetSeconds: 32,
      createGenerator: (tools) => (rng) => ({
        prompt: "Synthesize grouping and negatives: evaluate $5 - 2(-3)$.",
        answer: "11",
        acceptableAnswers: ["11"],
        choices: tools.makeChoices(rng, "11", ["-1", "9", "-9"]),
        hint: "Multiply before subtracting.",
        steps: ["Multiply $-2(-3) = 6$, then add $5 + 6 = 11$."],
        patternId: "sentinel-t1-live-test",
        formatConstraint: "evaluated-integer",
      }),
    });

    render(<SessionPlayer mode="quiz" tier={1} boss />);

    const tag = await screen.findByTestId("sentinel-synthesis-tag");
    expect(tag.getAttribute("data-synthesis-source")).toBe("synthesis");
    expect(tag.textContent).toContain("Cross-Concept Synthesis");
    expect(tag.textContent).toContain("Order of Ops · Negatives");
    expect(document.body.textContent).toContain("Synthesize grouping and negatives");
    expect(screen.queryByRole("button", { name: "Open Co-Pilot" })).toBeNull();
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });
});
