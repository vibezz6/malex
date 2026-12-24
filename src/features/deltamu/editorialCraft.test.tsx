// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CharacterClient } from "./CharacterClient";
import { TodayFeedClient } from "./TodayFeedClient";
import { createInitialState } from "./mastery";
import { writeLocalDeltaMuState } from "./storage";

function installStorage(): Storage {
  const map = new Map<string, string>();
  const fake: Storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index) {
      return [...map.keys()][index] ?? null;
    },
    removeItem(key) {
      map.delete(key);
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
  };
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    enumerable: true,
    get: () => fake,
  });
  return fake;
}

beforeEach(() => {
  installStorage();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({
      ok: true,
      json: async () => ({ source: "local", authenticated: false }),
    })),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("PR 4 calm early-learner ETA and Extra Practice progressive disclosure", () => {
  it("hides far-future multi-year ETA and tucks zero-count Extra Practice behind More stats for a sparse 1-topic learner", async () => {
    const now = Date.now();
    const day = 86_400_000;
    const state = createInitialState(now);
    state.diagnosticCompletedAt = now - 5 * day;
    state.lifetimeXp = 30;
    state.mastery["place-value"] = {
      nodeId: "place-value",
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 2,
      reps: 3,
      lapses: 0,
      lastReviewedAt: now - 3 * day,
      dueAt: now - day,
      avgResponseMs: 8500,
      updatedAt: now - 3 * day,
      everMastered: true,
    };
    state.events = [
      {
        id: "ev-sparse-1",
        nodeId: "place-value",
        kind: "lesson",
        correct: true,
        responseMs: 8500,
        fluency: "fast",
        xpEarned: 15,
        createdAt: now - 10 * day,
      },
      {
        id: "ev-sparse-2",
        nodeId: "place-value",
        kind: "review",
        correct: true,
        responseMs: 7800,
        fluency: "fast",
        xpEarned: 15,
        createdAt: now - 5 * day,
      },
      {
        id: "ev-sparse-3",
        nodeId: "place-value",
        kind: "review",
        correct: true,
        responseMs: 7600,
        fluency: "fast",
        xpEarned: 15,
        createdAt: now - 3_600_000,
      },
    ];
    writeLocalDeltaMuState(state);

    const { unmount } = render(<TodayFeedClient />);
    await screen.findByTestId("today-header");
    expect(screen.queryByTestId("today-calculus-eta")).toBeNull();
    unmount();

    render(<CharacterClient />);
    await screen.findByTestId("character-mastery-spine");
    expect(screen.queryByTestId("progress-calculus-eta")).toBeNull();
    expect(screen.getByTestId("character-more-stats")).toBeTruthy();
  });

  it("shows Extra Practice directly and shows ETA once learner reaches 5 mastered topics", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    for (const id of [
      "place-value",
      "multi-digit-ops",
      "order-of-ops",
      "factors-multiples",
      "integers-negatives",
    ]) {
      state.mastery[id] = {
        nodeId: id,
        status: "mastered",
        masteryScore: 100,
        stabilityDays: 7,
        reps: 4,
        lapses: 0,
        lastReviewedAt: now - 3_600_000,
        dueAt: now + 6 * 86_400_000,
        avgResponseMs: 7000,
        updatedAt: now,
        everMastered: true,
      };
    }
    writeLocalDeltaMuState(state);

    render(<CharacterClient />);
    await screen.findByTestId("character-mastery-spine");
    expect(screen.getByTestId("progress-calculus-eta")).toBeTruthy();
    expect(screen.queryByTestId("character-more-stats")).toBeNull();
    expect(screen.getByTestId("character-transfer-bridges")).toBeTruthy();
  });
});
