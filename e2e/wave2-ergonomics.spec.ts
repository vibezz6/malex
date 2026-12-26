import { expect, test, type Page } from "@playwright/test";

const JARGON_RE = /\b(FSRS|FIRe|Frontier|Tier\s+\d+)\b/i;

async function attachErrorCollectors(page: Page) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  await page.addInitScript(() => {
    const w = window as unknown as { __cspViolations?: string[] };
    w.__cspViolations = [];
    document.addEventListener("securitypolicyviolation", (event) => {
      w.__cspViolations?.push(`${event.effectiveDirective}: ${event.blockedURI}`);
    });
  });
  return {
    pageErrors,
    consoleErrors,
    getCspViolations: () =>
      page.evaluate(
        () => (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [],
      ),
  };
}

async function assertCleanMathSurface(page: Page) {
  await expect(page.locator(".katex-error")).toHaveCount(0);
  const strayDollarCount = await page.evaluate(() => {
    const main = document.querySelector("main");
    if (!main) return 0;
    const text = main.innerText ?? "";
    // Ignore currency amounts like $12 or $4.50; flag unrendered TeX delimiters like $x$ or $$
    const matches = text.match(/\$\$|\$[A-Za-z\\]/g);
    return matches ? matches.length : 0;
  });
  expect(strayDollarCount).toBe(0);
}

test.describe("Wave 2 — Session Ergonomics, Tutor 429 UX, Smart Review & Adaptive Prefetch", () => {
  test("SessionPlayer modular drill, wrong-answer recovery, takeaway capture, and Fresh Variation loop", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const collectors = await attachErrorCollectors(page);

    await page.goto("/session/place-value");
    const startBtn = page.getByRole("button", { name: /start practice/i }).first();
    await expect(startBtn).toBeVisible({ timeout: 15_000 });
    await assertCleanMathSurface(page);
    await startBtn.click();

    const answerInput = page.getByRole("textbox", { name: "Answer input" });
    await expect(answerInput).toBeVisible({ timeout: 15_000 });
    await assertCleanMathSurface(page);

    // Submit an intentionally wrong answer to exercise modular grading + feedback presenter
    await answerInput.fill("999999999");
    await page.getByRole("button", { name: /^Check$/i }).click();

    const wrongComparison = page.getByTestId("session-wrong-comparison");
    await expect(wrongComparison).toBeVisible({ timeout: 10_000 });
    await expect(wrongComparison).toContainText("Your answer");
    await expect(wrongComparison).toContainText("Target answer");
    await assertCleanMathSurface(page);

    // Expand all clean steps if multi-step
    const showAllStepsBtn = page.getByTestId("session-show-all-steps-btn");
    if (await showAllStepsBtn.isVisible().catch(() => false)) {
      await showAllStepsBtn.click();
      await expect(page.getByText(/full solution/i)).toBeVisible();
    }

    // Save mistake takeaway to My Notes
    const saveTakeawayBtn = page.getByTestId("session-save-takeaway-btn");
    await expect(saveTakeawayBtn).toBeVisible();
    await saveTakeawayBtn.click();
    await expect(saveTakeawayBtn).toContainText("Saved to Notes");
    await expect(saveTakeawayBtn).toBeDisabled();

    // Launch Fresh Variation from recovery controller
    const freshBtn = page.getByTestId("session-fresh-variation-btn");
    await expect(freshBtn).toBeVisible();
    await freshBtn.click();
    await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByTestId("session-wrong-comparison")).toHaveCount(0);
    await assertCleanMathSurface(page);

    expect(await collectors.getCspViolations()).toEqual([]);
    expect(collectors.consoleErrors).toEqual([]);
    expect(collectors.pageErrors).toEqual([]);
  });

  test("429 Retry-After graceful cooldown and recovery on /mentor and in SessionPlayer Tutor drawer", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const collectors = await attachErrorCollectors(page);

    // 1. /mentor — first POST returns 429 with Retry-After: 2, second returns clean 200
    let mentorCalls = 0;
    await page.route("**/api/mentor", async (route) => {
      if (route.request().method() !== "POST") {
        await route.continue();
        return;
      }
      mentorCalls += 1;
      if (mentorCalls === 1) {
        await route.fulfill({
          status: 429,
          headers: {
            "content-type": "application/json",
            "retry-after": "3",
          },
          body: JSON.stringify({
            ok: false,
            error: "Too many tutor requests right now. Please wait a moment and try again.",
            retryAfterSec: 3,
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ok: true,
          reply: "Each place value column multiplies by 10 as you move left.",
          mentorMode: "explain",
          citedNodes: [],
          suggestedActions: [],
        }),
      });
    });

    await page.goto("/mentor");
    const mentorInput = page.getByRole("textbox", { name: "Ask Math Tutor" });
    await expect(mentorInput).toBeVisible({ timeout: 15_000 });
    await mentorInput.fill("Why does place value move by tens?");
    await page.getByRole("button", { name: /^Send$/i }).click();

    const mentorNotice = page.getByTestId("mentor-rate-limit-notice");
    await expect(mentorNotice).toBeVisible({ timeout: 10_000 });
    await expect(mentorNotice).toContainText(/pause for \d+ seconds?/i);
    await expect(mentorNotice.getByRole("button", { name: /Retry in \d+s/i })).toBeDisabled();

    // Wait for cooldown to finish naturally and verify graceful retry recovery
    const mentorReady = page.getByTestId("mentor-rate-limit-ready");
    await expect(mentorReady).toBeVisible({ timeout: 8_000 });
    await mentorReady.getByRole("button", { name: /^Retry$/i }).click();
    await expect(page.getByText(/multiplies by 10/i)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId("mentor-rate-limit-notice")).toHaveCount(0);

    // 2. SessionPlayer CopilotPad — first POST to /api/mentor/stream returns 429, then recovers cleanly
    let streamCalls = 0;
    await page.route("**/api/mentor/stream", async (route) => {
      if (route.request().method() !== "POST") {
        await route.continue();
        return;
      }
      streamCalls += 1;
      if (streamCalls === 1) {
        await route.fulfill({
          status: 429,
          headers: {
            "content-type": "application/json",
            "retry-after": "3",
          },
          body: JSON.stringify({
            ok: false,
            error: "Too many tutor requests right now. Please wait a moment and try again.",
            retryAfterSec: 3,
          }),
        });
        return;
      }
      await route.continue();
    });

    await page.goto("/session/place-value");
    await page.getByRole("button", { name: /start practice/i }).first().click();
    const openTutorBtn = page.getByRole("button", { name: "Open Tutor" });
    await expect(openTutorBtn).toBeVisible({ timeout: 15_000 });
    await openTutorBtn.click();

    const copilotPanel = page.getByLabel("Math Tutor");
    await expect(copilotPanel).toBeVisible({ timeout: 10_000 });
    const nudgeBtn = copilotPanel.getByRole("button", { name: /1 · Nudge/i });
    await nudgeBtn.click();

    const copilotNotice = page.getByTestId("copilot-rate-limit-notice");
    await expect(copilotNotice).toBeVisible({ timeout: 10_000 });
    await expect(copilotNotice).toContainText(/pause for \d+ seconds?/i);
    await expect(nudgeBtn).toBeDisabled();

    // Cooldown ends -> button re-enables and streams a clean nudge
    await expect(nudgeBtn).toBeEnabled({ timeout: 8_000 });
    await expect(copilotNotice).toHaveCount(0);
    await nudgeBtn.click();
    await expect(copilotPanel.getByRole("button", { name: /Save to Notes/i })).toBeVisible({
      timeout: 15_000,
    });
    await assertCleanMathSurface(page);

    // Filter only browser-logged HTTP 429 network resource messages from our intentional mock
    const unexpectedConsoleErrors = collectors.consoleErrors.filter(
      (msg) => !msg.includes("429") && !msg.includes("Too Many Requests"),
    );
    expect(await collectors.getCspViolations()).toEqual([]);
    expect(unexpectedConsoleErrors).toEqual([]);
    expect(collectors.pageErrors).toEqual([]);
  });

  test("Smart Review & Character surface plain-English forecast clarity with zero jargon and WCAG 2.2 AA mobile ergonomics", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const collectors = await attachErrorCollectors(page);

    // Seed realistic mastered + overdue + due-with-implicit-refresh + repair + upcoming + steady schedule
    await page.addInitScript(() => {
      if (window.localStorage.getItem("__wave2_review_seeded")) return;
      window.localStorage.setItem("__wave2_review_seeded", "1");
      const now = Date.now();
      const day = 86_400_000;
      const makeMastered = (
        nodeId: string,
        stabilityDays: number,
        lastReviewedOffsetDays: number,
        dueOffsetDays: number,
        lapses = 0,
      ) => ({
        nodeId,
        status: "mastered",
        masteryScore: 92,
        stabilityDays,
        reps: 4,
        lapses,
        lastReviewedAt: now - lastReviewedOffsetDays * day,
        dueAt: now + dueOffsetDays * day,
        avgResponseMs: 5_000,
        updatedAt: now - day,
        everMastered: true,
      });

      window.localStorage.setItem(
        "deltamu_state_v1",
        JSON.stringify({
          version: 1,
          dailyGoalXp: 50,
          diagnosticCompletedAt: now - 14 * day,
          mastery: {
            "place-value": makeMastered("place-value", 4, 8, -3),
            "multi-digit-ops": makeMastered("multi-digit-ops", 5, 6, -0.5),
            "order-of-ops": makeMastered("order-of-ops", 24, 3, 4),
            "factors-multiples": makeMastered("factors-multiples", 70, 2, 21),
            "integers-negatives": makeMastered("integers-negatives", 3, 4, -0.2, 1),
          },
          events: [
            {
              id: "ev-wave2-1",
              nodeId: "multi-digit-ops",
              kind: "review",
              correct: true,
              xp: 15,
              responseMs: 4200,
              fluency: "fast",
              timestamp: now - 2 * day,
            },
          ],
          mistakeHistory: [
            {
              patternId: "sign-drop",
              nodeId: "integers-negatives",
              diagnosis: "Dropped the negative sign when combining signed integers.",
              count: 2,
              repaired: 0,
              lastSeenAt: now - day,
            },
          ],
          lifetimeXp: 180,
          earnedBadges: {},
          updatedAt: now,
        }),
      );
    });

    // Desktop check on /review
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/review");
    const forecastStrip = page.getByTestId("review-forecast-strip");
    await expect(forecastStrip).toBeVisible({ timeout: 15_000 });
    await expect(forecastStrip).toContainText(/due now/i);
    await expect(forecastStrip).toContainText(/next 7d/i);
    await expect(forecastStrip).toContainText(/1 steady 14d\+/i);

    const dueReasons = page.getByTestId("review-due-reason");
    expect(await dueReasons.count()).toBeGreaterThanOrEqual(2);
    await expect(dueReasons.first()).not.toBeEmpty();

    const implicitNotes = page.getByTestId("review-implicit-refresh-note");
    await expect(implicitNotes.first()).toBeVisible();
    await expect(implicitNotes.first()).toContainText(/refreshes/i);

    const reviewText = (await page.getByRole("main").innerText()) ?? "";
    expect(reviewText).not.toMatch(JARGON_RE);
    await assertCleanMathSurface(page);

    // Desktop check on /character
    await page.goto("/character");
    const charForecast = page.getByTestId("character-review-forecast");
    await expect(charForecast).toBeVisible({ timeout: 15_000 });
    await expect(charForecast).toContainText(/Review Schedule/i);
    await expect(charForecast.getByRole("link", { name: /Smart Review/i })).toHaveAttribute(
      "href",
      "/review",
    );
    const charText = (await page.getByRole("main").innerText()) ?? "";
    expect(charText).not.toMatch(JARGON_RE);
    await assertCleanMathSurface(page);

    // Mobile 375x812 WCAG 2.2 AA check (zero horizontal overflow & >=44px touch targets)
    await page.setViewportSize({ width: 375, height: 812 });
    for (const route of ["/review", "/character"]) {
      await page.goto(route);
      await expect(page.getByRole("main")).toBeVisible({ timeout: 15_000 });
      const overflowPx = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflowPx, `${route} mobile horizontal overflow`).toBeLessThanOrEqual(1);
    }

    const smartReviewMobileLink = page
      .getByTestId("character-review-forecast")
      .getByRole("link", { name: /Smart Review/i });
    const box = await smartReviewMobileLink.boundingBox();
    expect(box, "Smart Review mobile link box").not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(44);

    expect(await collectors.getCspViolations()).toEqual([]);
    expect(collectors.consoleErrors).toEqual([]);
    expect(collectors.pageErrors).toEqual([]);
  });

  test("Adaptive warm-prefetch on /today transitions smoothly into /session and Start Practice", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const collectors = await attachErrorCollectors(page);

    await page.goto("/today");
    const heroPrefetchLink = page.locator("a[data-prefetch-node]").first();
    await expect(heroPrefetchLink).toBeVisible({ timeout: 15_000 });
    const nodeId = await heroPrefetchLink.getAttribute("data-prefetch-node");
    expect(nodeId).toBe("place-value");

    // Hover + allow idle dwell (>800ms) so generator, enrichment & lab chunks warm
    await heroPrefetchLink.hover();
    await page.waitForTimeout(950);

    // Enter study session directly from Today CTA
    await heroPrefetchLink.click();
    await expect(page).toHaveURL(/\/session\/place-value/, { timeout: 15_000 });
    const startPracticeBtn = page.getByRole("button", { name: /start practice/i }).first();
    await expect(startPracticeBtn).toBeVisible({ timeout: 15_000 });

    // Hover Start Practice to guarantee warm bundle before measuring click -> prompt transition
    await startPracticeBtn.hover();
    await page.waitForTimeout(450);

    const startMs = Date.now();
    await startPracticeBtn.click();
    await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible({
      timeout: 5_000,
    });
    const transitionMs = Date.now() - startMs;
    // Transition should never stall on cold chunk fetch once warmed
    expect(transitionMs).toBeLessThan(2_500);
    await assertCleanMathSurface(page);

    expect(await collectors.getCspViolations()).toEqual([]);
    expect(collectors.consoleErrors).toEqual([]);
    expect(collectors.pageErrors).toEqual([]);
  });
});
