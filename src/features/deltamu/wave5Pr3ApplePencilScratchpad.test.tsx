// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ScratchpadCanvas } from "./ScratchpadCanvas";
import {
  beginStroke,
  computeQuadraticSegments,
  createScratchpadState,
  endStroke,
  isStylusEraserActive,
  nextScratchPaper,
  nextScratchWeight,
  shouldIgnorePointerForPalmRejection,
  strokeBaseWidth,
  strokeOpacity,
} from "./scratchpad";

class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
  }
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function dispatchPointer(
  el: Element,
  type: "pointerdown" | "pointermove" | "pointerup",
  init: {
    pointerId?: number;
    pointerType?: string;
    clientX?: number;
    clientY?: number;
    button?: number;
    buttons?: number;
    pressure?: number;
  },
) {
  const evt = new Event(type, { bubbles: true, cancelable: true }) as PointerEvent;
  Object.defineProperties(evt, {
    pointerId: { value: init.pointerId ?? 1 },
    pointerType: { value: init.pointerType ?? "mouse" },
    clientX: { value: init.clientX ?? 20 },
    clientY: { value: init.clientY ?? 20 },
    button: { value: init.button ?? 0 },
    buttons: { value: init.buttons ?? (type === "pointerup" ? 0 : 1) },
    pressure: { value: init.pressure ?? 0.5 },
  });
  fireEvent(el, evt);
}

describe("Wave 5 PR 3 — Apple Pencil Scratchpad Engine & Single-Row Toolbar", () => {
  it("computes C1-continuous midpoint quadratic Bezier segments and stylus helpers", () => {
    const segs = computeQuadraticSegments([
      { x: 0, y: 0, pressure: 0.4 },
      { x: 10, y: 20, pressure: 0.6 },
      { x: 30, y: 10, pressure: 0.8 },
    ]);
    expect(segs).toHaveLength(2);
    expect(segs[0]).toMatchObject({
      fromX: 0,
      fromY: 0,
      controlX: 10,
      controlY: 20,
      toX: 20,
      toY: 15,
    });
    expect(segs[1]).toMatchObject({
      fromX: 20,
      fromY: 15,
      controlX: 30,
      controlY: 10,
      toX: 30,
      toY: 10,
    });

    expect(isStylusEraserActive("pen", 32, 0)).toBe(true);
    expect(isStylusEraserActive("pen", 0, 5)).toBe(true);
    expect(isStylusEraserActive("touch", 32, 0)).toBe(false);
    expect(shouldIgnorePointerForPalmRejection("touch", true)).toBe(true);
    expect(shouldIgnorePointerForPalmRejection("pen", true)).toBe(false);
    expect(shouldIgnorePointerForPalmRejection("touch", false)).toBe(false);

    expect(strokeBaseWidth("pen", "fine")).toBe(1.8);
    expect(strokeBaseWidth("pen", "medium")).toBe(2.8);
    expect(strokeBaseWidth("pen", "highlighter")).toBe(12);
    expect(strokeOpacity("pen", "highlighter")).toBeCloseTo(0.28);
    expect(strokeOpacity("pen", "medium")).toBe(1);

    expect(nextScratchPaper("blank")).toBe("dots");
    expect(nextScratchPaper("dots")).toBe("axes");
    expect(nextScratchPaper("axes")).toBe("blank");
    expect(nextScratchWeight("fine")).toBe("medium");
    expect(nextScratchWeight("medium")).toBe("highlighter");
    expect(nextScratchWeight("highlighter")).toBe("fine");

    const withOverride = endStroke(beginStroke(createScratchpadState(), { x: 1, y: 2 }, "eraser"));
    expect(withOverride.tool).toBe("pen");
    expect(withOverride.strokes[0]?.tool).toBe("eraser");
  });

  it("renders full-height adaptive paper surface and non-wrapping single-row grouped toolbar", () => {
    const onPaperChange = vi.fn();
    render(<ScratchpadCanvas paper="blank" onPaperChange={onPaperChange} problemKey="p1" />);

    const toolbar = screen.getByTestId("scratchpad-toolbar");
    expect(toolbar.className).toContain("flex-nowrap");
    expect(toolbar.className).not.toContain("flex-wrap");

    const surface = screen.getByTestId("scratchpad-paper-surface");
    expect(surface.className).toContain("h-64");
    expect(surface.className).toContain("sm:h-72");
    expect(surface.className).toContain("md:flex-1");
    expect(surface.className).toContain("md:min-h-[240px]");
    expect(surface.className).toContain("lg:h-[clamp(24rem,calc(100dvh-13rem),46rem)]");

    // Paper cycle button advances Blank -> Dot grid
    fireEvent.click(screen.getByTestId("scratchpad-paper-toggle"));
    expect(onPaperChange).toHaveBeenCalledWith("dots");

    // Weight cycle button advances Medium -> Highlighter -> Fine
    const weightBtn = screen.getByTestId("scratchpad-weight-toggle");
    expect(surface.getAttribute("data-weight")).toBe("medium");
    fireEvent.click(weightBtn);
    expect(surface.getAttribute("data-weight")).toBe("highlighter");
    fireEvent.click(weightBtn);
    expect(surface.getAttribute("data-weight")).toBe("fine");
  });

  it("auto-enables Apple Pencil palm rejection on first pen stroke, ignores palm touch, and toggles back in 1 tap", () => {
    render(<ScratchpadCanvas paper="blank" onPaperChange={vi.fn()} problemKey="p-palm" />);
    const surface = screen.getByTestId("scratchpad-paper-surface");
    const canvas = screen.getByLabelText("Scratchpad drawing canvas");

    expect(surface.getAttribute("data-pencil-only")).toBe("false");
    expect(surface.getAttribute("data-stroke-count")).toBe("0");

    // Before pen detected, finger touch draws normally
    dispatchPointer(canvas, "pointerdown", { pointerId: 1, pointerType: "touch", clientX: 10, clientY: 10 });
    dispatchPointer(canvas, "pointermove", { pointerId: 1, pointerType: "touch", clientX: 25, clientY: 25 });
    dispatchPointer(canvas, "pointerup", { pointerId: 1, pointerType: "touch", clientX: 25, clientY: 25 });
    expect(surface.getAttribute("data-stroke-count")).toBe("1");

    // First Apple Pencil stroke auto-activates Pencil Only mode
    dispatchPointer(canvas, "pointerdown", { pointerId: 2, pointerType: "pen", clientX: 40, clientY: 40, pressure: 0.7 });
    dispatchPointer(canvas, "pointermove", { pointerId: 2, pointerType: "pen", clientX: 70, clientY: 60, pressure: 0.8 });
    dispatchPointer(canvas, "pointerup", { pointerId: 2, pointerType: "pen", clientX: 70, clientY: 60 });
    expect(surface.getAttribute("data-pencil-only")).toBe("true");
    expect(surface.getAttribute("data-stroke-count")).toBe("2");

    // Resting palm (touch) is ignored while Pencil Only is active
    dispatchPointer(canvas, "pointerdown", { pointerId: 3, pointerType: "touch", clientX: 80, clientY: 80 });
    dispatchPointer(canvas, "pointermove", { pointerId: 3, pointerType: "touch", clientX: 95, clientY: 95 });
    dispatchPointer(canvas, "pointerup", { pointerId: 3, pointerType: "touch", clientX: 95, clientY: 95 });
    expect(surface.getAttribute("data-stroke-count")).toBe("2");

    // 1-tap toggle restores Finger + Pencil drawing
    const pencilToggle = screen.getByTestId("scratchpad-pencil-only-toggle");
    expect(pencilToggle.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(pencilToggle);
    expect(pencilToggle.getAttribute("aria-pressed")).toBe("false");
    expect(surface.getAttribute("data-pencil-only")).toBe("false");

    dispatchPointer(canvas, "pointerdown", { pointerId: 4, pointerType: "touch", clientX: 15, clientY: 15 });
    dispatchPointer(canvas, "pointerup", { pointerId: 4, pointerType: "touch", clientX: 15, clientY: 15 });
    expect(surface.getAttribute("data-stroke-count")).toBe("3");
  });

  it("rejects a palm touch landing in the exact same frame as the first Apple Pencil stroke", () => {
    render(<ScratchpadCanvas paper="blank" onPaperChange={vi.fn()} problemKey="p-same-frame" />);
    const surface = screen.getByTestId("scratchpad-paper-surface");
    const canvas = screen.getByLabelText("Scratchpad drawing canvas");

    // Dispatch pen stroke and immediate palm touch synchronously before React re-renders
    const penDown = new Event("pointerdown", { bubbles: true, cancelable: true });
    Object.assign(penDown, { pointerId: 11, pointerType: "pen", button: 0, buttons: 1, pressure: 0.7, clientX: 40, clientY: 40 });
    const penUp = new Event("pointerup", { bubbles: true, cancelable: true });
    Object.assign(penUp, { pointerId: 11, pointerType: "pen", button: 0, buttons: 0, clientX: 60, clientY: 50 });
    const palmDown = new Event("pointerdown", { bubbles: true, cancelable: true });
    Object.assign(palmDown, { pointerId: 22, pointerType: "touch", button: 0, buttons: 1, clientX: 120, clientY: 140 });
    const palmUp = new Event("pointerup", { bubbles: true, cancelable: true });
    Object.assign(palmUp, { pointerId: 22, pointerType: "touch", button: 0, buttons: 0, clientX: 120, clientY: 140 });

    fireEvent(canvas, penDown);
    fireEvent(canvas, penUp);
    fireEvent(canvas, palmDown);
    fireEvent(canvas, palmUp);

    expect(surface.getAttribute("data-pencil-only")).toBe("true");
    expect(surface.getAttribute("data-stroke-count")).toBe("1");
  });

  it("supports Apple Pencil barrel eraser, 2-finger Undo / 3-finger Redo, and Cmd/Ctrl+Z shortcuts", () => {
    render(<ScratchpadCanvas paper="blank" onPaperChange={vi.fn()} problemKey="p-gestures" />);
    const surface = screen.getByTestId("scratchpad-paper-surface");
    const canvas = screen.getByLabelText("Scratchpad drawing canvas");

    // Stroke 1 via mouse
    dispatchPointer(canvas, "pointerdown", { pointerId: 1, pointerType: "mouse", clientX: 10, clientY: 10 });
    dispatchPointer(canvas, "pointerup", { pointerId: 1, pointerType: "mouse", clientX: 10, clientY: 10 });
    expect(surface.getAttribute("data-stroke-count")).toBe("1");

    // Stroke 2 via Apple Pencil barrel eraser (buttons: 32) leaves Pen active in toolbar
    dispatchPointer(canvas, "pointerdown", { pointerId: 2, pointerType: "pen", button: 5, buttons: 32, clientX: 20, clientY: 20 });
    dispatchPointer(canvas, "pointerup", { pointerId: 2, pointerType: "pen", button: 5, buttons: 0, clientX: 20, clientY: 20 });
    expect(surface.getAttribute("data-stroke-count")).toBe("2");
    expect(screen.getByRole("button", { name: "Pen" }).getAttribute("aria-pressed")).toBe("true");

    // Two-finger quick tap -> Undo (even while Pencil Only is active!)
    dispatchPointer(canvas, "pointerdown", { pointerId: 10, pointerType: "touch", clientX: 30, clientY: 30 });
    dispatchPointer(canvas, "pointerdown", { pointerId: 11, pointerType: "touch", clientX: 60, clientY: 30 });
    dispatchPointer(canvas, "pointerup", { pointerId: 10, pointerType: "touch", clientX: 30, clientY: 30 });
    dispatchPointer(canvas, "pointerup", { pointerId: 11, pointerType: "touch", clientX: 60, clientY: 30 });
    expect(surface.getAttribute("data-stroke-count")).toBe("1");

    // Three-finger quick tap -> Redo
    dispatchPointer(canvas, "pointerdown", { pointerId: 20, pointerType: "touch", clientX: 20, clientY: 20 });
    dispatchPointer(canvas, "pointerdown", { pointerId: 21, pointerType: "touch", clientX: 50, clientY: 20 });
    dispatchPointer(canvas, "pointerdown", { pointerId: 22, pointerType: "touch", clientX: 80, clientY: 20 });
    dispatchPointer(canvas, "pointerup", { pointerId: 20, pointerType: "touch", clientX: 20, clientY: 20 });
    dispatchPointer(canvas, "pointerup", { pointerId: 21, pointerType: "touch", clientX: 50, clientY: 20 });
    dispatchPointer(canvas, "pointerup", { pointerId: 22, pointerType: "touch", clientX: 80, clientY: 20 });
    expect(surface.getAttribute("data-stroke-count")).toBe("2");

    // Cmd+Z Undo and Cmd+Shift+Z Redo
    fireEvent.keyDown(canvas, { key: "z", metaKey: true });
    expect(surface.getAttribute("data-stroke-count")).toBe("1");
    fireEvent.keyDown(canvas, { key: "z", metaKey: true, shiftKey: true });
    expect(surface.getAttribute("data-stroke-count")).toBe("2");
  });
});
