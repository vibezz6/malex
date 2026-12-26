// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  measureWarmGenerationMs,
  prefetchStudyTopic,
  resetAdaptivePrefetchForTests,
  scheduleIdlePrefetch,
} from "./adaptivePrefetch";
import { isConceptLabGroupWarm, resetConceptLabPreloadForTests } from "./conceptLabPreload";
import { getCachedKnowledgePoints, loadKnowledgePoints } from "./enrichmentLoader";
import { getNode } from "./graph";
import { createInitialState } from "./mastery";
import {
  ensureNodeGeneratorLoaded,
  isNodeGeneratorWarm,
} from "./problemLoader";
import { SessionLearnStage } from "./session/SessionLearnStage";
import { writeLocalDeltaMuState } from "./storage";
import { TodayFeedClient } from "./TodayFeedClient";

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
  Object.defineProperty(window, "localStorage", { configurable: true, value: make() });
  Object.defineProperty(window, "sessionStorage", { configurable: true, value: make() });
}

describe("Wave 2 PR 4 — Adaptive Prefetch & Sub-50ms Warm Study Transitions", () => {
  const origRIC = (window as unknown as { requestIdleCallback?: unknown }).requestIdleCallback;
  const origCIC = (window as unknown as { cancelIdleCallback?: unknown }).cancelIdleCallback;
  const origConnection = Object.getOwnPropertyDescriptor(navigator, "connection");

  beforeEach(() => {
    installMemoryStorage();
    resetAdaptivePrefetchForTests();
    resetConceptLabPreloadForTests();
    vi.useRealTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    (window as unknown as { requestIdleCallback?: unknown }).requestIdleCallback = origRIC;
    (window as unknown as { cancelIdleCallback?: unknown }).cancelIdleCallback = origCIC;
    if (origConnection) {
      Object.defineProperty(navigator, "connection", origConnection);
    } else {
      delete (navigator as unknown as { connection?: unknown }).connection;
    }
  });

  it("scheduleIdlePrefetch uses requestIdleCallback when available and cancels cleanly", () => {
    let queuedCb: (() => void) | null = null;
    const cancelSpy = vi.fn();
    (window as unknown as { requestIdleCallback: unknown }).requestIdleCallback = vi.fn(
      (cb: () => void) => {
        queuedCb = cb;
        return 42;
      },
    );
    (window as unknown as { cancelIdleCallback: unknown }).cancelIdleCallback = cancelSpy;

    const task = vi.fn();
    const cancel = scheduleIdlePrefetch(task, { timeoutMs: 1200 });
    expect(task).not.toHaveBeenCalled();

    // Invoking idle callback executes task
    queuedCb!();
    expect(task).toHaveBeenCalledTimes(1);

    // Cancelling before execution suppresses task and calls cancelIdleCallback
    const task2 = vi.fn();
    const cancel2 = scheduleIdlePrefetch(task2);
    cancel2();
    expect(cancelSpy).toHaveBeenCalledWith(42);
    queuedCb!();
    expect(task2).not.toHaveBeenCalled();
    cancel();
  });

  it("scheduleIdlePrefetch falls back to setTimeout when requestIdleCallback is absent and respects Save-Data", () => {
    vi.useFakeTimers();
    (window as unknown as { requestIdleCallback?: unknown }).requestIdleCallback = undefined;
    (window as unknown as { cancelIdleCallback?: unknown }).cancelIdleCallback = undefined;

    const task = vi.fn();
    scheduleIdlePrefetch(task, { fallbackDelayMs: 100 });
    expect(task).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(task).toHaveBeenCalledTimes(1);

    // Dwell delay cancels cleanly on rapid pass-through navigation
    const dwellTask = vi.fn();
    const cancelDwell = scheduleIdlePrefetch(dwellTask, { dwellMs: 800, fallbackDelayMs: 50 });
    vi.advanceTimersByTime(400);
    cancelDwell();
    vi.advanceTimersByTime(1000);
    expect(dwellTask).not.toHaveBeenCalled();

    // Data Saver enabled -> skips background idle prefetch
    Object.defineProperty(navigator, "connection", {
      configurable: true,
      value: { saveData: true },
    });
    const skipped = vi.fn();
    scheduleIdlePrefetch(skipped, { fallbackDelayMs: 50 });
    vi.advanceTimersByTime(200);
    expect(skipped).not.toHaveBeenCalled();
  });

  it("warms generator, enrichment, and Concept Lab chunks and guarantees <50ms warm problem generation across all 6 chunks", async () => {
    const chunkRepresentatives: ReadonlyArray<[string, 1 | 2 | 3]> = [
      ["place-value", 1], // core
      ["factoring-quadratics", 2], // depth
      ["derivatives-power-chain", 2], // upper
      ["u-substitution-integrals", 2], // calc
      ["conic-sections", 2], // wave4-a
      ["taylor-maclaurin-series", 3], // wave4-b
    ];

    // Warm all 6 chunks + enrichment bands
    await Promise.all(
      chunkRepresentatives.map(async ([nodeId]) => {
        await ensureNodeGeneratorLoaded(nodeId);
        await loadKnowledgePoints(nodeId);
      }),
    );

    // Also confirm prefetchStudyTopic warms Concept Lab group flag idempotently
    await prefetchStudyTopic("place-value", { includeLab: true, includeTransfer: true });
    expect(isConceptLabGroupWarm("place-value")).toBe(true);
    expect(getCachedKnowledgePoints("place-value")).not.toBeNull();

    for (const [nodeId, diff] of chunkRepresentatives) {
      expect(isNodeGeneratorWarm(nodeId), `${nodeId} should be warm`).toBe(true);
      for (let seed = 1; seed <= 5; seed += 1) {
        const { problem, durationMs } = await measureWarmGenerationMs(nodeId, seed * 997, diff);
        expect(problem, `warm generation failed for ${nodeId}`).not.toBeNull();
        expect(problem!.prompt.length).toBeGreaterThan(0);
        expect(problem!.answer.length).toBeGreaterThan(0);
        expect(
          durationMs,
          `warm generation for ${nodeId} seed ${seed} took ${durationMs.toFixed(2)}ms (expected < 50ms)`,
        ).toBeLessThan(50);
      }
    }
  });

  it("TodayFeedClient warms the top queued study topic on idle after dwell and immediately on hover/focus", async () => {
    vi.useFakeTimers();
    const callbacks: Array<() => void> = [];
    (window as unknown as { requestIdleCallback: unknown }).requestIdleCallback = vi.fn(
      (cb: () => void) => {
        callbacks.push(cb);
        return callbacks.length;
      },
    );
    (window as unknown as { cancelIdleCallback: unknown }).cancelIdleCallback = vi.fn();

    writeLocalDeltaMuState(createInitialState(Date.now()));
    render(<TodayFeedClient />);

    const heroCard = screen.getByTestId("today-task-lesson");
    const ctaLink = heroCard.querySelector("a[data-prefetch-node]");
    expect(ctaLink?.getAttribute("data-prefetch-node")).toBe("place-value");
    // Does not fire before dwell window (protects rapid pass-through navigation)
    expect(callbacks).toHaveLength(0);

    act(() => {
      vi.advanceTimersByTime(850);
    });
    vi.useRealTimers();
    expect(callbacks.length).toBeGreaterThanOrEqual(1);

    // Idle callback fires -> warms Concept Lab group for place-value
    callbacks[0]!();
    await vi.waitFor(() => {
      expect(isConceptLabGroupWarm("place-value")).toBe(true);
    });

    // Reset and verify explicit pointer hover also warms immediately
    resetAdaptivePrefetchForTests();
    resetConceptLabPreloadForTests();
    fireEvent.pointerEnter(ctaLink!);
    await vi.waitFor(() => {
      expect(isConceptLabGroupWarm("place-value")).toBe(true);
    });
  });

  it("SessionLearnStage warms active topic and next queued topic on idle after dwell and immediately on Start Practice hover", async () => {
    vi.useFakeTimers();
    const callbacks: Array<() => void> = [];
    (window as unknown as { requestIdleCallback: unknown }).requestIdleCallback = vi.fn(
      (cb: () => void) => {
        callbacks.push(cb);
        return callbacks.length;
      },
    );
    (window as unknown as { cancelIdleCallback: unknown }).cancelIdleCallback = vi.fn();

    const activeNode = getNode("place-value")!;
    render(
      <SessionLearnStage
        node={activeNode}
        nextNodeId="two-step-equations"
        masteryPct={0}
        scratchpadOpen={false}
        scratchpadPaper="dots"
        workbenchTab="draw"
        onScratchpadPaperChange={vi.fn()}
        onWorkbenchTabChange={vi.fn()}
        onToggleScratchpad={vi.fn()}
        onCloseScratchpad={vi.fn()}
        onApplyStepAnswer={vi.fn()}
        onStartPractice={vi.fn()}
      />,
    );

    expect(callbacks).toHaveLength(0);
    act(() => {
      vi.advanceTimersByTime(400);
    });
    vi.useRealTimers();
    expect(callbacks.length).toBeGreaterThanOrEqual(1);
    callbacks[0]!();
    await vi.waitFor(() => {
      expect(isConceptLabGroupWarm("place-value")).toBe(true);
      expect(isConceptLabGroupWarm("two-step-equations")).toBe(true);
    });

    // Reset and verify hover on Start Practice warms the active topic immediately
    resetAdaptivePrefetchForTests();
    resetConceptLabPreloadForTests();
    fireEvent.pointerEnter(screen.getByRole("button", { name: /Start Practice/i }));
    await vi.waitFor(() => {
      expect(isConceptLabGroupWarm("place-value")).toBe(true);
    });
  });
});
