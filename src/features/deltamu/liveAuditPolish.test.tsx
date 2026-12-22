// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/character",
  useSearchParams: () => new URLSearchParams(""),
}));

import { CharacterClient } from "./CharacterClient";
import { LandingWarmupCard } from "./LandingWarmupCard";
import { createInitialState } from "./mastery";
import { writeLocalDeltaMuState } from "./storage";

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
  const map = new Map<string, string>();
  const storage: Storage = {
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
  Object.defineProperty(window, "localStorage", { configurable: true, value: storage });
  Object.defineProperty(window, "sessionStorage", { configurable: true, value: storage });
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

describe("Sprint 9D — Live Production Audit & Polish", () => {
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

  it("ensures Sakura Light primary accent tokens meet WCAG AA (>= 4.5:1) against white, --bg, and --surface-2", () => {
    const css = fs.readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
    const accentMatch = css.match(/--accent:\s*(#[0-9a-fA-F]{6})/);
    const accentTextMatch = css.match(/--accent-text:\s*(#[0-9a-fA-F]{6})/);
    const bgMatch = css.match(/--bg:\s*(#[0-9a-fA-F]{6})/);
    const surface2Match = css.match(/--surface-2:\s*(#[0-9a-fA-F]{6})/);

    expect(accentMatch).toBeTruthy();
    expect(accentTextMatch).toBeTruthy();
    expect(bgMatch).toBeTruthy();
    expect(surface2Match).toBeTruthy();

    const accent = accentMatch![1]!;
    const accentText = accentTextMatch![1]!;
    const bg = bgMatch![1]!;
    const surface2 = surface2Match![1]!;

    expect(contrastRatio(accent, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(accent, bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(accent, surface2)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(accentText, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(accentText, surface2)).toBeGreaterThanOrEqual(4.5);
  });

  it("exposes visible keyboard focus rings on LandingWarmupCard input and semantic landmarks on /", () => {
    render(<LandingWarmupCard />);
    const input = screen.getByLabelText("Warm-up answer for x");
    expect(input.className).toContain("focus-visible:ring-2");
    expect(input.parentElement?.className).toContain("focus-within:shadow-[var(--focus-ring)]");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);

    const pageSrc = fs.readFileSync(path.join(process.cwd(), "src/app/page.tsx"), "utf8");
    expect(pageSrc).toContain("Skip to content");
    expect(pageSrc.indexOf("</header>")).toBeLessThan(pageSrc.indexOf('<main id="main">'));
  });

  it("renders a distinct outer focus ring when keyboard-focusing CharacterClient radar axes", async () => {
    writeLocalDeltaMuState(createInitialState(Date.now()));
    render(<CharacterClient />);

    const fluencyAxis = await screen.findByRole("button", { name: /Fluency — Algebraic Fluency/i });
    expect((fluencyAxis as HTMLElement).style.outline).not.toBe("none");

    fireEvent.focus(fluencyAxis);
    expect(screen.getByTestId("radar-axis-focus-ring")).toBeTruthy();

    fireEvent.blur(fluencyAxis);
    expect(screen.queryByTestId("radar-axis-focus-ring")).toBeNull();
  });
});
