// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LandingWarmupCard } from "./LandingWarmupCard";
import { createInitialState } from "./mastery";
import { clearLocalDeltaMuStorage, writeLocalDeltaMuState } from "./storage";
import { TodayFeedClient } from "./TodayFeedClient";

afterEach(() => {
  cleanup();
  clearLocalDeltaMuStorage();
});

describe("Landing Studio & Atelier Today Desk", () => {
  it("Landing page replaces generic SaaS icon boxes with numbered editorial principles and clickable 9-unit ledger", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "src/app/page.tsx"), "utf8");
    expect(src).toContain("landing-studio-principles");
    expect(src).toContain("landing-atlas-grid");
    expect(src).toContain("atelier-ledger");
    expect(src).toContain("/map?view=tree&tier=");
    expect(src).not.toContain("Compass, Layers, Sparkles");
  });

  it("LandingWarmupCard previews typed math in KaTeX, diagnoses wrong picks, and reveals numbered steps on solve", () => {
    render(<LandingWarmupCard />);
    const input = screen.getByLabelText("Warm-up answer for x");
    fireEvent.change(input, { target: { value: "21/3" } });
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
    expect(document.querySelectorAll(".katex").length).toBeGreaterThanOrEqual(2);

    fireEvent.click(screen.getByRole("button", { name: "Try x equals 21" }));
    expect(screen.getByRole("status").textContent).toContain("divide both sides by");

    fireEvent.click(screen.getByRole("button", { name: "Try x equals 7" }));
    expect(screen.getByText("Solved")).toBeTruthy();
    expect(screen.getByText("Add 7 to both sides")).toBeTruthy();
    expect(screen.getByText("Divide both sides by 3")).toBeTruthy();
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("TodayFeedClient elevates ONE Hero Focus sheet with formula preview and groups secondary tasks into a hairline ledger", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    writeLocalDeltaMuState(state);

    render(<TodayFeedClient />);
    await screen.findByTestId("today-header");

    // Day-0 hero is Place Value & Expanded Form, which has a formula
    const heroFormula = screen.getByTestId("today-hero-formula");
    expect(heroFormula.querySelectorAll(".katex").length).toBeGreaterThan(0);
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);

    // Secondary task (Placement check) sits cleanly inside the hairline ledger
    const ledger = screen.getByTestId("today-secondary-ledger");
    expect(ledger.querySelector('[data-testid="today-task-placement"]')).toBeTruthy();

    // Preserve strict client bundle isolation
    const todaySrc = fs.readFileSync(
      path.join(process.cwd(), "src/features/deltamu/TodayFeedClient.tsx"),
      "utf8",
    );
    expect(todaySrc).not.toContain("./generators");
    expect(todaySrc).not.toContain("./upperGenerators");
  });
});
