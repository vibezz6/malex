// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { getNode } from "./graph";
import { createInitialState } from "./mastery";
import { GuidedStepCheck } from "./session/GuidedStepCheck";
import { SessionCompletionView } from "./session/SessionCompletionCascade";
import { WorkedExampleCard } from "./WorkedExampleCard";

afterEach(cleanup);

describe("PR 3 Live Learning Arc", () => {
  it("GuidedStepCheck validates equivalent intermediate moves live and offers 1-click apply on isolated variable", () => {
    const onUseAnswer = vi.fn();
    render(
      <GuidedStepCheck
        prompt="Solve for $x$: $5x + 2 = 37$."
        onUseAnswer={onUseAnswer}
      />,
    );

    const input = screen.getByLabelText("Try an intermediate step");
    const checkBtn = screen.getByRole("button", { name: /check step/i });

    // Non-equivalent step gets a calm check prompt without clearing
    fireEvent.change(input, { target: { value: "5x = 39" } });
    fireEvent.click(checkBtn);
    expect(screen.getByRole("status").textContent).toContain("Check this step");

    // Equivalent intermediate step appends cleanly
    fireEvent.change(input, { target: { value: "5x = 35" } });
    fireEvent.click(checkBtn);
    expect(screen.getByRole("status").textContent).toContain("Equivalent");

    // Isolating x = 7 offers 1-click apply button
    fireEvent.change(input, { target: { value: "x = 7" } });
    fireEvent.keyDown(input, { key: "Enter" });
    const useBtn = screen.getByRole("button", { name: "Use 7" });
    fireEvent.click(useBtn);
    expect(onUseAnswer).toHaveBeenCalledWith("7");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("GuidedStepCheck stays quiet on prompts without a parseable starting equation", () => {
    const { container } = render(
      <GuidedStepCheck prompt="A train travels 120 miles in 2 hours. What is its speed?" />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("WorkedExampleCard highlights the active revealed step with numbered step progress", () => {
    const { container } = render(
      <WorkedExampleCard
        kicker="Balance both sides"
        initialView="step"
        example={{
          title: "Solve",
          prompt: "Solve $3x - 5 = 16$.",
          steps: ["Add $5$: $3x = 21$.", "Divide by $3$: $x = 7$."],
          answer: "7",
        }}
      />,
    );

    expect(screen.getByText("Step 1 of 2")).toBeTruthy();
    expect(container.querySelectorAll('[data-step-active="true"]')).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Reveal next step" }));
    expect(screen.getByText("Step 2 of 2")).toBeTruthy();
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("SessionCompletionView renders museum-grade arrival sheet with Unlocked Next on Course Map cards", () => {
    const node = getNode("two-step-equations")!;
    const state = createInitialState(Date.now());
    render(
      <SessionCompletionView
        state={state}
        node={node}
        isQuiz={false}
        isBoss={false}
        isReview={false}
        isInterleaved={false}
        quizTier={undefined}
        activeSentinel={null}
        bossCrestAwardedXp={0}
        sessionTotal={4}
        sessionCorrect={4}
        sessionXp={35}
        fireSummary={[]}
        fireDetailsSummary={[]}
        quizOutcomes={[]}
        onRetryBoss={() => {}}
      />,
    );

    const unlocked = screen.getByTestId("completion-unlocked-next");
    expect(unlocked.textContent).toContain("Unlocked Next on Course Map");
    expect(unlocked.querySelectorAll("a").length).toBeGreaterThan(0);
    expect(screen.getByTestId("completion-metrics-ledger").textContent).toContain("+35");
  });
});
