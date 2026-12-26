// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/today",
  useSearchParams: () => new URLSearchParams(""),
}));

import { CharacterClient } from "./CharacterClient";
import { createInitialState, selectDueReviewCount } from "./mastery";
import { writeLocalDeltaMuState } from "./storage";
import { getDueReviewNodes } from "./taskFeed";
import { TodayFeedClient } from "./TodayFeedClient";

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
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

describe("Wave 3 PR 2 — Shell Efficiency, Today Focus & Progress Ergonomics", () => {
  beforeEach(() => {
    installMemoryStorage();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ source: "local", authenticated: false }),
      }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("keeps AppShell nav-only on desktop and uses lightweight selectDueReviewCount instead of computeOperativeProfile", () => {
    const shellSrc = readFileSync(join(process.cwd(), "src/components/AppShell.tsx"), "utf8");
    expect(shellSrc).toContain("selectDueReviewCount");
    expect(shellSrc).not.toContain("computeOperativeProfile");
    expect(shellSrc).not.toContain("./operative");

    const now = Date.now();
    const day = 86_400_000;
    const state = createInitialState(now);
    expect(selectDueReviewCount(state, now)).toBe(getDueReviewNodes(state, now).length);

    state.mastery["place-value"] = {
      nodeId: "place-value",
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 3,
      reps: 4,
      lapses: 0,
      lastReviewedAt: now - 5 * day,
      dueAt: now - day,
      avgResponseMs: 5000,
      updatedAt: now - day,
      everMastered: true,
    };
    state.mastery["order-of-ops"] = {
      nodeId: "order-of-ops",
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 30,
      reps: 5,
      lapses: 0,
      lastReviewedAt: now - day,
      dueAt: now + 20 * day,
      avgResponseMs: 4500,
      updatedAt: now - day,
      everMastered: true,
    };
    state.events.push({
      id: "q-miss-1",
      nodeId: "order-of-ops",
      kind: "quiz",
      correct: false,
      responseMs: 9000,
      fluency: "slow",
      xpEarned: 0,
      createdAt: now - 1000,
    });

    expect(selectDueReviewCount(state, now)).toBe(2);
    expect(selectDueReviewCount(state, now)).toBe(getDueReviewNodes(state, now).length);
  });

  it("surfaces real diagnosed slip on Today Hero Mistake Repair card, compact mobile ETA, and XP momentum cues", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    state.diagnosticCompletedAt = now - 60_000;
    state.mastery["integers-negatives"] = {
      nodeId: "integers-negatives",
      status: "mastered",
      masteryScore: 95,
      stabilityDays: 5,
      reps: 3,
      lapses: 1,
      lastReviewedAt: now - 86_400_000,
      dueAt: now + 4 * 86_400_000,
      avgResponseMs: 6500,
      updatedAt: now - 86_400_000,
      everMastered: true,
    };
    state.events.push({
      id: "ev-today-1",
      nodeId: "integers-negatives",
      kind: "lesson",
      correct: true,
      responseMs: 4200,
      fluency: "fast",
      xpEarned: 20,
      createdAt: now - 10_000,
    });
    state.mistakeHistory = [
      {
        nodeId: "integers-negatives",
        patternId: "sign-drop",
        diagnosis: "Dropped the negative sign when subtracting a larger integer.",
        count: 2,
        repaired: 0,
        lastSeenAt: now - 5_000,
      },
    ];
    writeLocalDeltaMuState(state);

    render(<TodayFeedClient />);

    const repairCard = await screen.findByTestId("today-task-repair");
    expect(repairCard.textContent).toContain(
      "Dropped the negative sign when subtracting a larger integer.",
    );
    expect(repairCard.textContent).not.toContain("Work through 1 recent mistake");

    const etaStrip = screen.getByTestId("today-calculus-eta");
    expect(etaStrip.className).toContain("flex");
    expect(etaStrip.className).toContain("sm:block");

    const momentum = screen.getByTestId("today-pace-momentum");
    expect(momentum.textContent).toContain("30 XP to today");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("prevents 2-line wrap on CharacterClient Est. Completion and clarifies 82 Calculus Track vs 90 Total across /character and /", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    for (let i = 0; i < 6; i += 1) {
      const ids = [
        "place-value",
        "multi-digit-ops",
        "order-of-ops",
        "factors-multiples",
        "integers-negatives",
        "fractions-basics",
      ];
      state.mastery[ids[i]!] = {
        nodeId: ids[i]!,
        status: "mastered",
        masteryScore: 100,
        stabilityDays: 12,
        reps: 4,
        lapses: 0,
        lastReviewedAt: now - 86_400_000,
        dueAt: now + 8 * 86_400_000,
        avgResponseMs: 5000,
        updatedAt: now - 86_400_000,
        everMastered: true,
      };
    }
    writeLocalDeltaMuState(state);

    render(<CharacterClient />);
    const etaBlock = await screen.findByTestId("progress-calculus-eta");
    const dd = etaBlock.querySelector("dd");
    expect(dd?.className).toContain("whitespace-nowrap");

    const breakdown = screen.getByTestId("character-track-breakdown");
    expect(breakdown.textContent).toContain("82 core topics");
    expect(breakdown.textContent).toContain("+8 optional Unit 10 Linear Algebra");
    expect(breakdown.textContent).toContain("90 total");

    const landingSrc = readFileSync(join(process.cwd(), "src/app/page.tsx"), "utf8");
    expect(landingSrc).toContain("Calculus Track");
    expect(landingSrc).toContain("Unit 10 Linear Algebra");
  });
});
