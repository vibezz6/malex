// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/today",
  useSearchParams: () => new URLSearchParams(""),
}));

import { AtelierCompletionSheet } from "./session/AtelierCompletionSheet";
import { CharacterClient } from "./CharacterClient";
import { ReviewQueueClient } from "./ReviewQueueClient";
import { createInitialState } from "./mastery";
import { writeLocalDeltaMuState } from "./storage";
import { TodayFeedClient } from "./TodayFeedClient";

function relativeLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const rgb = [0, 2, 4].map((offset) => parseInt(clean.slice(offset, offset + 2), 16) / 255);
  const lin = rgb.map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!;
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function installMemoryStorage() {
  const make = (): Storage => {
    const map = new Map<string, string>();
    return {
      get length() {
        return map.size;
      },
      clear() {
        map.clear();
      },
      getItem(k) {
        return map.has(k) ? map.get(k)! : null;
      },
      key(idx) {
        return Array.from(map.keys())[idx] ?? null;
      },
      removeItem(k) {
        map.delete(k);
      },
      setItem(k, v) {
        map.set(k, String(v));
      },
    };
  };
  Object.defineProperty(window, "localStorage", { configurable: true, value: make() });
  Object.defineProperty(window, "sessionStorage", { configurable: true, value: make() });
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

describe("PR 4 — Editorial Atelier Polish & Quiet Mastery", () => {
  beforeEach(() => {
    installMemoryStorage();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ source: "local", authenticated: false }),
      }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("defines Petal Blush --progress-fill with >= 3:1 non-text contrast against Petal --sunken", () => {
    const css = fs.readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
    const startIdx = css.indexOf('html[data-palette="petal"]:not(.dark):not([data-theme="dark"])');
    expect(startIdx).toBeGreaterThan(-1);
    const endIdx = css.indexOf("}", startIdx);
    const block = css.slice(startIdx, endIdx);
    const sunken = block.match(/--sunken:\s*(#[0-9a-fA-F]{6})/)?.[1];
    const progressFill = block.match(/--progress-fill:\s*(#[0-9a-fA-F]{6})/)?.[1];
    expect(sunken).toBeTruthy();
    expect(progressFill).toBeTruthy();
    expect(contrastRatio(progressFill!, sunken!)).toBeGreaterThanOrEqual(3.0);
    expect(contrastRatio(progressFill!, "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });

  it("renders serif Malex wordmark and balanced 3-column 9-Tier Path grid on /", () => {
    const pageSrc = fs.readFileSync(path.join(process.cwd(), "src/app/page.tsx"), "utf8");
    expect(pageSrc).toContain("atelier-serif");
    expect(pageSrc).toMatch(/Malex\s*<\/Link>/);
    expect(pageSrc).toContain("landing-atlas-grid");
    expect(pageSrc).toContain("sm:grid-cols-3");
    expect(pageSrc).not.toContain("overflow-x-auto pb-1");
  });

  it("renders AtelierCompletionSheet with hairline ledger, calm entrance, and zero input lock", () => {
    render(
      <AtelierCompletionSheet
        testId="unit-sheet"
        badge="Concept Mastered"
        title="Place Value"
        subtitle="Proved speed and accuracy."
        metrics={[
          { label: "XP Earned", value: "+35", accent: true },
          { label: "Accuracy", value: "100%" },
          { label: "Problems", value: "4" },
        ]}
        actions={<button type="button">Continue</button>}
      />,
    );

    const sheet = screen.getByTestId("unit-sheet");
    expect(sheet.className).toContain("malex-card-enter");
    const ledger = screen.getByTestId("completion-metrics-ledger");
    expect(ledger.textContent).toContain("+35");
    expect(ledger.textContent).toContain("100%");
    const btn = screen.getByRole("button", { name: "Continue" }) as HTMLButtonElement;
    expect(btn.disabled).toBe(false);
  });

  it("surfaces a quiet Daily pace Met badge on /today only when daily XP goal is reached", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    writeLocalDeltaMuState(state);

    const { unmount } = render(<TodayFeedClient />);
    await screen.findByTestId("today-header");
    expect(screen.queryByTestId("today-calculus-eta")).toBeNull();
    expect(screen.queryByTestId("today-daily-goal-met")).toBeNull();
    unmount();

    const metState = createInitialState(now);
    metState.events = [
      {
        id: "ev-1",
        nodeId: "place-value",
        kind: "lesson",
        correct: true,
        responseMs: 3200,
        fluency: "fast",
        xpEarned: 60,
        createdAt: now,
      },
    ];
    writeLocalDeltaMuState(metState);

    render(<TodayFeedClient />);
    const metBadge = await screen.findByTestId("today-daily-goal-met");
    expect(metBadge.textContent).toContain("Met");
  });

  it("places Placement Diagnostic in /character header without redundant duplicate nav links", async () => {
    writeLocalDeltaMuState(createInitialState(Date.now()));
    render(<CharacterClient />);
    await screen.findByTestId("character-mastery-spine");

    expect(screen.getByRole("link", { name: "Placement Check" }).getAttribute("href")).toBe(
      "/diagnostic",
    );
    expect(screen.queryByRole("link", { name: "Back to Today" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Knowledge Map" })).toBeNull();
    // Day-0 beginner hides far-future completion date and tucks 0/X extra stats behind More stats
    expect(screen.queryByTestId("progress-calculus-eta")).toBeNull();
    const moreStats = screen.getByTestId("character-more-stats") as HTMLDetailsElement;
    expect(moreStats.open).toBe(false);
    expect(document.body.textContent).not.toContain("Unit I ·");
  });

  it("renders a warm single-card empty state on /review when 0 topics are mastered", async () => {
    writeLocalDeltaMuState(createInitialState(Date.now()));
    render(<ReviewQueueClient />);

    const empty = await screen.findByTestId("review-empty-state");
    expect(empty.textContent).toContain("Nothing to review yet");
    expect(empty.textContent).toContain("Finish your first lesson");
    expect(document.body.textContent).not.toContain("Illustrative curve");
    expect(document.body.textContent).not.toContain("e^{-t/S}");
    expect(document.body.textContent).not.toContain("0/82");
    expect(screen.queryByTestId("review-depth-suggestions")).toBeNull();
  });
});
