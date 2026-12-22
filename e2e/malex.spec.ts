import { expect, test } from "@playwright/test";

test.describe("Malex core UI", () => {
  test("branding, primary nav active state, and zero console errors", async ({ page }) => {
    test.setTimeout(60_000);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/");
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
    await expect(fallbackTag).toContainText("Structural Transfer");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/session/place-value?mode=review&transfer=1");
    const placeValueTransferTag = page.getByTestId("session-transfer-tag");
    await expect(placeValueTransferTag).toBeVisible({ timeout: 15_000 });
    await expect(placeValueTransferTag).toHaveAttribute("data-transfer-source", "transfer");
    await expect(placeValueTransferTag).toContainText("Structural Transfer");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/session/order-of-ops?mode=review&transfer=1");
    const liveTransferTag = page.getByTestId("session-transfer-tag");
    await expect(liveTransferTag).toBeVisible({ timeout: 15_000 });
    await expect(liveTransferTag).toHaveAttribute("data-transfer-source", "transfer");
    await expect(liveTransferTag).toContainText("Structural Transfer");
    await expect(liveTransferTag).toContainText("Order of Ops");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto(
      "/session/derivatives-power-chain?mode=review&bridge=bridge-exponents-to-power-rule",
    );
    const liveBridgeTag = page.getByTestId("session-transfer-tag");
    await expect(liveBridgeTag).toBeVisible({ timeout: 15_000 });
    await expect(liveBridgeTag).toHaveAttribute("data-transfer-source", "bridge");
    await expect(liveBridgeTag).toContainText("Calculus 1 Bridge");
    await expect(liveBridgeTag).toContainText("Derivatives");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/session/u-substitution-integrals?mode=review&transfer=1");
    const liveCalcTransferTag = page.getByTestId("session-transfer-tag");
    await expect(liveCalcTransferTag).toBeVisible({ timeout: 15_000 });
    await expect(liveCalcTransferTag).toHaveAttribute("data-transfer-source", "transfer");
    await expect(liveCalcTransferTag).toContainText("Structural Transfer");
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("settings exposes Malex backup export and persists theme", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.getByRole("button", { name: "Export Malex backup" })).toBeVisible();

    await page.getByRole("radio", { name: "Dark" }).click();
    await expect.poll(() => page.evaluate(() => localStorage.getItem("theme"))).toBe("dark");
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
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

    // Correct tap banks +5 XP and opens placement carry-in link
    await page.getByRole("button", { name: "Try x equals 7" }).click();
    await expect(page.getByText("+5 XP banked")).toBeVisible();
    const carryLink = page.getByRole("link", { name: /carry \+5 xp into placement/i });
    await expect(carryLink).toHaveAttribute("href", "/diagnostic?warmup=1");

    await carryLink.click();
    await expect(page).toHaveURL(/\/diagnostic\?warmup=1/, { timeout: 15_000 });
    await expect(page.getByText(/Move 01 · \+5 XP/i)).toBeVisible({ timeout: 10_000 });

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
    await expect(page.getByRole("link", { name: /ignite first frontier run/i })).toBeVisible();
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

    const openCopilotBtn = page.getByRole("button", { name: "Open Co-Pilot" });
    await expect(openCopilotBtn).toBeVisible({ timeout: 15_000 });
    await openCopilotBtn.click();

    const copilotPanel = page.getByLabel("Socratic AI Co-Pilot");
    await expect(copilotPanel).toBeVisible({ timeout: 10_000 });

    await copilotPanel.getByRole("button", { name: "Speedrun" }).click();
    await copilotPanel.getByRole("button", { name: /1 · Nudge/i }).click();

    const pinBtn = copilotPanel.getByRole("button", { name: /Pin Aha! to Codex/i });
    await expect(pinBtn).toBeVisible({ timeout: 15_000 });
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await pinBtn.click();
    await expect(copilotPanel.getByRole("button", { name: /Pinned to Codex/i })).toBeVisible();
    await expect(page.getByLabel("Pinned Codex Aha recall")).toBeVisible();

    // Workbench Lab tab embeds the interactive Concept Lab in lessons
    const labTab = page.getByRole("tab", { name: "Lab" });
    await expect(labTab).toBeEnabled();
    await labTab.click();
    await expect(page.getByRole("region", { name: /Interactive lab:/i })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/session/quiz");
    await expect(page.getByRole("button", { name: "Open Co-Pilot" })).toHaveCount(0);
    const scratchBtn = page.getByRole("button", { name: "Scratchpad" });
    await expect(scratchBtn).toBeVisible({ timeout: 15_000 });
    if ((await scratchBtn.getAttribute("aria-pressed")) !== "true") {
      await scratchBtn.click();
    }
    await expect(page.getByRole("tab", { name: "Co-Pilot" })).toBeDisabled();
    await expect(page.getByRole("tab", { name: "Lab" })).toBeDisabled();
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

    // Click a visible Day-0 Sentinel Boss node card (Negatives) and verify folio opens with FIRe reach
    const negCard = page.getByRole("button", { name: /Negatives\. Integers/i }).first();
    await expect(negCard).toBeVisible({ timeout: 10_000 });
    await negCard.click();
    await expect(page.getByText(/FIRe reach:/i).first()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/Tier I Sentinel Boss Node/i).first()).toBeVisible();

    // Open Tier I Sentinel Boss checkpoint directly
    await page.goto("/session/quiz?tier=1&boss=1");
    await expect(page.getByLabel("Tier Sentinel 6-segment shield")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Phase I · Structural Shield/i)).toBeVisible();
    await expect(page.getByLabel("Fluency pace status")).toBeVisible();
    const synthesisTag = page.getByTestId("sentinel-synthesis-tag");
    await expect(synthesisTag).toBeVisible();
    await expect(synthesisTag).toHaveAttribute("data-synthesis-source", "synthesis");
    await expect(synthesisTag).toContainText("Cross-Concept Synthesis");
    await expect(synthesisTag).toContainText("Order of Ops");
    await expect(synthesisTag).toContainText("Factors & GCF/LCM");
    await expect(synthesisTag).toContainText("Negatives");

    // Opt-in Blitz toggle switches from Fluency Pace to countdown timer cleanly
    const blitzBtn = page.getByRole("button", { name: /^Blitz$/i });
    await expect(blitzBtn).toBeVisible();
    await blitzBtn.click();
    await expect(page.getByLabel("Blitz time remaining")).toBeVisible();
    await expect(page.getByRole("button", { name: "Open Co-Pilot" })).toHaveCount(0);
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Open Tier IX Calculus 1 Sentinel Boss checkpoint and verify live synthesis source
    await page.goto("/session/quiz?tier=9&boss=1");
    const t9Tag = page.getByTestId("sentinel-synthesis-tag");
    await expect(t9Tag).toBeVisible({ timeout: 15_000 });
    await expect(t9Tag).toHaveAttribute("data-synthesis-source", "synthesis");
    await expect(t9Tag).toContainText("Cross-Concept Synthesis");
    await expect(t9Tag).toContainText("Derivatives");
    await expect(page.getByRole("button", { name: "Open Co-Pilot" })).toHaveCount(0);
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
    await expect(page.getByText(/0\/90 Mastered/i)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Tier IX · CALCULUS I — 19 theorems sealed/i)).toBeVisible();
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
    const gate = page.getByRole("region", { name: /locked sector gate/i });
    await expect(gate).toBeVisible({ timeout: 15_000 });
    await expect(
      gate.getByRole("heading", { name: /Taylor & Maclaurin Polynomials and Power Series/i }),
    ).toBeVisible();
    await expect(gate.getByRole("link", { name: /test out via diagnostic/i })).toHaveAttribute(
      "href",
      "/diagnostic",
    );

    const nextPrereqLink = gate.getByRole("link", { name: /start place value/i });
    await expect(nextPrereqLink).toHaveAttribute("href", "/session/place-value");
    await nextPrereqLink.click();

    await expect(page).toHaveURL(/\/session\/place-value/, { timeout: 15_000 });
    await expect(page.getByRole("region", { name: /locked sector gate/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /start practice/i }).first()).toBeVisible({
      timeout: 15_000,
    });

    for (const specialRoute of ["/session/review", "/session/quiz", "/session/slips"]) {
      await page.goto(specialRoute);
      await expect(page.getByRole("region", { name: /locked sector gate/i })).toHaveCount(0);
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
      page.getByRole("region", { name: /prerequisite rescue side-quest/i }),
    ).toHaveCount(0);

    await page.getByRole("button", { name: /try a fresh twin to reclaim/i }).click();

    // Miss #2 (unassisted): inline 60s Prereq Rescue Side-Quest triggers automatically
    await expect(answerInput).toBeVisible({ timeout: 10_000 });
    await answerInput.fill("9999999");
    await answerInput.press("Enter");

    const rescue = page.getByRole("region", { name: /prerequisite rescue side-quest/i });
    await expect(rescue).toBeVisible({ timeout: 10_000 });
    await expect(rescue.getByText(/Rep 1 of 2/i)).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Solve Rep 1 and Rep 2 cleanly using the rescue choices
    for (let rep = 1; rep <= 2; rep += 1) {
      const choiceButtons = rescue.locator("button[aria-label^='Choose ']");
      const count = await choiceButtons.count();
      for (let i = 0; i < count; i += 1) {
        if (rep === 1 && (await rescue.getByText(/Rep 2 of 2/i).isVisible().catch(() => false))) {
          break;
        }
        if (rep === 2 && (await rescue.getByText(/Foundation Locked/i).isVisible().catch(() => false))) {
          break;
        }
        await choiceButtons.nth(i).click();
        await page.waitForTimeout(120);
      }
    }

    await expect(rescue.getByText(/Foundation Locked · \+8 XP Rescue/i)).toBeVisible({
      timeout: 10_000,
    });
    await rescue.getByRole("button", { name: /return to fresh twin/i }).click();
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
    await expect(page.getByText(/of 42 Labs Unlocked/i)).toBeVisible({ timeout: 15_000 });

    // Open an initially unlocked Tier 1 lab (Number Line) and verify its 30s Playable Mission bar
    await page.getByRole("button", { name: /open lab/i }).first().click();
    const missionBar = page.getByRole("region", { name: /playable lab mission/i });
    await expect(missionBar).toBeVisible({ timeout: 10_000 });
    await expect(missionBar.getByText(/30s Mission/i)).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Return to gallery, enable Peek All Labs, and open a Tier 4 Wave 5B lab (Exponents & Roots)
    await page.getByRole("button", { name: /back to gallery/i }).click();
    await page.getByRole("switch", { name: /peek all labs/i }).click();
    await page.getByRole("button", { name: /^Next$/i }).click();
    const expCard = page.locator("article[aria-label='Exponents & Roots']");
    await expect(expCard).toBeVisible({ timeout: 10_000 });
    await expCard.getByRole("button", { name: /open lab/i }).click();

    await expect(page.getByRole("region", { name: /interactive lab: exponent & power laws/i })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByRole("region", { name: /playable lab mission/i })).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Open a Wave 6B lab (Complex Plane) directly via peek deep-link
    await page.goto("/labs?lab=complex-numbers&peek=1");
    await expect(
      page.getByRole("region", { name: /interactive lab: complex plane/i }),
    ).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole("region", { name: /playable lab mission/i })).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Open a Wave 7A lab (Inequality Rays & |x - c| Distance) directly via peek deep-link
    await page.goto("/labs?lab=linear-inequalities&peek=1");
    await expect(
      page.getByRole("region", { name: /interactive lab: inequality rays/i }),
    ).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole("region", { name: /playable lab mission/i })).toBeVisible();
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

    await page.goto("/map?view=tree");
    const statusFilter = page.getByLabel("Status filter");
    await expect(statusFilter).toBeVisible({ timeout: 15_000 });
    await statusFilter.selectOption("has-lab");

    // Click lab-backed Tier 1 node (Negatives) and jump straight into its Concept Lab
    const negCard = page.getByRole("button", { name: /Negatives\. Integers/i }).first();
    await expect(negCard).toBeVisible({ timeout: 10_000 });
    await negCard.click();

    const openLabLink = page.getByRole("link", { name: /Open Concept Lab/i }).first();
    await expect(openLabLink).toBeVisible({ timeout: 10_000 });
    await expect(openLabLink).toContainText("1/3 Missions");
    await openLabLink.click();

    await expect(page).toHaveURL(/\/labs\?lab=integers-negatives/, { timeout: 15_000 });
    await expect(page.getByRole("region", { name: /playable lab mission/i })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Return to gallery and confirm total X / 93 Missions and per-lab X/3 Missions badges
    await page.getByRole("button", { name: /back to gallery/i }).click();
    await expect(page.getByTestId("labs-missions-total")).toContainText("2 / 126 Missions");
    await expect(page.getByTestId("lab-mission-badge-integers-negatives")).toContainText(
      "1/3 Missions",
    );

    // Verify calm frontier Lab Mission chip on /today
    await page.goto("/today");
    const todayChip = page.getByTestId("today-lab-mission-chip");
    await expect(todayChip).toBeVisible({ timeout: 15_000 });
    await expect(todayChip).toContainText(/Lab Mission/i);
    await expect(todayChip).toContainText("1/3 Missions");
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
    await expect(misconceptions).toContainText("Top Recurring Misconceptions");
    await expect(misconceptions).toContainText("2× open");
    await expect(
      misconceptions.getByRole("link", { name: /Repair Drill/i }),
    ).toHaveAttribute("href", "/session/integers-negatives");
    await expect(
      misconceptions.getByRole("link", { name: /Open Concept Lab/i }),
    ).toHaveAttribute("href", "/labs?lab=integers-negatives");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/character");
    const labMissionsCard = page.getByTestId("character-lab-missions");
    await expect(labMissionsCard).toBeVisible({ timeout: 15_000 });
    await expect(labMissionsCard).toContainText("2 / 126");

    const prereqCard = page.getByTestId("character-prereq-health");
    await expect(prereqCard).toBeVisible();
    await expect(prereqCard).toContainText("Prerequisite Mastery Health");
    await expect(prereqCard).toContainText("50%");
    await expect(prereqCard).toContainText("Refresh Due");
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("Foundations → Calculus 1 Mastery Spine tracks Tiers I–IX on /character and toggles non-destructively on /map", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/character");
    const charSpine = page.getByTestId("character-mastery-spine");
    await expect(charSpine).toBeVisible({ timeout: 15_000 });
    await expect(charSpine).toContainText("Foundations → Calculus 1 Spine");
    await expect(charSpine).toContainText("0 / 82 Mastered");
    const orbitPulse = page.getByTestId("character-orbit-pulse-14d");
    await expect(orbitPulse).toBeVisible();
    await expect(orbitPulse).toContainText("14-Day Orbit Pulse");

    // Focus Tier IX and deep-link straight to /map?view=tree&spine=1&tier=9
    await page.getByTestId("character-spine-tier-9").click();
    const openTierMap = page.getByRole("link", { name: /Open Tier IX on Map/i });
    await expect(openTierMap).toHaveAttribute("href", "/map?view=tree&spine=1&tier=9");
    await openTierMap.click();

    await expect(page).toHaveURL(/\/map\?view=tree&spine=1&tier=9/, { timeout: 15_000 });
    const mapSpine = page.getByTestId("map-mastery-spine");
    await expect(mapSpine).toBeVisible({ timeout: 15_000 });
    await expect(mapSpine).toContainText("0/82");
    const spineToggle = page.getByTestId("map-spine-focus-toggle");
    await expect(spineToggle).toHaveAttribute("aria-checked", "true");
    await expect(page.getByText(/0\/82 Mastered/i)).toBeVisible();

    // Toggling Spine I–IX off restores full 90-node readout non-destructively
    await spineToggle.click();
    await expect(spineToggle).toHaveAttribute("aria-checked", "false");
    await expect(page.getByText(/0\/90 Mastered/i)).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // /today displays the Foundations → Calculus 1 Spine Pulse ribbon cleanly
    await page.goto("/today");
    const todaySpine = page.getByTestId("today-spine-pulse");
    await expect(todaySpine).toBeVisible({ timeout: 15_000 });
    await expect(todaySpine).toContainText("Spine I–IX");
    await expect(todaySpine).toContainText("0/82");
    await expect(todaySpine).toHaveAttribute("href", "/map?view=tree&spine=1&tier=1");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Wave 10A Calculus 1 Reverse-Transfer Hub & Wave 10B Calculus 1 Bridge render cleanly with zero KaTeX errors
    await page.goto("/session/lhopital-indeterminate-limits?mode=review&transfer=1");
    const w10TransferTag = page.getByTestId("session-transfer-tag");
    await expect(w10TransferTag).toBeVisible({ timeout: 15_000 });
    await expect(w10TransferTag).toHaveAttribute("data-transfer-source", "transfer");
    await expect(w10TransferTag).toContainText("Structural Transfer");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/session/definite-integrals?mode=review&bridge=bridge-area-to-definite-integrals");
    const w10BridgeTag = page.getByTestId("session-transfer-tag");
    await expect(w10BridgeTag).toBeVisible({ timeout: 15_000 });
    await expect(w10BridgeTag).toHaveAttribute("data-transfer-source", "bridge");
    await expect(w10BridgeTag).toContainText("Calculus 1 Bridge");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Wave 11 Reverse-Transfer Hubs (Tier VII Bayes + Tier IX MVT) render cleanly with zero KaTeX errors
    await page.goto("/session/conditional-probability-bayes?mode=review&transfer=1");
    const w11BayesTag = page.getByTestId("session-transfer-tag");
    await expect(w11BayesTag).toBeVisible({ timeout: 15_000 });
    await expect(w11BayesTag).toHaveAttribute("data-transfer-source", "transfer");
    await expect(w11BayesTag).toContainText("Structural Transfer");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/session/mean-value-theorem-curve-sketching?mode=review&transfer=1");
    const w11MvtTag = page.getByTestId("session-transfer-tag");
    await expect(w11MvtTag).toBeVisible({ timeout: 15_000 });
    await expect(w11MvtTag).toHaveAttribute("data-transfer-source", "transfer");
    await expect(w11MvtTag).toContainText("Structural Transfer");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Sprint 9A: Whisper-Clean Transfer & Bridge visibility across /character, /map filters, and /today
    await page.goto("/character");
    const charTransfer = page.getByTestId("character-transfer-bridges");
    await expect(charTransfer).toBeVisible({ timeout: 15_000 });
    await expect(charTransfer).toContainText("Structural Transfer Hubs");
    await expect(charTransfer).toContainText("82");
    await expect(charTransfer).toContainText("Calculus 1 Bridges");
    await expect(charTransfer).toContainText("15");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/map?view=tree&filter=has-transfer");
    await expect(page.getByLabel("Status filter")).toHaveValue("has-transfer");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/today");
    const depthChip = page.getByTestId("today-transfer-bridge-chip");
    await expect(depthChip).toBeVisible({ timeout: 15_000 });
    await expect(depthChip).toContainText("0/82 Hubs · 0/15 Bridges");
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

    await page.goto("/session/order-of-ops?mode=review&transfer=1");
    await expect(page.getByTestId("session-transfer-tag")).toBeVisible({ timeout: 15_000 });

    // Switch to Choices mode and solve until 3 correct complete the Transfer sitting
    await page.getByRole("button", { name: /^Choices$/i }).click();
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
    await expect(depthCleared).toContainText("Transfer Cleared");
    await expect(depthCleared).toContainText("1 / 82 Structural Transfer Hubs cleared");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Reload and verify completion persists in localStorage and across /character, /map, /review, /today
    await page.reload();
    const persistedTransfer = await page.evaluate(() => {
      const raw = window.localStorage.getItem("deltamu_state_v1");
      if (!raw) return null;
      const parsed = JSON.parse(raw) as {
        completedTransfers?: Record<string, { completions: number; bestAccuracyPct: number }>;
      };
      return parsed.completedTransfers?.["order-of-ops"] ?? null;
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
    const oopNode = page.getByRole("button", { name: /Order of Ops|Order of Operations/i }).first();
    await expect(oopNode).toBeVisible({ timeout: 15_000 });
    await oopNode.click();
    const folioTransfer = page.getByTestId("map-folio-transfer-link").first();
    await expect(folioTransfer).toBeVisible({ timeout: 10_000 });
    await expect(folioTransfer).toHaveAttribute("data-completed", "true");
    await expect(folioTransfer).toContainText(/Cleared · \d+%/);
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/review");
    const reviewDepth = page.getByTestId("review-depth-suggestions");
    await expect(reviewDepth).toBeVisible({ timeout: 15_000 });
    await expect(reviewDepth).toContainText("1/82 Transfers · 0/15 Bridges");
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.goto("/today");
    const todayChip = page.getByTestId("today-transfer-bridge-chip");
    await expect(todayChip).toBeVisible({ timeout: 15_000 });
    await expect(todayChip).toContainText("1/82 Hubs · 0/15 Bridges");
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });
});
