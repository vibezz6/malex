// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/session/order-of-ops",
  useSearchParams: () => new URLSearchParams("mode=review&transfer=1"),
}));

import { SessionPlayer } from "./SessionPlayer";
import { createInitialState } from "./mastery";
import { writeLocalDeltaMuState } from "./storage";
import {
  generateTransferOrBridgeProblem,
  registerWave8Bridges,
  registerWave8TransferPacks,
} from "./transferExam";
import {
  getCalculusBridge,
  getCalculusBridgesForCalcNode,
  getCalculusBridgesForPrereq,
  getTransferPack,
  hasTransferPack,
  listRegisteredCalculusBridges,
  listRegisteredTransferNodes,
  registerCalculusBridge,
  registerTransferPack,
  unregisterCalculusBridge,
  unregisterTransferPack,
} from "./transferRegistry";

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
    value: () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

describe("Wave 8 Transfer & Foundations → Calculus 1 Bridge Registry", () => {
  beforeEach(() => {
    installMemoryStorage();
    unregisterTransferPack("order-of-ops");
    unregisterCalculusBridge("bridge-exponents-to-power-rule");
    writeLocalDeltaMuState(createInitialState(Date.now()));
  });

  afterEach(() => {
    registerWave8TransferPacks();
    registerWave8Bridges();
    cleanup();
  });

  it("falls back gracefully before Wave 8 packs register and dispatches live Transfer & Bridge generators cleanly", () => {
    expect(hasTransferPack("order-of-ops")).toBe(false);
    expect(getTransferPack("order-of-ops")).toBeNull();
    expect(getCalculusBridge("bridge-exponents-to-power-rule")).toBeNull();

    const fallback = generateTransferOrBridgeProblem({
      nodeId: "order-of-ops",
      seed: 42,
      difficulty: 2,
      transfer: true,
    });
    expect(fallback.tag.source).toBe("fallback");
    expect(fallback.tag.label).toBe("Structural Transfer");
    expect(fallback.problem.nodeId).toBe("order-of-ops");

    registerTransferPack({
      nodeId: "order-of-ops",
      slug: "order-of-ops-transfer",
      title: "Order of Ops Reverse-Transfer",
      targetSeconds: 30,
      createGenerator: (tools) => (rng, difficulty) => {
        const k = tools.randInt(rng, 2, 6);
        const ans = String(k);
        return tools.attachMentor(
          `transfer-order-of-ops-d${difficulty ?? 2}`,
          {
            prompt: `Find $k$ if $3 + 4k = ${3 + 4 * k}$.`,
            answer: ans,
            acceptableAnswers: [ans],
            choices: tools.makeChoices(rng, ans, [String(k + 1), String(k - 1), String(k + 2)]),
            hint: "Subtract before dividing.",
            steps: [`$4k = ${4 * k} \\Rightarrow k = ${k}$.`],
            formatConstraint: "evaluated-integer",
          },
          [
            {
              id: "left-to-right-slip",
              answer: String(k + 1),
              diagnosis: "Isolate the product before dividing by the coefficient.",
            },
          ],
        );
      },
    });

    expect(hasTransferPack("order-of-ops")).toBe(true);
    expect(listRegisteredTransferNodes()).toContain("order-of-ops");

    const liveTransfer = generateTransferOrBridgeProblem({
      nodeId: "order-of-ops",
      seed: 101,
      difficulty: 3,
      transfer: true,
    });
    expect(liveTransfer.tag.source).toBe("transfer");
    expect(liveTransfer.problem.id).toMatch(/^transfer-order-of-ops-transfer-/);
    expect(liveTransfer.problem.patternId).toBe("transfer-order-of-ops-d3");
    expect(liveTransfer.problem.targetSeconds).toBe(30);

    registerCalculusBridge({
      slug: "bridge-exponents-to-power-rule",
      title: "Exponent Laws → Power Rule",
      prereqNodeIds: ["integer-exponents", "exponents-roots"],
      calcNodeId: "derivatives-power-chain",
      targetSeconds: 38,
      createGenerator: (tools) => (rng) => ({
        prompt: "Rewrite $f(x) = \\frac{4}{x}$ as a negative power and evaluate $f'(2)$.",
        answer: "-1",
        acceptableAnswers: ["-1"],
        choices: tools.makeChoices(rng, "-1", ["1", "-2", "2"]),
        hint: "Write $f(x) = 4x^{-1}$ before applying the power rule.",
        steps: ["$f'(x) = -4x^{-2}$, so $f'(2) = -1$."],
        patternId: "bridge-exp-power-d1",
        formatConstraint: "evaluated-integer",
      }),
    });

    expect(
      listRegisteredCalculusBridges().some((b) => b.slug === "bridge-exponents-to-power-rule"),
    ).toBe(true);
    expect(
      getCalculusBridgesForCalcNode("derivatives-power-chain").some(
        (b) => b.slug === "bridge-exponents-to-power-rule",
      ),
    ).toBe(true);
    expect(
      getCalculusBridgesForPrereq("integer-exponents").some(
        (b) => b.slug === "bridge-exponents-to-power-rule",
      ),
    ).toBe(true);

    const liveBridge = generateTransferOrBridgeProblem({
      nodeId: "derivatives-power-chain",
      seed: 202,
      difficulty: 1,
      bridgeSlug: "bridge-exponents-to-power-rule",
    });
    expect(liveBridge.tag.source).toBe("bridge");
    expect(liveBridge.tag.label).toBe("Calculus 1 Bridge");
    expect(liveBridge.tag.detail).toContain("Derivatives");
    expect(liveBridge.problem.id).toMatch(/^bridge-bridge-exponents-to-power-rule-/);
    expect(liveBridge.problem.nodeId).toBe("derivatives-power-chain");
  });

  it("renders Whisper-Clean Structural Transfer and Calculus 1 Bridge tags in SessionPlayer cleanly", async () => {
    render(<SessionPlayer mode="review" nodeId="order-of-ops" transfer />);

    const fallbackTag = await screen.findByTestId("session-transfer-tag");
    expect(fallbackTag.getAttribute("data-transfer-source")).toBe("fallback");
    expect(fallbackTag.textContent).toContain("Structural Transfer");
    expect(fallbackTag.textContent).not.toMatch(/\b(GED|SAT|ACT|AP\s+Calc)\b/i);
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);

    cleanup();

    registerTransferPack({
      nodeId: "order-of-ops",
      slug: "order-of-ops-transfer",
      title: "Order of Ops Reverse-Transfer",
      createGenerator: (tools) => (rng) => ({
        prompt: "Find $k$ if $5 + 2k = 17$.",
        answer: "6",
        acceptableAnswers: ["6"],
        choices: tools.makeChoices(rng, "6", ["5", "7", "11"]),
        hint: "Subtract $5$ first.",
        steps: ["$2k = 12 \\Rightarrow k = 6$."],
        patternId: "transfer-order-of-ops-live",
        formatConstraint: "evaluated-integer",
      }),
    });

    render(<SessionPlayer mode="review" nodeId="order-of-ops" transfer />);
    const liveTag = await screen.findByTestId("session-transfer-tag");
    expect(liveTag.getAttribute("data-transfer-source")).toBe("transfer");
    expect(liveTag.textContent).toContain("Structural Transfer");
    expect(document.body.textContent).toContain("5 + 2k = 17");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });
});
