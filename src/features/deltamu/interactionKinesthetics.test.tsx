// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StudioHud } from "./session/SessionChrome";
import { WorkedExampleCard } from "./WorkedExampleCard";
import { MathKeypad } from "./MathKeypad";
import { LabSlider } from "./ConceptLabShell";

afterEach(cleanup);

describe("PR 3 — Zero-Slip Press Physics, Touch Mechanics & Interactive Ergonomics", () => {
  it("keeps .atelier-press outer hitbox stationary (no scale shrink) and sets touch-action manipulation in @layer base", () => {
    const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
    expect(css).toContain(".atelier-press:active:not(:disabled)");
    expect(css).not.toMatch(/\.atelier-press:active:not\(:disabled\)\s*\{[^}]*scale\(/);
    expect(css).toContain("touch-action: manipulation;");
    expect(css).toContain("touch-action: pan-y;");
    // Base transitions live inside @layer base so Tailwind utility transitions stay intact
    const layerBaseStart = css.indexOf("@layer base {");
    const buttonTransitionPos = css.indexOf("transition-property: color, background-color, border-color");
    expect(layerBaseStart).toBeGreaterThan(-1);
    expect(buttonTransitionPos).toBeGreaterThan(layerBaseStart);
  });

  it("supports full WAI-ARIA arrow-key navigation and Escape focus restoration on StudioHud mobile Tools menu", () => {
    const onA = vi.fn();
    const onB = vi.fn();
    render(
      <StudioHud
        progressPct={40}
        mobileActions={[
          { id: "scratchpad", label: "Scratchpad", icon: <span aria-hidden>P</span>, onClick: onA },
          { id: "sound", label: "Mute sound", icon: <span aria-hidden>S</span>, onClick: onB },
        ]}
      />,
    );

    const trigger = screen.getByRole("button", { name: "Session tools" });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: "ArrowDown" });

    const menu = screen.getByRole("menu", { name: "Session tools" });
    const items = screen.getAllByRole("menuitem");
    expect(items).toHaveLength(2);
    expect(document.activeElement).toBe(items[0]);

    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement).toBe(items[1]);

    fireEvent.keyDown(menu, { key: "Home" });
    expect(document.activeElement).toBe(items[0]);

    fireEvent.keyDown(menu, { key: "End" });
    expect(document.activeElement).toBe(items[1]);

    fireEvent.keyDown(menu, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("preserves keyboard focus inside WorkedExampleCard when Reveal answer unmounts", () => {
    const rafSpy = vi
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation((cb) => {
        cb(0);
        return 1;
      });
    try {
      render(
        <WorkedExampleCard
          kicker="Worked example"
          initialView="step"
          example={{
            title: "Two-step equation",
            prompt: "Solve $2x + 3 = 11$",
            steps: ["Subtract 3 from both sides: $2x = 8$", "Divide by 2: $x = 4$"],
            answer: "4",
          }}
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: "Reveal next step" }));
      const revealAnswer = screen.getByRole("button", { name: "Reveal answer" });
      revealAnswer.focus();
      fireEvent.click(revealAnswer);

      expect(screen.queryByRole("button", { name: "Reveal answer" })).toBeNull();
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Show all steps" }));
    } finally {
      rafSpy.mockRestore();
    }
  });

  it("gives MathKeypad keys instant 75ms touch-manipulation ergonomics and LabSlider touch-pan-y", () => {
    render(
      <div>
        <MathKeypad onInsert={() => {}} onBackspace={() => {}} mode="arithmetic" showDigits />
        <LabSlider
          id="test-slope"
          label="Slope m"
          valueText="2"
          min={-5}
          max={5}
          step={1}
          value={2}
          onChange={() => {}}
        />
      </div>,
    );

    const key1 = screen.getByRole("button", { name: "Insert 1" });
    expect(key1.className).toContain("touch-manipulation");
    expect(key1.className).toContain("select-none");
    expect(key1.className).toContain("duration-75");

    const slider = screen.getByRole("slider", { name: "Slope m" });
    expect(slider.className).toContain("touch-pan-y");
  });
});
