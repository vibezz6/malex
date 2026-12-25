// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { generateProblem } from "./generators";
import { getNode } from "./graph";
import { createInitialState } from "./mastery";
import { LockedSectorGate } from "./LockedSectorGate";
import { PrereqRescueCard } from "./PrereqRescueCard";
import {
  applyPrereqRescueCompletion,
  computeUnlockPath,
  PREREQ_RESCUE_XP,
  selectPrereqRescueTarget,
  shouldTriggerPrereqRescue,
} from "./prereqRescue";
import type { NodeMastery } from "./types";

afterEach(() => {
  cleanup();
});

const DAY = 86_400_000;

function makeMastered(nodeId: string, now: number, overrides: Partial<NodeMastery> = {}): NodeMastery {
  return {
    nodeId,
    status: "mastered",
    masteryScore: 100,
    stabilityDays: 12,
    reps: 4,
    lapses: 0,
    lastReviewedAt: now - DAY,
    dueAt: now + 5 * DAY,
    avgResponseMs: 7000,
    updatedAt: now - DAY,
    everMastered: true,
    ...overrides,
  };
}

describe("prereqRescue pure engine", () => {
  it("selects the weakest / repair-flagged direct prerequisite and returns null for roots", () => {
    const now = 50_000_000_000;
    const state = createInitialState(now);
    expect(selectPrereqRescueTarget("place-value", state, now)).toBeNull();

    // limits-continuity parents: rational-radical-expressions & function-composition-inverses
    state.mastery["rational-radical-expressions"] = makeMastered(
      "rational-radical-expressions",
      now,
      { stabilityDays: 20, lastReviewedAt: now },
    );
    state.mastery["function-composition-inverses"] = makeMastered(
      "function-composition-inverses",
      now,
      { stabilityDays: 2, lastReviewedAt: now - 4 * DAY, needsRepair: true },
    );

    const target = selectPrereqRescueTarget("limits-continuity", state, now);
    expect(target).toBeTruthy();
    expect(target!.targetNode.id).toBe("function-composition-inverses");
    expect(target!.parentNode.id).toBe("limits-continuity");
    expect(target!.reason).toMatch(/repair/i);
  });

  it("triggers strictly on >= 2 consecutive unassisted lesson misses", () => {
    const now = 60_000_000_000;
    const state = createInitialState(now);
    state.mastery["place-value"] = makeMastered("place-value", now);

    // 1 miss does not trigger
    expect(
      shouldTriggerPrereqRescue({
        mode: "lesson",
        correct: false,
        assisted: false,
        consecutiveUnassistedMisses: 1,
        nodeId: "multi-digit-ops",
        state,
        now,
      }),
    ).toBeNull();

    // Assisted 2nd miss does not trigger
    expect(
      shouldTriggerPrereqRescue({
        mode: "lesson",
        correct: false,
        assisted: true,
        consecutiveUnassistedMisses: 2,
        nodeId: "multi-digit-ops",
        state,
        now,
      }),
    ).toBeNull();

    // Review / quiz mode does not trigger inline lesson side-quest
    expect(
      shouldTriggerPrereqRescue({
        mode: "review",
        correct: false,
        assisted: false,
        consecutiveUnassistedMisses: 2,
        nodeId: "multi-digit-ops",
        state,
        now,
      }),
    ).toBeNull();

    // >= 2 unassisted lesson misses triggers targeting direct prerequisite
    const triggered = shouldTriggerPrereqRescue({
      mode: "lesson",
      correct: false,
      assisted: false,
      consecutiveUnassistedMisses: 2,
      nodeId: "multi-digit-ops",
      state,
      now,
    });
    expect(triggered?.targetNode.id).toBe("place-value");
  });

  it("awards +8 XP Rescue, refreshes prerequisite stability, and clears needsRepair", () => {
    const now = 70_000_000_000;
    const state = createInitialState(now);
    state.lifetimeXp = 40;
    state.mastery["place-value"] = makeMastered("place-value", now, {
      stabilityDays: 4,
      lastReviewedAt: now - 5 * DAY,
      dueAt: now - DAY,
      needsRepair: true,
    });

    const res = applyPrereqRescueCompletion(state, {
      prereqNodeId: "place-value",
      totalResponseMs: 22_000,
      now,
    });

    expect(res.xpAwarded).toBe(PREREQ_RESCUE_XP);
    expect(res.xpAwarded).toBe(8);
    expect(res.state.lifetimeXp).toBe(48);
    expect(res.event.kind).toBe("review");
    expect(res.event.xpEarned).toBe(8);
    expect(res.event.nodeId).toBe("place-value");

    const updated = res.state.mastery["place-value"]!;
    expect(updated.status).toBe("mastered");
    expect(updated.stabilityDays).toBe(5);
    expect(updated.needsRepair).toBeUndefined();
    expect(updated.lastReviewedAt).toBe(now);
    expect(updated.dueAt).toBeGreaterThan(now);
    expect(updated.reps).toBe(6);
  });

  it("computes shortest 1-click unlock path for direct and deep locked nodes", () => {
    const fresh = createInitialState(1000);
    // Root node is unlocked
    expect(computeUnlockPath("place-value", fresh.mastery).isLocked).toBe(false);

    // Direct child of root on fresh state -> 1-step chain starting at place-value
    const directPath = computeUnlockPath("multi-digit-ops", fresh.mastery);
    expect(directPath.isLocked).toBe(true);
    expect(directPath.directMissing.map((n) => n.id)).toEqual(["place-value"]);
    expect(directPath.nextActionableNode?.id).toBe("place-value");
    expect(directPath.shortestChain.map((n) => n.id)).toEqual(["place-value"]);

    // Deep Tier 9 node on fresh state -> traces shortest chain back to unlocked root place-value
    const deepPath = computeUnlockPath("taylor-maclaurin-series", fresh.mastery);
    expect(deepPath.isLocked).toBe(true);
    expect(deepPath.directMissing.length).toBeGreaterThan(0);
    expect(deepPath.nextActionableNode?.id).toBe("place-value");
    expect(deepPath.shortestChain[0]?.id).toBe("place-value");
    expect(deepPath.totalRemainingPrereqs).toBeGreaterThan(10);

    // Once direct prereq is mastered, node is unlocked
    fresh.mastery["place-value"] = makeMastered("place-value", 2000);
    expect(computeUnlockPath("multi-digit-ops", fresh.mastery).isLocked).toBe(false);
  });
});

describe("PrereqRescueCard UI", () => {
  it("completes 2 reps, calls onComplete, and offers seamless Return to Fresh Twin", async () => {
    const state = createInitialState(5000);
    state.mastery["place-value"] = makeMastered("place-value", 5000);
    const target = selectPrereqRescueTarget("multi-digit-ops", state, 5000)!;
    const onComplete = vi.fn();
    const onReturnToTwin = vi.fn();
    const onSkip = vi.fn();
    const seedSalt = 42;

    const p1 = generateProblem("place-value", (seedSalt * 3571 + 0 * 7919 + 17) >>> 0, 1);
    const p2 = generateProblem("place-value", (seedSalt * 3571 + 1 * 7919 + 17) >>> 0, 2);

    render(
      <PrereqRescueCard
        target={target}
        seedSalt={seedSalt}
        onComplete={onComplete}
        onReturnToTwin={onReturnToTwin}
        onSkip={onSkip}
      />,
    );

    expect(await screen.findByRole("region", { name: /quick foundation review/i })).toBeTruthy();
    expect(screen.getByText(/Question 1 of 2/i)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/Fresh Twin|Tier 1|60s Prereq Rescue/i);

    // Solve Question 1
    const input = screen.getByLabelText(/foundation review answer/i);
    fireEvent.change(input, { target: { value: p1.answer } });
    fireEvent.click(screen.getByRole("button", { name: /^Check$/i }));

    expect(screen.getByText(/Question 2 of 2/i)).toBeTruthy();
    expect(onComplete).not.toHaveBeenCalled();

    // Solve Question 2
    fireEvent.change(screen.getByLabelText(/foundation review answer/i), {
      target: { value: p2.answer },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Check$/i }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ prereqNodeId: "place-value" }),
    );
    expect(screen.getByText(/Foundation Refreshed · \+8 XP/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /return to fresh variation/i }));
    expect(onReturnToTwin).toHaveBeenCalledTimes(1);
  });
});

describe("LockedSectorGate UI", () => {
  it("renders missing prerequisites in plain English with 1-click unlock path and 3-Min Placement link", () => {
    const node = getNode("taylor-maclaurin-series")!;
    render(<LockedSectorGate node={node} mastery={{}} />);

    const gate = screen.getByRole("region", { name: /locked topic gate/i });
    expect(gate).toBeTruthy();
    expect(screen.getByRole("heading", { name: node.title })).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/Locked Sector|Frontier|Tier \d+|Test Out/i);

    const diagLink = screen.getByRole("link", { name: /take 3-min placement/i });
    expect(diagLink.getAttribute("href")).toBe("/diagnostic");

    const nextStepLink = screen.getByRole("link", { name: /start place value/i });
    expect(nextStepLink.getAttribute("href")).toBe("/session/place-value");
  });
});
