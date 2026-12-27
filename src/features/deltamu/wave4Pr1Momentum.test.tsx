// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const prefetchSpy = vi.fn();
vi.mock("./adaptivePrefetch", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./adaptivePrefetch")>();
  return {
    ...actual,
    prefetchStudyTopic: (...args: Parameters<typeof actual.prefetchStudyTopic>) => {
      prefetchSpy(...args);
      return Promise.resolve();
    },
    scheduleIdlePrefetch: vi.fn(() => () => {}),
  };
});

import { FogOfWarReveal } from "./FogOfWarReveal";
import { getNode } from "./graph";
import { createInitialState } from "./mastery";
import { getTierSentinelProgress } from "./sentinels";
import { AtelierCompletionSheet } from "./session/AtelierCompletionSheet";
import {
  resolveSessionNextStep,
  resolveSlipsNextStep,
  SessionCompletionView,
  SlipsCompletionView,
} from "./session/SessionCompletionCascade";

afterEach(() => {
  cleanup();
  prefetchSpy.mockClear();
});

describe("Wave 4 PR 1 — Session Completion Cascade Momentum & Diagnostic Polish", () => {
  it("trims heavy CommandVisuals and operative imports from SessionCompletionCascade.tsx", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "src/features/deltamu/session/SessionCompletionCascade.tsx"),
      "utf8",
    );
    expect(src).not.toContain("CommandVisuals");
    expect(src).not.toContain("computeOperativeProfile");
    expect(src).not.toContain("../operative");
  });

  it("renders AtelierCompletionSheet daily XP progress glide and Met badge when goal is reached", () => {
    const { unmount } = render(
      <AtelierCompletionSheet
        testId="sheet-under-goal"
        badge="Topic Mastered"
        title="Place Value"
        subtitle="Proved speed and accuracy."
        metrics={[
          { label: "XP Earned", value: "+20", accent: true },
          { label: "Accuracy", value: "100%" },
          { label: "Problems", value: "4" },
        ]}
        dailyProgress={{ todayXp: 20, dailyGoalXp: 50, sessionXp: 20, streakDays: 1 }}
        actions={<button type="button">Continue</button>}
      />,
    );

    const progress = screen.getByTestId("completion-daily-progress");
    expect(progress.textContent).toContain("20 / 50 XP");
    expect(progress.textContent).toContain("30 XP to today");
    expect(screen.queryByTestId("completion-daily-goal-met")).toBeNull();
    expect(screen.getByRole("progressbar", { name: "Daily XP progress" }).getAttribute("aria-valuenow")).toBe("40");
    unmount();

    render(
      <AtelierCompletionSheet
        testId="sheet-goal-met"
        badge="Topic Mastered"
        title="Place Value"
        subtitle="Proved speed and accuracy."
        metrics={[
          { label: "XP Earned", value: "+35", accent: true },
          { label: "Accuracy", value: "100%" },
          { label: "Problems", value: "4" },
        ]}
        dailyProgress={{ todayXp: 55, dailyGoalXp: 50, sessionXp: 35, streakDays: 4 }}
        actions={<button type="button">Continue</button>}
      />,
    );

    expect(screen.getByTestId("completion-daily-goal-met").textContent).toContain("Met");
    expect(screen.getByTestId("completion-daily-progress").textContent).toContain("4-day rhythm");
    expect(screen.getByRole("progressbar", { name: "Daily XP progress" }).getAttribute("aria-valuenow")).toBe("100");
  });

  it("renders daily XP glide, refreshed skills, unlocked preview, and hover-preloaded Next Step CTA in SessionCompletionView", () => {
    const now = Date.now();
    const state = createInitialState(now);
    const node = getNode("place-value")!;
    state.mastery["place-value"] = {
      nodeId: "place-value",
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 3,
      reps: 4,
      lapses: 0,
      lastReviewedAt: now,
      dueAt: now + 3 * 86_400_000,
      avgResponseMs: 5000,
      updatedAt: now,
      everMastered: true,
    };

    render(
      <SessionCompletionView
        state={state}
        node={node}
        isQuiz={false}
        isBoss={false}
        isReview={false}
        isInterleaved={false}
        quizTier={undefined}
        activeSentinel={null}
        bossCrestAwardedXp={0}
        sessionTotal={4}
        sessionCorrect={4}
        sessionXp={30}
        fireSummary={["factors-multiples"]}
        fireDetailsSummary={[
          {
            nodeId: "factors-multiples",
            title: "Factors & Multiples",
            weight: 0.6,
            stabilityBefore: 2,
            stabilityAfter: 4,
            deltaDays: 2,
            wasDueBefore: true,
            savedReviewMinutes: 3,
            clearedFromDue: true,
          },
        ]}
        quizOutcomes={[]}
        onRetryBoss={() => {}}
      />,
    );

    expect(screen.getByTestId("completion-daily-progress").textContent).toContain("30 / 50 XP");
    expect(screen.getByTestId("session-refreshed-skills").textContent).toContain("Factors & Multiples");
    expect(screen.getByTestId("completion-unlocked-next").textContent).toContain("Unlocked Next on Course Map");

    const nextCta = screen.getByTestId("completion-next-step");
    expect(nextCta.getAttribute("href")).toMatch(/^\/session\//);
    fireEvent.pointerEnter(nextCta);
    expect(prefetchSpy).toHaveBeenCalled();
  });

  it("renders lightweight plain-English Unit Progress strip on Unit Mastery Check completion", () => {
    const now = Date.now();
    const state = createInitialState(now);
    const sentinel = getTierSentinelProgress(1, state);

    render(
      <SessionCompletionView
        state={state}
        node={undefined}
        isQuiz={true}
        isBoss={true}
        isReview={false}
        isInterleaved={false}
        quizTier={1}
        activeSentinel={sentinel?.sentinel ?? null}
        bossCrestAwardedXp={40}
        sessionTotal={6}
        sessionCorrect={6}
        sessionXp={60}
        fireSummary={[]}
        fireDetailsSummary={[]}
        quizOutcomes={[]}
        onRetryBoss={() => {}}
      />,
    );

    expect(screen.getByRole("img", { name: "Unit mastery progress" })).toBeTruthy();
    expect(document.body.textContent ?? "").not.toMatch(/\bTier \d+\b/);
    expect(document.body.textContent ?? "").not.toMatch(/\bFrontier\b/i);
  });

  it("pulls SlipsCompletionView into the next recommended lesson once all mistakes are cleared", () => {
    const now = Date.now();
    const state = createInitialState(now);
    const step = resolveSlipsNextStep(state);
    expect(step.href).toMatch(/^\/session\//);
    expect(step.label).toContain("Next:");

    render(
      <SlipsCompletionView
        state={state}
        sessionTotal={3}
        sessionCorrect={3}
        sessionXp={25}
        fireSummary={[]}
        fireDetailsSummary={[]}
      />,
    );

    const nextCta = screen.getByTestId("completion-next-step");
    expect(nextCta.getAttribute("href")).toBe(step.href);
    expect(screen.getByTestId("completion-daily-progress").textContent).toContain("25 / 50 XP");
    fireEvent.focus(nextCta);
    expect(prefetchSpy).toHaveBeenCalledWith(step.prefetchNodeId, expect.objectContaining({ includeLab: true }));
  });

  it("resolves review completion cleanly to the next due review or ready lesson", () => {
    const now = Date.now();
    const state = createInitialState(now);
    const node = getNode("place-value")!;
    state.mastery["place-value"] = {
      nodeId: "place-value",
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 3,
      reps: 4,
      lapses: 0,
      lastReviewedAt: now,
      dueAt: now + 3 * 86_400_000,
      avgResponseMs: 5000,
      updatedAt: now,
      everMastered: true,
    };
    const step = resolveSessionNextStep({
      state,
      node,
      isQuiz: false,
      isBoss: false,
      bossDefeated: false,
      isReview: true,
      isInterleaved: false,
      quizTier: undefined,
      quizTopics: [],
      unlocked: [],
      sentinelReadyFork: null,
    });
    expect(step.href).toMatch(/^\/session\//);
    expect(step.label).toContain("Next:");
  });

  it("renders FogOfWarReveal with plain-English unit progress, zero jargon, and touch-safe launch links", () => {
    render(
      <FogOfWarReveal
        result={{
          completedAt: Date.now(),
          masteredNodeIds: ["place-value", "multi-digit-ops", "order-of-ops", "factors-multiples", "integers-negatives"],
          frontierNodeIds: ["fraction-meaning"],
          records: [],
        }}
      />,
    );

    const reveal = screen.getByLabelText("Placement progress map");
    expect(reveal.textContent ?? "").not.toMatch(/\bFrontier\b/i);
    expect(reveal.textContent ?? "").not.toMatch(/\bTier \d+\b/i);

    const progress = screen.getByTestId("fog-unit-progress");
    expect(progress.textContent).toContain("5 of 90 topics credited");
    expect(progress.textContent).toContain("Unit 2 (Fractions & Decimals)");

    const openTopic = screen.getByRole("link", { name: /Open topic/i });
    expect(openTopic.getAttribute("href")).toBe("/session/fraction-meaning");
    expect(openTopic.className).toContain("min-h-11");
    fireEvent.pointerEnter(openTopic);
    expect(prefetchSpy).toHaveBeenCalledWith("fraction-meaning", { includeLab: true });

    const mapLink = screen.getByRole("link", { name: /Course Map/i });
    expect(mapLink.getAttribute("href")).toBe("/map");
    expect(mapLink.className).toContain("min-h-11");
  });
});
