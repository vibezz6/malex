// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/mentor",
  useSearchParams: () => new URLSearchParams(),
}));

import { CharacterClient } from "./CharacterClient";
import { LAB_MISSIONS_STORAGE_KEY, bankLabMissionXp } from "./labMission";
import { createInitialState } from "./mastery";
import { MentorClient } from "./MentorClient";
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
  if (!HTMLElement.prototype.scrollTo) {
    HTMLElement.prototype.scrollTo = () => {};
  }
}

describe("MentorClient Misconception Intelligence & CharacterClient Mastery Vault Polish", () => {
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

  it("renders Top Recurring Misconceptions on MentorClient with repair drill & Concept Lab links", async () => {
    const state = createInitialState(1000);
    state.mistakeHistory = [
      {
        nodeId: "two-step-equations",
        patternId: "sign-error",
        diagnosis: "Add $7$ to both sides before dividing.",
        count: 3,
        repaired: 1,
        lastSeenAt: 2000,
      },
    ];
    writeLocalDeltaMuState(state);

    render(<MentorClient />);

    const panel = await screen.findByTestId("mentor-recurring-misconceptions");
    expect(panel.textContent).toContain("Recurring Mistakes");
    expect(panel.textContent).toContain("2× open");
    expect(panel.querySelector('a[href="/session/two-step-equations"]')).toBeTruthy();
    expect(panel.querySelector('a[href="/labs?lab=two-step-equations"]')).toBeTruthy();
    expect(panel.querySelector('a[href="/session/slips"]')).toBeTruthy();
    // Calm Math Tutor welcome card without frontier jargon or out-of-level Calculus quotes on Unit 1
    const welcome = screen.getByTestId("tutor-welcome-card");
    expect(welcome.textContent).toContain("Stuck on a step?");
    expect(document.body.textContent).toContain("Math Tutor · Place Value");
    expect(document.body.textContent).not.toContain("Calibrate the frontier");
    expect(document.body.textContent).not.toContain("Socratic Hint");
    expect(welcome.textContent).not.toContain("derivative");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("surfaces Intuition Lab Missions (X / 126) and Prerequisite Mastery Health on CharacterClient", async () => {
    const now = Date.now();
    let state = createInitialState(now);
    state = bankLabMissionXp(state, {
      missionId: "number-line-warm-up",
      nodeId: "integers-negatives",
      now,
    }).state;
    state.mastery["place-value"] = {
      nodeId: "place-value",
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 14,
      reps: 5,
      lapses: 0,
      lastReviewedAt: now - 86_400_000,
      dueAt: now + 13 * 86_400_000,
      avgResponseMs: 5000,
      updatedAt: now,
      everMastered: true,
    };
    writeLocalDeltaMuState(state);
    window.localStorage.setItem(
      LAB_MISSIONS_STORAGE_KEY,
      JSON.stringify(["number-line-warm-up", "slope-warmup-intercept-2"]),
    );

    render(<CharacterClient />);

    await waitFor(() => {
      expect(screen.getByTestId("character-lab-missions").textContent).toContain("2 / 126");
    });
    const healthCard = screen.getByTestId("character-prereq-health");
    expect(healthCard.textContent).toContain("Foundation Health");
    expect(healthCard.textContent).toContain("100%");
    expect(healthCard.textContent).toContain("Solid");
  });
});
