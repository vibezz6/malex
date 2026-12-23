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
import { FireHorizon } from "./FireHorizon";
import { createInitialState } from "./mastery";
import { SessionPlayer } from "./SessionPlayer";
import { writeLocalDeltaMuState } from "./storage";

function installMemoryStorage(coarsePointer = false) {
  const make = (): Storage => {
    const map = new Map<string, string>();
    return {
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
  };
  Object.defineProperty(window, "localStorage", { configurable: true, value: make() });
  Object.defineProperty(window, "sessionStorage", { configurable: true, value: make() });
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (query: string) => ({
      matches: query === "(pointer: coarse)" ? coarsePointer : true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

describe("Sprint 8C (Swarm Architecture Pass 2) — Motion, Orbit Pulse, FireHorizon Ghost Curve & Mobile Thumb-Pad", () => {
  beforeEach(() => {
    installMemoryStorage(false);
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ source: "local", authenticated: false }),
        }),
      ),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    cleanup();
  });

  it("ships all 6 zero-dependency reduced-motion-safe CSS choreographies and drops unused Space_Grotesk", () => {
    const css = fs.readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
    for (const kf of [
      "malex-rail-pulse",
      "malex-combo-glow",
      "malex-shield-absorb",
      "malex-reclaim-pop",
      "malex-fire-cascade",
      "malex-card-enter",
    ]) {
      expect(css).toContain(`@keyframes ${kf}`);
    }
    expect(css).toContain("prefers-reduced-motion: reduce");

    const layoutSrc = fs.readFileSync(path.join(process.cwd(), "src/app/layout.tsx"), "utf8");
    expect(layoutSrc).not.toContain("Space_Grotesk");
    expect(layoutSrc).not.toContain("space-grotesk");
  });

  it("FireHorizon toggles After 1 Flight ghost curve and reports projected retention lift", () => {
    render(
      <FireHorizon
        points={[
          {
            id: "order-of-ops",
            title: "Order of Operations",
            label: "PEMDAS",
            elapsedDays: 4,
            retrievability: 0.62,
            stabilityDays: 5,
            kind: "due",
            href: "/session/order-of-ops?mode=review",
          },
        ]}
        modelStability={5}
        masteredCount={1}
        totalNodes={90}
        selectedId={null}
        onSelect={() => {}}
      />,
    );

    expect(screen.queryByTestId("fire-after-flight-curve")).toBeNull();
    const toggle = screen.getByTestId("fire-preview-flight-toggle");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("fire-after-flight-curve")).toBeTruthy();
    expect(screen.getByTestId("forecast-summary").textContent).toMatch(/after 1 review/i);
  });

  it("CharacterClient renders 14-Day Orbit Pulse with real study activity intensity", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    state.events.push({
      id: "ev-1",
      nodeId: "place-value",
      kind: "lesson",
      correct: true,
      responseMs: 5000,
      fluency: "fast",
      xpEarned: 45,
      createdAt: now - 1_000,
    });
    writeLocalDeltaMuState(state);

    render(<CharacterClient />);
    const orbit = await screen.findByTestId("character-orbit-pulse-14d");
    expect(orbit.textContent).toContain("14-Day Study Activity");
    expect(orbit.textContent).toContain("1/14 active days");
    const cells = orbit.querySelectorAll("li[data-intensity]");
    expect(cells).toHaveLength(14);
    expect(cells[13]?.getAttribute("data-intensity")).toBe("2");
  });

  it("SessionPlayer sets inputMode='none' on coarse touch devices and lets learners toggle OS keyboard", async () => {
    installMemoryStorage(true);
    writeLocalDeltaMuState(createInitialState(Date.now()));

    render(<SessionPlayer mode="review" nodeId="place-value" />);
    const input = await screen.findByLabelText("Answer input");
    expect(input.getAttribute("inputmode")).toBe("none");

    const digits = screen.getByTestId("math-keypad-digits");
    expect(digits.querySelectorAll("button")).toHaveLength(10);
    fireEvent.click(screen.getByRole("button", { name: "Insert 7" }));
    expect((input as HTMLInputElement).value).toBe("7");

    const toggle = screen.getByTestId("session-inputmode-toggle");
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(toggle);
    expect(input.getAttribute("inputmode")).toBe("text");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(screen.queryByTestId("math-keypad-digits")).toBeNull();
  });
});
