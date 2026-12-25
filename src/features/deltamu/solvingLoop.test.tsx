// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { detectFormatOnlyMismatch } from "./mentor";
import { createInitialState } from "./mastery";
import { SessionPlayer } from "./SessionPlayer";
import { writeLocalDeltaMuState } from "./storage";
import type { GeneratedProblem } from "./types";

const MOCK_FRAC_PROBLEM: GeneratedProblem = {
  id: "fraction-add-sub-test-1",
  nodeId: "fraction-add-sub",
  prompt: "Add and simplify: $\\frac{1}{4} + \\frac{1}{4}$.",
  answer: "1/2",
  acceptableAnswers: ["1/2"],
  choices: ["1/2", "1/4", "2/8", "3/4"],
  hint: "Add numerators over the shared denominator, then reduce.",
  steps: [
    "Add numerators: $\\frac{1+1}{4} = \\frac{2}{4}$.",
    "Divide top and bottom by $2$: $\\frac{1}{2}$.",
  ],
  targetSeconds: 20,
  formatConstraint: "simplified-fraction",
};

const MOCK_TWIN_PROBLEM: GeneratedProblem = {
  ...MOCK_FRAC_PROBLEM,
  id: "fraction-add-sub-twin-1",
  prompt: "Add and simplify: $\\frac{1}{6} + \\frac{1}{6}$.",
  answer: "1/3",
  acceptableAnswers: ["1/3"],
  choices: ["1/3", "1/6", "2/3", "1/2"],
};

vi.mock("./problemLoader", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./problemLoader")>();
  return {
    ...actual,
    tryGenerateLoadedProblem: vi.fn((nodeId: string, ...args: Parameters<typeof actual.tryGenerateLoadedProblem> extends [string, ...infer R] ? R : never) => {
      if (nodeId === "fraction-add-sub") return MOCK_FRAC_PROBLEM;
      return actual.tryGenerateLoadedProblem(nodeId, ...args);
    }),
    loadProblemAsync: vi.fn(async (nodeId: string, ...args: Parameters<typeof actual.loadProblemAsync> extends [string, ...infer R] ? R : never) => {
      if (nodeId === "fraction-add-sub") return MOCK_FRAC_PROBLEM;
      return actual.loadProblemAsync(nodeId, ...args);
    }),
    tryGenerateLoadedFreshTwin: vi.fn((problem: GeneratedProblem, seed: number) => {
      if (problem.nodeId === "fraction-add-sub") return MOCK_TWIN_PROBLEM;
      return actual.tryGenerateLoadedFreshTwin(problem, seed);
    }),
    loadFreshTwinAsync: vi.fn(async (problem: GeneratedProblem, seed: number) => {
      if (problem.nodeId === "fraction-add-sub") return MOCK_TWIN_PROBLEM;
      return actual.loadFreshTwinAsync(problem, seed);
    }),
  };
});

vi.mock("./soundEngine", () => ({
  isSoundMuted: () => true,
  setSoundMuted: vi.fn(),
  playCorrectChime: vi.fn(),
  playMasteryArpeggio: vi.fn(),
  playMissSoft: vi.fn(),
}));

function seedUnlockedFractions() {
  const now = Date.now();
  const base = createInitialState(now);
  for (const id of [
    "place-value",
    "multi-digit-ops",
    "order-of-ops",
    "factors-multiples",
    "integers-negatives",
    "fraction-meaning",
  ]) {
    base.mastery[id] = {
      nodeId: id,
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 10,
      reps: 4,
      lapses: 0,
      lastReviewedAt: now - 86_400_000,
      dueAt: now + 86_400_000 * 5,
      avgResponseMs: 6000,
      updatedAt: now,
      everMastered: true,
    };
  }
  writeLocalDeltaMuState(base);
}

function installMemoryLocalStorage() {
  const map = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      get length() { return map.size; },
      clear() { map.clear(); },
      getItem(k: string) { return map.has(k) ? map.get(k)! : null; },
      key(i: number) { return Array.from(map.keys())[i] ?? null; },
      removeItem(k: string) { map.delete(k); },
      setItem(k: string, v: string) { map.set(k, String(v)); },
    } satisfies Storage,
  });
}

describe("PR 3 — Smarter Solving Loop", () => {
  beforeEach(() => {
    installMemoryLocalStorage();
    if (typeof globalThis.ResizeObserver === "undefined") {
      globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
    seedUnlockedFractions();
  });

  afterEach(() => {
    cleanup();
  });

  it("detectFormatOnlyMismatch flags equivalent unformatted answers without overriding mistake patterns", () => {
    expect(detectFormatOnlyMismatch(MOCK_FRAC_PROBLEM, "2/4")).toContain("lowest terms");
    expect(detectFormatOnlyMismatch(MOCK_FRAC_PROBLEM, "1/2")).toBeNull();
    expect(detectFormatOnlyMismatch(MOCK_FRAC_PROBLEM, "3/4")).toBeNull();

    const withPattern = {
      ...MOCK_FRAC_PROBLEM,
      mistakePatterns: [{ id: "unreduced", answer: "2/4", diagnosis: "Reduce by 2." }],
    };
    expect(detectFormatOnlyMismatch(withPattern, "2/4")).toBeNull();
  });

  it("offers a 1-chance zero-penalty format nudge on unsimplified answers, then accepts the simplified fix", () => {
    render(<SessionPlayer mode="lesson" nodeId="fraction-add-sub" />);
    fireEvent.click(screen.getByRole("button", { name: /Start Practice/i }));

    const input = screen.getByLabelText("Answer input") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "2/4" } });
    fireEvent.click(screen.getByRole("button", { name: /^Check$/i }));

    // Calm nudge appears, NO wrong feedback rendered, expression stays in the box
    expect(screen.getByTestId("session-format-nudge")).toBeTruthy();
    expect(screen.queryByText(/Not quite/i)).toBeNull();
    expect(input.value).toBe("2/4");

    // Learner simplifies to 1/2 -> marked Correct!
    fireEvent.change(input, { target: { value: "1/2" } });
    expect(screen.queryByTestId("session-format-nudge")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /^Check$/i }));
    expect(screen.getByText(/^Correct$/)).toBeTruthy();
  });

  it("supports Show all steps, 1st-miss Ask Tutor, Save takeaway, S scratchpad toggle, and Enter retries after clicking Next step", () => {
    render(<SessionPlayer mode="lesson" nodeId="fraction-add-sub" />);
    fireEvent.click(screen.getByRole("button", { name: /Start Practice/i }));

    // Submit a real miss
    const input = screen.getByLabelText("Answer input") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "99" } });
    fireEvent.click(screen.getByRole("button", { name: /^Check$/i }));

    expect(screen.getByText(/Not quite/i)).toBeTruthy();

    // 1st-miss Ask Tutor + Save takeaway + Show all steps are immediately available
    fireEvent.click(screen.getByTestId("session-show-all-steps-btn"));
    expect(screen.getByText(/full solution/i)).toBeTruthy();

    const saveBtn = screen.getByTestId("session-save-takeaway-btn");
    fireEvent.click(saveBtn);
    expect(screen.getByTestId("session-save-takeaway-btn").textContent).toContain("Saved to Notes");

    fireEvent.click(screen.getByTestId("session-feedback-ask-tutor-btn"));
    expect(screen.getByRole("tab", { name: "Tutor" }).getAttribute("aria-selected")).toBe("true");

    // Close workbench via Escape, then press bare Enter -> MUST launch Fresh Variation (twin), not skip to Next Problem
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.keyUp(window, { key: "Enter" });
    fireEvent.keyDown(document.body, { key: "Enter" });

    // Twin prompt ("1/6 + 1/6") is now active!
    expect(document.body.textContent).toContain("6");
    expect(screen.queryByText(/Not quite/i)).toBeNull();

    // Pressing S outside text field toggles Scratchpad open
    fireEvent.keyDown(document.body, { key: "s" });
    expect(screen.getByTestId("workbench-drawer")).toBeTruthy();
  });
});
