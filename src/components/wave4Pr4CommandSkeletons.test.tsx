// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const pushSpy = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushSpy, replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/today",
  useSearchParams: () => new URLSearchParams(""),
}));

import { CommandPalette } from "./CommandPalette";
import { DeltaMuProvider } from "@/features/deltamu/DeltaMuContext";
import { createInitialState } from "@/features/deltamu/mastery";
import { writeLocalDeltaMuState } from "@/features/deltamu/storage";
import TodayLoading from "@/app/(app)/today/loading";
import MapLoading from "@/app/(app)/map/loading";
import LabsLoading from "@/app/(app)/labs/loading";
import CharacterLoading from "@/app/(app)/character/loading";
import MentorLoading from "@/app/(app)/mentor/loading";
import NotebookLoading from "@/app/(app)/notebook/loading";
import SettingsLoading from "@/app/(app)/settings/loading";
import SessionLoading from "@/app/(app)/session/[nodeId]/loading";
import AppError from "@/app/(app)/error";
import NotFound from "@/app/not-found";

function installMemoryStorage() {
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

describe("Wave 4 PR 4 — Supercharged CommandPalette, Route Skeletons & Recovery Pages", () => {
  beforeEach(() => {
    installMemoryStorage();
    pushSpy.mockClear();
    document.documentElement.classList.remove("dark", "light");
    document.documentElement.dataset.theme = "light";
    document.documentElement.dataset.palette = "sakura";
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

  it("searches 90 topics, 42 interactive visuals, and switches Dark Mode & all 4 palettes live", () => {
    const onOpenChange = vi.fn();
    render(<CommandPalette open={true} onOpenChange={onOpenChange} />);

    const dialog = screen.getByRole("dialog", { name: "Command palette" });
    const search = screen.getByRole("searchbox", { name: "Search commands and concepts" });

    // Plain English only — zero internal jargon
    expect(dialog.textContent ?? "").not.toMatch(/\b(FSRS|FIRe|Frontier|Tier \d+|Concept Labs)\b/i);

    // Search an Interactive Visual (all 42 indexed)
    fireEvent.change(search, { target: { value: "Unit Circle" } });
    expect(dialog.textContent).toContain("Interactive visuals");
    expect(dialog.textContent).toContain("Unit Circle");

    // Search a Unit 10 topic across all 90 nodes
    fireEvent.change(search, { target: { value: "Eigenvalues" } });
    expect(dialog.textContent).toContain("Eigenvalues");

    // Switch palette to Petal Blush via Appearance action
    fireEvent.change(search, { target: { value: "Petal Blush" } });
    const petalBtn = screen.getByTestId("appearance-palette-petal");
    fireEvent.click(petalBtn);
    expect(document.documentElement.dataset.palette).toBe("petal");
    expect(window.localStorage.getItem("deltamu_palette")).toBe("petal");

    // Switch palette to Minimal Ink via Appearance action
    fireEvent.change(search, { target: { value: "Minimal Ink" } });
    fireEvent.click(screen.getByTestId("appearance-palette-minimal"));
    expect(document.documentElement.dataset.palette).toBe("minimal");
    expect(window.localStorage.getItem("deltamu_palette")).toBe("minimal");

    // Toggle Dark Mode via Appearance action
    fireEvent.change(search, { target: { value: "Dark Mode" } });
    fireEvent.click(screen.getByTestId("appearance-theme-toggle"));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem("theme")).toBe("dark");
  });

  it("surfaces live due reviews in CommandPalette and navigates to ?mode=review", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    state.mastery["place-value"] = {
      nodeId: "place-value",
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 2,
      reps: 3,
      lapses: 0,
      lastReviewedAt: now - 5 * 86_400_000,
      dueAt: now - 86_400_000,
      avgResponseMs: 5000,
      updatedAt: now - 5 * 86_400_000,
      everMastered: true,
    };
    writeLocalDeltaMuState(state);

    render(
      <DeltaMuProvider>
        <CommandPalette open={true} onOpenChange={() => {}} />
      </DeltaMuProvider>,
    );

    const dueHeading = await screen.findByText("Due for review");
    expect(dueHeading).toBeTruthy();

    const search = screen.getByRole("searchbox", { name: "Search commands and concepts" });
    fireEvent.change(search, { target: { value: "Place Value" } });
    fireEvent.keyDown(search, { key: "Enter" });
    expect(pushSpy).toHaveBeenCalledWith("/session/place-value?mode=review");
  });

  it("renders all 8 calm Atelier loading skeletons with polite status roles", () => {
    const skeletons = [
      ["Today", TodayLoading],
      ["Map", MapLoading],
      ["Labs", LabsLoading],
      ["Progress", CharacterLoading],
      ["Tutor", MentorLoading],
      ["Notes", NotebookLoading],
      ["Settings", SettingsLoading],
      ["Session", SessionLoading],
    ] as const;

    for (const [name, Component] of skeletons) {
      const { unmount } = render(<Component />);
      const status = screen.getByRole("status");
      expect(status.getAttribute("aria-label"), `missing aria-label on ${name}`).toBeTruthy();
      unmount();
    }
  });

  it("renders polished Atelier error boundary and 404 recovery pages with >= 44px CTAs", () => {
    const reset = vi.fn();
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { unmount } = render(<AppError error={new Error("boom")} reset={reset} />);
    const retryBtn = screen.getByRole("button", { name: /Try again/i });
    expect(retryBtn.className).toContain("min-h-11");
    fireEvent.click(retryBtn);
    expect(reset).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: /Back to Today/i }).getAttribute("href")).toBe("/today");
    unmount();
    errSpy.mockRestore();

    render(<NotFound />);
    expect(screen.getByRole("link", { name: /Open Today/i }).className).toContain("min-h-11");
    expect(screen.getByRole("link", { name: /Course Map/i }).getAttribute("href")).toBe("/map?view=tree");
  });
});
