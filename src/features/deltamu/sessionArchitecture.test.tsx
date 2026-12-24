// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/today",
  useSearchParams: () => new URLSearchParams(""),
}));

import { getNode } from "./graph";
import { createInitialState } from "./mastery";
import { SessionCompletionView } from "./session/SessionCompletionCascade";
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

describe("Sprint 8B — Decomposed SessionPlayer Modules & Active Transfer/Bridge Study Loop", () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  afterEach(() => {
    cleanup();
  });

  it("SessionCompletionView surfaces Extra Challenge on all units, gates Calculus Previews to Units 7–9, and suppresses duplicates inside active runs", () => {
    const state = createInitialState(Date.now());
    const earlyNode = getNode("integer-exponents")!;

    render(
      <SessionCompletionView
        state={state}
        node={earlyNode}
        isQuiz={false}
        isBoss={false}
        isReview={false}
        isInterleaved={false}
        quizTier={undefined}
        activeSentinel={null}
        bossCrestAwardedXp={0}
        sessionTotal={4}
        sessionCorrect={4}
        sessionXp={32}
        fireSummary={[]}
        fireDetailsSummary={[]}
        quizOutcomes={[]}
        onRetryBoss={() => {}}
      />,
    );

    const transferLink = screen.getByTestId("completion-transfer-link");
    expect(transferLink.getAttribute("href")).toBe("/session/integer-exponents?mode=review&transfer=1");
    expect(screen.queryByTestId("completion-bridge-link")).toBeNull();
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);

    cleanup();

    const upperNode = getNode("exponentials-logarithms")!;
    render(
      <SessionCompletionView
        state={state}
        node={upperNode}
        isQuiz={false}
        isBoss={false}
        isReview={false}
        isInterleaved={false}
        quizTier={undefined}
        activeSentinel={null}
        bossCrestAwardedXp={0}
        sessionTotal={4}
        sessionCorrect={4}
        sessionXp={32}
        fireSummary={[]}
        fireDetailsSummary={[]}
        quizOutcomes={[]}
        onRetryBoss={() => {}}
      />,
    );

    const bridgeLink = screen.getByTestId("completion-bridge-link");
    expect(bridgeLink.getAttribute("href")).toContain("bridge=");
    expect(bridgeLink.textContent).toContain("Calculus Preview");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);

    cleanup();

    render(
      <SessionCompletionView
        state={state}
        node={upperNode}
        isQuiz={false}
        isBoss={false}
        isReview={true}
        isInterleaved={false}
        isTransfer={true}
        bridgeSlug="bridge-exponents-to-power-rule"
        quizTier={undefined}
        activeSentinel={null}
        bossCrestAwardedXp={0}
        sessionTotal={3}
        sessionCorrect={3}
        sessionXp={18}
        fireSummary={[]}
        fireDetailsSummary={[]}
        quizOutcomes={[]}
        onRetryBoss={() => {}}
      />,
    );

    expect(screen.queryByTestId("completion-transfer-link")).toBeNull();
    expect(screen.queryByTestId("completion-bridge-link")).toBeNull();
    expect(screen.getByText("Calculus Preview Complete")).toBeTruthy();
  });

  it("SessionLearnStage renders extracted KP 1 Learn view and invokes onStartPractice", () => {
    const onStartPractice = vi.fn();
    const node = getNode("order-of-ops")!;
    render(
      <SessionLearnStage
        node={node}
        masteryPct={20}
        scratchpadOpen={false}
        scratchpadPaper="dots"
        workbenchTab="draw"
        onScratchpadPaperChange={() => {}}
        onWorkbenchTabChange={() => {}}
        onToggleScratchpad={() => {}}
        onCloseScratchpad={() => {}}
        onApplyStepAnswer={() => {}}
        onStartPractice={onStartPractice}
      />,
    );

    expect(screen.getByText(node.title)).toBeTruthy();
    const startButtons = screen.getAllByRole("button", { name: /Start Practice/i });
    expect(startButtons).toHaveLength(1);
    fireEvent.click(startButtons[0]!);
    expect(onStartPractice).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("SessionLearnStage puts Worked Example 1 above a collapsed visual explorer and omits Day-1 Calculus callouts on Tier 1", () => {
    const node = getNode("place-value")!;
    render(
      <SessionLearnStage
        node={node}
        masteryPct={0}
        scratchpadOpen={false}
        scratchpadPaper="dots"
        workbenchTab="draw"
        onScratchpadPaperChange={() => {}}
        onWorkbenchTabChange={() => {}}
        onToggleScratchpad={() => {}}
        onCloseScratchpad={() => {}}
        onApplyStepAnswer={() => {}}
        onStartPractice={() => {}}
      />,
    );

    const disclosure = screen.getByTestId("learn-visual-lab-disclosure") as HTMLDetailsElement;
    expect(disclosure.open).toBe(false);
    expect(screen.queryByTestId("learn-calculus-note")).toBeNull();
    expect(screen.queryByText(/30s Mission/i)).toBeNull();
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
    // CommonTrapCallout and WorkedExampleCard kicker must render $8$/$800$ via KaTeX with zero stray raw $ signs
    expect(document.body.textContent ?? "").not.toContain("$");
  });

  it("TodayFeedClient shows clean study deck with Course Progress, Calculus I ETA, and due review card", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    state.diagnosticCompletedAt = now - 60_000;
    state.mastery["integer-exponents"] = {
      nodeId: "integer-exponents",
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 3,
      reps: 4,
      lapses: 0,
      lastReviewedAt: now - 5 * 86_400_000,
      dueAt: now - 86_400_000,
      avgResponseMs: 7000,
      updatedAt: now - 5 * 86_400_000,
      everMastered: true,
    };
    writeLocalDeltaMuState(state);

    render(<TodayFeedClient />);

    const etaCard = await screen.findByTestId("today-calculus-eta");
    expect(etaCard.textContent).toContain("Est. completion");
    const reviewCard = screen.getByTestId("today-task-review");
    expect(reviewCard.textContent).toContain("Exponent Rules");
    expect(screen.queryByTestId("today-calculus-bridge-link")).toBeNull();
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });
});
