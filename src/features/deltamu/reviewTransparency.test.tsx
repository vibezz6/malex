// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CharacterClient } from "./CharacterClient";
import {
  applyFireCredit,
  createInitialState,
  dueAtFromStability,
  recordAttempt,
  retrievability,
} from "./mastery";
import { ReviewQueueClient } from "./ReviewQueueClient";
import {
  buildReviewForecastSummary,
  expectedReviewSpacingDays,
  explainWhyReviewDue,
} from "./reviewTransparency";
import { writeLocalDeltaMuState } from "./storage";
import { buildCompressedReviewPlan, getDueReviewNodes } from "./taskFeed";
import type { NodeMastery } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
const JARGON_PATTERN = /\b(FSRS|FIRe|Frontier|Tier\s+\d)\b/i;

function installMemoryStorage() {
  const make = (): Storage => {
    const map = new Map<string, string>();
    return {
      get length() {
        return map.size;
      },
      clear: () => map.clear(),
      getItem: (k: string) => map.get(k) ?? null,
      key: (i: number) => Array.from(map.keys())[i] ?? null,
      removeItem: (k: string) => {
        map.delete(k);
      },
      setItem: (k: string, v: string) => {
        map.set(k, String(v));
      },
    };
  };
  Object.defineProperty(window, "localStorage", { value: make(), configurable: true });
}

function makeMastered(
  nodeId: string,
  now: number,
  overrides: Partial<NodeMastery> = {},
): NodeMastery {
  return {
    nodeId,
    status: "mastered",
    masteryScore: 100,
    stabilityDays: 12,
    reps: 4,
    lapses: 0,
    lastReviewedAt: now - 2 * DAY_MS,
    dueAt: now + 5 * DAY_MS,
    avgResponseMs: 6_000,
    updatedAt: now - 2 * DAY_MS,
    everMastered: true,
    ...overrides,
  };
}

describe("Wave 2 PR 3 — Smart Review Transparency & Spaced-Repetition Edge Cases", () => {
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

  describe("Spaced-repetition scheduling edge cases", () => {
    it("decays retrievability monotonically as items become increasingly overdue", () => {
      const now = 1_700_000_000_000;
      const base = makeMastered("place-value", now, {
        stabilityDays: 10,
        lastReviewedAt: now,
        dueAt: dueAtFromStability(now, 10),
      });

      const r1 = retrievability(base, now + 1 * DAY_MS);
      const r5 = retrievability(base, now + 5 * DAY_MS);
      const r15 = retrievability(base, now + 15 * DAY_MS);
      const r45 = retrievability(base, now + 45 * DAY_MS);

      expect(r1).toBeGreaterThan(r5);
      expect(r5).toBeGreaterThan(r15);
      expect(r15).toBeGreaterThan(r45);
      expect(r45).toBeGreaterThan(0);

      const state = createInitialState(now);
      state.mastery["place-value"] = base;
      const dueAt15 = getDueReviewNodes(state, now + 15 * DAY_MS);
      expect(dueAt15).toHaveLength(1);
      expect(dueAt15[0]!.overdueDays).toBeGreaterThan(10);

      const explanation = explainWhyReviewDue({
        record: base,
        needsRepair: false,
        missedOnRecentQuiz: false,
        retrievabilityValue: dueAt15[0]!.retrievability,
        overdueDays: dueAt15[0]!.overdueDays,
        now: now + 15 * DAY_MS,
      });
      expect(explanation.category).toBe("overdue");
      expect(explanation.headline).toMatch(/15 days ago/i);
      expect(explanation.headline).toMatch(/past due/i);
      expect(explanation.headline).not.toMatch(JARGON_PATTERN);
    });

    it("applies implicit refresh credit to clear normal due ancestors while never skipping explicit repair lapses", () => {
      const now = 1_700_000_000_000;
      const state = createInitialState(now);

      // place-value (normal overdue ancestor) and multi-digit-ops (explicit repair ancestor)
      // under order-of-ops (due downstream skill).
      state.mastery["place-value"] = makeMastered("place-value", now, {
        stabilityDays: 6,
        lastReviewedAt: now - 3 * DAY_MS,
        dueAt: now - 1 * DAY_MS,
      });
      state.mastery["multi-digit-ops"] = makeMastered("multi-digit-ops", now, {
        stabilityDays: 6,
        lastReviewedAt: now - 3 * DAY_MS,
        dueAt: now - 1 * DAY_MS,
        needsRepair: true,
      });
      state.mastery["order-of-ops"] = makeMastered("order-of-ops", now, {
        stabilityDays: 6,
        lastReviewedAt: now - 3 * DAY_MS,
        dueAt: now - 1 * DAY_MS,
      });

      // Compressed plan pins explicit repair item (multi-digit-ops) AND picks order-of-ops to cover place-value
      const plan = buildCompressedReviewPlan(state, now);
      expect(plan).not.toBeNull();
      expect(plan!.nodeIds[0]).toBe("multi-digit-ops");
      expect(plan!.nodeIds).toContain("order-of-ops");
      expect(plan!.nodeIds).not.toContain("place-value");
      expect(plan!.compressedCount).toBeGreaterThanOrEqual(1);

      // Applying implicit refresh from order-of-ops clears normal due place-value,
      // but leaves multi-digit-ops marked needsRepair and still directly due.
      const credited = applyFireCredit(state.mastery, "order-of-ops", now, 1);
      expect(credited.creditedNodeIds).toContain("place-value");
      expect(credited.creditedNodeIds).toContain("multi-digit-ops");

      const placeDetail = credited.fireDetails.find((d) => d.nodeId === "place-value");
      const repairDetail = credited.fireDetails.find((d) => d.nodeId === "multi-digit-ops");
      expect(placeDetail?.clearedFromDue).toBe(true);
      expect(repairDetail?.clearedFromDue).toBe(false);
      expect(credited.mastery["multi-digit-ops"]?.needsRepair).toBe(true);

      // Confirm via recordAttempt on order-of-ops: place-value leaves due queue, multi-digit-ops stays due
      const afterCleanReview = recordAttempt(state, "order-of-ops", {
        correct: true,
        responseMs: 8_000,
        kind: "review",
        now,
      });
      const remainingDueIds = getDueReviewNodes(afterCleanReview.state, now).map(
        (item) => item.node.id,
      );
      expect(remainingDueIds).toContain("multi-digit-ops");
      expect(remainingDueIds).not.toContain("place-value");
    });

    it("prioritizes repair queue strictly: newest quiz miss -> older quiz miss -> practice repair -> lowest retrievability", () => {
      const now = 1_700_000_000_000;
      const state = createInitialState(now);

      state.mastery["place-value"] = makeMastered("place-value", now, {
        stabilityDays: 5,
        lastReviewedAt: now - 15 * DAY_MS,
        dueAt: now - 12 * DAY_MS,
      }); // very decayed normal due
      state.mastery["multi-digit-ops"] = makeMastered("multi-digit-ops", now, {
        stabilityDays: 10,
        lastReviewedAt: now - 1 * DAY_MS,
        dueAt: now,
        needsRepair: true,
      }); // practice repair (no quiz miss event)
      state.mastery["order-of-ops"] = makeMastered("order-of-ops", now, {
        stabilityDays: 10,
        lastReviewedAt: now - 1 * DAY_MS,
        dueAt: now,
        needsRepair: true,
      }); // older quiz miss
      state.mastery["factors-multiples"] = makeMastered("factors-multiples", now, {
        stabilityDays: 10,
        lastReviewedAt: now - 1 * DAY_MS,
        dueAt: now,
        needsRepair: true,
      }); // newest quiz miss

      state.events = [
        {
          id: "q-new",
          nodeId: "factors-multiples",
          kind: "quiz",
          correct: false,
          responseMs: 12_000,
          fluency: "steady",
          xpEarned: 0,
          createdAt: now - 1_000,
        },
        {
          id: "q-old",
          nodeId: "order-of-ops",
          kind: "quiz",
          correct: false,
          responseMs: 12_000,
          fluency: "steady",
          xpEarned: 0,
          createdAt: now - 60_000,
        },
      ];

      const ordered = getDueReviewNodes(state, now).map((item) => item.node.id);
      expect(ordered).toEqual([
        "factors-multiples",
        "order-of-ops",
        "multi-digit-ops",
        "place-value",
      ]);
    });
  });

  describe("Plain-English forecast & explanation engine", () => {
    it("computes accurate spacing buckets and emits zero algorithm jargon across all scenarios", () => {
      const now = 1_700_000_000_000;
      expect(expectedReviewSpacingDays(35)).toBe(10);

      // 1. Fresh state
      const emptyForecast = buildReviewForecastSummary(createInitialState(now), now);
      expect(emptyForecast.masteredCount).toBe(0);
      expect(emptyForecast.headline).not.toMatch(JARGON_PATTERN);

      // 2. Mixed state: 1 due now, 1 due in 3 days, 1 steady > 14 days
      const state = createInitialState(now);
      state.mastery["place-value"] = makeMastered("place-value", now, {
        stabilityDays: 5,
        lastReviewedAt: now - 4 * DAY_MS,
        dueAt: now - 1 * DAY_MS,
      });
      state.mastery["multi-digit-ops"] = makeMastered("multi-digit-ops", now, {
        stabilityDays: 14,
        lastReviewedAt: now - 1 * DAY_MS,
        dueAt: now + 3 * DAY_MS,
      });
      state.mastery["order-of-ops"] = makeMastered("order-of-ops", now, {
        stabilityDays: 80,
        lastReviewedAt: now - 1 * DAY_MS,
        dueAt: now + 22 * DAY_MS,
      });

      const forecast = buildReviewForecastSummary(state, now);
      expect(forecast.dueNowCount).toBe(1);
      expect(forecast.dueNext7DaysCount).toBe(1);
      expect(forecast.steadyBeyond14DaysCount).toBe(1);
      expect(forecast.nextUpcoming?.daysUntil).toBe(3);
      expect(forecast.headline).toBe("1 due now · 1 more coming up this week");
      expect(forecast.headline).not.toMatch(JARGON_PATTERN);
      expect(forecast.subline ?? "").not.toMatch(JARGON_PATTERN);

      // 3. Quiz repair, practice repair, fading, and upcoming forecast reasons
      for (const exp of [
        explainWhyReviewDue({
          record: state.mastery["place-value"],
          needsRepair: true,
          missedOnRecentQuiz: true,
          retrievabilityValue: 0.7,
          overdueDays: 0,
          coveredAncestorIds: ["place-value", "multi-digit-ops", "order-of-ops"],
          now,
        }),
        explainWhyReviewDue({
          record: state.mastery["place-value"],
          needsRepair: true,
          missedOnRecentQuiz: false,
          retrievabilityValue: 0.7,
          overdueDays: 0,
          now,
        }),
        explainWhyReviewDue({
          record: state.mastery["multi-digit-ops"],
          needsRepair: false,
          missedOnRecentQuiz: false,
          retrievabilityValue: 0.65,
          overdueDays: 0,
          forecastDays: 3,
          now,
        }),
      ]) {
        expect(exp.headline).not.toMatch(JARGON_PATTERN);
        expect(exp.implicitRefreshNote ?? "").not.toMatch(JARGON_PATTERN);
      }
    });
  });

  describe("ReviewQueueClient & CharacterClient UI transparency", () => {
    it("renders plain-English Why-this-is-due, implicit refresh skills, and forecast strip on /review", async () => {
      const now = Date.now();
      const state = createInitialState(now);
      state.mastery["place-value"] = makeMastered("place-value", now, {
        stabilityDays: 4,
        lastReviewedAt: now - 5 * DAY_MS,
        dueAt: now - 2 * DAY_MS,
      });
      state.mastery["multi-digit-ops"] = makeMastered("multi-digit-ops", now, {
        stabilityDays: 4,
        lastReviewedAt: now - 5 * DAY_MS,
        dueAt: now - 2 * DAY_MS,
      });
      state.mastery["order-of-ops"] = makeMastered("order-of-ops", now, {
        stabilityDays: 4,
        lastReviewedAt: now - 5 * DAY_MS,
        dueAt: now - 2 * DAY_MS,
      });
      state.mastery["factors-multiples"] = makeMastered("factors-multiples", now, {
        stabilityDays: 14,
        lastReviewedAt: now - 1 * DAY_MS,
        dueAt: now + 3 * DAY_MS,
      });
      writeLocalDeltaMuState(state);

      render(<ReviewQueueClient />);

      const strip = await screen.findByTestId("review-forecast-strip");
      expect(strip.textContent).toContain("3 due now");
      expect(strip.textContent).toContain("1 next 7d");

      const reasons = screen.getAllByTestId("review-due-reason");
      expect(reasons.length).toBeGreaterThanOrEqual(3);
      expect(reasons[0]!.textContent).toMatch(/5 days ago|past due/i);

      const refreshNotes = screen.getAllByTestId("review-implicit-refresh-note");
      expect(refreshNotes.length).toBeGreaterThanOrEqual(1);
      expect(refreshNotes.some((el) => /Also refreshes .* automatically/i.test(el.textContent ?? ""))).toBe(true);

      expect(document.body.textContent ?? "").not.toMatch(JARGON_PATTERN);
      expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
    });

    it("renders plain-English Review Schedule forecast on /character once topics are mastered and hides it on Day 0", async () => {
      // Day 0: hidden
      writeLocalDeltaMuState(createInitialState(Date.now()));
      const { unmount } = render(<CharacterClient />);
      await screen.findByTestId("character-folio-ledger");
      expect(screen.queryByTestId("character-review-forecast")).toBeNull();
      unmount();

      // Mastered topics: visible with plain-English schedule and Smart Review link
      const now = Date.now();
      const state = createInitialState(now);
      state.mastery["place-value"] = makeMastered("place-value", now, {
        stabilityDays: 14,
        lastReviewedAt: now - 1 * DAY_MS,
        dueAt: now + 3 * DAY_MS,
      });
      state.mastery["multi-digit-ops"] = makeMastered("multi-digit-ops", now, {
        stabilityDays: 75,
        lastReviewedAt: now - 1 * DAY_MS,
        dueAt: now + 20 * DAY_MS,
      });
      writeLocalDeltaMuState(state);

      render(<CharacterClient />);
      const forecastEl = await screen.findByTestId("character-review-forecast");
      expect(forecastEl.textContent).toContain("Review Schedule");
      expect(forecastEl.textContent).toContain("All caught up");
      expect(forecastEl.textContent).toContain("next review in 3 days");
      expect(forecastEl.querySelector('a[href="/review"]')).toBeTruthy();
      expect(document.body.textContent ?? "").not.toMatch(JARGON_PATTERN);
      expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
    });
  });
});
