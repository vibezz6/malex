/**
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { getNode } from "./graph";
import { MathWorkbench } from "./MathWorkbench";
import type { GeneratedProblem } from "./types";
import type { WorkbenchTab } from "./workbenchPrefs";

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

afterEach(cleanup);

function Harness({
  problemKey,
  graphPreset,
}: {
  problemKey: string;
  graphPreset?: GeneratedProblem["graphPreset"];
}) {
  const [tab, setTab] = useState<WorkbenchTab>("draw");
  return (
    <MathWorkbench
      paper="blank"
      onPaperChange={() => {}}
      problemKey={problemKey}
      tab={tab}
      onTabChange={setTab}
      graphPreset={graphPreset}
    />
  );
}

async function openGraph() {
  fireEvent.click(screen.getByRole("tab", { name: "Tools" }));
  const graphTab = await screen.findByRole("tab", { name: "Graph" });
  fireEvent.click(graphTab);
}

function field(name: "f(x)" | "g(x)"): HTMLInputElement {
  return screen.getByRole("textbox", { name }) as HTMLInputElement;
}

describe("problem graph presets", () => {
  it("loads a preset, keeps an edit, then resets only when the problem changes", async () => {
    const view = render(
      <Harness problemKey="systems-1" graphPreset={{ f: "x+1", g: "-x+3" }} />,
    );
    await openGraph();
    expect(field("f(x)").value).toBe("x+1");
    expect(field("g(x)").value).toBe("-x+3");

    fireEvent.change(field("f(x)"), { target: { value: "x+9" } });
    view.rerender(
      <Harness problemKey="systems-1" graphPreset={{ f: "2x+1", g: "-x+4" }} />,
    );
    expect(field("f(x)").value).toBe("x+9");
    expect(field("g(x)").value).toBe("-x+3");

    view.rerender(<Harness problemKey="systems-2" graphPreset={{ f: "2x+1", g: "-x+4" }} />);
    await openGraph();
    expect(field("f(x)").value).toBe("2x+1");
    expect(field("g(x)").value).toBe("-x+4");

    view.rerender(<Harness problemKey="plain" />);
    await openGraph();
    expect(field("f(x)").value).toBe("");
    expect(field("g(x)").value).toBe("");
  });
});

describe("smart calculator, graph intersections, and StepsPad bridge", () => {
  it("shows live numeric preview, supports Ans reuse, and renders graph intersection readouts", async () => {
    const onUseAnswer = (val: string) => { used = val; };
    let used = "";
    function SmartHost() {
      const [tab, setTab] = useState<WorkbenchTab>("tools");
      return (
        <MathWorkbench
          paper="blank"
          onPaperChange={() => {}}
          problemKey="smart-1"
          tab={tab}
          onTabChange={setTab}
          onUseAnswer={onUseAnswer}
          graphPreset={{ f: "x", g: "-x + 6" }}
        />
      );
    }

    render(<SmartHost />);
    const expr = (await screen.findByRole("textbox", { name: "Expression" })) as HTMLInputElement;
    fireEvent.change(expr, { target: { value: "3/4" } });
    expect(screen.getByTestId("calc-live-preview").textContent).toContain("= 0.75");

    fireEvent.click(screen.getByRole("button", { name: "Frac" }));
    expect(screen.getByTestId("calc-live-preview").textContent).toContain("= 3/4");

    fireEvent.click(screen.getByRole("button", { name: "Evaluate" }));
    fireEvent.change(expr, { target: { value: "ans * 4" } });
    expect(screen.getByTestId("calc-live-preview").textContent).toContain("= 3");

    fireEvent.click(screen.getByRole("button", { name: "Use as answer" }));
    expect(used).toBe("3");

    // Graph tab shows intersection of y = x and y = -x + 6 at (3, 3)
    fireEvent.click(screen.getByRole("tab", { name: "Graph" }));
    expect(screen.getByTestId("graph-intersections-readout").textContent).toContain("(3, 3)");
    expect(screen.getAllByTestId("graph-intersection-dot")).toHaveLength(1);
  });

  it("seeds StepsPad from the active problem and bridges a mismatched step directly to Tutor", async () => {
    const node = getNode("two-step-equations")!;
    function StepsHost() {
      const [tab, setTab] = useState<WorkbenchTab>("steps");
      return (
        <MathWorkbench
          paper="blank"
          onPaperChange={() => {}}
          problemKey="steps-bridge-1"
          tab={tab}
          onTabChange={setTab}
          reference={node}
          copilot={{
            node,
            problem: {
              id: "p1",
              nodeId: node.id,
              prompt: "Solve for $x$: $2x + 6 = 14$.",
              answer: "4",
              acceptableAnswers: ["4"],
              choices: ["4", "5", "6", "7"],
              hint: "Subtract 6 from both sides.",
              steps: ["Subtract 6: $2x = 8$.", "Divide by 2: $x = 4$."],
              targetSeconds: 20,
            },
            userDraft: "",
            consecutiveMisses: 0,
          }}
        />
      );
    }

    render(<StepsHost />);
    const seedBtn = await screen.findByTestId("steps-seed-problem-btn");
    expect(seedBtn.textContent).toContain("2x + 6 = 14");
    fireEvent.click(seedBtn);

    const step1 = screen.getByRole("textbox", { name: "Step 1" }) as HTMLInputElement;
    const step2 = screen.getByRole("textbox", { name: "Step 2" }) as HTMLInputElement;
    expect(step1.value).toBe("2x + 6 = 14");

    fireEvent.change(step2, { target: { value: "2x = 20" } });
    expect(screen.getByText("Check this step")).toBeTruthy();

    fireEvent.click(screen.getByTestId("steps-ask-tutor-btn"));
    expect(screen.getByRole("tab", { name: "Tutor" }).getAttribute("aria-selected")).toBe("true");
  });
});
