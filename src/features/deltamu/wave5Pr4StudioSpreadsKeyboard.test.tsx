// @vitest-environment jsdom
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ClinicPlayer } from "./ClinicPlayer";
import { ConceptLabCompactProvider, ConceptLabShell, LabSlider } from "./ConceptLabShell";
import { getNode, KNOWLEDGE_GRAPH } from "./graph";
import { LessonDiagram } from "./LessonDiagram";
import { MathKeypad } from "./MathKeypad";
import { MultistepHeader } from "./multistep/MultistepCarryForward";
import { loadMultistepTaskAsync } from "./multistepLoader";
import { KeyboardShortcutsPopover } from "./session/KeyboardShortcutsPopover";
import { SessionLearnStage } from "./session/SessionLearnStage";
import { useTabletInputMode } from "./session/useTabletInputMode";
import { sessionKeyAction, type SessionKeyInput } from "./sessionKeys";
import { createInitialState } from "./mastery";
import { listMultistepCatalog } from "./multistepRegistry";
import { writeLocalDeltaMuState } from "./storage";
import type { NodeMastery } from "./types";

beforeEach(() => {
  const map = new Map<string, string>();
  const fake: Storage = {
    get length() { return map.size; },
    clear() { map.clear(); },
    getItem(k) { return map.has(k) ? map.get(k)! : null; },
    key(i) { return [...map.keys()][i] ?? null; },
    removeItem(k) { map.delete(k); },
    setItem(k, v) { map.set(k, String(v)); },
  };
  Object.defineProperty(window, "localStorage", { configurable: true, enumerable: true, get: () => fake });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function makeMastered(nodeId: string, now: number): NodeMastery {
  return {
    nodeId,
    status: "mastered",
    masteryScore: 100,
    stabilityDays: 7,
    reps: 4,
    lapses: 0,
    lastReviewedAt: now - 86_400_000,
    dueAt: now + 7 * 86_400_000,
    avgResponseMs: 6000,
    updatedAt: now - 86_400_000,
    everMastered: true,
  };
}

function keyInput(overrides: Partial<SessionKeyInput>): SessionKeyInput {
  return {
    key: "g",
    phase: "drill",
    hasFeedback: false,
    answerMode: "type",
    choiceCount: 4,
    ...overrides,
  };
}

function TabletInputProbe() {
  const { useThumbPad, hardwareKeyboardDetected, toggleThumbPad } = useTabletInputMode(true);
  return (
    <div>
      <span
        data-testid="tablet-mode"
        data-thumb={String(useThumbPad)}
        data-hw={String(hardwareKeyboardDetected)}
      />
      <input aria-label="Answer box" />
      <div data-workbench="true">
        <input aria-label="Workbench box" />
      </div>
      <button type="button" onClick={toggleThumbPad}>
        {useThumbPad ? "Thumb Pad" : hardwareKeyboardDetected ? "Show Keypad" : "OS Keys"}
      </button>
    </div>
  );
}

describe("Wave 5 PR 4 — Editorial Spreads, iPad Landscape, Magic Keyboard & Unified PC Shortcuts", () => {
  it("supports unified G, T, V, E, and ? shortcuts in sessionKeyAction with text-entry & quiz guards", () => {
    expect(sessionKeyAction(keyInput({ key: "g" }))).toBe("guide");
    expect(sessionKeyAction(keyInput({ key: "G" }))).toBe("guide");
    expect(sessionKeyAction(keyInput({ key: "t" }))).toBe("toggleTutor");
    expect(sessionKeyAction(keyInput({ key: "v" }))).toBe("toggleVisual");
    expect(sessionKeyAction(keyInput({ key: "e" }))).toBe("toggleReference");
    expect(sessionKeyAction(keyInput({ key: "?" }))).toBe("toggleShortcuts");

    const textTarget = { tagName: "INPUT", inputType: "text" };
    for (const k of ["g", "t", "v", "e", "?"]) {
      expect(sessionKeyAction(keyInput({ key: k, target: textTarget }))).toBe("ignore");
      expect(
        sessionKeyAction(keyInput({ key: k, target: { tagName: "DIV", insideWorkbench: true } })),
      ).toBe("ignore");
    }

    expect(sessionKeyAction(keyInput({ key: "g", hintsEnabled: false }))).toBe("ignore");
    expect(sessionKeyAction(keyInput({ key: "t", hintsEnabled: false }))).toBe("ignore");
    expect(sessionKeyAction(keyInput({ key: "v", hintsEnabled: false }))).toBe("ignore");
    expect(sessionKeyAction(keyInput({ key: "e", hintsEnabled: false }))).toBe("ignore");
    expect(sessionKeyAction(keyInput({ key: "?", hintsEnabled: false }))).toBe("toggleShortcuts");
    expect(sessionKeyAction(keyInput({ key: "s", hintsEnabled: false }))).toBe("toggleScratchpad");
  });

  it("auto-collapses Thumb Pad on Magic Keyboard keydown and allows 1-tap Show Keypad restore", () => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: vi.fn((query: string) => ({
        matches: query.includes("pointer: coarse"),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    render(<TabletInputProbe />);
    const probe = screen.getByTestId("tablet-mode");
    expect(probe.getAttribute("data-thumb")).toBe("true");
    expect(probe.getAttribute("data-hw")).toBe("false");

    fireEvent.keyDown(screen.getByLabelText("Workbench box"), { key: "3" });
    expect(probe.getAttribute("data-thumb")).toBe("true");

    fireEvent.keyDown(screen.getByLabelText("Answer box"), { key: "5" });
    expect(probe.getAttribute("data-thumb")).toBe("false");
    expect(probe.getAttribute("data-hw")).toBe("true");

    const restoreBtn = screen.getByRole("button", { name: "Show Keypad" });
    fireEvent.click(restoreBtn);
    expect(probe.getAttribute("data-thumb")).toBe("true");
  });

  it("renders calculator-style 2-zone tablet numpad classes at md: while keeping phone pad untouched", () => {
    render(
      <MathKeypad
        mode="arithmetic"
        showDigits
        onInsert={vi.fn()}
        onBackspace={vi.fn()}
      />,
    );

    const zones = screen.getByTestId("math-keypad-tablet-zones");
    expect(zones.className).toContain("md:grid");
    expect(zones.className).toContain("md:grid-cols-[minmax(0,10.5rem)_minmax(0,1fr)]");

    const digits = screen.getByTestId("math-keypad-digits");
    expect(digits.className).toContain("grid-cols-5");
    expect(digits.className).toContain("md:grid-cols-3");
    expect(screen.getByRole("button", { name: "Insert 7" }).className).toContain("md:order-1");
    expect(screen.getByRole("button", { name: "Insert 0" }).className).toContain("md:col-span-3");
  });

  it("expands SessionLearnStage into a 2-column Editorial Spread at xl: when Try Visual opens", () => {
    const node = getNode("slope-intercept")!;
    render(
      <SessionLearnStage
        node={node}
        masteryPct={20}
        scratchpadOpen={false}
        scratchpadPaper="blank"
        workbenchTab="draw"
        onScratchpadPaperChange={vi.fn()}
        onWorkbenchTabChange={vi.fn()}
        onToggleScratchpad={vi.fn()}
        onCloseScratchpad={vi.fn()}
        onApplyStepAnswer={vi.fn()}
        onStartPractice={vi.fn()}
      />,
    );

    const sheet = screen.getByTestId("learn-stage-sheet");
    expect(sheet.getAttribute("data-learn-spread")).toBe("single");
    expect(sheet.className).toContain("xl:max-w-[720px]");

    fireEvent.click(screen.getByTestId("learn-try-visual-btn"));
    expect(sheet.getAttribute("data-learn-spread")).toBe("two-col");
    expect(sheet.className).toContain("xl:max-w-[1180px]");
    expect(screen.getByTestId("learn-spread-secondary").className).toContain("xl:border-l");
  });

  it("collapses Multistep Shared Setup into a toggleable ribbon on Parts (b)/(c) under landscape-compact", async () => {
    const slug = listMultistepCatalog()[0]!.slug;
    const task = (await loadMultistepTaskAsync(slug, 1))!;
    const { rerender } = render(
      <MultistepHeader task={task} partIndex={0} activeCorrect={false} />,
    );
    expect(screen.queryByTestId("multistep-setup-toggle")).toBeNull();
    expect(screen.getByTestId("multistep-setup").getAttribute("data-compact-collapsed")).toBe(
      "false",
    );

    rerender(<MultistepHeader task={task} partIndex={1} activeCorrect={false} />);
    const toggle = screen.getByTestId("multistep-setup-toggle");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByTestId("multistep-setup").getAttribute("data-compact-collapsed")).toBe(
      "true",
    );

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByTestId("multistep-setup").getAttribute("data-compact-collapsed")).toBe(
      "false",
    );
  });

  it("renders KeyboardShortcutsPopover strictly under desktop-fine and closes on Escape", () => {
    function Host() {
      const [open, setOpen] = useState(false);
      return <KeyboardShortcutsPopover open={open} onOpenChange={setOpen} />;
    }

    render(<Host />);
    const trigger = screen.getByTestId("hud-shortcuts-btn");
    expect(trigger.parentElement?.className).toContain("hidden");
    expect(trigger.parentElement?.className).toContain("desktop-fine:inline-flex");

    fireEvent.click(trigger);
    const dialog = screen.getByTestId("keyboard-shortcuts-popover");
    expect(dialog.textContent).toContain("Studio Shortcuts");
    expect(dialog.textContent).toContain("Walk me through");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("keyboard-shortcuts-popover")).toBeNull();
  });

  it("scales standalone ConceptLabShell SVG height and provides LabSlider precision steppers", () => {
    function SliderHost() {
      const [val, setVal] = useState(0);
      return (
        <ConceptLabShell
          title="Slope Studio"
          statusText={`m = ${val}`}
          onReset={() => setVal(0)}
          visual={<svg aria-label="Plot" className="max-h-[240px]" />}
          readout={<div>{val}</div>}
          controls={
            <LabSlider
              id="slope-m"
              label="Slope m"
              valueText={String(val)}
              min={-2}
              max={2}
              step={0.5}
              value={val}
              onChange={setVal}
            />
          }
        />
      );
    }

    const { rerender } = render(<SliderHost />);
    const visualStage = screen.getByTestId("concept-lab-visual-stage");
    expect(visualStage.className).toContain("md:[&_svg]:max-h-[340px]");
    expect(visualStage.className).toContain("xl:[&_svg]:max-h-[380px]");

    fireEvent.click(screen.getByTestId("lab-slider-inc"));
    expect(screen.getByLabelText("Slope m").getAttribute("aria-valuetext")).toBe("0.5");
    fireEvent.click(screen.getByTestId("lab-slider-dec"));
    fireEvent.click(screen.getByTestId("lab-slider-dec"));
    expect(screen.getByLabelText("Slope m").getAttribute("aria-valuetext")).toBe("-0.5");

    rerender(
      <ConceptLabCompactProvider value={true}>
        <SliderHost />
      </ConceptLabCompactProvider>,
    );
    expect(screen.getByTestId("concept-lab-visual-stage").className).not.toContain(
      "md:[&_svg]:max-h-[340px]",
    );

    render(
      <LessonDiagram
        diagram={KNOWLEDGE_GRAPH.find((n) => n.diagram)!.diagram!}
      />,
    );
    expect(screen.getByTestId("lesson-diagram-plate").className).toContain(
      "landscape-compact:[&_svg]:max-h-[144px]",
    );
  });

  it("expands ClinicPlayer into a 2-column side-by-side Repair Desk on Step 2 when Workbench is closed", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    state.mastery["place-value"] = makeMastered("place-value", now);
    state.mastery["multi-digit-ops"] = makeMastered("multi-digit-ops", now);
    state.mastery["order-of-ops"] = makeMastered("order-of-ops", now);
    writeLocalDeltaMuState(state);

    render(<ClinicPlayer slug="clinic-pemdas-left-to-right" initialSeed={17} />);
    const sheet = await screen.findByTestId("clinic-sheet");
    expect(sheet.getAttribute("data-clinic-desk")).toBe("single");

    fireEvent.click(screen.getByTestId("clinic-line-1"));
    await screen.findByTestId("clinic-repair-stage");
    expect(screen.getByTestId("clinic-sheet").getAttribute("data-clinic-desk")).toBe("two-col");
    expect(screen.getByTestId("clinic-sheet").className).toContain("xl:max-w-[1120px]");
  });
});
