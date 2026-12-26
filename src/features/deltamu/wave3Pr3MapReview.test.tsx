// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const mockReplace = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn() }),
  usePathname: () => "/map",
  useSearchParams: () => mockSearchParams,
}));

import { KNOWLEDGE_GRAPH } from "./graph";
import { KnowledgeMapClient } from "./KnowledgeMapClient";
import { createInitialState } from "./mastery";
import { ReviewQueueClient } from "./ReviewQueueClient";
import { writeLocalDeltaMuState } from "./storage";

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
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = () => {};
  }
}

describe("Wave 3 PR 3 — Alive-on-Open Course Map & Smart Review Clarity", () => {
  beforeEach(() => {
    installMemoryStorage();
    mockSearchParams = new URLSearchParams();
    mockReplace.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("auto-expands Unit 1 on Day 0, supports Expand active / Collapse all toggle, and distinguishes Ready vs Locked Unit Check", async () => {
    const now = Date.now();
    writeLocalDeltaMuState(createInitialState(now));

    const { unmount } = render(<KnowledgeMapClient />);

    // Unit 1 starts expanded on Day 0 with Place Value immediately visible + Next ready pull
    const collapseUnit1 = await screen.findByRole("button", {
      name: /Collapse Unit 1 · Foundations/i,
    });
    expect(collapseUnit1.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getAllByRole("button", { name: /Place Value/i }).length).toBeGreaterThan(0);
    expect(screen.getByTestId("map-next-ready-pill").textContent).toContain("Next ready");

    // Day-0 Unit 1 Check is locked/upcoming (muted indicator, not accent)
    const lockedChecks = document.querySelectorAll('[data-unit-check-tier="1"][data-unit-check-state="locked"]');
    expect(lockedChecks.length).toBeGreaterThanOrEqual(1);

    // Toolbar Collapse all -> collapses Unit 1 and flips button to Expand active
    const toggleBtn = screen.getByTestId("map-expand-collapse-toggle");
    expect(toggleBtn.textContent).toContain("Collapse all");
    fireEvent.click(toggleBtn);

    expect(toggleBtn.textContent).toContain("Expand active");
    expect(screen.queryByRole("button", { name: /Place Value/i })).toBeNull();

    // Expand active restores Unit 1 open
    fireEvent.click(toggleBtn);
    expect(toggleBtn.textContent).toContain("Collapse all");
    expect(screen.getAllByRole("button", { name: /Place Value/i }).length).toBeGreaterThan(0);
    unmount();

    // Master all Unit 1 nodes -> Unit 1 Check flips to Ready (accent) and Unit 2 auto-expands as active unit
    const progressed = createInitialState(now);
    for (const node of KNOWLEDGE_GRAPH.filter((n) => n.tier === 1)) {
      progressed.mastery[node.id] = {
        nodeId: node.id,
        status: "mastered",
        masteryScore: 100,
        stabilityDays: 14,
        reps: 4,
        lapses: 0,
        lastReviewedAt: now - 3600_000,
        dueAt: now + 10 * 86_400_000,
        avgResponseMs: 5000,
        updatedAt: now,
        everMastered: true,
      };
    }
    writeLocalDeltaMuState(progressed);

    render(<KnowledgeMapClient />);
    const collapseUnit2 = await screen.findByRole("button", {
      name: /Collapse Unit 2 · Fractions & Decimals/i,
    });
    expect(collapseUnit2.getAttribute("aria-expanded")).toBe("true");

    // Expand Unit 1 summary bar to inspect Unit 1 Ready Check accent badge
    fireEvent.click(screen.getByRole("button", { name: /Unit 1 · Mastered/i }));
    const readyChecks = document.querySelectorAll('[data-unit-check-tier="1"][data-unit-check-state="ready"]');
    expect(readyChecks.length).toBeGreaterThanOrEqual(1);
    expect(readyChecks[0]?.className).toContain("bg-[var(--accent)]");
  });

  it("badges top compressed review items as Recommended first · refreshes N skills and renders stacked mobile strength rows", async () => {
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
        avgResponseMs: 7000,
        updatedAt: tenDaysAgo,
        everMastered: true,
      };
    }
    writeLocalDeltaMuState(state);

    render(<ReviewQueueClient />);

    const recBadges = await screen.findAllByTestId("review-recommended-first-badge");
    expect(recBadges.length).toBeGreaterThanOrEqual(1);
    expect(recBadges[0]?.textContent).toMatch(/Recommended first · refreshes [2-9]\d* skills/i);

    // Recommended compressed item sits first in the due queue
    const dueRows = screen.getAllByTestId("review-due-row");
    expect(dueRows[0]?.getAttribute("data-recommended-first")).toBe("true");

    // Mobile strength bar & metadata stack cleanly
    const strengthRows = screen.getAllByTestId("review-row-strength");
    expect(strengthRows[0]?.className).toContain("flex-col");
    expect(strengthRows[0]?.className).toContain("sm:flex-row");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });
});
