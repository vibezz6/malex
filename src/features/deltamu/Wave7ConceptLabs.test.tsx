// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ConceptLab } from "./ConceptLab";

const WAVE7A_ANCHOR_NODES = [
  "place-value",
  "factors-multiples",
  "order-of-ops",
  "linear-inequalities",
  "perimeter-area",
  "pythagorean-theorem",
  "polynomial-operations",
  "logic-sets-proofs",
  "linear-approximation-differentials",
  "product-quotient-rules",
  "u-substitution-integrals",
] as const;

describe("ConceptLab Wave 7A integration (11 Final Labs -> 42 Labs / 100% Coverage)", () => {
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

  it("mounts every Wave 7A Concept Lab with its 30s Playable Mission bar, SVG plot, and zero KaTeX errors", async () => {
    for (const nodeId of WAVE7A_ANCHOR_NODES) {
      const { container, unmount } = render(<ConceptLab nodeId={nodeId} />);
      expect(
        await screen.findByRole("region", { name: "Guided visual checks" }),
        `${nodeId} missing Guided visual checks bar`,
      ).toBeTruthy();
      expect(container.querySelector("svg"), `${nodeId} missing SVG`).toBeTruthy();
      expect(container.querySelector(".katex-error"), `${nodeId} had .katex-error`).toBeNull();
      expect(container.textContent ?? "", `${nodeId} leaked raw $`).not.toContain("$");
      expect(screen.getByText("Guided Checks")).toBeTruthy();
      expect(
        screen.queryByRole("status", { name: "Visual check takeaway" }),
        `${nodeId} auto-won on initial render`,
      ).toBeNull();
      unmount();
    }
  }, 20_000);

  it("supports interactive mode switching cleanly inside InequalityIntervalLab and IntegrationTechLab", async () => {
    const { unmount } = render(<ConceptLab nodeId="linear-inequalities" />);
    fireEvent.click(await screen.findByRole("button", { name: "|x − c| ≤ r" }));
    expect(screen.getByText(/Width 2r/i)).toBeTruthy();
    unmount();

    render(<ConceptLab nodeId="u-substitution-integrals" />);
    fireEvent.click(await screen.findByRole("button", { name: "By Parts" }));
    expect(screen.getByText(/\[uv\] \/ ∫v du/i)).toBeTruthy();
  });

  it("renders full Place Value column labels and Unicode superscript powers of 10 cleanly", async () => {
    render(<ConceptLab nodeId="place-value" />);
    const svgText = (await screen.findByRole("img", { name: /base-10 place value/i })).textContent ?? "";
    expect(svgText).toContain("hundreds");
    expect(svgText).toContain("hundredths");
    expect(svgText).not.toMatch(/\bhundr\b/);

    expect(screen.getByRole("button", { name: "×10⁻²" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "×10⁻¹" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "×10⁰" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "×10¹" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "×10²" })).toBeTruthy();
    expect(screen.getByText(/Interactive Visual ·/i)).toBeTruthy();
    expect(screen.getByRole("region", { name: /Interactive lab: Place Value & Powers of 10/i })).toBeTruthy();
  });
});
