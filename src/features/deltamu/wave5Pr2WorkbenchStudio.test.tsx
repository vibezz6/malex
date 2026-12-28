// @vitest-environment jsdom
import { createElement, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { getNode } from "./graph";
import { MathWorkbench, WorkbenchLayout } from "./MathWorkbench";
import {
  clampSplitPct,
  DEFAULT_SPLIT_PCT,
  DELTAMU_WORKBENCH_KEY,
  MAX_SPLIT_PCT,
  MIN_SPLIT_PCT,
  readWorkbenchPrefs,
  useWorkbenchPrefs,
  writeWorkbenchPrefs,
  type WorkbenchDockHeight,
  type WorkbenchSide,
  type WorkbenchTab,
} from "./workbenchPrefs";

class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

function installLocalStorage() {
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

function mockMatchMedia(predicate: (query: string) => boolean) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => ({
      matches: predicate(query),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

beforeEach(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
  }
  installLocalStorage();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function HygieneProbe({ defaultClosed = false }: { defaultClosed?: boolean }) {
  const prefs = useWorkbenchPrefs({ defaultClosed });
  return createElement(
    "div",
    {
      "data-testid": "hygiene-probe",
      "data-open": String(prefs.open),
      "data-paper": prefs.paper,
      "data-split": String(prefs.splitPct),
      "data-side": prefs.side,
      "data-dock": prefs.dockHeight,
    },
    createElement("button", { type: "button", onClick: prefs.toggleOpen }, "toggle-open"),
    createElement("button", { type: "button", onClick: prefs.toggleSide }, "toggle-side"),
    createElement("button", { type: "button", onClick: () => prefs.setSplitPct(62) }, "set-split"),
    createElement("button", { type: "button", onClick: prefs.toggleDockHeight }, "toggle-dock"),
  );
}

describe("Wave 5 PR 2 — Workbench Prefs, iPad Non-Modal Dock & Dual-Pane PC Workbench", () => {
  it("clamps and persists splitPct, side, and dockHeight while omitting defaults from JSON", () => {
    expect(clampSplitPct(10)).toBe(MIN_SPLIT_PCT);
    expect(clampSplitPct(95)).toBe(MAX_SPLIT_PCT);
    expect(clampSplitPct(Number.NaN)).toBe(DEFAULT_SPLIT_PCT);

    writeWorkbenchPrefs({
      open: true,
      paper: "dots",
      tab: "draw",
      splitPct: 64,
      side: "left",
      dockHeight: "tall",
    });

    expect(JSON.parse(window.localStorage.getItem(DELTAMU_WORKBENCH_KEY) ?? "{}")).toEqual({
      open: true,
      paper: "dots",
      splitPct: 64,
      side: "left",
      dockHeight: "tall",
    });

    expect(readWorkbenchPrefs()).toEqual({
      open: true,
      paper: "dots",
      tab: "draw",
      splitPct: 64,
      side: "left",
      dockHeight: "tall",
    });

    // Resetting back to defaults drops optional keys cleanly
    writeWorkbenchPrefs({
      open: true,
      paper: "dots",
      tab: "draw",
      splitPct: DEFAULT_SPLIT_PCT,
      side: "right",
      dockHeight: "compact",
    });
    expect(window.localStorage.getItem(DELTAMU_WORKBENCH_KEY)).toBe(
      JSON.stringify({ open: true, paper: "dots" }),
    );
  });

  it("prevents persisted open:true from ambushing <768px mobile modals without clobbering saved desktop open", () => {
    window.localStorage.setItem(
      DELTAMU_WORKBENCH_KEY,
      JSON.stringify({ open: true, paper: "axes", side: "left", splitPct: 60 }),
    );
    mockMatchMedia((q) => q.includes("max-width: 767px"));

    render(<HygieneProbe />);
    const probe = screen.getByTestId("hygiene-probe");
    expect(probe.getAttribute("data-open")).toBe("false");
    expect(probe.getAttribute("data-paper")).toBe("axes");
    expect(probe.getAttribute("data-side")).toBe("left");
    expect(probe.getAttribute("data-split")).toBe("60");

    // Changing a layout pref does not clobber the stored desktop `open: true`
    fireEvent.click(screen.getByRole("button", { name: "toggle-dock" }));
    expect(JSON.parse(window.localStorage.getItem(DELTAMU_WORKBENCH_KEY) ?? "{}")).toMatchObject({
      open: true,
      dockHeight: "tall",
    });
  });

  it("keeps defaultClosed screens (/diagnostic & Clinic Step 1) closed on mount while allowing local open", () => {
    window.localStorage.setItem(
      DELTAMU_WORKBENCH_KEY,
      JSON.stringify({ open: true, paper: "dots", side: "left" }),
    );
    mockMatchMedia(() => false);

    render(<HygieneProbe defaultClosed />);
    const probe = screen.getByTestId("hygiene-probe");
    expect(probe.getAttribute("data-open")).toBe("false");
    expect(probe.getAttribute("data-paper")).toBe("dots");
    expect(probe.getAttribute("data-side")).toBe("left");

    // Local toggle opens workbench on that screen while preserving stored lesson preference
    fireEvent.click(screen.getByRole("button", { name: "toggle-open" }));
    expect(probe.getAttribute("data-open")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "toggle-open" }));
    expect(probe.getAttribute("data-open")).toBe("false");
    expect(JSON.parse(window.localStorage.getItem(DELTAMU_WORKBENCH_KEY) ?? "{}").open).toBe(true);
  });

  it("renders non-modal docked bottom deck on iPad Portrait (768-1023px) with live top pane and 36dvh <-> 48dvh snap handle", () => {
    // Viewport >= 768px: (max-width: 767px) is false
    mockMatchMedia(() => false);

    function DockHost() {
      const [dockHeight, setDockHeight] = useState<WorkbenchDockHeight>("compact");
      return (
        <WorkbenchLayout
          open={true}
          spacing="space-y-5"
          dockHeight={dockHeight}
          onDockHeightChange={setDockHeight}
          onClose={vi.fn()}
          header={<div>HUD</div>}
          workbench={<div>Docked Pad</div>}
        >
          <input aria-label="Live top problem input" defaultValue="" />
        </WorkbenchLayout>
      );
    }

    render(<DockHost />);

    const drawer = screen.getByTestId("workbench-drawer");
    // Non-modal on >= 768px: no dialog role, no aria-modal
    expect(drawer.getAttribute("role")).toBeNull();
    expect(drawer.getAttribute("aria-modal")).toBeNull();
    expect(drawer.getAttribute("data-dock-height")).toBe("compact");
    expect(drawer.className).toContain("md:h-[36dvh]");

    // Mobile backdrop is strictly hidden at md+
    expect(screen.getByTestId("mobile-workbench-backdrop").className).toContain("md:hidden");

    // Top input remains live & interactive
    const topInput = screen.getByLabelText("Live top problem input") as HTMLInputElement;
    fireEvent.change(topInput, { target: { value: "42" } });
    expect(topInput.value).toBe("42");

    // Tap snap handle toggles 36dvh <-> 48dvh
    const handle = screen.getByTestId("workbench-dock-handle");
    fireEvent.click(handle);
    expect(drawer.getAttribute("data-dock-height")).toBe("tall");
    expect(drawer.className).toContain("md:h-[48dvh]");

    // Drag downward >= 24px snaps back to compact 36dvh
    fireEvent.pointerDown(handle, { pointerId: 1, clientY: 500, button: 0, pointerType: "touch" });
    fireEvent.pointerMove(handle, { pointerId: 1, clientY: 540, pointerType: "touch" });
    fireEvent.pointerUp(handle, { pointerId: 1, clientY: 540, pointerType: "touch" });
    expect(drawer.getAttribute("data-dock-height")).toBe("compact");
  });

  it("supports keyboard-accessible resizable split divider (42%-68%, dblclick resets 55), Flip Sides, and single-row @[460px] tab rail", () => {
    mockMatchMedia(() => false);
    const node = getNode("slope-intercept")!;

    function SplitHost() {
      const [splitPct, setSplitPct] = useState(DEFAULT_SPLIT_PCT);
      const [side, setSide] = useState<WorkbenchSide>("right");
      const [tab, setTab] = useState<WorkbenchTab>("lab");
      return (
        <WorkbenchLayout
          open={true}
          spacing="space-y-5"
          splitPct={splitPct}
          onSplitPctChange={setSplitPct}
          side={side}
          onToggleSide={() => setSide((s) => (s === "right" ? "left" : "right"))}
          header={<div>HUD</div>}
          workbench={
            <MathWorkbench
              paper="blank"
              onPaperChange={vi.fn()}
              problemKey="w5-pr2-split"
              tab={tab}
              onTabChange={setTab}
              reference={node}
              labNodeId={node.id}
            />
          }
        >
          <div>Problem Sheet</div>
        </WorkbenchLayout>
      );
    }

    render(<SplitHost />);

    const separator = screen.getByRole("separator", { name: "Resize study panes" });
    expect(separator.getAttribute("aria-valuenow")).toBe("55");
    expect(separator.getAttribute("aria-valuemin")).toBe("42");
    expect(separator.getAttribute("aria-valuemax")).toBe("68");

    fireEvent.keyDown(separator, { key: "ArrowRight" });
    expect(separator.getAttribute("aria-valuenow")).toBe("59");

    fireEvent.keyDown(separator, { key: "End" });
    expect(separator.getAttribute("aria-valuenow")).toBe("68");

    fireEvent.keyDown(separator, { key: "Home" });
    expect(separator.getAttribute("aria-valuenow")).toBe("42");

    fireEvent.doubleClick(separator);
    expect(separator.getAttribute("aria-valuenow")).toBe("55");

    // Flip Sides swaps workbench from right to left
    const flipBtn = screen.getByTestId("workbench-flip-sides");
    expect(flipBtn.getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByTestId("workbench-drawer").getAttribute("data-side")).toBe("right");

    fireEvent.click(flipBtn);
    expect(flipBtn.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("workbench-drawer").getAttribute("data-side")).toBe("left");
    expect(screen.getByTestId("workbench-drawer").className).toContain("lg:order-1");
    expect(screen.getByTestId("workbench-main-pane").className).toContain("lg:order-3");

    // 6-tab bar supports single-row rail via @[460px]:grid-cols-6 inside @container section
    const tablist = screen.getByRole("tablist", { name: "Workbench sections" });
    expect(tablist.className).toContain("grid-cols-3");
    expect(tablist.className).toContain("@[460px]:grid-cols-6");
    expect(tablist.closest("[data-workbench='true']")?.className).toContain("@container");

    // Visual panel no longer clips inside nested lg:max-h-[min(74vh,46rem)]
    const labPanel = document.getElementById("workbench-panel-lab");
    expect(labPanel?.innerHTML).not.toContain("max-h-[min(74vh,46rem)]");
  });

  it("keeps mobile (< 768px) modal bottom-sheet dialog semantics completely intact", () => {
    mockMatchMedia((q) => q.includes("max-width: 767px"));

    render(
      <WorkbenchLayout
        open={true}
        spacing="space-y-5"
        onClose={vi.fn()}
        promptRecap={<span>2x = 10</span>}
        header={<div>HUD</div>}
        workbench={<div>Mobile Pad</div>}
      >
        <div>Problem</div>
      </WorkbenchLayout>,
    );

    const drawer = screen.getByTestId("workbench-drawer");
    expect(drawer.getAttribute("role")).toBe("dialog");
    expect(drawer.getAttribute("aria-modal")).toBe("true");
  });
});
