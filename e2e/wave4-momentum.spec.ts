import { expect, test, type Page } from "@playwright/test";

const JARGON_RE = /\b(FSRS|FIRe|Frontier|Tier\s+\d+)\b/i;

async function attachErrorCollectors(page: Page) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (text.includes("_next/webpack-hmr")) return;
    consoleErrors.push(text);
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

async function assertCleanSurface(page: Page) {
  await expect(page.locator(".katex-error")).toHaveCount(0);
  const metrics = await page.evaluate(() => {
    const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    const main = document.querySelector("main");
    const text = main?.innerText ?? "";
    const strayDollarMatches = text.match(/\$\$|\$[A-Za-z\\]/g) ?? [];
    return {
      overflow,
      strayDollarCount: strayDollarMatches.length,
      mainText: text,
    };
  });
  expect(metrics.overflow, "Zero horizontal overflow").toBeLessThanOrEqual(1);
  expect(metrics.strayDollarCount, "Zero stray unrendered TeX delimiters").toBe(0);
  expect(metrics.mainText, "Zero internal jargon leaks").not.toMatch(JARGON_RE);
}

async function assertSingleFocusBorder(page: Page, ariaLabel: string) {
  const input = page.getByRole("textbox", { name: ariaLabel });
  await expect(input).toBeVisible({ timeout: 15_000 });
  await input.focus();
  const focusMetrics = await page.evaluate((label) => {
    const el = document.querySelector<HTMLElement>(
      `input[aria-label="${label}"], [role="textbox"][aria-label="${label}"]`,
    );
    const host = el?.closest<HTMLElement>('[data-testid="math-input-box"], .atelier-focus-host') ?? null;
    const inputStyle = el ? getComputedStyle(el) : null;
    const hostStyle = host ? getComputedStyle(host) : null;
    return {
      hasInput: Boolean(el),
      hasHost: Boolean(host),
      inputOutlineStyle: inputStyle?.outlineStyle ?? "",
      inputOutlineWidth: parseFloat(inputStyle?.outlineWidth ?? "0"),
      inputBoxShadow: inputStyle?.boxShadow ?? "none",
      hostBoxShadow: hostStyle?.boxShadow ?? "none",
    };
  }, ariaLabel);
  expect(focusMetrics.hasInput).toBe(true);
  expect(focusMetrics.hasHost).toBe(true);
  expect(
    focusMetrics.inputOutlineStyle === "none" || focusMetrics.inputOutlineWidth === 0,
  ).toBe(true);
  expect(focusMetrics.inputBoxShadow).toBe("none");
  expect(focusMetrics.hostBoxShadow).not.toBe("none");
}

async function assertHarmonizedKatexScale(page: Page, stemTestId: string) {
  const ratio = await page.evaluate((testId) => {
    const stem = document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
    const katex = stem?.querySelector<HTMLElement>(".katex") ?? null;
    if (!stem || !katex) return null;
    const stemSize = parseFloat(getComputedStyle(stem).fontSize);
    const katexSize = parseFloat(getComputedStyle(katex).fontSize);
    return katexSize / stemSize;
  }, stemTestId);
  if (ratio !== null) {
    expect(ratio).toBeGreaterThanOrEqual(0.92);
    expect(ratio).toBeLessThanOrEqual(1.12);
  }
}

function evalSimpleOrderOfOpsTex(tex: string): number {
  const normalized = tex
    .replace(/\\times|\\cdot/g, "*")
    .replace(/\\div/g, "/")
    .replace(/\s+/g, "");
  const parenPowMatch = normalized.match(/^\((\d+)\+(\d+)\)\^2-(\d+)$/);
  if (parenPowMatch) {
    const sum = Number(parenPowMatch[1]) + Number(parenPowMatch[2]);
    return sum * sum - Number(parenPowMatch[3]);
  }
  const addMulMatch = normalized.match(/^(\d+)\+(\d+)\*(\d+)$/);
  if (addMulMatch) {
    return Number(addMulMatch[1]) + Number(addMulMatch[2]) * Number(addMulMatch[3]);
  }
  const parenMulMatch = normalized.match(/^\((\d+)\+(\d+)\)\*(\d+)$/);
  if (parenMulMatch) {
    return (Number(parenMulMatch[1]) + Number(parenMulMatch[2])) * Number(parenMulMatch[3]);
  }
  const parenMulSubMatch = normalized.match(/^\((\d+)\+(\d+)\)\*(\d+)-(\d+)$/);
  if (parenMulSubMatch) {
    return (
      (Number(parenMulSubMatch[1]) + Number(parenMulSubMatch[2])) * Number(parenMulSubMatch[3]) -
      Number(parenMulSubMatch[4])
    );
  }
  const addMulSubMatch = normalized.match(/^(\d+)\+(\d+)\*(\d+)-(\d+)$/);
  if (addMulSubMatch) {
    return (
      Number(addMulSubMatch[1]) +
      Number(addMulSubMatch[2]) * Number(addMulSubMatch[3]) -
      Number(addMulSubMatch[4])
    );
  }
  throw new Error(`Unsupported order-of-ops TeX expression: ${tex}`);
}

test.describe("Wave 4 — Completion Momentum, Deep-Study Craft & Instant Navigation", () => {
  test("Session completion cascade: daily XP glide, refreshed skills, unlocked topics & hover-preloaded Next Step handoff", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    const collectors = await attachErrorCollectors(page);

    await page.addInitScript(() => {
      if (window.localStorage.getItem("__wave4_completion_seeded")) return;
      window.localStorage.setItem("__wave4_completion_seeded", "1");
      const now = Date.now();
      const tenDaysAgo = now - 10 * 86_400_000;
      const yesterday = now - 86_400_000;
      window.localStorage.setItem(
        "deltamu_state_v1",
        JSON.stringify({
          version: 1,
          dailyGoalXp: 50,
          diagnosticCompletedAt: tenDaysAgo,
          mastery: {
            "place-value": {
              nodeId: "place-value",
              status: "mastered",
              masteryScore: 100,
              stabilityDays: 4,
              reps: 4,
              lapses: 0,
              lastReviewedAt: tenDaysAgo,
              dueAt: yesterday,
              avgResponseMs: 6200,
              updatedAt: tenDaysAgo,
              everMastered: true,
            },
            "multi-digit-ops": {
              nodeId: "multi-digit-ops",
              status: "mastered",
              masteryScore: 100,
              stabilityDays: 4,
              reps: 4,
              lapses: 0,
              lastReviewedAt: tenDaysAgo,
              dueAt: yesterday,
              avgResponseMs: 6800,
              updatedAt: tenDaysAgo,
              everMastered: true,
            },
            "integers-negatives": {
              nodeId: "integers-negatives",
              status: "mastered",
              masteryScore: 100,
              stabilityDays: 14,
              reps: 4,
              lapses: 0,
              lastReviewedAt: now - 3_600_000,
              dueAt: now + 10 * 86_400_000,
              avgResponseMs: 5800,
              updatedAt: now - 3_600_000,
              everMastered: true,
            },
            "order-of-ops": {
              nodeId: "order-of-ops",
              status: "learning",
              masteryScore: 88,
              stabilityDays: 1,
              reps: 3,
              lapses: 0,
              lastReviewedAt: now - 600_000,
              dueAt: now,
              avgResponseMs: 7000,
              updatedAt: now - 600_000,
              everMastered: false,
            },
          },
          events: [
            {
              id: "ev-wave4-seed-1",
              nodeId: "integers-negatives",
              correct: true,
              responseMs: 5500,
              xpDelta: 20,
              at: now - 1_800_000,
              mode: "lesson",
            },
          ],
          mistakeHistory: [],
          lifetimeXp: 180,
          earnedBadges: {},
          updatedAt: now,
        }),
      );
    });

    await page.goto("/session/order-of-ops");
    const startBtn = page.getByRole("button", { name: /start practice/i }).first();
    await expect(startBtn).toBeVisible({ timeout: 15_000 });
    await startBtn.click();

    const stem = page.getByTestId("session-problem-stem");
    await expect(stem).toBeVisible({ timeout: 15_000 });
    const tex = (await stem.locator('annotation[encoding="application/x-tex"]').first().textContent()) ?? "";
    const expectedAnswer = String(evalSimpleOrderOfOpsTex(tex));

    await page.getByRole("textbox", { name: "Answer input" }).fill(expectedAnswer);
    await page.getByTestId("session-check-btn").click();

    const nextBtn = page.getByTestId("session-next-problem-btn");
    await expect(nextBtn).toBeVisible({ timeout: 10_000 });
    await expect(nextBtn).toContainText(/finish session/i);
    await nextBtn.click();

    // Completion sheet with daily XP glide, refreshed earlier skills, unlocked topics, and 1-tap handoff
    await expect(page.getByTestId("completion-daily-progress")).toBeVisible({ timeout: 15_000 });
    const progressBar = page.getByRole("progressbar", { name: "Daily XP progress" });
    await expect(progressBar).toBeVisible();
    const xpNow = Number(await progressBar.getAttribute("aria-valuenow"));
    expect(xpNow).toBeGreaterThanOrEqual(30);

    await expect(page.getByTestId("session-refreshed-skills")).toBeVisible();
    await expect(page.getByTestId("completion-unlocked-next")).toBeVisible();
    await expect(page.getByTestId("completion-unlocked-next")).toContainText(/Signed Ops/i);

    const nextStep = page.getByTestId("completion-next-step");
    await expect(nextStep).toBeVisible();
    const nextHref = await nextStep.getAttribute("href");
    expect(nextHref).toMatch(/^\/session\//);
    await assertCleanSurface(page);

    // Hover to warm prefetch and click straight into the next recommended session
    await nextStep.hover();
    await nextStep.click();
    await expect(page).toHaveURL(/\/session\//, { timeout: 15_000 });
    await expect(page.getByRole("main")).toBeVisible({ timeout: 15_000 });
    await assertCleanSurface(page);

    expect(await collectors.getCspViolations()).toEqual([]);
    expect(collectors.consoleErrors).toEqual([]);
    expect(collectors.pageErrors).toEqual([]);
  });

  test("Diagnostic mobile 375x812 above-the-fold craft, single focus ring & Fog-of-War reveal launch", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 375, height: 812 });
    const collectors = await attachErrorCollectors(page);

    await page.goto("/diagnostic");
    const stem = page.getByTestId("diagnostic-problem-stem");
    await expect(stem).toBeVisible({ timeout: 15_000 });
    await assertCleanSurface(page);
    await assertHarmonizedKatexScale(page, "diagnostic-problem-stem");
    await assertSingleFocusBorder(page, "Your answer");

    const submitBtn = page.getByTestId("diagnostic-submit-btn");
    await expect(submitBtn).toBeVisible();
    const submitBox = await submitBtn.boundingBox();
    expect(submitBox).not.toBeNull();
    expect(submitBox!.height).toBeGreaterThanOrEqual(44);
    expect(submitBox!.y + submitBox!.height).toBeLessThanOrEqual(812);

    // Walk placement cleanly via "I haven't learned this yet" until Fog-of-War Reveal renders
    for (let i = 0; i < 10; i += 1) {
      const reveal = page.getByTestId("fog-of-war-reveal");
      if (await reveal.isVisible().catch(() => false)) break;
      const skipBtn = page.getByRole("button", { name: /haven.?t learned this yet/i });
      await expect(skipBtn).toBeVisible({ timeout: 10_000 });
      await skipBtn.click();
      await page.waitForTimeout(260);
    }

    const fogReveal = page.getByTestId("fog-of-war-reveal");
    await expect(fogReveal).toBeVisible({ timeout: 15_000 });
    await expect(page.getByLabel("Placement progress map")).toBeVisible();
    await expect(page.getByTestId("fog-unit-progress")).toBeVisible();
    await assertCleanSurface(page);

    const startFirstLesson = page.getByTestId("diagnostic-start-first-lesson");
    await expect(startFirstLesson).toBeVisible();
    const launchBox = await startFirstLesson.boundingBox();
    expect(launchBox).not.toBeNull();
    expect(launchBox!.height).toBeGreaterThanOrEqual(44);

    await startFirstLesson.click();
    await expect(page).toHaveURL(/\/session\//, { timeout: 15_000 });
    await assertCleanSurface(page);

    expect(await collectors.getCspViolations()).toEqual([]);
    expect(collectors.consoleErrors).toEqual([]);
    expect(collectors.pageErrors).toEqual([]);
  });

  test("Multi-Step Synthesis (desktop dark) & Flaw Clinic (mobile 375x812) Atelier craft, flattened feedback & momentum handoff", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    const collectors = await attachErrorCollectors(page);

    await page.addInitScript(() => {
      if (window.localStorage.getItem("__wave4_deep_study_seeded")) return;
      window.localStorage.setItem("__wave4_deep_study_seeded", "1");
      window.localStorage.setItem("theme", "dark");
      const now = Date.now();
      const mastery: Record<string, unknown> = {};
      for (const id of [
        "place-value",
        "multi-digit-ops",
        "order-of-ops",
        "factors-multiples",
        "integers-negatives",
      ]) {
        mastery[id] = {
          nodeId: id,
          status: "mastered",
          masteryScore: 100,
          stabilityDays: 14,
          reps: 4,
          lapses: 0,
          lastReviewedAt: now - 3_600_000,
          dueAt: now + 10 * 86_400_000,
          avgResponseMs: 6000,
          updatedAt: now - 3_600_000,
          everMastered: true,
        };
      }
      window.localStorage.setItem(
        "deltamu_state_v1",
        JSON.stringify({
          version: 1,
          dailyGoalXp: 50,
          diagnosticCompletedAt: now - 86_400_000,
          mastery,
          events: [],
          mistakeHistory: [],
          lifetimeXp: 240,
          earnedBadges: {},
          updatedAt: now,
        }),
      );
    });

    // 1. Multi-Step Synthesis in Desktop Dark Mode
    await page.goto("/session/multistep/ms-t1-integer-elevation-shift");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark", { timeout: 15_000 });
    await expect(page.getByTestId("multistep-setup")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("multistep-part-stem")).toBeVisible();
    await assertCleanSurface(page);
    await assertHarmonizedKatexScale(page, "multistep-part-stem");
    await assertSingleFocusBorder(page, "Answer input for Part (a)");

    const parseElevationChain = async () => {
      const texParts = await page
        .getByTestId("multistep-setup")
        .locator('annotation[encoding="application/x-tex"]')
        .allTextContents();
      expect(texParts.length).toBeGreaterThanOrEqual(3);
      const startDepth = Math.abs(Number(texParts[0]!.trim()));
      const rise = Number(texParts[1]!.trim());
      const drop = Number(texParts[2]!.trim());
      const noon = -startDepth + rise;
      const dusk = noon - drop;
      return { startDepth, noon, dusk };
    };

    // Wrong answer on Part (a) -> flattened feedback + Ask Tutor + fresh variation
    await page.getByLabel("Answer input for Part (a)").fill("-999");
    await page.getByTestId("multistep-check-btn").click();
    const msMiss = page.getByTestId("multistep-feedback");
    await expect(msMiss).toHaveAttribute("data-correct", "false");
    await expect(msMiss).toContainText("Where it slipped");
    await expect(msMiss.getByRole("button", { name: /ask tutor/i })).toBeVisible();
    await assertCleanSurface(page);

    await page.getByTestId("multistep-fresh-variation-btn").click();
    await expect(page.getByTestId("multistep-feedback")).toHaveCount(0);

    const chain = await parseElevationChain();
    await page.getByLabel("Answer input for Part (a)").fill(String(chain.startDepth));
    await page.getByTestId("multistep-check-btn").click();
    await expect(page.getByTestId("multistep-feedback")).toHaveAttribute("data-correct", "true");
    await page.getByTestId("multistep-next-part-btn").click();

    await expect(page.getByTestId("multistep-carry-forward")).toContainText("Part (a)");
    await page.getByLabel("Answer input for Part (b)").fill(String(chain.noon));
    await page.getByTestId("multistep-check-btn").click();
    await expect(page.getByTestId("multistep-feedback")).toHaveAttribute("data-correct", "true");
    await page.getByTestId("multistep-next-part-btn").click();

    await expect(page.getByTestId("multistep-carry-forward")).toContainText("Part (b)");
    await page.getByLabel("Answer input for Part (c)").fill(String(chain.dusk));
    await page.getByTestId("multistep-check-btn").click();
    await expect(page.getByTestId("multistep-feedback")).toHaveAttribute("data-correct", "true");
    await page.getByTestId("multistep-next-part-btn").click();

    await expect(page.getByTestId("multistep-complete")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("completion-daily-progress")).toBeVisible();
    await expect(page.getByTestId("completion-next-step")).toBeVisible();
    await assertCleanSurface(page);

    // 2. Flaw Clinic in Mobile 375x812 Light Mode
    await page.evaluate(() => {
      window.localStorage.setItem("theme", "light");
      document.documentElement.classList.remove("dark");
      document.documentElement.setAttribute("data-theme", "light");
    });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/session/clinic/clinic-pemdas-left-to-right");
    await expect(page.getByTestId("clinic-problem-statement")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("clinic-notebook-sheet")).toBeVisible();
    await assertCleanSurface(page);
    await assertHarmonizedKatexScale(page, "clinic-problem-statement");

    const line1Btn = page.getByTestId("clinic-line-1");
    const line1Box = await line1Btn.boundingBox();
    expect(line1Box).not.toBeNull();
    expect(line1Box!.height).toBeGreaterThanOrEqual(44);

    // Tap Line 2 first (not the flaw), then tap Line 1 (flawed line)
    await page.getByTestId("clinic-line-2").click();
    await line1Btn.click();

    await expect(page.getByTestId("clinic-repair-stem")).toBeVisible({ timeout: 10_000 });
    await assertSingleFocusBorder(page, "Repair answer input");

    // Wrong repair answer -> flattened feedback panel with Where it slipped & Ask Tutor
    await page.getByLabel("Repair answer input").fill("999");
    await page.getByTestId("clinic-check-btn").click();
    const clinicMiss = page.getByTestId("clinic-feedback");
    await expect(clinicMiss).toHaveAttribute("data-correct", "false");
    await expect(clinicMiss).toContainText("Where it slipped");
    await expect(clinicMiss.getByRole("button", { name: /ask tutor/i })).toBeVisible();
    await assertCleanSurface(page);

    // Fresh variation -> solve exact expression cleanly
    await page.getByTestId("clinic-fresh-variation-btn").click();
    await expect(page.getByTestId("clinic-line-1")).toBeVisible({ timeout: 10_000 });
    const clinicTex =
      (await page
        .getByTestId("clinic-problem-statement")
        .locator('annotation[encoding="application/x-tex"]')
        .first()
        .textContent()) ?? "";
    const expectedClinicAnswer = String(evalSimpleOrderOfOpsTex(clinicTex));

    await page.getByTestId("clinic-line-1").click();
    await page.getByLabel("Repair answer input").fill(expectedClinicAnswer);
    await page.getByTestId("clinic-check-btn").click();
    await expect(page.getByTestId("clinic-feedback")).toHaveAttribute("data-correct", "true");
    await page.getByTestId("clinic-finish-btn").click();

    await expect(page.getByTestId("clinic-complete")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("completion-daily-progress")).toBeVisible();
    const clinicNext = page.getByTestId("completion-next-step");
    await expect(clinicNext).toBeVisible();
    const clinicNextBox = await clinicNext.boundingBox();
    expect(clinicNextBox).not.toBeNull();
    expect(clinicNextBox!.height).toBeGreaterThanOrEqual(44);
    await assertCleanSurface(page);

    expect(await collectors.getCspViolations()).toEqual([]);
    expect(collectors.consoleErrors).toEqual([]);
    expect(collectors.pageErrors).toEqual([]);
  });

  test("Concept Lab Guided Checks all-complete Practice cue, supercharged Cmd+K palette & Atelier 404 recovery", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 375, height: 812 });
    const collectors = await attachErrorCollectors(page);

    await page.addInitScript(() => {
      if (window.localStorage.getItem("__wave4_labs_cmdk_seeded")) return;
      window.localStorage.setItem("__wave4_labs_cmdk_seeded", "1");
      const now = Date.now();
      const tenDaysAgo = now - 10 * 86_400_000;
      const yesterday = now - 86_400_000;
      window.localStorage.setItem(
        "deltamu_state_v1",
        JSON.stringify({
          version: 1,
          dailyGoalXp: 50,
          diagnosticCompletedAt: tenDaysAgo,
          mastery: {
            "place-value": {
              nodeId: "place-value",
              status: "mastered",
              masteryScore: 100,
              stabilityDays: 4,
              reps: 4,
              lapses: 0,
              lastReviewedAt: tenDaysAgo,
              dueAt: yesterday,
              avgResponseMs: 6000,
              updatedAt: tenDaysAgo,
              everMastered: true,
            },
          },
          events: [],
          mistakeHistory: [],
          lifetimeXp: 90,
          earnedBadges: {},
          updatedAt: now,
        }),
      );
      window.localStorage.setItem(
        "malex_lab_missions_v1",
        JSON.stringify(["number-line-warm-up", "number-line-target"]),
      );
    });

    // 1. Mobile 375x812 Concept Lab: Guided Checks header clarity + live 3/3 completion -> Practice This Topic CTA
    await page.goto("/labs?lab=integers-negatives");
    await expect(page.getByTestId("lab-guided-checks-header")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("lab-guided-checks-progress")).toContainText("2/3 done");
    await assertCleanSurface(page);

    // Select Check 3 (Mastery) on the 3-up mobile selector and verify >= 44px touch target
    const masteryBtn = page.getByRole("button", { name: /3\s*·\s*Mastery/i });
    await expect(masteryBtn).toBeVisible();
    const masteryBox = await masteryBtn.boundingBox();
    expect(masteryBox).not.toBeNull();
    expect(masteryBox!.height).toBeGreaterThanOrEqual(44);
    await masteryBtn.click();

    // Solve Check 3 live via the Signed jump slider (-6 + 10 = 4)
    const jumpSlider = page.locator("#lab-line-jump");
    await expect(jumpSlider).toBeVisible();
    await jumpSlider.fill("10");

    await expect(page.getByTestId("lab-guided-checks-progress")).toContainText("3/3 done", {
      timeout: 10_000,
    });
    await expect(page.getByTestId("lab-all-checks-complete")).toBeVisible();
    const practiceCta = page.getByTestId("lab-practice-topic-cta");
    await expect(practiceCta).toBeVisible();
    await expect(practiceCta).toHaveAttribute("href", "/session/integers-negatives");
    const ctaBox = await practiceCta.boundingBox();
    expect(ctaBox).not.toBeNull();
    expect(ctaBox!.height).toBeGreaterThanOrEqual(44);
    await assertCleanSurface(page);

    await practiceCta.hover();
    await practiceCta.click();
    await expect(page).toHaveURL(/\/session\/integers-negatives/, { timeout: 15_000 });
    await assertCleanSurface(page);

    // 2. Supercharged Cmd+K Command Palette on Desktop (light -> Petal -> Dark -> Minimal Ink + 90 topics + 42 visuals + Due review)
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/today");
    await expect(page.getByTestId("today-header")).toBeVisible({ timeout: 15_000 });

    const desktopSearchTrigger = page.locator('button[aria-label="Search ⌘K"]:visible').first();
    await desktopSearchTrigger.click();
    const dialog = page.getByRole("dialog", { name: "Command palette" });
    await expect(dialog).toBeVisible();
    const searchbox = page.getByRole("searchbox", { name: "Search commands and concepts" });
    await expect(searchbox).toBeFocused();

    // Due review appears immediately at top of empty-query list
    await expect(dialog).toContainText("Due for review");
    await expect(dialog).toContainText("Place Value");

    // Search across all 42 Interactive Visuals
    await searchbox.fill("Unit Circle");
    await expect(dialog).toContainText("Interactive visuals");
    await expect(dialog).toContainText("Unit Circle & Radian Measure");

    // Search across all 90 curriculum topics (Unit 10)
    await searchbox.fill("Eigenvalues");
    await expect(dialog).toContainText("Eigenvalues & Linear Transformations");

    // Switch palette to Petal Blush directly from Cmd+K
    await searchbox.fill("Petal");
    await dialog.getByTestId("appearance-palette-petal").click();
    await expect(dialog).toBeHidden();
    await expect(page.locator("html")).toHaveAttribute("data-palette", "petal");

    // Toggle Dark Mode directly from Cmd+K
    await page.keyboard.press("Meta+k");
    await expect(dialog).toBeVisible();
    await searchbox.fill("dark mode");
    await dialog.getByTestId("appearance-theme-toggle").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await assertCleanSurface(page);

    // Switch palette to Minimal Ink directly from Cmd+K
    await desktopSearchTrigger.click();
    await expect(dialog).toBeVisible();
    await searchbox.fill("Minimal Ink");
    await dialog.getByTestId("appearance-palette-minimal").click();
    await expect(page.locator("html")).toHaveAttribute("data-palette", "minimal");
    await assertCleanSurface(page);

    // Escape closes dialog and restores focus to trigger
    await desktopSearchTrigger.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(desktopSearchTrigger).toBeFocused();

    // 3. Mobile 375x812 Cmd+K + Atelier 404 recovery page
    await page.setViewportSize({ width: 375, height: 812 });
    const mobileSearchTrigger = page.locator('button[aria-label="Search ⌘K"]:visible').first();
    await mobileSearchTrigger.click();
    await expect(dialog).toBeVisible();
    const overflowWithPalette = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflowWithPalette).toBeLessThanOrEqual(1);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    // Assert zero console/page/CSP errors before intentionally hitting a 404 URL
    expect(await collectors.getCspViolations()).toEqual([]);
    expect(collectors.consoleErrors).toEqual([]);
    expect(collectors.pageErrors).toEqual([]);

    const missingRes = await page.goto("/wave4-missing-route-check");
    expect(missingRes?.status()).toBe(404);
    const openToday = page.getByRole("link", { name: /open today/i });
    await expect(openToday).toBeVisible({ timeout: 15_000 });
    const openTodayBox = await openToday.boundingBox();
    expect(openTodayBox).not.toBeNull();
    expect(openTodayBox!.height).toBeGreaterThanOrEqual(44);
    await assertCleanSurface(page);

    expect(await collectors.getCspViolations()).toEqual([]);
    expect(collectors.pageErrors).toEqual([]);
  });
});
