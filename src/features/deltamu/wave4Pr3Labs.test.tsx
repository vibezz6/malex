// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const prefetchSpy = vi.fn();
vi.mock("./adaptivePrefetch", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./adaptivePrefetch")>();
  return {
    ...actual,
    prefetchStudyTopic: (...args: Parameters<typeof actual.prefetchStudyTopic>) => {
      prefetchSpy(...args);
      return Promise.resolve();
    },
    scheduleIdlePrefetch: vi.fn(() => () => {}),
  };
});

import {
  ConceptLabNodeProvider,
  ConceptLabShell,
  ConceptLabSidePanelProvider,
  LabSlider,
  type LabMission,
} from "./ConceptLabShell";
import { LabPreview } from "./labs/LabPreviewThumbnails";
import * as soundEngine from "./soundEngine";

interface DemoParams {
  x: number;
}

const TWO_CHECKS: readonly LabMission<DemoParams>[] = [
  {
    id: "w4-check-1",
    difficulty: 1,
    title: "Hit 2",
    prompt: "Set $x = 2$.",
    hint: "Move x to 2.",
    insightBridge: "Setting $x = 2$ doubles the unit.",
    xpBonus: 15,
    initialParams: { x: 0 },
    solutionParams: { x: 2 },
    checkWin: (p) => p.x === 2,
  },
  {
    id: "w4-check-2",
    difficulty: 2,
    title: "Hit 5",
    prompt: "Set $x = 5$.",
    hint: "Move x to 5.",
    insightBridge: "Setting $x = 5$ reaches the target.",
    xpBonus: 15,
    initialParams: { x: 1 },
    solutionParams: { x: 5 },
    checkWin: (p) => p.x === 5,
  },
];

function installStorage() {
  const map = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      get length() { return map.size; },
      clear() { map.clear(); },
      getItem(k: string) { return map.has(k) ? map.get(k)! : null; },
      key(i: number) { return [...map.keys()][i] ?? null; },
      removeItem(k: string) { map.delete(k); },
      setItem(k: string, v: string) { map.set(k, String(v)); },
    } satisfies Storage,
  });
}

function LabHost({ sidePanel = false }: { sidePanel?: boolean }) {
  const [params, setParams] = useState<DemoParams>({ x: 0 });
  const shell = (
    <ConceptLabNodeProvider nodeId="slope-intercept">
      <ConceptLabShell
        title="Slope Explorer"
        statusText={`x = ${params.x}`}
        onReset={() => setParams({ x: 0 })}
        missions={TWO_CHECKS}
        params={params}
        onApplyParams={setParams}
        visual={<div>Visual</div>}
        readout={<div>Readout</div>}
        controls={
          <div>
            <LabSlider
              id="demo-x"
              label="x"
              valueText={String(params.x)}
              min={0}
              max={6}
              step={1}
              value={params.x}
              onChange={(x) => setParams({ x })}
            />
            <button type="button" onClick={() => setParams({ x: 2 })}>Set 2</button>
            <button type="button" onClick={() => setParams({ x: 5 })}>Set 5</button>
          </div>
        }
      />
    </ConceptLabNodeProvider>
  );
  return sidePanel ? <ConceptLabSidePanelProvider value={true}>{shell}</ConceptLabSidePanelProvider> : shell;
}

describe("Wave 4 PR 3 — ConceptLabShell Ergonomics & Gallery Extraction", () => {
  beforeEach(() => {
    installStorage();
    vi.spyOn(soundEngine, "playMasteryArpeggio").mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    prefetchSpy.mockClear();
    vi.restoreAllMocks();
  });

  it("extracts SVG previews into LabPreviewThumbnails.tsx and slims ConceptLabsGalleryClient.tsx", () => {
    const gallerySrc = fs.readFileSync(
      path.join(process.cwd(), "src/features/deltamu/ConceptLabsGalleryClient.tsx"),
      "utf8",
    );
    expect(gallerySrc.split("\n").length).toBeLessThan(650);
    expect(gallerySrc).toContain("./labs/LabPreviewThumbnails");
    const labEntrySrc = fs.readFileSync(
      path.join(process.cwd(), "src/features/deltamu/ConceptLab.tsx"),
      "utf8",
    );
    expect(labEntrySrc).not.toContain("./ConceptLabShell");

    const { container } = render(
      <div>
        <LabPreview kind="number-line" />
        <LabPreview kind="slope" />
        <LabPreview kind="unit-circle" />
        <LabPreview kind="riemann" muted />
        <LabPreview kind="matrix-transform" />
      </div>,
    );
    expect(container.querySelectorAll("svg")).toHaveLength(5);
  });

  it("surfaces a hover-preloaded Practice This Topic CTA once all Guided Checks are completed", () => {
    render(<LabHost />);

    expect(screen.getByTestId("lab-guided-checks-progress").textContent).toBe("0/2 done");
    expect(screen.queryByTestId("lab-practice-topic-cta")).toBeNull();

    // Complete check 1 -> 1/2 done, no Practice CTA yet
    fireEvent.click(screen.getByRole("button", { name: "Set 2" }));
    expect(screen.getByTestId("lab-guided-checks-progress").textContent).toBe("1/2 done");
    expect(screen.queryByTestId("lab-practice-topic-cta")).toBeNull();

    // Advance to check 2 and complete it -> 2/2 done + Practice This Topic CTA appears
    fireEvent.click(screen.getByRole("button", { name: /Next check/i }));
    fireEvent.click(screen.getByRole("button", { name: "Set 5" }));
    expect(screen.getByTestId("lab-guided-checks-progress").textContent).toBe("2/2 done");

    const cta = screen.getByTestId("lab-practice-topic-cta");
    expect(cta.getAttribute("href")).toBe("/session/slope-intercept");
    expect(cta.textContent).toContain("Practice This Topic");
    fireEvent.pointerEnter(cta);
    expect(prefetchSpy).toHaveBeenCalledWith("slope-intercept", { includeLab: false });
    expect(screen.getByTestId("lab-all-checks-complete").textContent).toContain("All 2 checks complete");
  });

  it("keeps side-panel workbench labs inside the active session without linking out on completion", () => {
    render(<LabHost sidePanel />);
    fireEvent.click(screen.getByTestId("lab-guided-checks-toggle"));
    fireEvent.click(screen.getByRole("button", { name: "Set 2" }));
    fireEvent.click(screen.getByRole("button", { name: /Next check/i }));
    fireEvent.click(screen.getByRole("button", { name: "Set 5" }));

    expect(screen.queryByTestId("lab-practice-topic-cta")).toBeNull();
    expect(screen.getByTestId("lab-all-checks-complete").textContent).toContain("ready to solve on your own");
  });

  it("uses accessible progress-fill contrast tokens and 44px touch height on LabSlider", () => {
    const shellSrc = fs.readFileSync(
      path.join(process.cwd(), "src/features/deltamu/ConceptLabShell.tsx"),
      "utf8",
    );
    expect(shellSrc).toContain("bg-[var(--progress-fill)]");
    expect(shellSrc).toContain("bg-[var(--sunken)]");
    expect(shellSrc).toContain("h-11 w-full cursor-pointer");
  });
});
