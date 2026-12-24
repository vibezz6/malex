// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/session/clinic",
  useSearchParams: () => new URLSearchParams(),
}));

import { CharacterClient } from "./CharacterClient";
import { generateClinicProblem } from "./clinicGenerators";
import { ClinicPlayer } from "./ClinicPlayer";
import {
  computeClinicSummary,
  getClinicBySlug,
  isClinicUnlocked,
  listClinicCatalog,
} from "./clinicRegistry";
import { createInitialState, recordClinicRepair, retrievability } from "./mastery";
import { ReviewQueueClient } from "./ReviewQueueClient";
import {
  mergeDeltaMuStates,
  parseDeltaMuBackupJson,
  readLocalDeltaMuState,
  recordClinicCompletion,
  recordMistakeSlip,
  sanitizeCompletedClinics,
  writeLocalDeltaMuState,
} from "./storage";
import type { NodeMastery } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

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
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  }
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
    stabilityDays: 6,
    reps: 4,
    lapses: 0,
    lastReviewedAt: now - DAY_MS,
    dueAt: now + 5 * DAY_MS,
    avgResponseMs: 6000,
    updatedAt: now - DAY_MS,
    everMastered: true,
    ...overrides,
  };
}

describe("Malex 2.0 Step 5 — Algebraic Flaw Clinic Engine, Persistence, Isolation & Player", () => {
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

  it("gates unlocks cleanly, prioritizes clinics matching open mistake slips, and persists/merges completedClinics", () => {
    const now = 1_750_000_000_000;
    const beginner = createInitialState(now);
    beginner.mastery["place-value"] = makeMastered("place-value", now);

    // Brand-new learner with only place-value mastered sees 0 unlocked clinics
    const freshSummary = computeClinicSummary(beginner);
    expect(freshSummary.totalClinics).toBe(12);
    expect(freshSummary.unlockedClinics).toBe(0);
    expect(freshSummary.recommendedClinic).toBeNull();

    // Master multi-digit-ops -> order-of-ops unlocks -> Unit I Flaw Clinic unlocks
    let progressed = createInitialState(now);
    progressed.mastery["place-value"] = makeMastered("place-value", now);
    progressed.mastery["multi-digit-ops"] = makeMastered("multi-digit-ops", now);
    expect(isClinicUnlocked(getClinicBySlug("clinic-pemdas-left-to-right")!, progressed)).toBe(true);
    expect(computeClinicSummary(progressed).recommendedClinic?.slug).toBe(
      "clinic-pemdas-left-to-right",
    );

    // Unlock algebra-expressions -> like-terms-distributive clinic unlocked; open slip prioritizes it!
    for (const id of [
      "order-of-ops",
      "integers-negatives",
      "signed-arithmetic",
      "algebra-expressions",
      "like-terms-distributive",
      "exponents-roots",
      "integer-exponents",
    ]) {
      progressed.mastery[id] = makeMastered(id, now);
    }
    progressed = recordMistakeSlip(progressed, {
      patternId: "neg-dist-slip",
      nodeId: "like-terms-distributive",
      diagnosis: "Remember to distribute the negative sign.",
      lastSeenAt: now,
    });
    const slipRec = computeClinicSummary(progressed).recommendedClinic;
    expect(slipRec?.slug).toBe("clinic-negative-distribution");
    expect(slipRec?.matchesActiveSlip).toBe(true);

    // Persistence, sanitization, legacy backup compatibility, and cross-device merge
    let local = recordClinicCompletion(progressed, "clinic-pemdas-left-to-right", 50, now);
    local = recordClinicCompletion(local, "clinic-pemdas-left-to-right", 100, now + 5000);
    expect(local.completedClinics?.["clinic-pemdas-left-to-right"]).toEqual({
      completions: 2,
      lastCompletedAt: now + 5000,
      bestAccuracyPct: 100,
    });
    expect(
      sanitizeCompletedClinics({ "INVALID SLUG!": { completions: 1, lastCompletedAt: now, bestAccuracyPct: 100 } }),
    ).toEqual({});

    const parsed = parseDeltaMuBackupJson(local);
    expect(parsed?.completedClinics?.["clinic-pemdas-left-to-right"]?.completions).toBe(2);

    const legacy = { ...local };
    delete legacy.completedClinics;
    expect(parseDeltaMuBackupJson(legacy)?.completedClinics).toEqual({});

    const remote = recordClinicCompletion(
      createInitialState(now),
      "clinic-negative-distribution",
      100,
      now + 9000,
    );
    const merged = mergeDeltaMuStates(local, remote);
    expect(merged.completedClinics?.["clinic-pemdas-left-to-right"]?.completions).toBe(2);
    expect(merged.completedClinics?.["clinic-negative-distribution"]?.completions).toBe(1);
  });

  it("reinforces mastered nodes with transitive FIRe credit on clean Spot + Repair without bypassing unmastered lessons", () => {
    const now = 1_750_000_000_000;
    const stale = now - 5 * DAY_MS;
    const state = createInitialState(now);
    for (const id of ["place-value", "multi-digit-ops", "order-of-ops"]) {
      state.mastery[id] = makeMastered(id, now, {
        stabilityDays: 3,
        lastReviewedAt: stale,
        dueAt: now - DAY_MS,
      });
    }

    const rBefore = retrievability(state.mastery["multi-digit-ops"], now);
    const cleanOutcome = recordClinicRepair(state, {
      nodeId: "order-of-ops",
      xpReward: 16,
      totalResponseMs: 22_000,
      spottedClean: true,
      repairedClean: true,
      now,
    });
    expect(cleanOutcome.xpEarned).toBe(16);
    expect(cleanOutcome.event.kind).toBe("review");
    expect(cleanOutcome.fireCreditedNodeIds).toContain("multi-digit-ops");
    expect(retrievability(cleanOutcome.state.mastery["multi-digit-ops"], now)).toBeGreaterThan(
      rBefore,
    );

    // Unmastered node gets XP without prematurely marking it mastered
    const fresh = createInitialState(now);
    fresh.mastery["place-value"] = makeMastered("place-value", now);
    fresh.mastery["multi-digit-ops"] = makeMastered("multi-digit-ops", now);
    const unmasteredOutcome = recordClinicRepair(fresh, {
      nodeId: "order-of-ops",
      xpReward: 16,
      totalResponseMs: 20_000,
      spottedClean: true,
      repairedClean: true,
      now,
    });
    expect(unmasteredOutcome.xpEarned).toBe(16);
    expect(unmasteredOutcome.state.mastery["order-of-ops"]).toBeUndefined();
  });

  it("strictly isolates clinicGenerators and ClinicPlayer from /today, /map, /review, /character, and clinicRegistry", () => {
    const root = process.cwd();
    const isolatedFiles = [
      "src/features/deltamu/TodayFeedClient.tsx",
      "src/features/deltamu/KnowledgeMapClient.tsx",
      "src/features/deltamu/SkillTreeCanvas.tsx",
      "src/features/deltamu/ReviewQueueClient.tsx",
      "src/features/deltamu/CharacterClient.tsx",
      "src/features/deltamu/taskFeed.ts",
      "src/features/deltamu/clinicRegistry.ts",
      "src/features/deltamu/ClinicDirectoryClient.tsx",
      "src/app/(app)/session/clinic/page.tsx",
      "src/components/AppShell.tsx",
      "src/components/CommandPalette.tsx",
    ];
    const forbiddenRe = /from\s+["'][^"']*(?:clinicGenerators|ClinicPlayer)["']/;
    for (const rel of isolatedFiles) {
      const src = readFileSync(join(root, rel), "utf8");
      expect(forbiddenRe.test(src), `${rel} must never import clinicGenerators or ClinicPlayer`).toBe(
        false,
      );
    }
  });

  it("plays full Spot -> Wrong Line -> Flaw Breakdown -> Miss Recovery -> Clean Spot & Repair -> persists on /character & /review", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    state.mastery["place-value"] = makeMastered("place-value", now);
    state.mastery["multi-digit-ops"] = makeMastered("multi-digit-ops", now);
    state.mastery["order-of-ops"] = makeMastered("order-of-ops", now);
    writeLocalDeltaMuState(state);

    // 1. Directory renders all 12 clinics
    render(<ClinicPlayer />);
    const dir = await screen.findByTestId("clinic-directory");
    expect(dir.textContent).toContain("Spot the Mistake");
    expect(dir.textContent).toContain("0 / 12 Cleared");
    expect(listClinicCatalog()).toHaveLength(12);
    cleanup();

    // 2. Locked gate on higher unit clinic
    render(<ClinicPlayer slug="clinic-chain-rule-inner-factor" initialSeed={11} />);
    const locked = await screen.findByTestId("clinic-locked-gate");
    expect(locked.textContent).toContain("Locked");
    cleanup();

    // 3. Play unlocked Unit I clinic end-to-end
    const seed = 17;
    const expectedFirst = generateClinicProblem("clinic-pemdas-left-to-right", seed)!;
    expect(expectedFirst.flawedLine).toBe(1);

    render(<ClinicPlayer slug="clinic-pemdas-left-to-right" initialSeed={seed} />);
    await screen.findByTestId("clinic-problem-statement");

    // Click valid Line 2 -> coaching note, stays on Stage 1
    fireEvent.click(screen.getByTestId("clinic-line-2"));
    expect(screen.getByTestId("clinic-spot-note").textContent).toContain("Line 2 is mathematically valid");

    expect(screen.getByLabelText("Open Tutor")).toBeTruthy();

    // Click flawed Line 1 -> unlocks Stage 2 + Flaw Breakdown + collapses valid lines for fold compactness
    fireEvent.click(screen.getByTestId("clinic-line-1"));
    const breakdown = await screen.findByTestId("clinic-flaw-breakdown");
    expect(breakdown.textContent).toContain(expectedFirst.flawName);
    expect(breakdown.textContent).not.toContain("Calculus I impact:");
    const otherLines = screen.getByTestId("clinic-other-lines-disclosure") as HTMLDetailsElement;
    expect(otherLines.open).toBe(false);

    // Submit wrong repair -> Mentor diagnosis + single primary CTA Try a Fresh Variation
    fireEvent.change(screen.getByLabelText("Repair answer input"), { target: { value: "999" } });
    fireEvent.click(screen.getByTestId("clinic-check-btn"));
    const missFeedback = await screen.findByTestId("clinic-feedback");
    expect(missFeedback.getAttribute("data-correct")).toBe("false");
    expect(missFeedback.textContent).toContain("What likely happened.");
    expect(document.querySelectorAll('[data-primary-cta="true"]')).toHaveLength(1);

    // Click Try a Fresh Variation -> clean reset back to Stage 1
    fireEvent.click(screen.getByTestId("clinic-fresh-variation-btn"));
    const freshStmtEl = await screen.findByTestId("clinic-problem-statement");
    const freshStmt = freshStmtEl.querySelector(".katex-html")?.textContent ?? freshStmtEl.textContent ?? "";
    expect(freshStmt.length).toBeGreaterThan(0);

    // Parse fresh expression "a + b · c - d" and solve cleanly
    const nums = freshStmt.match(/(\d+)\s*\+\s*(\d+)\s*[·*⋅×]\s*(\d+)\s*[-−]\s*(\d+)/);
    expect(nums, `Expected arithmetic expression in "${freshStmt}"`).not.toBeNull();
    const repaired = Number(nums![1]) + Number(nums![2]) * Number(nums![3]) - Number(nums![4]);

    fireEvent.click(screen.getByTestId("clinic-line-1"));
    await screen.findByTestId("clinic-repair-stage");
    fireEvent.change(screen.getByLabelText("Repair answer input"), {
      target: { value: String(repaired) },
    });
    fireEvent.click(screen.getByTestId("clinic-check-btn"));
    const okFeedback = await screen.findByTestId("clinic-feedback");
    expect(okFeedback.getAttribute("data-correct")).toBe("true");

    fireEvent.click(screen.getByTestId("clinic-finish-btn"));
    const complete = await screen.findByTestId("clinic-complete");
    expect(complete.textContent).toContain("Mistake Fixed");
    expect(complete.textContent).toContain("100%");
    expect(complete.textContent).toContain("1 / 12");

    const persisted = readLocalDeltaMuState();
    expect(persisted.completedClinics?.["clinic-pemdas-left-to-right"]).toMatchObject({
      completions: 1,
      bestAccuracyPct: 100,
    });
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
    cleanup();

    // 4. Verify /character and /review reflect 1 / 12 Cleared cleanly
    render(<CharacterClient />);
    const charClinic = await screen.findByTestId("character-flaw-clinics");
    expect(charClinic.textContent).toContain("1 / 12 Cleared");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
    cleanup();

    render(<ReviewQueueClient />);
    const reviewDepth = await screen.findByTestId("review-depth-suggestions");
    expect(reviewDepth.textContent).toContain("1/12 Spot the Mistake");
    const reviewClinic = screen.getByTestId("review-clinic-suggestion");
    expect(reviewClinic.getAttribute("href")).toBe("/session/clinic/clinic-pemdas-left-to-right");
    expect(reviewClinic.textContent).toContain("Practice Again →");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("shows a calm Day-0 starter CTA on ClinicDirectoryClient when 0 exercises are unlocked", async () => {
    const { ClinicDirectoryClient } = await import("./ClinicDirectoryClient");
    writeLocalDeltaMuState(createInitialState(Date.now()));
    render(<ClinicDirectoryClient />);
    const cta = await screen.findByTestId("clinic-directory-day0-cta");
    expect(cta.textContent).toContain("Start Place Value");
    expect(cta.getAttribute("href")).toBe("/session/place-value");
  });
});
