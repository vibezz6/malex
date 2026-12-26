import { expect, test } from "@playwright/test";

test.describe("Malex core UI", () => {
  test("branding, primary nav active state, security headers, and zero console/CSP errors", async ({
    page,
  }) => {
    test.setTimeout(60_000);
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

    const homeRes = await page.goto("/");
    expect(homeRes?.headers()["content-security-policy"]).toContain("default-src 'self'");
    expect(homeRes?.headers()["permissions-policy"]).toContain("camera=()");
    expect(homeRes?.headers()["x-frame-options"]).toBe("DENY");
    await expect(page).toHaveTitle(/Malex/);

    await page.goto("/today");
    const primaryNav = page.locator('nav[aria-label="Primary"]');
    await expect(primaryNav.locator('a[aria-current="page"]')).toContainText("Today");

    await primaryNav.getByRole("link", { name: "Map" }).click();
    await expect(page).toHaveURL(/\/map/, { timeout: 15_000 });
    await expect(primaryNav.locator('a[aria-current="page"]')).toContainText("Map", { timeout: 15_000 });

    await primaryNav.getByRole("link", { name: "Review" }).click();
    await expect(page).toHaveURL(/\/review/, { timeout: 15_000 });
    await expect(primaryNav.locator('a[aria-current="page"]')).toContainText("Review", { timeout: 15_000 });

    const cspViolations = await page.evaluate(
      () => (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [],
    );
    expect(cspViolations).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("study session loads with zero KaTeX errors", async ({ page }) => {
    test.setTimeout(60_000);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/session/place-value");
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/session/eigenvalues-transformations?mode=review&transfer=1");
    const fallbackTag = page.getByTestId("session-transfer-tag");
    await expect(fallbackTag).toBeVisible({ timeout: 15_000 });
    await expect(fallbackTag).toHaveAttribute("data-transfer-source", "fallback");
    await expect(fallbackTag).toContainText("Extra Challenge");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/session/place-value?mode=review&transfer=1");
    const placeValueTransferTag = page.getByTestId("session-transfer-tag");
    await expect(placeValueTransferTag).toBeVisible({ timeout: 15_000 });
    await expect(placeValueTransferTag).toHaveAttribute("data-transfer-source", "transfer");
    await expect(placeValueTransferTag).toContainText("Extra Challenge");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/session/order-of-ops?mode=review&transfer=1");
    const liveTransferTag = page.getByTestId("session-transfer-tag");
    await expect(liveTransferTag).toBeVisible({ timeout: 15_000 });
    await expect(liveTransferTag).toHaveAttribute("data-transfer-source", "transfer");
    await expect(liveTransferTag).toContainText("Extra Challenge");
    await expect(liveTransferTag).toContainText("Order of Ops");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto(
      "/session/derivatives-power-chain?mode=review&bridge=bridge-exponents-to-power-rule",
    );
    const liveBridgeTag = page.getByTestId("session-transfer-tag");
    await expect(liveBridgeTag).toBeVisible({ timeout: 15_000 });
    await expect(liveBridgeTag).toHaveAttribute("data-transfer-source", "bridge");
    await expect(liveBridgeTag).toContainText("Calculus Preview");
    await expect(liveBridgeTag).toContainText("Derivatives");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/session/u-substitution-integrals?mode=review&transfer=1");
    const liveCalcTransferTag = page.getByTestId("session-transfer-tag");
    await expect(liveCalcTransferTag).toBeVisible({ timeout: 15_000 });
    await expect(liveCalcTransferTag).toHaveAttribute("data-transfer-source", "transfer");
    await expect(liveCalcTransferTag).toContainText("Extra Challenge");
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("settings exposes Malex backup export and persists theme", async ({ page }) => {
    await page.goto("/settings");
    await page.getByRole("radio", { name: "Dark" }).click();
    await expect.poll(() => page.evaluate(() => localStorage.getItem("theme"))).toBe("dark");
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);

    await page.getByRole("tab", { name: /data & reset/i }).click();
    await expect(page.getByRole("button", { name: "Export Malex backup" })).toBeVisible();
  });

  test("mentor, labs, notebook, and diagnostic render cleanly", async ({ page }) => {
    test.setTimeout(90_000);
    for (const route of ["/mentor", "/labs", "/notebook", "/diagnostic"]) {
      await page.goto(route);
      await expect(page.getByRole("main")).toBeVisible({ timeout: 15_000 });
      await expect(page.locator(".katex-error")).toHaveCount(0);
    }
  });

  test("landing <5s warm-up banks +5 XP into placement and reveals Fog-of-War constellation", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Wrong tap shows calm mentor diagnosis without blocking retry
    await page.getByRole("button", { name: "Try x equals 5" }).click();
    await expect(page.getByRole("status")).toContainText(/add/i);
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Correct tap solves warm-up and opens placement carry-in link
    await page.getByRole("button", { name: "Try x equals 7" }).click();
    await expect(page.getByText("Solved")).toBeVisible();
    const carryLink = page.getByRole("link", { name: /continue to placement/i });
    await expect(carryLink).toHaveAttribute("href", "/diagnostic?warmup=1");

    await carryLink.click();
    await expect(page).toHaveURL(/\/diagnostic\?warmup=1/, { timeout: 15_000 });
    await expect(page.getByText(/Warm-up complete/i)).toBeVisible({ timeout: 10_000 });

    // Walk placement cleanly via "I haven't learned this yet" until Fog-of-War Reveal renders
    for (let i = 0; i < 10; i += 1) {
      const reveal = page.getByLabel("Fog of war frontier map");
      if (await reveal.isVisible().catch(() => false)) break;
      const skipBtn = page.getByRole("button", { name: /haven.?t learned this yet/i });
      await expect(skipBtn).toBeVisible({ timeout: 10_000 });
      await skipBtn.click();
      await page.waitForTimeout(280);
    }

    await expect(page.getByLabel("Fog of war frontier map")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("link", { name: /start first lesson/i })).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("in-session Socratic AI Co-Pilot streams nudges, pins Aha! to Codex, and locks in quizzes", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.addInitScript(() => {
      const now = Date.now();
      const mastered = (nodeId: string) => ({
        nodeId,
        status: "mastered",
        masteryScore: 100,
        stabilityDays: 7,
        reps: 4,
        lapses: 0,
        lastReviewedAt: now,
        dueAt: now + 7 * 86_400_000,
        avgResponseMs: 6000,
        updatedAt: now,
        everMastered: true,
      });
      window.localStorage.setItem(
        "deltamu_state_v1",
        JSON.stringify({
          version: 1,
          dailyGoalXp: 50,
          diagnosticCompletedAt: now,
          mastery: {
            "one-step-equations": mastered("one-step-equations"),
            "like-terms-distributive": mastered("like-terms-distributive"),
          },
          events: [],
          mistakeHistory: [],
          lifetimeXp: 0,
          earnedBadges: {},
          updatedAt: now,
        }),
      );
    });

    await page.goto("/session/two-step-equations");
    const jumpBtn = page.getByRole("button", { name: /jump to practice|start mastery practice|start practice/i }).first();
    await expect(jumpBtn).toBeVisible({ timeout: 15_000 });
    await jumpBtn.click();

    const openCopilotBtn = page.getByRole("button", { name: "Open Tutor" });
    await expect(openCopilotBtn).toBeVisible({ timeout: 15_000 });
    await openCopilotBtn.click();

    const copilotPanel = page.getByLabel("Math Tutor");
    await expect(copilotPanel).toBeVisible({ timeout: 10_000 });

    await copilotPanel.getByRole("button", { name: "Brief" }).click();
    await copilotPanel.getByRole("button", { name: /1 · Nudge/i }).click();

    const pinBtn = copilotPanel.getByRole("button", { name: /Save to Notes/i });
    await expect(pinBtn).toBeVisible({ timeout: 15_000 });
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await pinBtn.click();
    await expect(copilotPanel.getByRole("button", { name: /Saved to Notes/i })).toBeVisible();
    await expect(page.getByLabel("Saved study note")).toBeVisible();

    // Workbench Lab tab embeds the interactive Concept Lab in lessons
    const labTab = page.getByRole("tab", { name: "Visual" });
    await expect(labTab).toBeEnabled();
    await labTab.click();
    await expect(page.getByRole("region", { name: /Interactive lab:/i })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/session/quiz");
    await expect(page.getByRole("button", { name: "Open Tutor" })).toHaveCount(0);
    const scratchBtn = page.getByRole("button", { name: "Scratchpad" });
    await expect(scratchBtn).toBeVisible({ timeout: 15_000 });
    if ((await scratchBtn.getAttribute("aria-pressed")) !== "true") {
      await scratchBtn.click();
    }
    await expect(page.getByRole("tab", { name: "Tutor" })).toBeDisabled();
    await expect(page.getByRole("tab", { name: "Visual" })).toBeDisabled();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("interactive Skill Tree DAG and Tier Sentinel Boss checkpoint render cleanly", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/map?view=tree");
    await expect(page.getByRole("region", { name: "Skill tree" })).toBeVisible({ timeout: 15_000 });
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Unit 1 · Foundations starts expanded by default so Day-0 nodes are immediately clickable
    const collapseUnit1 = page.getByRole("button", { name: /Collapse Unit 1 · Foundations/i });
    await expect(collapseUnit1).toBeVisible({ timeout: 10_000 });
    await expect(collapseUnit1).toHaveAttribute("aria-expanded", "true");
    const negCard = page.getByRole("button", { name: /Negatives\. Integers/i }).first();
    await expect(negCard).toBeVisible({ timeout: 10_000 });
    await negCard.click();
    await expect(page.getByText(/Also refreshes \d+ earlier skills?/i).first()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/Unit 1 Mastery Check/i).first()).toBeVisible();

    // Open Unit I Mastery Exam directly and verify calm whole-quiz timer (no Blitz toggle)
    await page.goto("/session/quiz?tier=1&boss=1");
    await expect(page.getByLabel("Unit mastery exam progress")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Part I · Core Foundations/i)).toBeVisible();
    await expect(page.getByLabel("Quiz time remaining")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Blitz/i })).toHaveCount(0);
    const synthesisTag = page.getByTestId("sentinel-synthesis-tag");
    await expect(synthesisTag).toBeVisible();
    await expect(synthesisTag).toHaveAttribute("data-synthesis-source", "synthesis");
    await expect(synthesisTag).toContainText("Cross-Concept Synthesis");
    await expect(synthesisTag).toContainText("Order of Ops");
    await expect(synthesisTag).toContainText("Factors & GCF/LCM");
    await expect(synthesisTag).toContainText("Negatives");
    await expect(page.getByRole("button", { name: "Open Tutor" })).toHaveCount(0);
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Open Tier IX Calculus 1 Sentinel Boss checkpoint and verify live synthesis source
    await page.goto("/session/quiz?tier=9&boss=1");
    const t9Tag = page.getByTestId("sentinel-synthesis-tag");
    await expect(t9Tag).toBeVisible({ timeout: 15_000 });
    await expect(t9Tag).toHaveAttribute("data-synthesis-source", "synthesis");
    await expect(t9Tag).toContainText("Cross-Concept Synthesis");
    await expect(t9Tag).toContainText("Derivatives");
    await expect(page.getByRole("button", { name: "Open Tutor" })).toHaveCount(0);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("Wave 4 90-node curriculum renders cleanly on /map and new Tier 9 node session", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/map?view=tree");
    await expect(page.getByTestId("map-mastery-count")).toContainText("0/90 Mastered", { timeout: 15_000 });
    await expect(page.getByText(/Unit 9 · Calculus — 19 upcoming topics/i)).toBeVisible();
    await expect(page.getByText(/theorems sealed/i)).toHaveCount(0);
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/session/taylor-maclaurin-series");
    await expect(page.getByRole("heading", { name: /Taylor & Maclaurin Polynomials and Power Series/i })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("route-level Locked Sector Gate guards locked lessons while keeping review, quiz, slips, and unlocked lessons open", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/session/taylor-maclaurin-series");
    const gate = page.getByRole("region", { name: /locked topic gate/i });
    await expect(gate).toBeVisible({ timeout: 15_000 });
    await expect(
      gate.getByRole("heading", { name: /Taylor & Maclaurin Polynomials and Power Series/i }),
    ).toBeVisible();
    await expect(gate.getByRole("link", { name: /take 3-min placement/i })).toHaveAttribute(
      "href",
      "/diagnostic",
    );

    const nextPrereqLink = gate.getByRole("link", { name: /start place value/i });
    await expect(nextPrereqLink).toHaveAttribute("href", "/session/place-value");
    await nextPrereqLink.click();

    await expect(page).toHaveURL(/\/session\/place-value/, { timeout: 15_000 });
    await expect(page.getByRole("region", { name: /locked topic gate/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /start practice/i }).first()).toBeVisible({
      timeout: 15_000,
    });

    for (const specialRoute of ["/session/review", "/session/quiz", "/session/slips"]) {
      await page.goto(specialRoute);
      await expect(page.getByRole("region", { name: /locked topic gate/i })).toHaveCount(0);
      await expect(page.locator(".katex-error")).toHaveCount(0);
    }

    expect(pageErrors).toEqual([]);
  });

  test("inline 60s Prereq Rescue Side-Quest triggers on 2 unassisted lesson misses and returns to Fresh Twin", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.addInitScript(() => {
      if (window.localStorage.getItem("deltamu_state_v1")) return;
      const now = Date.now();
      window.localStorage.setItem(
        "deltamu_state_v1",
        JSON.stringify({
          version: 1,
          dailyGoalXp: 50,
          diagnosticCompletedAt: now,
          mastery: {
            "place-value": {
              nodeId: "place-value",
              status: "mastered",
              masteryScore: 100,
              stabilityDays: 6,
              reps: 4,
              lapses: 0,
              lastReviewedAt: now - 86_400_000,
              dueAt: now + 4 * 86_400_000,
              avgResponseMs: 6000,
              updatedAt: now,
              everMastered: true,
            },
          },
          events: [],
          mistakeHistory: [],
          lifetimeXp: 20,
          earnedBadges: {},
          updatedAt: now,
        }),
      );
    });

    await page.goto("/session/multi-digit-ops");
    await page.getByRole("button", { name: /start practice/i }).first().click();

    // Miss #1 (unassisted): rescue must NOT trigger yet
    const answerInput = page.locator("input[type='text']").first();
    await expect(answerInput).toBeVisible({ timeout: 15_000 });
    await answerInput.fill("9999999");
    await answerInput.press("Enter");
    await expect(
      page.getByRole("region", { name: /quick foundation review/i }),
    ).toHaveCount(0);

    await page.getByRole("button", { name: /try a fresh variation/i }).click();

    // Miss #2 (unassisted): inline Quick Foundation Review triggers automatically
    await expect(answerInput).toBeVisible({ timeout: 10_000 });
    await answerInput.fill("9999999");
    await answerInput.press("Enter");

    const rescue = page.getByRole("region", { name: /quick foundation review/i });
    await expect(rescue).toBeVisible({ timeout: 10_000 });
    await expect(rescue.getByText(/Question 1 of 2/i)).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Solve Question 1 and Question 2 cleanly using the review choices
    for (let rep = 1; rep <= 2; rep += 1) {
      const choiceButtons = rescue.locator("button[aria-label^='Choose ']");
      const count = await choiceButtons.count();
      for (let i = 0; i < count; i += 1) {
        if (rep === 1 && (await rescue.getByText(/Question 2 of 2/i).isVisible().catch(() => false))) {
          break;
        }
        if (rep === 2 && (await rescue.getByText(/Foundation Refreshed/i).isVisible().catch(() => false))) {
          break;
        }
        await choiceButtons.nth(i).click();
        await page.waitForTimeout(120);
      }
    }

    await expect(rescue.getByText(/Foundation Refreshed · \+8 XP/i)).toBeVisible({
      timeout: 10_000,
    });
    await rescue.getByRole("button", { name: /return to fresh variation/i }).click();
    await expect(rescue).toHaveCount(0);
    await expect(answerInput).toBeVisible({ timeout: 10_000 });
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("Concept Labs gallery exposes all 42 interactive labs (100% coverage) with 30s Playable Missions and Wave 5B instruments", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/labs");
    await expect(page.getByText(/of 42 unlocked/i)).toBeVisible({ timeout: 15_000 });

    // Open an initially unlocked Unit 1 visual and verify its calm Guided Checks bar
    await page.getByRole("button", { name: /^open .* visual$/i }).first().click();
    const checksBar = page.getByRole("region", { name: /guided visual checks/i });
    await expect(checksBar).toBeVisible({ timeout: 10_000 });
    await expect(checksBar.getByText(/Guided Checks/i)).toBeVisible();
    await expect(page.getByText(/30s Mission/i)).toHaveCount(0);
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Return to visuals, enable Show upcoming units, and open a Unit 4 visual (Exponents & Roots)
    await page.getByRole("button", { name: /all visuals/i }).click();
    await page.getByRole("switch", { name: /show upcoming units/i }).click();
    await page.getByRole("button", { name: /^Next$/i }).click();
    const expCard = page.locator("article[aria-label='Exponents & Roots']");
    await expect(expCard).toBeVisible({ timeout: 10_000 });
    await expCard.getByRole("button", { name: /^open .* visual$/i }).click();

    await expect(page.getByRole("region", { name: /interactive lab: exponent & power laws/i })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByRole("region", { name: /guided visual checks/i })).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Open a Wave 6B lab (Complex Plane) directly via peek deep-link
    await page.goto("/labs?lab=complex-numbers&peek=1");
    await expect(
      page.getByRole("region", { name: /interactive lab: complex plane/i }),
    ).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole("region", { name: /guided visual checks/i })).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Open a Wave 7A lab (Inequality Rays & |x - c| Distance) directly via peek deep-link
    await page.goto("/labs?lab=linear-inequalities&peek=1");
    await expect(
      page.getByRole("region", { name: /interactive lab: inequality rays/i }),
    ).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole("region", { name: /guided visual checks/i })).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("Concept Lab discovery loop: /map Has Lab filter jumps to /labs and updates X / 126 Missions counter", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.addInitScript(() => {
      window.localStorage.setItem(
        "malex_lab_missions_v1",
        JSON.stringify(["number-line-warm-up", "place-value-zoom-tenths"]),
      );
    });

    await page.goto("/map");
    await page.getByTestId("map-view-options-toggle").click();
    await page.getByTestId("map-filter-mode-has-lab").click();
    await expect(page.getByTestId("map-active-mode-banner")).toContainText("Visuals");

    // Click visual-backed Unit 1 node (Negatives) and jump straight into its visual
    const negCard = page.getByRole("button", { name: /Negatives\. Integers/i }).first();
    await expect(negCard).toBeVisible({ timeout: 10_000 });
    await negCard.click();

    const openLabLink = page.getByTestId("map-folio-visual-link").first();
    await expect(openLabLink).toBeVisible({ timeout: 10_000 });
    await expect(openLabLink).toContainText("1/3 done");
    await openLabLink.click();

    await expect(page).toHaveURL(/\/labs\?lab=integers-negatives/, { timeout: 15_000 });
    await expect(page.getByRole("region", { name: /guided visual checks/i })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Return to visuals and confirm total X / 126 done and per-visual X/3 done badges
    await page.getByRole("button", { name: /all visuals/i }).click();
    await expect(page.getByTestId("labs-missions-total")).toContainText("2 / 126 done");
    await expect(page.getByTestId("lab-mission-badge-integers-negatives")).toContainText(
      "1/3 done",
    );

    // Verify /today remains a clean study desk without stacked Lab Mission side chips
    await page.goto("/today");
    await expect(page.getByTestId("today-header")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("today-lab-mission-chip")).toHaveCount(0);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("Misconception Intelligence on /mentor and Intuition Lab Missions + Prerequisite Health on /character", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.addInitScript(() => {
      const now = Date.now();
      window.localStorage.setItem(
        "malex_lab_missions_v1",
        JSON.stringify(["number-line-warm-up", "number-line-target"]),
      );
      window.localStorage.setItem(
        "deltamu_state_v1",
        JSON.stringify({
          version: 1,
          dailyGoalXp: 50,
          diagnosticCompletedAt: now,
          mastery: {
            "place-value": {
              nodeId: "place-value",
              status: "mastered",
              masteryScore: 100,
              stabilityDays: 14,
              reps: 4,
              lapses: 0,
              lastReviewedAt: now - 86_400_000,
              dueAt: now + 13 * 86_400_000,
              avgResponseMs: 5500,
              updatedAt: now,
              everMastered: true,
            },
            "multi-digit-ops": {
              nodeId: "multi-digit-ops",
              status: "mastered",
              masteryScore: 100,
              stabilityDays: 1,
              reps: 2,
              lapses: 1,
              lastReviewedAt: now - 10 * 86_400_000,
              dueAt: now - 86_400_000,
              avgResponseMs: 9000,
              updatedAt: now,
              everMastered: true,
              needsRepair: true,
            },
          },
          events: [],
          mistakeHistory: [
            {
              nodeId: "integers-negatives",
              patternId: "sign-drop",
              diagnosis: "Keep the negative sign when moving left past $0$ on the number line.",
              count: 3,
              repaired: 1,
              lastSeenAt: now - 1000,
            },
          ],
          lifetimeXp: 45,
          earnedBadges: {},
          updatedAt: now,
        }),
      );
    });

    await page.goto("/mentor");
    const misconceptions = page.getByTestId("mentor-recurring-misconceptions");
    await expect(misconceptions).toBeVisible({ timeout: 15_000 });
    await expect(misconceptions).toContainText("Recurring Mistakes");
    const recurringToggle = page.getByTestId("mentor-recurring-toggle");
    await expect(recurringToggle).toHaveAttribute("aria-expanded", "false");
    await recurringToggle.click();
    await expect(recurringToggle).toHaveAttribute("aria-expanded", "true");
    await expect(misconceptions).toContainText("2× open");
    await expect(
      misconceptions.getByRole("link", { name: /Practice Topic/i }),
    ).toHaveAttribute("href", "/session/integers-negatives");
    await expect(
      misconceptions.getByRole("link", { name: /Open Visual/i }),
    ).toHaveAttribute("href", "/labs?lab=integers-negatives");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/character");
    const labMissionsCard = page.getByTestId("character-lab-missions");
    await expect(labMissionsCard).toBeVisible({ timeout: 15_000 });
    await expect(labMissionsCard).toContainText("2 / 126");

    const prereqCard = page.getByTestId("character-prereq-health");
    await expect(prereqCard).toBeVisible();
    await expect(prereqCard).toContainText("Foundation Health");
    await expect(prereqCard).toContainText("50%");
    await expect(prereqCard).toContainText("Refresh Due");
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("Foundations → Calculus 1 Mastery Spine tracks Tiers I–IX on /character and toggles non-destructively on /map", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/character");
    const charSpine = page.getByTestId("character-mastery-spine");
    await expect(charSpine).toBeVisible({ timeout: 15_000 });
    await expect(charSpine).toContainText("Units 1–9 Roadmap");
    await expect(charSpine).toContainText("0 / 82 Mastered");
    const activityCard = page.getByTestId("character-orbit-pulse-14d");
    await expect(activityCard).toBeVisible();
    await expect(activityCard).toContainText("14-Day Study Activity");
    await expect(page.getByTestId("progress-next-step")).toContainText("Place Value");

    // Focus Unit IX and deep-link straight to /map?view=tree&spine=1&tier=9
    await page.getByTestId("character-spine-tier-9").click();
    const openTierMap = page.getByRole("link", { name: /Open Unit 9 on Map/i });
    await expect(openTierMap).toHaveAttribute("href", "/map?view=tree&spine=1&tier=9");
    await openTierMap.click();

    await expect(page).toHaveURL(/\/map\?view=tree&spine=1&tier=9/, { timeout: 15_000 });
    await expect(page.getByTestId("map-mastery-count")).toContainText("0/82 Mastered", { timeout: 15_000 });
    await page.getByTestId("map-view-options-toggle").click();
    const spineToggle = page.getByTestId("map-spine-focus-toggle");
    await expect(spineToggle).toBeVisible({ timeout: 10_000 });
    await expect(spineToggle).toHaveAttribute("aria-checked", "true");

    // Toggling Units 1–9 off restores full 90-node readout non-destructively
    await spineToggle.click();
    await expect(spineToggle).toHaveAttribute("aria-checked", "false");
    await expect(page.getByTestId("map-mastery-count")).toContainText("0/90 Mastered");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // /today displays clean Unit Progress and hides far-future completion date before mastery
    await page.goto("/today");
    const todayHeader = page.getByTestId("today-header");
    await expect(todayHeader).toBeVisible({ timeout: 15_000 });
    await expect(todayHeader).toContainText("Unit 1 · Foundations");
    await expect(page.getByTestId("today-calculus-eta")).toHaveCount(0);
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Wave 10A Calculus 1 Reverse-Transfer Hub & Wave 10B Calculus 1 Bridge render cleanly with zero KaTeX errors
    await page.goto("/session/lhopital-indeterminate-limits?mode=review&transfer=1");
    const w10TransferTag = page.getByTestId("session-transfer-tag");
    await expect(w10TransferTag).toBeVisible({ timeout: 15_000 });
    await expect(w10TransferTag).toHaveAttribute("data-transfer-source", "transfer");
    await expect(w10TransferTag).toContainText("Extra Challenge");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/session/definite-integrals?mode=review&bridge=bridge-area-to-definite-integrals");
    const w10BridgeTag = page.getByTestId("session-transfer-tag");
    await expect(w10BridgeTag).toBeVisible({ timeout: 15_000 });
    await expect(w10BridgeTag).toHaveAttribute("data-transfer-source", "bridge");
    await expect(w10BridgeTag).toContainText("Calculus Preview");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Wave 11 Reverse-Transfer Hubs (Tier VII Bayes + Tier IX MVT) render cleanly with zero KaTeX errors
    await page.goto("/session/conditional-probability-bayes?mode=review&transfer=1");
    const w11BayesTag = page.getByTestId("session-transfer-tag");
    await expect(w11BayesTag).toBeVisible({ timeout: 15_000 });
    await expect(w11BayesTag).toHaveAttribute("data-transfer-source", "transfer");
    await expect(w11BayesTag).toContainText("Extra Challenge");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/session/mean-value-theorem-curve-sketching?mode=review&transfer=1");
    const w11MvtTag = page.getByTestId("session-transfer-tag");
    await expect(w11MvtTag).toBeVisible({ timeout: 15_000 });
    await expect(w11MvtTag).toHaveAttribute("data-transfer-source", "transfer");
    await expect(w11MvtTag).toContainText("Extra Challenge");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Progress keeps zero-count extra practice tucked inside More stats for beginners
    await page.goto("/character");
    const moreStats = page.getByTestId("character-more-stats");
    await expect(moreStats).toBeVisible({ timeout: 15_000 });
    await moreStats.locator("summary").click();
    const charTransfer = page.getByTestId("character-transfer-bridges");
    await expect(charTransfer).toBeVisible({ timeout: 15_000 });
    await expect(charTransfer).toContainText("Extra Challenges");
    await expect(charTransfer).toContainText("82");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/map?view=tree&filter=has-transfer");
    await expect(page.getByTestId("map-active-mode-banner")).toContainText("Extra Challenges");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/today");
    await expect(page.getByTestId("today-header")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("today-transfer-bridge-chip")).toHaveCount(0);
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Wave 12: Tier VIII Transfer Hub + Wave 12B Calculus 1 Bridge render cleanly
    await page.goto("/session/parametric-polar-curves?mode=review&transfer=1");
    const w12TransferTag = page.getByTestId("session-transfer-tag");
    await expect(w12TransferTag).toBeVisible({ timeout: 15_000 });
    await expect(w12TransferTag).toHaveAttribute("data-transfer-source", "transfer");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/session/linear-approximation-differentials?mode=review&bridge=bridge-proportions-linear-to-differentials");
    const w12BridgeTag = page.getByTestId("session-transfer-tag");
    await expect(w12BridgeTag).toBeVisible({ timeout: 15_000 });
    await expect(w12BridgeTag).toHaveAttribute("data-transfer-source", "bridge");
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("Sprint 9C: completing a Transfer session persists across reload and updates /character, /map, /review, and /today", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // Seed Math.random deterministically for fast reproducible choice solving
    await page.addInitScript(() => {
      let seed = 424242;
      Math.random = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
    });

    await page.goto("/session/place-value?mode=review&transfer=1");
    await expect(page.getByTestId("session-transfer-tag")).toBeVisible({ timeout: 15_000 });

    // Switch to Choices mode and solve until 3 correct complete the Transfer sitting
    await page.getByRole("tab", { name: /^Choices$/i }).click();
    const depthCleared = page.getByTestId("completion-depth-cleared");
    for (let attempt = 0; attempt < 36; attempt += 1) {
      if (await depthCleared.isVisible().catch(() => false)) break;
      const optionBtns = page.getByRole("button", { name: /^Option \d+:/ });
      await expect(optionBtns.first()).toBeVisible({ timeout: 10_000 });
      const count = await optionBtns.count();
      await optionBtns.nth(attempt % Math.max(1, count)).click();
      const nextBtn = page.getByRole("button", { name: /Next Problem|Finish Session/i });
      await expect(nextBtn).toBeVisible({ timeout: 10_000 });
      await nextBtn.click();
    }

    await expect(depthCleared).toBeVisible({ timeout: 15_000 });
    await expect(depthCleared).toContainText("Extra Challenge Cleared");
    await expect(depthCleared).toContainText("1 / 82 Extra Challenges cleared");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Reload and verify completion persists in localStorage and across /character, /map, /review, /today
    await page.reload();
    const persistedTransfer = await page.evaluate(() => {
      const raw = window.localStorage.getItem("deltamu_state_v1");
      if (!raw) return null;
      const parsed = JSON.parse(raw) as {
        completedTransfers?: Record<string, { completions: number; bestAccuracyPct: number }>;
      };
      return parsed.completedTransfers?.["place-value"] ?? null;
    });
    expect(persistedTransfer?.completions).toBe(1);
    expect(persistedTransfer?.bestAccuracyPct).toBeGreaterThan(0);

    await page.goto("/character");
    const transferCard = page.getByTestId("character-transfer-hubs");
    await expect(transferCard).toBeVisible({ timeout: 15_000 });
    await expect(transferCard).toContainText("1 / 82");
    await expect(transferCard).toContainText("Cleared");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/map?view=tree&filter=has-transfer");
    const pvNode = page.getByRole("button", { name: /Place Value/i }).first();
    await expect(pvNode).toBeVisible({ timeout: 15_000 });
    await pvNode.click();
    const folioTransfer = page.getByTestId("map-folio-transfer-link").first();
    await expect(folioTransfer).toBeVisible({ timeout: 10_000 });
    await expect(folioTransfer).toHaveAttribute("data-completed", "true");
    await expect(folioTransfer).toContainText(/Cleared · \d+%/);
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/review");
    const reviewDepth = page.getByTestId("review-depth-suggestions");
    await expect(reviewDepth).toBeVisible({ timeout: 15_000 });
    await expect(reviewDepth).toContainText("1/82 Extra Challenges");
    await expect(reviewDepth).not.toContainText("0/15");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/today");
    await expect(page.getByTestId("today-header")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("today-transfer-bridge-chip")).toHaveCount(0);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("Malex 2.0 Step 3: unlocked Multistep schedules on /today and runs Part a -> b -> c with single-CTA recovery & FIRe credit", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.addInitScript(() => {
      if (window.localStorage.getItem("deltamu_state_v1")) return;
      const now = Date.now();
      const dayMs = 86_400_000;
      const staleMastered = (nodeId: string) => ({
        nodeId,
        status: "mastered",
        masteryScore: 100,
        stabilityDays: 3,
        reps: 4,
        lapses: 0,
        lastReviewedAt: now - 5 * dayMs,
        dueAt: now - dayMs,
        avgResponseMs: 6500,
        updatedAt: now - 5 * dayMs,
        everMastered: true,
      });
      window.localStorage.setItem(
        "deltamu_state_v1",
        JSON.stringify({
          version: 1,
          dailyGoalXp: 50,
          diagnosticCompletedAt: now - dayMs,
          mastery: {
            "place-value": staleMastered("place-value"),
            "order-of-ops": staleMastered("order-of-ops"),
            "integers-negatives": staleMastered("integers-negatives"),
            "fractions-decimals-conv": staleMastered("fractions-decimals-conv"),
            "fractions-ops": staleMastered("fractions-ops"),
            "decimals-percents": staleMastered("decimals-percents"),
            "ratios-rates": staleMastered("ratios-rates"),
            "proportions": staleMastered("proportions"),
            "signed-arithmetic": staleMastered("signed-arithmetic"),
            "algebra-expressions": staleMastered("algebra-expressions"),
            "one-step-equations": staleMastered("one-step-equations"),
            "two-step-equations": staleMastered("two-step-equations"),
            "slope-intercept": staleMastered("slope-intercept"),
            "graphing-lines": staleMastered("graphing-lines"),
          },
          events: [],
          mistakeHistory: [],
          lifetimeXp: 120,
          earnedBadges: {},
          completedTransfers: {},
          completedBridges: {},
          completedMultisteps: {},
          updatedAt: now,
        }),
      );
    });

    await page.goto("/today");
    const msCard = page.getByTestId("today-task-multistep");
    await expect(msCard).toBeVisible({ timeout: 15_000 });
    await expect(msCard).toContainText("Parallel Line from Standard Form to Forecast");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await msCard.getByRole("link", { name: /Start Multi-?Step/i }).click();
    await expect(page).toHaveURL(/\/session\/multistep\/ms-t5-parallel-line-construction/, {
      timeout: 15_000,
    });

    await expect(page.getByTestId("multistep-active-part")).toHaveAttribute("data-part", "a");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Trigger wrong answer on Part (a) -> verify Mentor diagnosis & clean single-CTA recovery
    await page.getByLabel("Answer input for Part (a)").fill("999");
    await page.getByTestId("multistep-check-btn").click();
    const missFeedback = page.getByTestId("multistep-feedback");
    await expect(missFeedback).toHaveAttribute("data-correct", "false");
    await expect(missFeedback).toContainText("What likely happened.");
    await expect(page.locator('[data-primary-cta="true"]')).toHaveCount(1);

    const freshBtn = page.getByTestId("multistep-fresh-variation-btn");
    await expect(freshBtn).toHaveAttribute("data-primary-cta", "true");
    await freshBtn.click();

    // Parse live standard form Ax - By = C and point (x1, y1) from the Wave 13 setup text
    const setupText = (await page.getByTestId("multistep-setup").innerText()) ?? "";
    const eqMatch = setupText.match(/(\d+)\s*x\s*[-−]\s*(\d+)\s*y\s*=\s*(\d+)/);
    const ptMatch = setupText.match(/\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)/);
    expect(eqMatch, `Expected standard form equation in "${setupText}"`).not.toBeNull();
    expect(ptMatch, `Expected point (x1, y1) in "${setupText}"`).not.toBeNull();
    const A = Number(eqMatch![1]);
    const B = Number(eqMatch![2]);
    const x1 = Number(ptMatch![1]);
    const y1 = Number(ptMatch![2]);
    const m = Math.round(A / B);
    const b2 = y1 - m * x1;

    // Solve Part (a): parallel slope m
    await page.getByLabel("Answer input for Part (a)").fill(String(m));
    await page.getByTestId("multistep-check-btn").click();
    await expect(page.getByTestId("multistep-feedback")).toHaveAttribute("data-correct", "true");
    await page.getByTestId("multistep-next-part-btn").click();

    // Solve Part (b): y-intercept b2 with Part (a) carried forward
    await expect(page.getByTestId("multistep-active-part")).toHaveAttribute("data-part", "b");
    await expect(page.getByTestId("multistep-carry-forward")).toContainText("Part (a)");
    await page.getByLabel("Answer input for Part (b)").fill(String(b2));
    await page.getByTestId("multistep-check-btn").click();
    await expect(page.getByTestId("multistep-feedback")).toHaveAttribute("data-correct", "true");
    await page.getByTestId("multistep-next-part-btn").click();

    // Solve Part (c): forecast y = m*x2 + b2 parsed live from Part (c) prompt
    await expect(page.getByTestId("multistep-active-part")).toHaveAttribute("data-part", "c");
    await expect(page.getByTestId("multistep-carry-forward")).toContainText("Part (a)");
    await expect(page.getByTestId("multistep-carry-forward")).toContainText("Part (b)");
    const partCText = (await page.getByTestId("multistep-active-part").innerText()) ?? "";
    const x2Match = partCText.match(/when[\s\S]*?x\s*=\s*(-?\d+)/i);
    expect(x2Match, `Expected "when x = <n>" in "${partCText}"`).not.toBeNull();
    const x2 = Number(x2Match![1]);
    const y2 = m * x2 + b2;

    await page.getByLabel("Answer input for Part (c)").fill(String(y2));
    await page.getByTestId("multistep-check-btn").click();
    await expect(page.getByTestId("multistep-feedback")).toHaveAttribute("data-correct", "true");
    await page.getByTestId("multistep-next-part-btn").click();

    // Completion screen with FIRe Cascade and persisted Wave 13 completion
    const completeView = page.getByTestId("multistep-complete");
    await expect(completeView).toBeVisible({ timeout: 15_000 });
    await expect(completeView).toContainText("Multi-Step Complete");
    await expect(completeView).toContainText("100%");
    await expect(completeView).toContainText(/Also refreshed \d+ earlier skills?/i);
    await expect(page.locator(".katex-error")).toHaveCount(0);

    const persistedMultistep = await page.evaluate(() => {
      const raw = window.localStorage.getItem("deltamu_state_v1");
      if (!raw) return null;
      const parsed = JSON.parse(raw) as {
        completedMultisteps?: Record<string, { completions: number; bestAccuracyPct: number }>;
      };
      return parsed.completedMultisteps?.["ms-t5-parallel-line-construction"] ?? null;
    });
    expect(persistedMultistep?.completions).toBe(1);
    expect(persistedMultistep?.bestAccuracyPct).toBe(100);

    // Step 4: verify Multistep visibility across /character, /map?filter=has-multistep, and /review
    await page.goto("/character");
    const msDepthRow = page.getByTestId("character-multistep-synthesis");
    await expect(msDepthRow).toBeVisible({ timeout: 15_000 });
    await expect(msDepthRow).toContainText("1 / 49 Cleared");
    await page.getByTestId("character-spine-tier-5").click();
    await expect(page.getByTestId("character-spine-focus-detail")).toContainText("1/6 Multi-Step");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/map?view=tree&filter=has-multistep");
    await expect(page.getByTestId("map-active-mode-banner")).toContainText("Multi-Step");
    const slopeNode = page.getByRole("button", { name: /Slope & Lines|Coordinate Plane, Slope/i }).first();
    await expect(slopeNode).toBeVisible({ timeout: 15_000 });
    await slopeNode.click();
    const folioMs = page.getByTestId("map-folio-multistep-link").first();
    await expect(folioMs).toBeVisible({ timeout: 10_000 });
    await expect(folioMs).toHaveAttribute("data-completed", "true");
    await expect(folioMs).toContainText("Cleared · 100%");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/review");
    const reviewDepth = page.getByTestId("review-depth-suggestions");
    await expect(reviewDepth).toBeVisible({ timeout: 15_000 });
    await expect(reviewDepth).toContainText("1/49 Multi-Step");
    const reviewMs = page.getByTestId("review-multistep-suggestion");
    await expect(reviewMs).toBeVisible();
    await expect(reviewMs).toHaveAttribute(
      "href",
      "/session/multistep/multistep-t5-linear-model-intersection",
    );
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Wave 14: verify a live Units I–III Multistep task renders cleanly unlocked
    await page.goto("/session/multistep/ms-t1-integer-elevation-shift");
    await expect(page.getByTestId("multistep-active-part")).toHaveAttribute("data-part", "a", {
      timeout: 15_000,
    });
    await expect(page.getByTestId("multistep-setup")).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });
  test("Malex 2.0 Step 5: Algebraic Flaw Clinic runs Spot -> Repair -> Persist across /session/clinic, /character, and /review", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.addInitScript(() => {
      if (window.localStorage.getItem("deltamu_state_v1")) return;
      const now = Date.now();
      const dayMs = 86_400_000;
      const mastered = (nodeId: string) => ({
        nodeId,
        status: "mastered",
        masteryScore: 100,
        stabilityDays: 6,
        reps: 4,
        lapses: 0,
        lastReviewedAt: now - 3 * dayMs,
        dueAt: now + 3 * dayMs,
        avgResponseMs: 6000,
        updatedAt: now - 3 * dayMs,
        everMastered: true,
      });
      window.localStorage.setItem(
        "deltamu_state_v1",
        JSON.stringify({
          version: 1,
          dailyGoalXp: 50,
          diagnosticCompletedAt: now - dayMs,
          mastery: {
            "place-value": mastered("place-value"),
            "multi-digit-ops": mastered("multi-digit-ops"),
            "order-of-ops": mastered("order-of-ops"),
          },
          events: [],
          mistakeHistory: [],
          lifetimeXp: 80,
          earnedBadges: {},
          completedTransfers: {},
          completedBridges: {},
          completedMultisteps: {},
          completedClinics: {},
          updatedAt: now,
        }),
      );
    });

    await page.goto("/session/clinic");
    const dir = page.getByTestId("clinic-directory");
    await expect(dir).toBeVisible({ timeout: 15_000 });
    await expect(dir).toContainText("0 / 12 Cleared");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.getByTestId("clinic-directory-recommended-cta").click();
    await expect(page).toHaveURL(/\/session\/clinic\/clinic-pemdas-left-to-right/, {
      timeout: 15_000,
    });

    // Stage 1: click flawed Line 1 -> reveals Flaw Breakdown & Stage 2 Repair
    const stmt = (await page.locator('[data-testid="clinic-problem-statement"] .katex-html').first().innerText()) ?? "";
    const nums = stmt.match(/(\d+)\s*\+\s*(\d+)\s*[·*⋅×]\s*(\d+)\s*[-−]\s*(\d+)/);
    expect(nums, `Expected PEMDAS expression in "${stmt}"`).not.toBeNull();
    const expectedAnswer = Number(nums![1]) + Number(nums![2]) * Number(nums![3]) - Number(nums![4]);

    await page.getByTestId("clinic-line-1").click();
    await expect(page.getByTestId("clinic-flaw-breakdown")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId("clinic-repair-stage")).toBeVisible();

    // Stage 2: enter exact repaired answer & finish clinic
    await page.getByLabel("Repair answer input").fill(String(expectedAnswer));
    await page.getByTestId("clinic-check-btn").click();
    await expect(page.getByTestId("clinic-feedback")).toHaveAttribute("data-correct", "true");
    await page.getByTestId("clinic-finish-btn").click();

    const complete = page.getByTestId("clinic-complete");
    await expect(complete).toBeVisible({ timeout: 15_000 });
    await expect(complete).toContainText("Mistake Fixed");
    await expect(complete).toContainText("100%");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/character");
    const charClinic = page.getByTestId("character-flaw-clinics");
    await expect(charClinic).toBeVisible({ timeout: 15_000 });
    await expect(charClinic).toContainText("1 / 12 Cleared");

    await page.goto("/review");
    const reviewDepth = page.getByTestId("review-depth-suggestions");
    await expect(reviewDepth).toBeVisible({ timeout: 15_000 });
    await expect(reviewDepth).toContainText("1/12 Spot the Mistake");
    await expect(page.getByTestId("review-clinic-suggestion")).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });
});
