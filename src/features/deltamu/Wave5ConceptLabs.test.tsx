// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ConceptLab } from "./ConceptLab";

const ALL_23_ANCHOR_NODES = [
  "integers-negatives",
  "fraction-meaning",
  "ratios-rates",
  "exponents-roots",
  "like-terms-distributive",
  "one-step-equations",
  "slope-intercept",
  "linear-systems",
  "right-triangle-trig",
  "stats-probability",
  "quadratic-formula",
  "rational-radical-expressions",
  "exponentials-logarithms",
  "unit-circle-radians",
  "function-composition-inverses",
  "conic-sections",
  "limits-continuity",
  "derivatives-power-chain",
  "derivative-applications",
  "definite-integrals",
  "taylor-maclaurin-series",
  "matrix-operations",
  "partial-derivatives-gradients",
] as const;

describe("ConceptLab Wave 5 integration (all 23 interactive labs)", () => {
  beforeEach(() => {
    const map = new Map<string, string>();
    const fakeStorage: Storage = {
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
        return [...map.keys()][idx] ?? null;
      },
      removeItem(key) {
        map.delete(key);
      },
      setItem(key, val) {
        map.set(key, String(val));
      },
    };
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: fakeStorage,
    });
    if (typeof globalThis.ResizeObserver === "undefined") {
      globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      } as unknown as typeof ResizeObserver;
    }
  });

  afterEach(() => {
    cleanup();
  });

  it("renders all 23 Concept Labs with their 30s Playable Mission bar and zero KaTeX errors", async () => {
    for (const nodeId of ALL_23_ANCHOR_NODES) {
      const { container, unmount } = render(<ConceptLab nodeId={nodeId} />);
      expect(
        await screen.findByRole("region", { name: "Guided visual checks" }),
        `${nodeId} missing Guided visual checks bar`,
      ).toBeTruthy();
      expect(container.querySelector(".katex-error"), `${nodeId} had .katex-error`).toBeNull();
      expect(container.textContent ?? "", `${nodeId} leaked raw $`).not.toContain("$");
      expect(screen.getByText("Guided Checks")).toBeTruthy();
      expect(screen.queryByRole("status", { name: "Visual check takeaway" }), `${nodeId} auto-won on initial render`).toBeNull();
      unmount();
    }
  }, 20_000);

  it("switches modes and loads mission start cleanly in Wave 5B interactive labs", async () => {
    render(<ConceptLab nodeId="stats-probability" />);
    const binomBtn = await screen.findByRole("button", { name: "Binomial" });
    fireEvent.click(binomBtn);
    expect(screen.getByText(/Binomial Distribution/)).toBeTruthy();

    const loadStart = screen.getByRole("button", { name: "Reset check" });
    fireEvent.click(loadStart);
    expect(screen.getByText(/Bayes Probability Tree/)).toBeTruthy();
  });
});
