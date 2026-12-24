// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/session/multistep/multistep-t5-linear-model-intersection",
  useSearchParams: () => new URLSearchParams(""),
}));

import { createInitialState } from "./mastery";
import { generateFreshMultistepVariation, generateMultistepTask } from "./multistepExam";
import { MultistepPlayer } from "./MultistepPlayer";
import { readLocalDeltaMuState, writeLocalDeltaMuState } from "./storage";
import { TodayFeedClient } from "./TodayFeedClient";
import type { NodeMastery } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

function installBrowserMocks() {
  const make = (): Storage => {
    const map = new Map<string, string>();
    return {
      get length() {
        return map.size;
      },
      clear() {
        map.clear();
      },
      getItem(k) {
        return map.has(k) ? map.get(k)! : null;
      },
      key(i) {
        return Array.from(map.keys())[i] ?? null;
      },
      removeItem(k) {
        map.delete(k);
      },
      setItem(k, v) {
        map.set(k, String(v));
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
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
}

function makeMastered(nodeId: string, now: number, stale = false): NodeMastery {
  return {
    nodeId,
    status: "mastered",
    masteryScore: 100,
    stabilityDays: 4,
    reps: 4,
    lapses: 0,
    lastReviewedAt: stale ? now - 5 * DAY_MS : now - DAY_MS,
    dueAt: stale ? now - DAY_MS : now + 4 * DAY_MS,
    avgResponseMs: 7000,
    updatedAt: now - DAY_MS,
    everMastered: true,
  };
}

describe("MultistepPlayer (Part a -> b -> c) & /today Multistep Scheduling", () => {
  beforeEach(() => {
    installBrowserMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("schedules an unlocked Multistep synthesis card cleanly on /today without KaTeX errors", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    state.diagnosticCompletedAt = now - 60_000;
    for (const id of ["algebra-expressions", "like-terms-distributive", "integer-exponents"]) {
      state.mastery[id] = makeMastered(id, now);
    }
    writeLocalDeltaMuState(state);

    render(<TodayFeedClient />);

    const msCard = await screen.findByTestId("today-task-multistep");
    expect(msCard.textContent).toContain("Exponent Scaling & Expression Chain");
    expect(msCard.textContent).toContain("Parts a→b→c");
    const link = msCard.querySelector("a");
    expect(link?.getAttribute("href")).toBe(
      "/session/multistep/multistep-t4-exponent-power-chain",
    );
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
    expect(document.body.textContent ?? "").not.toContain("$");
  });

  it("shows a calm locked prerequisite gate when required topics are not mastered yet", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    writeLocalDeltaMuState(state);

    render(<MultistepPlayer slug="multistep-t5-linear-model-intersection" initialSeed={1} />);

    const gate = await screen.findByTestId("multistep-locked-gate");
    expect(gate.textContent).toContain("Two-Point Line to Axis Intercepts");
    expect(gate.textContent).toContain("Locked");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("runs Part (a) miss -> single-CTA Try a Fresh Variation recovery -> clean Part a -> b -> c -> FIRe completion", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    state.diagnosticCompletedAt = now - 60_000;
    for (const id of [
      "place-value",
      "order-of-ops",
      "one-step-equations",
      "two-step-equations",
      "slope-intercept",
      "graphing-lines",
    ]) {
      state.mastery[id] = makeMastered(id, now, true);
    }
    writeLocalDeltaMuState(state);

    const slug = "multistep-t5-linear-model-intersection";
    const initialTask = generateMultistepTask(slug, 1)!;

    render(<MultistepPlayer slug={slug} initialSeed={1} />);

    const activePartA = await screen.findByTestId("multistep-active-part");
    expect(activePartA.getAttribute("data-part")).toBe("a");
    expect(screen.getByTestId("multistep-setup")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Open Co-Pilot" })).toBeTruthy();
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);

    // 1. Trigger a wrong answer on Part (a) and verify Mentor diagnosis + single-CTA recovery
    const inputA = screen.getByLabelText("Answer input for Part (a)");
    fireEvent.change(inputA, { target: { value: initialTask.parts[0].mistakePatterns[0]!.answer } });
    fireEvent.click(screen.getByTestId("multistep-check-btn"));

    const missFeedback = await screen.findByTestId("multistep-feedback");
    expect(missFeedback.getAttribute("data-correct")).toBe("false");
    expect(missFeedback.textContent).toContain("What likely happened.");

    const primaryCtas = document.querySelectorAll('[data-primary-cta="true"]');
    expect(primaryCtas).toHaveLength(1);
    const freshBtn = screen.getByTestId("multistep-fresh-variation-btn");
    expect(freshBtn.getAttribute("data-primary-cta")).toBe("true");

    // 2. Click Try a Fresh Variation -> loads fresh seeded task cleanly at Part (a)
    fireEvent.click(freshBtn);
    const freshSeed = (1 + 1 * 7919 + 1 * 101) >>> 0;
    const freshTask = generateFreshMultistepVariation(initialTask, freshSeed);

    // Solve Part (a) cleanly
    fireEvent.change(screen.getByLabelText("Answer input for Part (a)"), {
      target: { value: freshTask.parts[0].answer },
    });
    fireEvent.click(screen.getByTestId("multistep-check-btn"));
    expect((await screen.findByTestId("multistep-feedback")).getAttribute("data-correct")).toBe(
      "true",
    );
    fireEvent.click(screen.getByTestId("multistep-next-part-btn"));

    // Part (b) now active with Part (a) carry-forward ribbon visible
    expect(screen.getByTestId("multistep-active-part").getAttribute("data-part")).toBe("b");
    expect(screen.getByTestId("multistep-carry-forward").textContent).toContain("Part (a)");

    fireEvent.change(screen.getByLabelText("Answer input for Part (b)"), {
      target: { value: freshTask.parts[1].answer },
    });
    fireEvent.click(screen.getByTestId("multistep-check-btn"));
    expect((await screen.findByTestId("multistep-feedback")).getAttribute("data-correct")).toBe(
      "true",
    );
    fireEvent.click(screen.getByTestId("multistep-next-part-btn"));

    // Part (c) now active with Parts (a) and (b) carry-forward ribbon visible
    expect(screen.getByTestId("multistep-active-part").getAttribute("data-part")).toBe("c");
    const ribbon = screen.getByTestId("multistep-carry-forward").textContent ?? "";
    expect(ribbon).toContain("Part (a)");
    expect(ribbon).toContain("Part (b)");

    fireEvent.change(screen.getByLabelText("Answer input for Part (c)"), {
      target: { value: freshTask.parts[2].answer },
    });
    fireEvent.click(screen.getByTestId("multistep-check-btn"));
    expect((await screen.findByTestId("multistep-feedback")).getAttribute("data-correct")).toBe(
      "true",
    );
    fireEvent.click(screen.getByTestId("multistep-next-part-btn"));

    // Completion screen with FIRe Cascade + persisted completion
    const completeView = await screen.findByTestId("multistep-complete");
    expect(completeView.textContent).toContain("Multistep Synthesis Complete");
    expect(completeView.textContent).toContain("100%");
    expect(completeView.textContent).toContain("FIRe Chain-Reaction Cascade");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
    expect(document.body.textContent ?? "").not.toContain("$");

    const persisted = readLocalDeltaMuState();
    expect(persisted.completedMultisteps?.[slug]).toMatchObject({
      completions: 1,
      bestAccuracyPct: 100,
    });
  });
});
