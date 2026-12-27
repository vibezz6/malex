// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/labs",
  useSearchParams: () => new URLSearchParams(),
}));

import { handleTabListKeyDown } from "./tabKeyNav";
import { ToolsPad } from "@/features/deltamu/ToolsPad";
import { StepsPad } from "@/features/deltamu/StepsPad";
import { WorkedExampleCard } from "@/features/deltamu/WorkedExampleCard";
import { DeltaMuBackupSection } from "@/features/deltamu/DeltaMuBackupSection";
import { ConceptLabsGalleryClient } from "@/features/deltamu/ConceptLabsGalleryClient";

afterEach(cleanup);

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function luminance([r, g, b]: [number, number, number]): number {
  const linear = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = luminance(hexToRgb(fg));
  const l2 = luminance(hexToRgb(bg));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function parseCssBlock(css: string, marker: string): Record<string, string> {
  const idx = css.indexOf(marker);
  if (idx === -1) throw new Error(`Missing CSS marker: ${marker}`);
  const start = css.indexOf("{", idx);
  const end = css.indexOf("}", start);
  const body = css.slice(start + 1, end);
  const out: Record<string, string> = {};
  for (const match of body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    out[match[1]!] = match[2]!.trim();
  }
  return out;
}

function resolveToken(tokens: Record<string, string>, name: string): string {
  let value = tokens[name] ?? "";
  for (let i = 0; i < 5; i += 1) {
    const ref = /^var\((--[a-z0-9-]+)\)$/.exec(value);
    if (!ref) break;
    value = tokens[ref[1]!] ?? "";
  }
  return value;
}

describe("PR 4 — WCAG 2.2 AA Contrast, WAI-ARIA Tablists, Landmarks & Live Regions", () => {
  it("meets WCAG 2.2 AA contrast across all 8 theme and palette token blocks", () => {
    const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
    const light = parseCssBlock(css, ":root,");
    const petal = { ...light, ...parseCssBlock(css, 'html[data-palette="petal"]:not') };
    const peony = { ...light, ...parseCssBlock(css, 'html[data-palette="peony"]:not') };
    const minimal = { ...light, ...parseCssBlock(css, 'html[data-palette="minimal"]:not') };
    const dark = { ...light, ...parseCssBlock(css, 'html[data-theme="dark"],') };
    const petalDark = { ...dark, ...parseCssBlock(css, 'html[data-palette="petal"].dark') };
    const peonyDark = { ...dark, ...parseCssBlock(css, 'html[data-palette="peony"].dark') };
    const minimalDark = { ...dark, ...parseCssBlock(css, 'html[data-palette="minimal"].dark') };

    const themes: [string, Record<string, string>][] = [
      ["Sakura Light", light],
      ["Petal Blush", petal],
      ["Peony Coral", peony],
      ["Minimal Ink", minimal],
      ["Obsidian Rose Dark", dark],
      ["Petal Dark", petalDark],
      ["Peony Dark", peonyDark],
      ["Minimal Dark", minimalDark],
    ];

    const checks: [string, string, number][] = [
      ["--ink", "--bg", 4.5],
      ["--ink", "--surface", 4.5],
      ["--ink", "--surface-2", 4.5],
      ["--muted", "--bg", 4.5],
      ["--muted", "--surface", 4.5],
      ["--muted", "--surface-2", 4.5],
      ["--accent-text", "--surface", 4.5],
      ["--accent-text", "--accent-soft", 4.5],
      ["--accent-fg", "--accent", 4.5],
      ["--accent-fg", "--accent-hover", 4.5],
      ["--ok", "--surface", 4.5],
      ["--ok", "--surface-2", 4.5],
      ["--warn", "--surface", 4.5],
      ["--warn", "--surface-2", 4.5],
      ["--ochre", "--surface", 4.5],
      ["--ochre", "--surface-2", 4.5],
      ["--disabled-fg", "--disabled-bg", 4.5],
      ["--focus-color", "--surface", 3.0],
      ["--focus-color", "--bg", 3.0],
    ];

    for (const [themeName, tokens] of themes) {
      for (const [fgKey, bgKey, req] of checks) {
        const fg = resolveToken(tokens, fgKey);
        const bg = resolveToken(tokens, bgKey);
        const ratio = contrastRatio(fg, bg);
        expect(
          ratio,
          `${themeName}: ${fgKey} (${fg}) on ${bgKey} (${bg}) was ${ratio.toFixed(2)}:1 (expected >= ${req}:1)`,
        ).toBeGreaterThanOrEqual(req);
      }
    }
  });

  it("navigates WAI-ARIA tablists with ArrowRight/ArrowLeft/Home/End and skips disabled tabs", () => {
    const onSelect = vi.fn();
    const tabs = [
      { id: "draw" as const },
      { id: "steps" as const, disabled: true },
      { id: "tools" as const },
      { id: "lab" as const },
    ];
    const preventDefault = vi.fn();

    handleTabListKeyDown(
      { key: "ArrowRight", preventDefault } as unknown as React.KeyboardEvent,
      tabs,
      "draw",
      onSelect,
    );
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenLastCalledWith("tools");

    handleTabListKeyDown(
      { key: "ArrowLeft", preventDefault } as unknown as React.KeyboardEvent,
      tabs,
      "draw",
      onSelect,
    );
    expect(onSelect).toHaveBeenLastCalledWith("lab");

    handleTabListKeyDown(
      { key: "Home", preventDefault } as unknown as React.KeyboardEvent,
      tabs,
      "lab",
      onSelect,
    );
    expect(onSelect).toHaveBeenLastCalledWith("draw");

    handleTabListKeyDown(
      { key: "End", preventDefault } as unknown as React.KeyboardEvent,
      tabs,
      "draw",
      onSelect,
    );
    expect(onSelect).toHaveBeenLastCalledWith("lab");
  });

  it("wires ToolsPad Calc/Graph tabs with WAI-ARIA keyboard roving focus and tabpanels", () => {
    render(<ToolsPad />);
    const calcTab = screen.getByRole("tab", { name: "Calc" });
    const graphTab = screen.getByRole("tab", { name: "Graph" });

    expect(calcTab.getAttribute("aria-selected")).toBe("true");
    expect(calcTab.getAttribute("tabindex")).toBe("0");
    expect(graphTab.getAttribute("tabindex")).toBe("-1");
    expect(calcTab.getAttribute("aria-controls")).toBeTruthy();

    calcTab.focus();
    fireEvent.keyDown(calcTab, { key: "ArrowRight" });
    expect(graphTab.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(graphTab);

    const visiblePanel = screen.getByRole("tabpanel");
    expect(visiblePanel.getAttribute("aria-labelledby")).toBe(graphTab.id);
  });

  it("announces Guided Step Check verdicts and WorkedExampleCard answer reveals politely", () => {
    render(<StepsPad active startingExpression="2x + 3 = 11" />);
    const step1 = screen.getByLabelText("Step 1");
    fireEvent.change(step1, { target: { value: "2x + 3 = 11" } });
    fireEvent.click(screen.getByRole("button", { name: "+ Step" }));
    const step2 = screen.getByLabelText("Step 2");
    fireEvent.change(step2, { target: { value: "2x = 8" } });

    const eqBadge = screen.getByText("Equivalent");
    const statusRegion = eqBadge.closest('[role="status"]');
    expect(statusRegion?.getAttribute("aria-live")).toBe("polite");

    cleanup();

    render(
      <WorkedExampleCard
        kicker="Worked example"
        initialView="step"
        example={{
          title: "Simple",
          prompt: "Solve $x + 2 = 5$",
          steps: ["Subtract 2: $x = 3$"],
          answer: "3",
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Reveal answer" }));
    const answerEl = screen.getByText(/Answer:/).closest("p");
    expect(answerEl?.getAttribute("role")).toBe("status");
    expect(answerEl?.getAttribute("aria-live")).toBe("polite");
  });

  it("gives hidden backup file input an accessible label and excludes it from Tab order", () => {
    render(<DeltaMuBackupSection />);
    const fileInput = document.getElementById("deltamu-import-file");
    expect(fileInput).toBeTruthy();
    expect(fileInput?.getAttribute("tabindex")).toBe("-1");
    expect(fileInput?.getAttribute("aria-label")).toBe("Import Malex backup JSON file");
  });

  it("gives every Concept Lab gallery card a distinct accessible Open label", () => {
    render(<ConceptLabsGalleryClient />);
    const openButtons = screen.getAllByRole("button", { name: /^Open .* visual$/ });
    expect(openButtons.length).toBeGreaterThanOrEqual(4);
    const uniqueNames = new Set(openButtons.map((el) => el.getAttribute("aria-label")));
    expect(uniqueNames.size).toBe(openButtons.length);
  });

  it("keeps plain-English aria-labels and polite live regions in core learning players", () => {
    const commandVisuals = readFileSync(
      join(process.cwd(), "src/features/deltamu/CommandVisuals.tsx"),
      "utf8",
    );
    expect(commandVisuals).not.toContain("Tier singularity");
    expect(commandVisuals).toContain("Unit mastery progress");

    const diagnosticSrc = readFileSync(
      join(process.cwd(), "src/features/deltamu/DiagnosticClient.tsx"),
      "utf8",
    );
    expect(diagnosticSrc).toContain('role="tablist"');
    expect(diagnosticSrc).toContain("<h1 className=");

    const clinicSrc = readFileSync(
      join(process.cwd(), "src/features/deltamu/ClinicPlayer.tsx"),
      "utf8",
    );
    const clinicFeedbackSrc = readFileSync(
      join(process.cwd(), "src/features/deltamu/clinic/ClinicFeedbackPanel.tsx"),
      "utf8",
    );
    expect(clinicSrc).toContain("Mistake spotted on Line");
    expect(clinicFeedbackSrc).toContain('data-testid="clinic-feedback"');
    expect(clinicFeedbackSrc).toContain('aria-live="polite"');

    const multistepSrc = readFileSync(
      join(process.cwd(), "src/features/deltamu/MultistepPlayer.tsx"),
      "utf8",
    );
    const multistepFeedbackSrc = readFileSync(
      join(process.cwd(), "src/features/deltamu/multistep/MultistepFeedbackPanel.tsx"),
      "utf8",
    );
    expect(multistepSrc).toContain("Now on Part (");
    expect(multistepFeedbackSrc).toContain('data-testid="multistep-feedback"');

    const mentorMessageSrc = readFileSync(
      join(process.cwd(), "src/features/deltamu/mentor/MentorMessageCard.tsx"),
      "utf8",
    );
    expect(mentorMessageSrc).toContain("Formula copied to clipboard.");
    expect(mentorMessageSrc).toContain("Saved to My Notes.");

    const settingsTabsSrc = readFileSync(
      join(process.cwd(), "src/app/(app)/settings/SettingsTabs.tsx"),
      "utf8",
    );
    expect(settingsTabsSrc).toContain("role=\"tablist\"");
    expect(settingsTabsSrc).toContain("role=\"tabpanel\"");
  });
});
