// @vitest-environment jsdom
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";

const mockReplace = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn() }),
  usePathname: () => "/labs",
  useSearchParams: () => mockSearchParams,
}));

import { ConceptLabsGalleryClient } from "./ConceptLabsGalleryClient";
import { LAB_MISSIONS_STORAGE_KEY, bankLabMissionXp } from "./labMission";
import { LAB_MISSION_IDS_BY_KIND } from "./labMissionRegistry";
import { MathWorkbench } from "./MathWorkbench";
import { createInitialState } from "./mastery";
import { writeLocalDeltaMuState } from "./storage";
import { TodayFeedClient } from "./TodayFeedClient";
import type { WorkbenchTab } from "./workbenchPrefs";

function installMemoryLocalStorage() {
  const map = new Map<string, string>();
  const fakeStorage: Storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(idx) {
      return Array.from(map.keys())[idx] ?? null;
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
    value: fakeStorage,
  });
}

function WorkbenchHost({ labNodeId, examMode }: { labNodeId: string | null; examMode: boolean }) {
  const [tab, setTab] = useState<WorkbenchTab>("draw");
  return (
    <MathWorkbench
      paper="blank"
      onPaperChange={() => {}}
      problemKey="disc-p1"
      tab={tab}
      onTabChange={setTab}
      labNodeId={labNodeId}
      examMode={examMode}
    />
  );
}

describe("Lab Missions & Concept Lab Discovery Loop", () => {
  beforeEach(() => {
    if (typeof globalThis.ResizeObserver === "undefined") {
      globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
    installMemoryLocalStorage();
    mockReplace.mockReset();
    mockSearchParams = new URLSearchParams();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows a subtle uncompleted-mission indicator on MathWorkbench Lab tab only when unlocked & incomplete", async () => {
    const { rerender } = render(<WorkbenchHost labNodeId="slope-intercept" examMode={false} />);
    await waitFor(() => {
      expect(screen.getByTestId("lab-tab-mission-indicator")).toBeTruthy();
    });

    // Exam mode hides indicator & disables tab
    rerender(<WorkbenchHost labNodeId="slope-intercept" examMode={true} />);
    await waitFor(() => {
      expect(screen.queryByTestId("lab-tab-mission-indicator")).toBeNull();
    });

    // Completing all 3 slope missions removes indicator
    window.localStorage.setItem(
      LAB_MISSIONS_STORAGE_KEY,
      JSON.stringify(LAB_MISSION_IDS_BY_KIND.slope),
    );
    rerender(<WorkbenchHost labNodeId="slope-intercept" examMode={false} />);
    await waitFor(() => {
      expect(screen.queryByTestId("lab-tab-mission-indicator")).toBeNull();
    });
  });

  it("surfaces per-lab X/3 Missions badges and total X / 69 Missions on ConceptLabsGalleryClient", async () => {
    const base = createInitialState(1000);
    const banked = bankLabMissionXp(base, {
      missionId: "number-line-warm-up",
      nodeId: "integers-negatives",
      now: 1000,
    });
    writeLocalDeltaMuState(banked.state);
    window.localStorage.setItem(
      LAB_MISSIONS_STORAGE_KEY,
      JSON.stringify(["number-line-warm-up", "number-line-target"]),
    );

    render(<ConceptLabsGalleryClient />);

    await waitFor(() => {
      expect(screen.getByTestId("labs-missions-total").textContent).toBe("2 / 69 Missions");
    });
    expect(screen.getByTestId("lab-mission-badge-integers-negatives").textContent).toBe(
      "2/3 Missions",
    );
    expect(screen.getByTestId("lab-mission-badge-fraction-meaning").textContent).toBe(
      "0/3 Missions",
    );
  });

  it("renders a calm frontier Lab Mission chip on TodayFeedClient pointing to an uncompleted lab", async () => {
    const base = createInitialState(1000);
    writeLocalDeltaMuState(base);

    render(<TodayFeedClient />);

    const chip = await screen.findByTestId("today-lab-mission-chip");
    expect(chip.getAttribute("href")).toBe("/labs?lab=integers-negatives");
    expect(chip.textContent).toContain("Lab Mission");
    expect(chip.textContent).toContain("0/3 Missions");
  });
});
