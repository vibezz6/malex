// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/today",
  useSearchParams: () => new URLSearchParams(""),
}));

import { createInitialState } from "./mastery";
import { ReviewQueueClient } from "./ReviewQueueClient";
import { writeLocalDeltaMuState } from "./storage";
import { TodayFeedClient } from "./TodayFeedClient";
import {
  getCalculusBridgesForNode,
  getTransferCatalogForNode,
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

describe("Math Academy Daily Spine Pulse (/today) & FIRe Review Transparency (/review)", () => {
  beforeEach(() => {
    installMemoryStorage();
    unregisterTransferPack("order-of-ops");
    unregisterCalculusBridge("bridge-exponents-to-power-rule");
  });

  afterEach(() => {
    unregisterTransferPack("order-of-ops");
    unregisterCalculusBridge("bridge-exponents-to-power-rule");
    cleanup();
  });

  it("renders Foundations → Calculus 1 Spine Pulse on /today with active tier progress and deep-link", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    state.diagnosticCompletedAt = now - 60_000;
    state.mastery["place-value"] = {
      nodeId: "place-value",
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 10,
      reps: 4,
      lapses: 0,
      lastReviewedAt: now - 3_600_000,
      dueAt: now + 9 * 86_400_000,
      avgResponseMs: 6000,
      updatedAt: now,
      everMastered: true,
    };
    writeLocalDeltaMuState(state);

    render(<TodayFeedClient />);

    const etaCard = await screen.findByTestId("today-calculus-eta");
    expect(etaCard.textContent).toContain("Est. completion");
    expect(document.body.textContent).toContain("Unit 1 · Foundations");
    expect(document.body.textContent).toContain("1 of 82 topics");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("surfaces live FIRe implicit credit badges on due reviews and 1-click Lab links on open mistakes", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    const tenDaysAgo = now - 10 * 86_400_000;
    const yesterday = now - 86_400_000;

    for (const id of ["place-value", "multi-digit-ops", "order-of-ops"]) {
      state.mastery[id] = {
        nodeId: id,
        status: "mastered",
        masteryScore: 100,
        stabilityDays: 3,
        reps: 4,
        lapses: 0,
        lastReviewedAt: tenDaysAgo,
        dueAt: yesterday,
        avgResponseMs: 8000,
        updatedAt: tenDaysAgo,
        everMastered: true,
      };
    }
    state.mistakeHistory = [
      {
        nodeId: "order-of-ops",
        patternId: "left-to-right",
        diagnosis: "Multiply before adding when there are no grouping parentheses.",
        count: 2,
        repaired: 0,
        lastSeenAt: now - 1000,
      },
    ];
    writeLocalDeltaMuState(state);

    render(<ReviewQueueClient />);

    const fireBadges = await screen.findAllByTestId("review-fire-badge");
    expect(fireBadges.length).toBeGreaterThanOrEqual(1);
    expect(fireBadges.some((b) => /\+[1-9]\s+earlier skills?/i.test(b.textContent ?? ""))).toBe(true);
    expect(document.body.textContent).toMatch(/Also refreshes \d+ earlier skills?/i);
    expect(document.body.textContent).not.toContain("FIRe");
    // Retention curve stays tucked behind toggle by default
    const curveToggle = screen.getByTestId("review-toggle-curve");
    expect(curveToggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(curveToggle);
    expect(curveToggle.getAttribute("aria-expanded")).toBe("true");

    // Switch to Mistakes tab and verify 1-click Concept Lab repair link
    const mistakesTab = screen.getByRole("tab", { name: /Mistakes/i });
    fireEvent.click(mistakesTab);
    const labLink = await screen.findByTestId("review-mistake-lab-link");
    expect(labLink.getAttribute("href")).toBe("/labs?lab=order-of-ops");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("resolves Transfer & Calculus 1 Bridge metadata via pure transferRegistry without generator imports", () => {
    expect(getTransferCatalogForNode("eigenvalues-transformations")).toBeNull();
    expect(getTransferCatalogForNode("place-value")?.slug).toBe("place-value-transfer");
    expect(getTransferCatalogForNode("order-of-ops")?.slug).toBe("order-of-ops-transfer");
    expect(getCalculusBridgesForNode("place-value")).toEqual([]);
    expect(getCalculusBridgesForNode("integer-exponents")[0]?.slug).toBe(
      "bridge-exponents-to-power-rule",
    );

    registerTransferPack({
      nodeId: "order-of-ops",
      slug: "order-of-ops-transfer",
      title: "Order of Ops Reverse-Transfer",
      createGenerator: () => () => ({
        prompt: "Test",
        answer: "1",
        acceptableAnswers: ["1"],
        choices: ["1", "2", "3", "4"],
        hint: "Hint",
        steps: ["Step"],
      }),
    });
    registerCalculusBridge({
      slug: "bridge-exponents-to-power-rule",
      title: "Exponent Laws → Power Rule",
      prereqNodeIds: ["integer-exponents", "exponents-roots"],
      calcNodeId: "derivatives-power-chain",
      createGenerator: () => () => ({
        prompt: "Test",
        answer: "1",
        acceptableAnswers: ["1"],
        choices: ["1", "2", "3", "4"],
        hint: "Hint",
        steps: ["Step"],
      }),
    });

    expect(getTransferCatalogForNode("order-of-ops")?.slug).toBe("order-of-ops-transfer");
    expect(getCalculusBridgesForNode("integer-exponents")[0]?.slug).toBe(
      "bridge-exponents-to-power-rule",
    );
    expect(getCalculusBridgesForNode("derivatives-power-chain")[0]?.slug).toBe(
      "bridge-exponents-to-power-rule",
    );
  });
});
