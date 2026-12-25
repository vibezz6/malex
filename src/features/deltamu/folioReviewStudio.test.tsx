// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { CharacterClient } from "./CharacterClient";
import { createInitialState } from "./mastery";
import { ReviewQueueClient } from "./ReviewQueueClient";
import { writeLocalDeltaMuState } from "./storage";

function installMemoryStorage() {
  const make = (): Storage => {
    const map = new Map<string, string>();
    return {
      get length() {
        return map.size;
      },
      clear: () => map.clear(),
      getItem: (k: string) => map.get(k) ?? null,
      key: (i: number) => Array.from(map.keys())[i] ?? null,
      removeItem: (k: string) => {
        map.delete(k);
      },
      setItem: (k: string, v: string) => {
        map.set(k, String(v));
      },
    };
  };
  Object.defineProperty(window, "localStorage", { value: make(), configurable: true });
}

beforeEach(() => {
  installMemoryStorage();
});

afterEach(() => {
  cleanup();
});

function makeMastered(nodeId: string, now: number, dueOffsetDays = 7) {
  return {
    nodeId,
    status: "mastered" as const,
    masteryScore: 100,
    stabilityDays: 10,
    reps: 4,
    lapses: 0,
    lastReviewedAt: now - 2 * 86_400_000,
    dueAt: now + dueOffsetDays * 86_400_000,
    avgResponseMs: 6500,
    updatedAt: now,
    everMastered: true,
  };
}

describe("PR 4 Mastery Folio & Review Studio", () => {
  it("CharacterClient renders unified Mastery Folio ledger and hides Calculus Previews for Units 1–6 learners", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    for (const id of [
      "place-value",
      "order-of-ops",
      "exponents-roots",
      "integer-exponents",
      "one-step-equations",
    ]) {
      state.mastery[id] = makeMastered(id, now);
    }
    writeLocalDeltaMuState(state);

    render(<CharacterClient />);
    const folio = await screen.findByTestId("character-folio-ledger");
    expect(folio.textContent).toContain("Topics Mastered");
    expect(folio.textContent).toContain("14-Day Study Activity");
    expect(screen.queryByTestId("character-calc-bridges")).toBeNull();
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("ReviewQueueClient integrates Memory Strength proportional bar and gates Calculus Preview to Unit 7+ learners", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    state.mastery["place-value"] = makeMastered("place-value", now, 7);
    state.mastery["integer-exponents"] = makeMastered("integer-exponents", now, -1);
    writeLocalDeltaMuState(state);

    render(<ReviewQueueClient />);
    const mem = await screen.findByTestId("review-memory-strength");
    expect(mem.querySelector('[data-testid="review-memory-bar"]')).toBeTruthy();
    expect(screen.queryByTestId("review-bridge-suggestion")).toBeNull();
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);

    // Preserve strict client bundle isolation
    for (const file of [
      "src/features/deltamu/CharacterClient.tsx",
      "src/features/deltamu/ReviewQueueClient.tsx",
    ]) {
      const src = fs.readFileSync(path.join(process.cwd(), file), "utf8");
      expect(src).not.toContain("./generators");
      expect(src).not.toContain("./upperGenerators");
    }
  });
});
