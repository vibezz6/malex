// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/session/place-value",
  useSearchParams: () => new URLSearchParams(""),
}));

import { INITIAL_FLOW_COMBO } from "./flowCombo";
import { getNode } from "./graph";
import { MathInputBox } from "./MathInputBox";
import { createEmptyMathDoc, type MathDoc } from "./mathInputModel";
import { MathKeypad } from "./MathKeypad";
import { MathWorkbench, ScratchpadToggle } from "./MathWorkbench";
import { SessionDrillAnswerArea } from "./session/SessionDrillAnswerArea";
import { SessionDrillFeedbackPanel } from "./session/SessionDrillFeedbackPanel";
import { SessionLearnStage } from "./session/SessionLearnStage";
import type { FeedbackState } from "./session/sessionGrading";
import type { GeneratedProblem } from "./types";
import type { WorkbenchTab } from "./workbenchPrefs";

const SAMPLE_PROBLEM: GeneratedProblem = {
  id: "w3-p1",
  nodeId: "fractions-basics",
  prompt: "Simplify the fraction $\\frac{4}{8}$.",
  answer: "1/2",
  acceptableAnswers: ["1/2"],
  choices: ["1/2", "1/4", "2/3", "3/4"],
  hint: "Divide numerator and denominator by 4.",
  steps: ["Find $\\gcd(4, 8) = 4$.", "Divide top and bottom by $4$: $\\frac{1}{2}$."],
  targetSeconds: 20,
};

describe("Wave 3 PR 1 — Session Study Craft, Math Typography & Lazy Workbench", () => {
  beforeEach(() => {
    if (typeof globalThis.ResizeObserver === "undefined") {
      globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  afterEach(() => {
    cleanup();
  });

  it("defines single Atelier input focus glow (no double focus ring) and harmonized 1.04em KaTeX scaling in globals.css", () => {
    const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
    expect(css).toContain("--input-focus-ring:");
    expect(css).toContain(".atelier-field:focus:not([data-focus-host=\"true\"])");
    expect(css).toContain("box-shadow: var(--input-focus-ring);");
    expect(css).toMatch(/\.katex\s*\{\s*font-size:\s*1\.04em;/);
    expect(css).toContain(".malex-problem-stem .katex");
  });

  it("applies single focus ring and sharpened active-slot highlight on MathInputBox fractions and exponents", () => {
    function InputHost() {
      const [doc, setDoc] = useState<MathDoc>(() => createEmptyMathDoc());
      return <MathInputBox doc={doc} onDocChange={setDoc} />;
    }

    render(<InputHost />);
    const input = screen.getByLabelText("Answer input") as HTMLInputElement;
    const box = screen.getByTestId("math-input-box");

    expect(box.getAttribute("data-focused")).toBe("false");
    fireEvent.focus(input);
    expect(box.getAttribute("data-focused")).toBe("true");
    expect(box.className).toContain("shadow-[var(--input-focus-ring)]");
    expect(box.className).not.toContain("shadow-[var(--focus-ring)]");

    // Build fraction 3/4 and confirm denominator slot is actively highlighted
    fireEvent.keyDown(input, { key: "3" });
    fireEvent.keyDown(input, { key: "/" });
    fireEvent.keyDown(input, { key: "4" });
    const denSlot = document.querySelector('[data-math-slot="den"]');
    expect(denSlot?.getAttribute("data-active-slot")).toBe("true");
    expect(denSlot?.className).toContain("ring-1");
  });

  it("renders balanced mobile grids on algebra/function keypads and distinct disabled vs active Check button", () => {
    render(
      <MathKeypad
        mode="algebra"
        tier={7}
        onInsert={() => {}}
        onBackspace={() => {}}
      />,
    );
    const algebraGrid = screen.getByTestId("math-keypad-algebra-grid");
    expect(algebraGrid.className).toContain("grid-cols-5");
    expect(algebraGrid.querySelectorAll("button")).toHaveLength(15);

    const fnGroup = screen.getByRole("group", { name: "Function symbols" });
    expect(fnGroup.className).toContain("grid-cols-4");
    expect(fnGroup.querySelectorAll("button")).toHaveLength(12);

    cleanup();

    const node = getNode("fractions-basics")!;
    const { rerender } = render(
      <SessionDrillAnswerArea
        problem={SAMPLE_PROBLEM}
        questionIndex={0}
        activeNode={node}
        isQuiz={false}
        isBoss={false}
        activeSentinel={null}
        activeBossSlot={undefined}
        synthesizedSkills={[]}
        synthesisSource={null}
        quizOutcomes={[]}
        sessionTotal={0}
        hasFeedback={false}
        feedbackCorrect={false}
        codexAhaText={null}
        showCodexAha={false}
        onHideCodexAha={vi.fn()}
        transferTag={null}
        showHint={false}
        onToggleHint={vi.fn()}
        guideCursor={0}
        onAdvanceGuide={vi.fn()}
        onStartGuide={vi.fn()}
        onApplyStepAnswer={vi.fn()}
        answerMode="type"
        mathDoc={createEmptyMathDoc()}
        typed=""
        onMathDocChange={vi.fn()}
        inputRef={createRef<HTMLInputElement>()}
        useThumbPad={false}
        onToggleThumbPad={vi.fn()}
        formatCue={null}
        formatNudge={null}
        keypadMode="arithmetic"
        functionsPinned={null}
        onFunctionsPinnedChange={vi.fn()}
        onInsertToken={vi.fn()}
        onBackspaceToken={vi.fn()}
        onSubmitAnswer={vi.fn()}
      />,
    );

    expect(screen.getByTestId("session-problem-stem").className).toContain("malex-problem-stem");
    const checkBtn = screen.getByTestId("session-check-btn") as HTMLButtonElement;
    expect(checkBtn.disabled).toBe(true);
    expect(checkBtn.className).toContain("disabled:border-[var(--hairline)]");

    rerender(
      <SessionDrillAnswerArea
        problem={SAMPLE_PROBLEM}
        questionIndex={0}
        activeNode={node}
        isQuiz={false}
        isBoss={false}
        activeSentinel={null}
        activeBossSlot={undefined}
        synthesizedSkills={[]}
        synthesisSource={null}
        quizOutcomes={[]}
        sessionTotal={0}
        hasFeedback={false}
        feedbackCorrect={false}
        codexAhaText={null}
        showCodexAha={false}
        onHideCodexAha={vi.fn()}
        transferTag={null}
        showHint={false}
        onToggleHint={vi.fn()}
        guideCursor={0}
        onAdvanceGuide={vi.fn()}
        onStartGuide={vi.fn()}
        onApplyStepAnswer={vi.fn()}
        answerMode="type"
        mathDoc={createEmptyMathDoc()}
        typed="1/2"
        onMathDocChange={vi.fn()}
        inputRef={createRef<HTMLInputElement>()}
        useThumbPad={false}
        onToggleThumbPad={vi.fn()}
        formatCue={null}
        formatNudge={null}
        keypadMode="arithmetic"
        functionsPinned={null}
        onFunctionsPinnedChange={vi.fn()}
        onInsertToken={vi.fn()}
        onBackspaceToken={vi.fn()}
        onSubmitAnswer={vi.fn()}
      />,
    );
    expect((screen.getByTestId("session-check-btn") as HTMLButtonElement).disabled).toBe(false);
  });

  it("flattens wrong-answer feedback into calm 2-layer hairline sections with zero nested bordered cards", () => {
    const node = getNode("fractions-basics")!;
    const wrongFeedback: FeedbackState = {
      correct: false,
      fluency: "steady",
      xpEarned: 0,
      masteryDelta: 0,
      responseSec: 7.2,
      userAnswer: "2/8",
      fireCredited: [],
      assisted: false,
    };

    render(
      <SessionDrillFeedbackPanel
        problem={SAMPLE_PROBLEM}
        activeNode={node}
        answerMode="type"
        feedback={wrongFeedback}
        deltaLabel="Let's lock this in"
        flowCombo={INITIAL_FLOW_COMBO}
        isQuiz={false}
        canUseCopilot={true}
        stepCursor={1}
        onAdvanceStep={vi.fn()}
        onShowAllSteps={vi.fn()}
        onOpenCopilot={vi.fn()}
        savedTakeawayKey={null}
        onSaveTakeaway={vi.fn()}
        activeRescueTarget={null}
        rescueSalt={1}
        seedBase={1}
        onRescueComplete={vi.fn()}
        onReturnFromRescue={vi.fn()}
        goalReached={false}
        nextBtnRef={createRef<HTMLButtonElement>()}
        isSubmitGestureActive={() => false}
        onFreshTwin={vi.fn()}
        onNextProblem={vi.fn()}
      />,
    );

    const panel = screen.getByTestId("session-feedback-panel");
    expect(panel.className).toContain("bg-[var(--shelf)]");
    const comparison = screen.getByTestId("session-wrong-comparison");
    expect(comparison.className).toContain("border-t");
    expect(comparison.className).not.toContain("border border-[var(--hairline)]");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("surfaces 1-tap Try Visual pill beside Start Practice on SessionLearnStage and opens the visual disclosure", () => {
    const node = getNode("place-value")!;
    render(
      <SessionLearnStage
        node={node}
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

    const tryVisualBtn = screen.getByTestId("learn-try-visual-btn");
    const disclosure = screen.getByTestId("learn-visual-lab-disclosure") as HTMLDetailsElement;
    expect(tryVisualBtn.textContent).toContain("Try Visual");
    expect(tryVisualBtn.getAttribute("aria-expanded")).toBe("false");
    expect(disclosure.open).toBe(false);

    fireEvent.click(tryVisualBtn);
    expect(disclosure.open).toBe(true);
    expect(tryVisualBtn.getAttribute("aria-expanded")).toBe("true");
    expect(tryVisualBtn.textContent).toContain("Hide Visual");
  });

  it("renders symmetric 6-tab Lucide bar in MathWorkbench and supports hover preload on ScratchpadToggle", async () => {
    function Host() {
      const [tab, setTab] = useState<WorkbenchTab>("draw");
      return (
        <div>
          <ScratchpadToggle pressed={true} onClick={() => {}} />
          <MathWorkbench
            paper="blank"
            onPaperChange={() => {}}
            problemKey="w3-wb-1"
            tab={tab}
            onTabChange={setTab}
            labNodeId="slope-intercept"
          />
        </div>
      );
    }

    render(<Host />);
    fireEvent.pointerEnter(screen.getByRole("button", { name: "Scratchpad" }));

    const tablist = screen.getByRole("tablist", { name: "Workbench sections" });
    expect(tablist.className).toContain("grid-cols-3");
    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(6);
    for (const tab of tabs) {
      expect(tab.querySelector("svg")).toBeTruthy();
    }

    expect(await screen.findByTestId("scratchpad-paper-surface")).toBeTruthy();
  });
});
