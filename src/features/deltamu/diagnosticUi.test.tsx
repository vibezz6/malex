// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DiagnosticClient } from "./DiagnosticClient";
import type { GeneratedProblem } from "./types";

const MOCK_GRAPH_DIAG_PROBLEM: GeneratedProblem = {
  id: "diag-graph-1",
  nodeId: "graphing-systems",
  prompt: "The lines $y = x$ and $y = -x + 6$ are graphed. What is their intersection point?",
  answer: "(3, 3)",
  acceptableAnswers: ["(3, 3)", "(3,3)"],
  choices: ["(3, 3)", "(2, 4)", "(4, 2)", "(0, 6)"],
  hint: "Read the coordinates where the two lines cross.",
  steps: ["Both lines meet at $x = 3, y = 3$."],
  targetSeconds: 25,
  diagram: {
    kind: "coordinate",
    label: "Two intersecting lines",
    window: { minX: -2, maxX: 8, minY: -2, maxY: 8 },
    segments: [
      { x1: 0, y1: 0, x2: 6, y2: 6, tone: "accent" },
      { x1: 0, y1: 6, x2: 6, y2: 0, tone: "ink" },
    ],
    points: [{ x: 3, y: 3, label: "(3, 3)" }],
  },
};

vi.mock("./problemLoader", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./problemLoader")>();
  return {
    ...actual,
    tryGenerateLoadedProblem: vi.fn(() => MOCK_GRAPH_DIAG_PROBLEM),
    loadProblemAsync: vi.fn(async () => MOCK_GRAPH_DIAG_PROBLEM),
  };
});

vi.mock("./soundEngine", () => ({
  playCorrectChime: vi.fn(),
  playMasteryArpeggio: vi.fn(),
  playMissSoft: vi.fn(),
}));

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

describe("PR 4 — Placement Front-Door Parity", () => {
  beforeEach(() => {
    installMemoryLocalStorage();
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

  it("renders problem.diagram, WYSIWYG MathInputBox, mobile Thumb Pad toggle, and dismissible Scratchpad recap", () => {
    render(<DiagnosticClient />);

    // Renders the diagram for visual placement questions
    expect(screen.getByTestId("diagnostic-problem-diagram")).toBeTruthy();

    // Renders WYSIWYG MathInputBox with live stacked fractions
    expect(screen.getByTestId("math-input-box")).toBeTruthy();
    const input = screen.getByLabelText("Your answer") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "3/4" } });
    expect(screen.getByTestId("math-input-visual").querySelector('[data-math-node="frac"]')).toBeTruthy();

    // Mobile Thumb Pad toggle switches digit keys on/off cleanly
    const thumbToggle = screen.getByTestId("diagnostic-inputmode-toggle");
    fireEvent.click(thumbToggle);
    expect(screen.getByTestId("math-keypad-digits")).toBeTruthy();
    expect(input.getAttribute("inputmode")).toBe("none");

    // Scratchpad opens with promptRecap and dismisses cleanly via Close
    fireEvent.click(screen.getByRole("button", { name: "Scratchpad" }));
    expect(screen.getByTestId("mobile-workbench-prompt-recap").textContent).toContain("intersection");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByTestId("workbench-drawer")).toBeNull();
  });
});
