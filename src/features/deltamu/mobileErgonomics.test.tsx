// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { NotebookClient } from "@/app/(app)/notebook/NotebookClient";
import { PalettePicker } from "@/lib/theme/PalettePicker";
import { DeltaMuBackupSection } from "./DeltaMuBackupSection";
import { createInitialState } from "./mastery";
import { writeLocalDeltaMuState } from "./storage";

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
  document.documentElement.classList.remove("dark", "light");
  document.documentElement.dataset.theme = "light";
  document.documentElement.dataset.palette = "sakura";
});

afterEach(() => {
  cleanup();
});

describe("PR 3 mobile ergonomics & control clarity", () => {
  it("filters NotebookClient sidebar to unlocked topics until Show all topics is enabled or searched", async () => {
    const state = createInitialState(Date.now());
    writeLocalDeltaMuState(state);

    render(<NotebookClient />);

    const toggle = await screen.findByRole("switch", { name: /show all topics/i });
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByTestId("notebook-unlocked-hint").textContent).toContain("Showing 1 unlocked");
    expect(screen.queryByRole("button", { name: "Order of Operations (PEMDAS)" })).toBeNull();
    expect(screen.getByRole("button", { name: "Place Value & Expanded Form" })).toBeTruthy();

    // Toggling Show all topics reveals all 90 topics and hides the collapsed hint
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    expect(screen.queryByTestId("notebook-unlocked-hint")).toBeNull();
    expect(screen.getByRole("button", { name: "Order of Operations (PEMDAS)" })).toBeTruthy();

    // Turning back off re-filters; searching still finds locked topics
    fireEvent.click(toggle);
    expect(screen.queryByRole("button", { name: "Order of Operations (PEMDAS)" })).toBeNull();
    fireEvent.change(screen.getByRole("searchbox", { name: /search topics or notes/i }), {
      target: { value: "order of operations" },
    });
    expect(screen.getByRole("button", { name: "Order of Operations (PEMDAS)" })).toBeTruthy();
  });

  it("shows a calm Dark-mode note in PalettePicker when dark theme is active", async () => {
    document.documentElement.dataset.theme = "dark";
    document.documentElement.classList.add("dark");

    render(<PalettePicker />);

    const note = await screen.findByTestId("palette-dark-note");
    expect(note.textContent).toContain("Obsidian Rose is active in Dark mode");

    await act(async () => {
      document.documentElement.dataset.theme = "light";
      document.documentElement.classList.remove("dark");
      document.documentElement.classList.add("light");
      await Promise.resolve();
    });

    expect(screen.queryByTestId("palette-dark-note")).toBeNull();
  });

  it("uses proper singular and plural grammar for logged problem counts in DeltaMuBackupSection", async () => {
    const now = Date.now();
    const oneEvent = createInitialState(now);
    oneEvent.events = [
      {
        id: "ev-1",
        nodeId: "place-value",
        kind: "lesson",
        correct: true,
        responseMs: 6000,
        fluency: "fast",
        xpEarned: 15,
        createdAt: now,
      },
    ];
    writeLocalDeltaMuState(oneEvent);

    const { unmount } = render(<DeltaMuBackupSection />);
    expect(await screen.findByText(/1 problem logged./)).toBeTruthy();
    unmount();

    const twoEvents = createInitialState(now);
    twoEvents.events = [
      ...oneEvent.events,
      { ...oneEvent.events[0]!, id: "ev-2", createdAt: now + 1000 },
    ];
    writeLocalDeltaMuState(twoEvents);

    render(<DeltaMuBackupSection />);
    expect(await screen.findByText(/2 problems logged./)).toBeTruthy();
  });
});
