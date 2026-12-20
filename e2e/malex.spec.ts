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
    await page.goto("/session/place-value");
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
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

    await page.goto("/session/two-step-equations");
    const jumpBtn = page.getByRole("button", { name: /jump to practice|start mastery practice|start practice/i }).first();
    if (await jumpBtn.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await jumpBtn.click();
    }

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

    await page.goto("/session/quiz");
    await expect(page.getByRole("button", { name: "Open Co-Pilot" })).toHaveCount(0);
    const scratchBtn = page.getByRole("button", { name: "Scratchpad" });
    await expect(scratchBtn).toBeVisible({ timeout: 15_000 });
    if ((await scratchBtn.getAttribute("aria-pressed")) !== "true") {
      await scratchBtn.click();
    }
    await expect(page.getByRole("tab", { name: "Co-Pilot" })).toBeDisabled();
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

    // Opt-in Blitz toggle switches from Fluency Pace to countdown timer cleanly
    const blitzBtn = page.getByRole("button", { name: /^Blitz$/i });
    await expect(blitzBtn).toBeVisible();
    await blitzBtn.click();
    await expect(page.getByLabel("Blitz time remaining")).toBeVisible();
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
});
