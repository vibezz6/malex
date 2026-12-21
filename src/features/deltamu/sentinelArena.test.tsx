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
import { registerWave7Sentinels } from "./sentinelExam";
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
    registerWave7Sentinels();
    writeLocalDeltaMuState(createInitialState(Date.now()));
  });

  afterEach(() => {
    registerWave7Sentinels();
    cleanup();
  });

  it("uses live registered Wave 7B synthesis boss generators by default for Tiers 1 and 9 with closed-book rigor", async () => {
    render(<SessionPlayer mode="quiz" tier={1} boss />);

    const t1Tag = await screen.findByTestId("sentinel-synthesis-tag");
    expect(t1Tag.getAttribute("data-synthesis-source")).toBe("synthesis");
    expect(t1Tag.textContent).toContain("Cross-Concept Synthesis");
    expect(t1Tag.textContent).toContain("Order of Ops");
    expect(t1Tag.textContent).toContain("Factors & GCF/LCM");
    expect(t1Tag.textContent).toContain("Negatives");
    expect(t1Tag.textContent).not.toMatch(/\b(GED|SAT|ACT|AP\s+Calc)\b/i);
    expect(screen.queryByRole("button", { name: "Open Co-Pilot" })).toBeNull();
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);

    cleanup();

    render(<SessionPlayer mode="quiz" tier={9} boss />);
    const t9Tag = await screen.findByTestId("sentinel-synthesis-tag");
    expect(t9Tag.getAttribute("data-synthesis-source")).toBe("synthesis");
    expect(t9Tag.textContent).toContain("Cross-Concept Synthesis");
    expect(t9Tag.textContent).toContain("Derivatives");
    expect(t9Tag.textContent).toContain("Definite Integrals");
    expect(screen.queryByRole("button", { name: "Open Co-Pilot" })).toBeNull();
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("falls back gracefully to activeBossNodeIds when a tier has no synthesis generator registered", async () => {
    unregisterSentinelSynthesis(1);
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

  it("supports custom registered synthesis boss generators cleanly", async () => {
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
