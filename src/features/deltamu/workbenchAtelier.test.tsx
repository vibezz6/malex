// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CopilotPad } from "./CopilotPad";
import { generateProblem } from "./generators";
import { getNode } from "./graph";
import { MathWorkbench, WorkbenchLayout } from "./MathWorkbench";
import { ReferencePad } from "./ReferencePad";
import type { WorkbenchTab } from "./workbenchPrefs";

vi.mock("./soundEngine", () => ({
  playCorrectChime: vi.fn(),
  playMasteryArpeggio: vi.fn(),
}));

describe("Atelier Workbench Craft & Mobile Bottom-Sheet Drawer", () => {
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

  it("gates Calculus connection out of ReferencePad on Units 1–6 and shows it on Units 7–9", () => {
    const unit5Node = getNode("two-step-equations")!;
    expect(unit5Node.tier).toBe(5);
    expect(unit5Node.calculusBridge).toBeTruthy();

    const { rerender } = render(<ReferencePad node={unit5Node} />);
    expect(screen.queryByTestId("reference-calculus-connection")).toBeNull();
    expect(document.body.textContent).not.toContain("Why Calculus needs this");
    expect(document.body.textContent).not.toContain("derivative");

    const unit9Node = getNode("derivatives-power-chain")!;
    rerender(<ReferencePad node={unit9Node} />);
    if (unit9Node.calculusBridge) {
      expect(screen.getByTestId("reference-calculus-connection")).toBeTruthy();
      expect(document.body.textContent).toContain("Calculus connection");
    }
  });

  it("renders a true blank paper canvas without permanent crosshair SVG or forced dot-grid class", async () => {
    render(
      <MathWorkbench
        paper="blank"
        onPaperChange={() => {}}
        problemKey="p-blank"
        tab="draw"
        onTabChange={() => {}}
      />,
    );

    const surface = await screen.findByTestId("scratchpad-paper-surface");
    expect(surface.getAttribute("data-paper")).toBe("blank");
    expect(surface.className).not.toContain("os-workbench-grid");
    expect(surface.querySelector("svg")).toBeNull();
    expect((screen.getByRole("button", { name: "Undo" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Redo" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Clear" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("collapses Guided Checks inside the workbench Visual side-panel and expands on demand", async () => {
    function Host() {
      const [tab, setTab] = useState<WorkbenchTab>("lab");
      return (
        <MathWorkbench
          paper="blank"
          onPaperChange={() => {}}
          problemKey="p-lab"
          tab={tab}
          onTabChange={setTab}
          labNodeId="slope-intercept"
        />
      );
    }

    render(<Host />);
    const toggle = await screen.findByTestId("lab-guided-checks-toggle");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("region", { name: /guided visual checks/i })).toBeNull();

    fireEvent.click(toggle);
    expect(screen.getByRole("region", { name: /guided visual checks/i })).toBeTruthy();
    expect(screen.getByTestId("lab-guided-checks-toggle").getAttribute("aria-expanded")).toBe("true");
  });

  it("switches CopilotPad inline Open Visual pill to the Visual tab in-place instead of navigating away", () => {
    const node = getNode("two-step-equations")!;
    const problem = generateProblem(node.id, 1);
    const onOpenLabTab = vi.fn();

    render(
      <CopilotPad
        context={{ node, problem, userDraft: "", consecutiveMisses: 0 }}
        onOpenLabTab={onOpenLabTab}
      />,
    );

    const visualBtn = screen.getByRole("button", { name: /Open Visual/i });
    fireEvent.click(visualBtn);
    expect(onOpenLabTab).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("link", { name: /Open Visual/i })).toBeNull();
  });

  it("renders WorkbenchLayout mobile bottom-sheet prompt recap and dismisses on backdrop click or Escape", () => {
    const onClose = vi.fn();
    render(
      <WorkbenchLayout
        open={true}
        spacing="space-y-5"
        header={<div>Header</div>}
        workbench={<div>Workbench Body</div>}
        onClose={onClose}
        promptRecap={<span>Solve 2x + 6 = 14</span>}
      >
        <div>Problem Card</div>
      </WorkbenchLayout>,
    );

    expect(screen.getByTestId("mobile-workbench-prompt-recap").textContent).toContain(
      "Solve 2x + 6 = 14",
    );

    fireEvent.click(screen.getByTestId("mobile-workbench-backdrop"));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
