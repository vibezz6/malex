// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: pushMock }),
  usePathname: () => "/today",
  useSearchParams: () => new URLSearchParams(""),
}));

import { CommandPalette } from "./CommandPalette";
import { APP_NAV_LINKS, isOsNavActive, isStudyPath } from "./osNav";
import { createInitialState } from "@/features/deltamu/mastery";
import { writeLocalDeltaMuState } from "@/features/deltamu/storage";
import { TodayFeedClient } from "@/features/deltamu/TodayFeedClient";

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
      key(i) {
        return Array.from(map.keys())[i] ?? null;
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

describe("PR 2/4 — Information Architecture & Effortless Discovery", () => {
  beforeEach(() => {
    installMemoryStorage();
    pushMock.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("keeps /session/clinic directory inside AppShell while isolating active study sessions", () => {
    expect(isStudyPath("/session/clinic")).toBe(false);
    expect(isStudyPath("/session/clinic/clinic-pemdas-left-to-right")).toBe(true);
    expect(isStudyPath("/session/place-value")).toBe(true);
    expect(isStudyPath("/session/multistep/multistep-t4-exponent-power-chain")).toBe(true);

    const mapLink = APP_NAV_LINKS.find((l) => l.code === "02")!;
    const clinicLink = APP_NAV_LINKS.find((l) => l.code === "09")!;
    const multistepLink = APP_NAV_LINKS.find((l) => l.code === "10")!;

    expect(isOsNavActive(clinicLink, "/session/clinic")).toBe(true);
    expect(isOsNavActive(mapLink, "/map")).toBe(true);
    // Avoid double-highlighting Map + More on standard /map views
    expect(isOsNavActive(multistepLink, "/map")).toBe(false);
    expect(isOsNavActive(multistepLink, "/session/multistep/slug")).toBe(true);
  });

  it("renders plain-English CommandPalette with zero internal jargon and metadata search for mistakes & multi-step", () => {
    render(<CommandPalette open={true} onOpenChange={() => {}} />);

    const dialog = screen.getByRole("dialog", { name: "Command palette" });
    expect(dialog.className).toContain("rounded-[var(--radius-lg)]");
    expect(dialog.textContent).not.toContain("Start Review Flight");
    expect(dialog.textContent).not.toContain("Obsidian Monolith");
    expect(dialog.textContent).not.toContain("Depth studio");
    expect(dialog.textContent).not.toContain("Algebraic Flaw Clinics");
    expect(dialog.textContent).not.toContain("Multistep Synthesis");
    expect(dialog.textContent).not.toContain("Concept Labs");
    expect(dialog.textContent).toContain("Spot the Mistake");
    expect(dialog.textContent).toContain("Multi-Step");
    expect(dialog.textContent).toContain("Visuals");
    expect(dialog.textContent).toContain("Tutor");
    expect(dialog.textContent).toContain("Notes");

    const search = screen.getByRole("searchbox", { name: "Search commands and concepts" });
    fireEvent.change(search, { target: { value: "Negative" } });
    expect(dialog.textContent).toContain("Spot the Mistake");
    expect(dialog.textContent).toContain("Dropped Sign Distributing a Negative");

    fireEvent.change(search, { target: { value: "Exponent Scaling" } });
    expect(dialog.textContent).toContain("Multi-Step");
    expect(dialog.textContent).toContain("Exponent Scaling & Expression Chain");
  });

  it("surfaces a quiet 1-row Depth Studio shelf on /today with strict bundle isolation", async () => {
    writeLocalDeltaMuState(createInitialState(Date.now()));
    render(<TodayFeedClient />);

    const shelf = await screen.findByTestId("today-depth-shelf");
    expect(shelf.textContent).toContain("Concept Labs");
    expect(shelf.textContent).toContain("Multistep");
    expect(shelf.textContent).toContain("Flaw Clinics");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);

    // Bundle isolation check: CommandPalette, AppShell, TodayFeedClient, and ClinicDirectoryClient never pull heavy generators
    const root = process.cwd();
    const forbidden = /from\s+["'][^"']*(?:generators|multistepExam|clinicGenerators|transferExam|sentinelExam)["']/;
    for (const rel of [
      "src/components/CommandPalette.tsx",
      "src/components/AppShell.tsx",
      "src/features/deltamu/TodayFeedClient.tsx",
      "src/features/deltamu/ClinicDirectoryClient.tsx",
      "src/app/(app)/session/clinic/page.tsx",
    ]) {
      const src = readFileSync(join(root, rel), "utf8");
      expect(forbidden.test(src), `${rel} must never import heavy generators`).toBe(false);
    }
  });
});
