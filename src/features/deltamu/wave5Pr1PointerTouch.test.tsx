// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ConceptLabShell, LabPresetButton } from "./ConceptLabShell";
import { KNOWLEDGE_GRAPH } from "./graph";
import { MapToolbar } from "./map/MapToolbar";
import { MathWorkbench, ScratchpadToggle } from "./MathWorkbench";
import { ScratchpadCanvas } from "./ScratchpadCanvas";
import { SessionDrillHud } from "./session/SessionDrillHud";
import { WorkedExampleCard } from "./WorkedExampleCard";

class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
}

afterEach(cleanup);

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(process.cwd(), relPath), "utf8");
}

describe("Wave 5 PR 1 — Pointer-aware tokens, iPad 44px touch targets & MapToolbar tablet fix", () => {
  it("declares tablet-touch, desktop-fine, and landscape-compact Tailwind v4 custom variants in globals.css", () => {
    const css = readSrc("src/app/globals.css");
    expect(css).toContain(
      "@custom-variant tablet-touch (@media (min-width: 768px) and (pointer: coarse));",
    );
    expect(css).toContain(
      "@custom-variant desktop-fine (@media (min-width: 768px) and (pointer: fine) and (hover: hover));",
    );
    expect(css).toContain(
      "@custom-variant landscape-compact (@media (min-width: 768px) and (max-height: 860px));",
    );
  });

  it("restores 44px tablet-touch targets across SessionDrillHud and StudioHud without shrinking PC defaults", () => {
    render(
      <SessionDrillHud
        progressPct={45}
        segmentedKp={true}
        isQuiz={false}
        wholeClock={{ remainingMs: 0, elapsedMs: 0, urgent: false, overtime: false }}
        canViewExamples={true}
        canUseCopilot={true}
        canFlagProblem={true}
        tutorDrawerOpen={false}
        scratchpadDrawerActive={false}
        soundMuted={false}
        onOpenExamples={vi.fn()}
        onToggleTutor={vi.fn()}
        onToggleScratchpad={vi.fn()}
        onToggleSound={vi.fn()}
        onFlagProblem={vi.fn()}
      />,
    );

    const exitLink = screen.getByRole("link", { name: "Today" });
    expect(exitLink.className).toContain("tablet-touch:min-h-11");
    expect(exitLink.className).toContain("sm:min-h-10");

    for (const name of [
      "View Examples",
      "Open Tutor",
      "Scratchpad",
      "Mute studio audio",
      "Flag problem",
    ]) {
      const btn = screen.getByRole("button", { name });
      expect(btn.className).toContain("tablet-touch:min-h-11");
      expect(btn.className).toContain("tablet-touch:min-w-11");
    }
  });

  it("applies 44px tablet-touch targets on MathWorkbench tabs, ScratchpadToggle, and ScratchpadCanvas toolbar", () => {
    render(
      <div>
        <ScratchpadToggle pressed={false} onClick={vi.fn()} />
        <MathWorkbench
          paper="blank"
          onPaperChange={vi.fn()}
          problemKey="w5-pr1-wb"
          tab="draw"
          onTabChange={vi.fn()}
          labNodeId="slope-intercept"
        />
        <ScratchpadCanvas paper="blank" onPaperChange={vi.fn()} problemKey="w5-pr1-pad" />
      </div>,
    );

    const toggle = screen.getByRole("button", { name: "Scratchpad" });
    expect(toggle.className).toContain("sm:min-h-9");
    expect(toggle.className).toContain("tablet-touch:min-h-11");

    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(6);
    for (const tab of tabs) {
      expect(tab.className).toContain("sm:min-h-9");
      expect(tab.className).toContain("tablet-touch:min-h-11");
    }

    for (const label of ["Pen", "Eraser", "Black ink", "Rose ink", "Green ink", "Stroke weight: Medium", "Paper: Blank", "Undo", "Redo", "Clear"]) {
      const btn = screen.getByRole("button", { name: label });
      expect(btn.className).toContain("sm:min-h-9");
      expect(btn.className).toContain("tablet-touch:min-h-11");
      expect(btn.className).toContain("tablet-touch:min-w-11");
    }
  });

  it("restores 44px tablet-touch targets on WorkedExampleCard and ConceptLabShell controls", () => {
    const node = KNOWLEDGE_GRAPH[0];
    render(
      <div>
        <WorkedExampleCard example={node.workedExamples[0]} kicker="Example 1" initialView="step" />
        <ConceptLabShell
          title="Test Visual"
          statusText="m = 1"
          onReset={vi.fn()}
          visual={<svg aria-label="Plot" />}
          readout={<div>Readout</div>}
          controls={<LabPresetButton onClick={vi.fn()}>Preset A</LabPresetButton>}
          params={{ v: 0 }}
          onApplyParams={vi.fn()}
          missions={[
            {
              id: "m1",
              difficulty: 1,
              title: "Warm up",
              prompt: "Set v to 1",
              hint: "Move slider",
              insightBridge: "Great.",
              xpBonus: 15,
              initialParams: { v: 0 },
              solutionParams: { v: 1 },
              checkWin: (p) => p.v === 1,
            },
          ]}
        />
      </div>,
    );

    const stepBtn = screen.getByRole("button", { name: "Show all steps" });
    expect(stepBtn.className).toContain("sm:min-h-10");
    expect(stepBtn.className).toContain("tablet-touch:min-h-11");

    for (const name of ["1 · Warm-up", "Hint", "Reset check", "Preset A"]) {
      const btn = screen.getByRole("button", { name });
      expect(btn.className).toContain("tablet-touch:min-h-11");
    }
  });

  it("fixes MapToolbar iPad Portrait layout so search keeps >= 200px width with 2-row md wrapping and 44px touch targets", () => {
    render(
      <MapToolbar
        view="tree"
        query=""
        onQueryChange={vi.fn()}
        filter="all"
        onFilterChange={vi.fn()}
        tierFilter="all"
        onTierFilterChange={vi.fn()}
        spineFocus={true}
        onToggleSpineFocus={vi.fn()}
        peekFullSyllabus={false}
        onTogglePeekFullSyllabus={vi.fn()}
        onViewModeChange={vi.fn()}
        activeTiers={[1, 2, 3]}
        masterySpine={{
          tiers: [],
          totalNodes: 82,
          masteredNodes: 0,
          pct: 0,
          completedTiers: 0,
          totalTiers: 9,
          activeTier: null,
          bonusNodesCount: 8,
          bonusMasteredCount: 0,
        }}
        unitShortName={(t) => `U${t}`}
        readyCount={1}
        masteredCount={0}
        dueCount={0}
        activeMasteredCount={0}
        activeTotalCount={82}
        frontierTargetId="place-value"
        allUnitsCollapsed={false}
        onToggleExpandCollapse={vi.fn()}
        viewMenuOpen={true}
        onToggleViewMenu={vi.fn()}
        viewMenuRef={createRef()}
        viewPopoverRef={createRef()}
        mobileFiltersOpen={false}
        onToggleMobileFilters={vi.fn()}
        nextHidden={false}
        onRevealNext={vi.fn()}
      />,
    );

    const toolbar = screen.getByTestId("map-toolbar");
    expect(toolbar.className).toContain("md:flex-wrap");
    expect(toolbar.className).toContain("lg:flex-nowrap");

    const search = screen.getByRole("searchbox", { name: "Find a topic" });
    expect(search.className).toContain("tablet-touch:min-h-11");
    expect(search.className).toContain("md:min-h-9");
    const searchSlot = search.parentElement?.parentElement;
    expect(searchSlot?.className).toContain("md:min-w-[240px]");
    expect(searchSlot?.className).toContain("lg:min-w-[200px]");

    const filterRow = screen.getByTestId("map-tablet-filter-row");
    expect(filterRow.className).toContain("md:order-3");
    expect(filterRow.className).toContain("md:w-full");
    expect(filterRow.className).toContain("lg:order-2");
    expect(filterRow.className).toContain("lg:w-auto");
    expect(filterRow.className).toContain("lg:flex-nowrap");

    expect(screen.getByLabelText("Unit filter").className).toContain("tablet-touch:h-11");
    expect(screen.getByLabelText("Status filter").className).toContain("tablet-touch:h-11");
    expect(screen.getByTestId("map-expand-collapse-toggle").className).toContain(
      "tablet-touch:h-11",
    );
    expect(screen.getByTestId("map-view-options-toggle").className).toContain("tablet-touch:h-11");

    // Popover controls also enforce 44px touch targets on iPad
    const coursePathBtn = screen.getByRole("button", { name: "Course Path" });
    expect(coursePathBtn.className).toContain("tablet-touch:min-h-11");
    expect(screen.getByTestId("map-spine-focus-toggle").className).toContain(
      "tablet-touch:min-h-11",
    );

    // Mobile trigger button remains untouched (< 768px)
    const mobileBtn = screen.getByTestId("map-mobile-filters-toggle");
    expect(mobileBtn.className).toContain("md:hidden");
    expect(mobileBtn.className).toContain("min-h-11");

    // Quick interactive smoke check
    fireEvent.click(coursePathBtn);
  });

  it("preserves tablet-touch 44px overrides on SessionPlayer, SessionDrillAnswerArea, SessionDrillFeedbackPanel, and DiagnosticClient", () => {
    for (const rel of [
      "src/features/deltamu/SessionPlayer.tsx",
      "src/features/deltamu/session/SessionDrillAnswerArea.tsx",
      "src/features/deltamu/session/SessionDrillFeedbackPanel.tsx",
      "src/features/deltamu/DiagnosticClient.tsx",
    ]) {
      const src = readSrc(rel);
      expect(src).toContain("tablet-touch:min-h-11");
    }
  });
});
