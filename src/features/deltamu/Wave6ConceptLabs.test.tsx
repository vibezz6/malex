// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { ConceptLab } from "./ConceptLab";

const WAVE6_ANCHOR_NODES = [
  "complex-numbers",
  "parametric-polar-curves",
  "law-of-sines-cosines",
  "binomial-probability-theorem",
  "area-between-curves-volumes",
  "separable-first-order-odes",
  "infinite-series-convergence",
  "orthogonality-projections",
] as const;

describe("ConceptLab Wave 6B integration (8 Next-Tier Interactive Labs)", () => {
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
        return Array.from(map.keys())[idx] ?? null;
      },
      removeItem(key) {
        map.delete(key);
      },
      setItem(key, value) {
        map.set(key, String(value));
      },
    };
    Object.defineProperty(window, "localStorage", { configurable: true, value: fakeStorage });
  });

  afterEach(() => {
    cleanup();
  });

  it("mounts every Wave 6B Concept Lab with its 30s Playable Mission bar, SVG plot, and zero KaTeX errors", async () => {
    for (const nodeId of WAVE6_ANCHOR_NODES) {
      render(<ConceptLab nodeId={nodeId} />);
      expect(
        await screen.findByRole("region", { name: /interactive lab:/i }),
        `${nodeId} interactive lab`,
      ).toBeTruthy();
      expect(
        screen.getByRole("region", { name: /guided visual checks/i }),
        `${nodeId} checks bar`,
      ).toBeTruthy();
      expect(document.querySelectorAll("svg").length, `${nodeId} svg`).toBeGreaterThan(0);
      expect(document.querySelectorAll(".katex-error"), `${nodeId} katex`).toHaveLength(0);
      cleanup();
    }
  });
});
