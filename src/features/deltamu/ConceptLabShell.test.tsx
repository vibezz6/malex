// @vitest-environment jsdom
import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ConceptLabCompactProvider,
  ConceptLabShell,
  LabMetricRow,
  type LabMission,
} from "./ConceptLabShell";
import {
  bankLabMissionXp,
  LAB_MISSIONS_STORAGE_KEY,
  readCompletedLabMissionIds,
  writeCompletedLabMissionIds,
} from "./labMission";
import { createInitialState } from "./mastery";
import { MathWorkbench } from "./MathWorkbench";
import * as soundEngine from "./soundEngine";
import { DELTAMU_STORAGE_KEY, readLocalDeltaMuState } from "./storage";
import type { WorkbenchTab } from "./workbenchPrefs";

function installStorage(): Storage {
  const map = new Map<string, string>();
  const fake: Storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index) {
      return [...map.keys()][index] ?? null;
    },
    removeItem(key) {
      map.delete(key);
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
  };
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    enumerable: true,
    get: () => fake,
  });
  return fake;
}

beforeEach(() => {
  installStorage();
  if (typeof globalThis.ResizeObserver === "undefined") {
    class StubResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    Object.defineProperty(globalThis, "ResizeObserver", {
      configurable: true,
      writable: true,
      value: StubResizeObserver,
    });
  }
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function expectWrappedReadout(pairs: Array<[string, string]>) {
  const dl = document.querySelector("dl");
  expect(dl).toBeTruthy();
  expect(dl!.className).toContain("grid-cols-1");
  expect(dl!.className).toContain("@[16rem]:grid-cols-2");
  expect(dl!.querySelectorAll("dt")).toHaveLength(pairs.length);
  expect(dl!.querySelectorAll("dd")).toHaveLength(pairs.length);

  for (const [label, value] of pairs) {
    const labelNode = screen.getByText(label);
    const valueNode = screen.getByText(value);
    expect(labelNode.tagName).toBe("DT");
    expect(valueNode.tagName).toBe("DD");
    expect(labelNode.textContent).toBe(label);
    expect(valueNode.textContent).toBe(value);
    expect(labelNode.className).toContain("break-words");
    expect(labelNode.className).toContain("whitespace-normal");
    expect(labelNode.className).not.toContain("truncate");
    expect(valueNode.className).toContain("break-words");
    expect(valueNode.className).toContain("whitespace-normal");
    expect(valueNode.className).not.toContain("truncate");
  }
}

describe("LabMetricRow", () => {
  it("renders a 2-item row in full without truncating", () => {
    render(
      <LabMetricRow
        items={[
          { label: "Power", value: "2^1 = 2", tone: "accent" },
          { label: "Inverse", value: "log₂(2) = 1", tone: "ok" },
        ]}
      />,
    );

    expectWrappedReadout([
      ["Power", "2^1 = 2"],
      ["Inverse", "log₂(2) = 1"],
    ]);
  });

  it("renders a 4-item row in full without truncating", () => {
    render(
      <LabMetricRow
        items={[
          { label: "Power", value: "10^(-2) = 0.01", tone: "accent" },
          { label: "Inverse", value: "log₁₀(0.01) = -2", tone: "ok" },
          { label: "Secant Δy/Δx", value: "2.000", tone: "accent" },
          { label: "Slope gap", value: "0.000", tone: "warn" },
        ]}
      />,
    );

    expectWrappedReadout([
      ["Power", "10^(-2) = 0.01"],
      ["Inverse", "log₁₀(0.01) = -2"],
      ["Secant Δy/Δx", "2.000"],
      ["Slope gap", "0.000"],
    ]);
  });
});

describe("labMission Intuition XP persistence", () => {
  it("banks +15 Intuition XP idempotently without double-awarding even if events trim", () => {
    const base = createInitialState(1000);
    const first = bankLabMissionXp(base, {
      missionId: "slope-m1",
      nodeId: "slope-intercept",
      xpBonus: 15,
      now: 5000,
    });
    expect(first.awarded).toBe(true);
    expect(first.xpAwarded).toBe(15);
    expect(first.state.lifetimeXp).toBe(15);
    expect(first.event?.nodeId).toBe("slope-intercept");
    expect(first.event?.kind).toBe("lesson");

    // Re-solving same mission does not double-award
    const second = bankLabMissionXp(first.state, {
      missionId: "slope-m1",
      nodeId: "slope-intercept",
      xpBonus: 15,
      now: 9000,
    });
    expect(second.awarded).toBe(false);
    expect(second.xpAwarded).toBe(0);
    expect(second.state.lifetimeXp).toBe(15);

    // Even if events array were later trimmed, earnedBadges blocks re-farming
    const trimmed = { ...first.state, events: [] };
    const third = bankLabMissionXp(trimmed, {
      missionId: "slope-m1",
      nodeId: "slope-intercept",
      xpBonus: 15,
      now: 12_000,
    });
    expect(third.awarded).toBe(false);
    expect(third.state.lifetimeXp).toBe(15);
  });

  it("round-trips completed mission IDs safely", () => {
    writeCompletedLabMissionIds(["slope-m1", "slope-m1", "slope-m2"]);
    expect(readCompletedLabMissionIds()).toEqual(["slope-m1", "slope-m2"]);
  });
});

interface DemoParams {
  m: number;
  b: number;
}

const DEMO_MISSIONS: readonly LabMission<DemoParams>[] = [
  {
    id: "demo-slope-m1",
    difficulty: 1,
    title: "Level the line",
    prompt: "Set slope $m = 0$ and intercept $b = 2$.",
    hint: "A horizontal line has zero rise for every unit of run.",
    insightBridge: "When $m = 0$, the equation $y = mx + b$ simplifies to the constant line $y = 2$.",
    xpBonus: 15,
    initialParams: { m: 2, b: -1 },
    solutionParams: { m: 0, b: 2 },
    checkWin: (p) => Math.abs(p.m) < 1e-9 && Math.abs(p.b - 2) < 1e-9,
  },
  {
    id: "demo-slope-m2",
    difficulty: 2,
    title: "Flip to falling",
    prompt: "Make the line fall with $m = -1$ through the origin.",
    hint: "Set $m = -1$ and $b = 0$.",
    insightBridge: "A negative slope $m = -1$ drops $1$ unit vertically for every $1$ unit right.",
    xpBonus: 15,
    initialParams: { m: 1, b: 2 },
    solutionParams: { m: -1, b: 0 },
    checkWin: (p) => Math.abs(p.m + 1) < 1e-9 && Math.abs(p.b) < 1e-9,
  },
];

function MissionHost({ onMissionComplete }: { onMissionComplete?: (m: LabMission<DemoParams>, xp: number) => void }) {
  const [params, setParams] = useState<DemoParams>({ m: 2, b: -1 });
  return (
    <ConceptLabShell
      title="Slope Lab"
      statusText={`m=${params.m}, b=${params.b}`}
      onReset={() => setParams({ m: 2, b: -1 })}
      missions={DEMO_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId="slope-intercept"
      onMissionComplete={onMissionComplete}
      visual={<div>SVG</div>}
      readout={<div>Readout</div>}
      controls={
        <div>
          <button type="button" onClick={() => setParams({ m: 0, b: 2 })}>
            Solve M1
          </button>
          <button type="button" onClick={() => setParams({ m: -1, b: 0 })}>
            Solve M2
          </button>
        </div>
      }
    />
  );
}

describe("ConceptLabShell 30s Playable Mission bar", () => {
  it("detects live win, plays chime, persists +15 Intuition XP idempotently, and reveals insightBridge", () => {
    const arpeggioSpy = vi.spyOn(soundEngine, "playMasteryArpeggio").mockImplementation(() => {});
    const onComplete = vi.fn();

    render(<MissionHost onMissionComplete={onComplete} />);

    expect(screen.getByRole("region", { name: /guided visual checks/i })).toBeTruthy();
    expect(screen.getByText(/Level the line/i)).toBeTruthy();
    expect(screen.queryByRole("status", { name: /visual check takeaway/i })).toBeNull();
    expect(screen.queryByText(/30s Mission/i)).toBeNull();
    expect(screen.queryByText(/Intuition XP/i)).toBeNull();

    // Hint toggle works cleanly
    fireEvent.click(screen.getByRole("button", { name: /^Hint$/i }));
    expect(screen.getByText(/zero rise/i)).toBeTruthy();

    // Solving Check 1 fires chime, persists completion idempotently, and reveals takeaway
    fireEvent.click(screen.getByRole("button", { name: "Solve M1" }));
    expect(arpeggioSpy).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(DEMO_MISSIONS[0], 15);
    expect(screen.getByText(/^Completed$/i)).toBeTruthy();
    expect(screen.getByRole("status", { name: /visual check takeaway/i })).toBeTruthy();
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);

    // Persisted in both local lab mission store and DeltaMuState lifetimeXp
    expect(JSON.parse(window.localStorage.getItem(LAB_MISSIONS_STORAGE_KEY) ?? "[]")).toEqual([
      "demo-slope-m1",
    ]);
    expect(readLocalDeltaMuState().lifetimeXp).toBe(15);
    expect(window.localStorage.getItem(DELTAMU_STORAGE_KEY)).toContain("ev-lab-mission-demo-slope-m1");

    // Next check advances to Check 2 and applies its initialParams (m=1, b=2)
    fireEvent.click(screen.getByRole("button", { name: /next check/i }));
    expect(screen.getByText(/Flip to falling/i)).toBeTruthy();
    expect(screen.getByText("m=1, b=2")).toBeTruthy();
  });

  it("hides guided checks bar when embedded inside ConceptLabCompactProvider on Learn cards", () => {
    render(
      <ConceptLabCompactProvider value={true}>
        <MissionHost />
      </ConceptLabCompactProvider>,
    );
    expect(screen.queryByRole("region", { name: /guided visual checks/i })).toBeNull();
    expect(screen.getByText(/Visual Explorer/i)).toBeTruthy();
  });
});

describe("MathWorkbench exam-locked Lab tab", () => {
  function WorkbenchHost({ labNodeId, examMode }: { labNodeId: string | null; examMode: boolean }) {
    const [tab, setTab] = useState<WorkbenchTab>("draw");
    return (
      <MathWorkbench
        paper="blank"
        onPaperChange={() => {}}
        problemKey="test-p1"
        tab={tab}
        onTabChange={setTab}
        labNodeId={labNodeId}
        examMode={examMode}
      />
    );
  }

  it("enables the Lab tab for Concept Lab topics and renders <ConceptLab> inside the drawer", async () => {
    render(<WorkbenchHost labNodeId="slope-intercept" examMode={false} />);
    const labTab = screen.getByRole("tab", { name: "Visual" });
    expect((labTab as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(labTab);
    expect(labTab.getAttribute("aria-selected")).toBe("true");
    expect(await screen.findByRole("region", { name: /interactive lab: slope/i })).toBeTruthy();
  });

  it("locks the Lab tab in examMode and when the topic has no Concept Lab", () => {
    const { rerender } = render(<WorkbenchHost labNodeId="slope-intercept" examMode={true} />);
    const examLabTab = screen.getByRole("tab", { name: "Visual" });
    expect((examLabTab as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByRole("region", { name: /interactive lab:/i })).toBeNull();

    rerender(<WorkbenchHost labNodeId={null} examMode={false} />);
    expect((screen.getByRole("tab", { name: "Visual" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
