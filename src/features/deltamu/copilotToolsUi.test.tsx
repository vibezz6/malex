// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CopilotPad } from "./CopilotPad";
import { encodeCopilotDirectivesFrame } from "./copilotEngine";
import { getNode } from "./graph";
import { generateProblem } from "./generators";

vi.mock("./soundEngine", () => ({
  playCorrectChime: vi.fn(),
}));

describe("Sprint 8D — Co-Pilot structured tool directives & StepsPad/Prereq grounding", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("streams structured tool directives, triggers 0ms Lab switch, and pins the proposed Codex Aha!", async () => {
    const node = getNode("two-step-equations")!;
    const problem = generateProblem(node.id, 1);
    const onOpenLabTab = vi.fn();
    const onCodexPin = vi.fn();

    const streamedPayload =
      "Start by isolating the $x$-term." +
      encodeCopilotDirectivesFrame([
        {
          kind: "open-concept-lab",
          nodeId: "two-step-equations",
          title: "Two-Step Equations",
          href: "/labs?lab=two-step-equations",
          reason: "Watch both pans stay balanced when undoing the constant first.",
        },
        {
          kind: "highlight-prerequisite",
          prereqId: "one-step-equations",
          title: "One-Step Equations",
          href: "/session/one-step-equations",
          reason: "Steady single-inverse moves before chaining two steps.",
        },
        {
          kind: "propose-codex-pin",
          note: "Peel off outer addition/subtraction before dividing by the coefficient.",
        },
      ]);

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(streamedPayload, {
        status: 200,
        headers: { "X-Malex-Copilot-Mode": "gateway" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <CopilotPad
        context={{
          node,
          problem,
          userDraft: "4",
          stepsPadRows: ["3x - 7 = 14", "3x = 7"],
          weakPrerequisites: [{ id: "one-step-equations", title: "One-Step Equations" }],
          consecutiveMisses: 2,
        }}
        onOpenLabTab={onOpenLabTab}
        onCodexPin={onCodexPin}
      />,
    );

    expect(document.body.textContent).toContain("Math Tutor");
    expect(document.body.textContent).toContain("Unit 5");
    expect(document.body.textContent).not.toMatch(/Socratic Co-Pilot|Analogous Twin|Open Concept Lab|Tier 5/i);
        fireEvent.click(screen.getByRole("button", { name: /1 · Nudge/i }));

    await waitFor(() => {
      expect(screen.getAllByTestId("copilot-tool-directive")).toHaveLength(2);
    });

    // Verify request forwarded StepsPad rows and weakPrerequisites cleanly
    const sentBody = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(sentBody.stepsPadRows).toEqual(["3x - 7 = 14", "3x = 7"]);
    expect(sentBody.weakPrerequisites).toEqual([
      { id: "one-step-equations", title: "One-Step Equations" },
    ]);

    // Raw marker must never leak into the visible thread
    expect(screen.queryByText(/MALEX_TOOLS/)).toBeNull();

    // Clicking in-workbench Lab directive triggers instant tab switch
    fireEvent.click(screen.getByRole("button", { name: /Open Visual · Two-Step Equations/i }));
    expect(onOpenLabTab).toHaveBeenCalledTimes(1);

    // Prerequisite directive links directly to the prereq studio
    const prereqLink = screen.getByRole("link", { name: /Review Earlier Topic · One-Step Equations/i });
    expect(prereqLink.getAttribute("href")).toBe("/session/one-step-equations");

    // Proposed Codex pin preview appears and pins the exact distilled takeaway
    expect(screen.getByTestId("copilot-codex-proposal").textContent).toContain(
      "Peel off outer addition/subtraction before dividing by the coefficient.",
    );
    fireEvent.click(screen.getByRole("button", { name: /Save to Notes/i }));
    expect(onCodexPin).toHaveBeenCalledWith(
      expect.stringContaining("Peel off outer addition/subtraction before dividing by the coefficient."),
      expect.any(String),
    );
  });
});
