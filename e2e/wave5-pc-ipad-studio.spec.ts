import { expect, test, type Page } from "@playwright/test";

const JARGON_RE = /\b(FSRS|FIRe|Frontier|Tier\s+\d+)\b/i;

const UNLOCKED_MASTERY_SEED_IDS = [
  "place-value",
  "multi-digit-ops",
  "order-of-ops",
  "factors-multiples",
  "prime-factorization",
  "fractions-equiv",
  "fractions-add-sub",
  "fractions-mul-div",
  "decimals-ops",
  "percents-basics",
  "ratios-rates",
  "proportions",
  "integers-ops",
  "exponents-roots",
  "algebraic-expressions",
  "one-step-equations",
  "two-step-equations",
  "multi-step-equations",
  "inequalities",
  "coord-plane",
  "slope-rate",
];

function buildSeededDeltaMuState() {
  const now = Date.now();
  const mastery: Record<string, unknown> = {};
  for (const nodeId of UNLOCKED_MASTERY_SEED_IDS) {
    mastery[nodeId] = {
      nodeId,
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 7,
      reps: 4,
      lapses: 0,
      lastReviewedAt: now - 86_400_000,
      dueAt: now + 7 * 86_400_000,
      avgResponseMs: 5000,
      updatedAt: now - 86_400_000,
      everMastered: true,
    };
  }
  return {
    version: 1,
    diagnosticDone: true,
    mastery,
    xp: 450,
    streakDays: 3,
    lastActiveDate: new Date(now).toISOString().slice(0, 10),
    events: [],
    earnedBadges: {},
    completedLabMissions: {},
    mistakeSlips: {},
    completedMultistep: {},
    completedClinics: {},
  };
}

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
    const main = document.querySelector("main") ?? document.body;
    const text = main?.innerText ?? "";
    const strayDollarMatches = text.match(/\$\$|\$[A-Za-z\\]/g) ?? [];
    return {
      overflow,
      strayDollarCount: strayDollarMatches.length,
      mainText: text,
    };
  });
  expect(metrics.overflow, "Zero horizontal overflow").toBeLessThanOrEqual(1);
  expect(metrics.strayDollarCount, "Zero stray raw $ delimiters").toBe(0);
  expect(metrics.mainText, "Zero internal jargon leaks").not.toMatch(JARGON_RE);
}

test.describe("Wave 5 — PC Desktop & iPad Lesson-Taking Studio", () => {
  test("1440x900 PC Desktop: 2-col Learn spread, resizable/swappable dual-pane workbench, full-height scratchpad, shortcuts popover, Clinic 2-col repair & /labs studio", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      hasTouch: false,
    });
    const page = await context.newPage();
    const errors = await attachErrorCollectors(page);
    const seedState = buildSeededDeltaMuState();

    await page.addInitScript((stateJson) => {
      window.localStorage.setItem("deltamu_state_v1", stateJson);
      window.localStorage.removeItem("deltamu_workbench_v1");
    }, JSON.stringify(seedState));

    // 1. Learn stage: solo 720px default -> 2-column Editorial Spread on Try Visual
    await page.goto("/session/slope-intercept", { waitUntil: "load" });
    const learnSheet = page.getByTestId("learn-stage-sheet");
    await expect(learnSheet).toBeVisible({ timeout: 20_000 });
    await expect(learnSheet).toHaveAttribute("data-learn-spread", "single");
    const soloBox = await learnSheet.boundingBox();
    expect(soloBox).not.toBeNull();
    expect(soloBox!.width).toBeLessThanOrEqual(760);

    await page.getByTestId("learn-try-visual-btn").click();
    await expect(learnSheet).toHaveAttribute("data-learn-spread", "two-col");
    await expect(page.getByTestId("learn-visual-lab-disclosure")).toHaveAttribute("open", "");
    await expect
      .poll(async () => (await learnSheet.boundingBox())?.width ?? 0, { timeout: 5_000 })
      .toBeGreaterThanOrEqual(1050);
    await assertCleanSurface(page);

    // 2. Drill stage: ? shortcuts popover, resizable + swappable workbench, 1-row 6-tab rail, full-height scratchpad
    await page.getByRole("button", { name: /Start Practice/i }).click();
    await expect(page.getByTestId("session-problem-stem")).toBeVisible({ timeout: 15_000 });

    const shortcutsBtn = page.getByTestId("hud-shortcuts-btn");
    await expect(shortcutsBtn).toBeVisible();
    await shortcutsBtn.click();
    await expect(page.getByTestId("keyboard-shortcuts-popover")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("keyboard-shortcuts-popover")).toHaveCount(0);

    await page.getByRole("button", { name: "Scratchpad" }).click();
    const surface = page.getByTestId("scratchpad-paper-surface");
    await expect(surface).toBeVisible({ timeout: 15_000 });

    // Full-height scratchpad (>= 500px on 1440x900)
    const surfaceBox = await surface.boundingBox();
    expect(surfaceBox).not.toBeNull();
    expect(surfaceBox!.height).toBeGreaterThanOrEqual(500);

    // Single-row 6-tab rail via @[460px]:grid-cols-6
    const tabYs = await page
      .locator('[role="tablist"][aria-label="Workbench sections"] [role="tab"]')
      .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
    expect(tabYs).toHaveLength(6);
    expect(Math.max(...tabYs) - Math.min(...tabYs)).toBeLessThanOrEqual(4);

    // Resizable split divider (keyboard ArrowRight + double-click reset)
    const divider = page.getByTestId("workbench-split-divider");
    await expect(divider).toBeVisible();
    await expect(divider).toHaveAttribute("aria-valuenow", "55");
    await divider.focus();
    await page.keyboard.press("ArrowRight");
    await expect(divider).toHaveAttribute("aria-valuenow", "59");
    await divider.dblclick();
    await expect(divider).toHaveAttribute("aria-valuenow", "55");

    // Flip Sides moves workbench left of main pane
    const drawer = page.getByTestId("workbench-drawer");
    const mainPane = page.getByTestId("workbench-main-pane");
    const beforeDrawer = await drawer.boundingBox();
    const beforeMain = await mainPane.boundingBox();
    expect(beforeDrawer!.x).toBeGreaterThan(beforeMain!.x);

    await page.getByTestId("workbench-flip-sides").click();
    await expect(drawer).toHaveAttribute("data-side", "left");
    const afterDrawer = await drawer.boundingBox();
    const afterMain = await mainPane.boundingBox();
    expect(afterDrawer!.x).toBeLessThan(afterMain!.x);

    // Flip back to right and verify Visual tab renders without clipped nested scroll
    await page.getByTestId("workbench-flip-sides").click();
    await page.getByRole("tab", { name: "Visual" }).click();
    await expect(page.getByTestId("lab-guided-checks-toggle")).toBeVisible({ timeout: 15_000 });
    await assertCleanSurface(page);

    // 3. Flaw Clinic Step 2 two-column side-by-side Repair Desk (workbench closed by default)
    await page.goto("/session/clinic/clinic-pemdas-left-to-right", {
      waitUntil: "domcontentloaded",
    });
    const clinicSheet = page.getByTestId("clinic-sheet");
    await expect(clinicSheet).toBeVisible({ timeout: 15_000 });
    // Persisted open:true from lesson does NOT ambush Clinic Step 1
    await expect(page.getByTestId("workbench-drawer")).toHaveCount(0);
    await expect(clinicSheet).toHaveAttribute("data-clinic-desk", "single");

    for (const lineNum of [1, 2, 3]) {
      const btn = page.getByTestId(`clinic-line-${lineNum}`);
      if ((await btn.count()) > 0 && (await btn.isEnabled())) {
        await btn.click();
        if ((await page.getByTestId("clinic-repair-stage").count()) > 0) break;
      }
    }
    await expect(page.getByTestId("clinic-repair-stage")).toBeVisible();
    await expect(clinicSheet).toHaveAttribute("data-clinic-desk", "two-col");
    await expect
      .poll(async () => (await clinicSheet.boundingBox())?.width ?? 0, { timeout: 5_000 })
      .toBeGreaterThanOrEqual(960);
    await assertCleanSurface(page);

    // 4. Standalone /labs studio: open a visual exhibit and test precision LabSlider steppers
    await page.goto("/labs", { waitUntil: "load" });
    await page.getByRole("button", { name: /Open Place Value visual/i }).click();
    await expect(page.getByTestId("concept-lab-visual-stage").first()).toBeVisible({
      timeout: 15_000,
    });
    const incBtn = page.getByTestId("lab-slider-inc").first();
    await expect(incBtn).toBeVisible();
    await incBtn.click();
    await assertCleanSurface(page);

    expect(errors.pageErrors).toEqual([]);
    expect(errors.consoleErrors).toEqual([]);
    expect(await errors.getCspViolations()).toEqual([]);
    await context.close();
  });

  test("820x1180 iPad Portrait (touch): non-modal docked workbench with live top input, >=44px targets & /map search bar >=200px", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 820, height: 1180 },
      hasTouch: true,
    });
    const page = await context.newPage();
    const errors = await attachErrorCollectors(page);
    const seedState = buildSeededDeltaMuState();

    await page.addInitScript((stateJson) => {
      window.localStorage.setItem("deltamu_state_v1", stateJson);
      window.localStorage.removeItem("deltamu_workbench_v1");
    }, JSON.stringify(seedState));

    // Confirm browser reports coarse pointer on iPad touch context
    await page.goto("/session/place-value", { waitUntil: "load" });
    const isTabletTouch = await page.evaluate(
      () => window.matchMedia("(min-width: 768px) and (pointer: coarse)").matches,
    );
    expect(isTabletTouch).toBe(true);

    await page.getByRole("button", { name: /Start Practice/i }).click();
    await expect(page.getByTestId("session-problem-stem")).toBeVisible({ timeout: 15_000 });

    // ? shortcuts popover is desktop-fine only -> hidden on touch iPad
    await expect(page.getByTestId("hud-shortcuts-btn")).toBeHidden();

    // Open non-modal docked bottom workbench
    await page.getByRole("button", { name: "Scratchpad" }).tap();
    const drawer = page.getByTestId("workbench-drawer");
    await expect(drawer).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("scratchpad-paper-surface")).toBeVisible({ timeout: 15_000 });

    // Non-modal: no dialog role, no blocking backdrop
    expect(await drawer.getAttribute("role")).toBeNull();
    expect(await drawer.getAttribute("aria-modal")).toBeNull();
    await expect(page.getByTestId("mobile-workbench-backdrop")).toBeHidden();

    // Top problem answer input remains live & interactive while docked deck is open
    const answerInput = page.getByRole("textbox", { name: "Answer input" });
    await expect(answerInput).toBeVisible();
    await answerInput.fill("42");
    await expect(answerInput).toHaveValue("42");

    // Tactile dock handle snaps 36dvh <-> 48dvh
    const compactBox = await drawer.boundingBox();
    expect(compactBox).not.toBeNull();
    await page.getByTestId("workbench-dock-handle").tap();
    await expect(drawer).toHaveAttribute("data-dock-height", "tall");
    const tallBox = await drawer.boundingBox();
    expect(tallBox!.height - compactBox!.height).toBeGreaterThanOrEqual(90);

    // Zero sub-44px interactive controls inside header HUD, drill card & workbench
    const sub44 = await page.evaluate(() => {
      const offenders: Array<{ label: string; w: number; h: number }> = [];
      const candidates = document.querySelectorAll<HTMLElement>(
        "header button, header a, [data-testid='workbench-main-pane'] button, [data-testid='workbench-drawer'] button",
      );
      for (const el of candidates) {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        const style = getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden") continue;
        if (rect.width < 43.5 || rect.height < 43.5) {
          offenders.push({
            label: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 32),
            w: Math.round(rect.width),
            h: Math.round(rect.height),
          });
        }
      }
      return offenders;
    });
    expect(sub44, `Sub-44px controls on iPad Portrait: ${JSON.stringify(sub44)}`).toEqual([]);
    await assertCleanSurface(page);

    // /map at 820x1180: search input >= 200px wide & all toolbar controls >= 44px tall
    await page.goto("/map", { waitUntil: "domcontentloaded" });
    const searchBox = page.getByRole("searchbox", { name: "Find a topic" });
    await expect(searchBox).toBeVisible({ timeout: 15_000 });
    const searchRect = await searchBox.boundingBox();
    expect(searchRect).not.toBeNull();
    expect(searchRect!.width).toBeGreaterThanOrEqual(200);
    expect(searchRect!.height).toBeGreaterThanOrEqual(43.5);

    const toolbarMetrics = await page.evaluate(() => {
      const bar = document.querySelector<HTMLElement>('[data-testid="map-toolbar"]');
      if (!bar) return [];
      return Array.from(bar.querySelectorAll<HTMLElement>("input, select, button, a"))
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && getComputedStyle(el).display !== "none";
        })
        .map((el) => ({
          label: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 24),
          h: Math.round(el.getBoundingClientRect().height),
        }))
        .filter((item) => item.h < 43.5);
    });
    expect(toolbarMetrics, "All /map toolbar controls >= 44px on iPad Portrait").toEqual([]);
    await assertCleanSurface(page);

    expect(errors.pageErrors).toEqual([]);
    expect(errors.consoleErrors).toEqual([]);
    expect(await errors.getCspViolations()).toEqual([]);
    await context.close();
  });

  test("1180x820 & 1024x768 iPad Landscape (touch): Check above fold with Workbench open, 1-row Scratchpad toolbar, Apple Pencil palm rejection & Magic Keyboard auto-collapse", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 1180, height: 820 },
      hasTouch: true,
    });
    const page = await context.newPage();
    const errors = await attachErrorCollectors(page);
    const seedState = buildSeededDeltaMuState();

    // Persist open:true in localStorage to verify /diagnostic hygiene AND side-by-side lesson boot
    await page.addInitScript((stateJson) => {
      window.localStorage.setItem("deltamu_state_v1", stateJson);
      window.localStorage.setItem(
        "deltamu_workbench_v1",
        JSON.stringify({ open: true, paper: "blank" }),
      );
    }, JSON.stringify(seedState));

    // /diagnostic must NOT be ambushed by persisted open:true
    await page.goto("/diagnostic", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("diagnostic-problem-stem")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("workbench-drawer")).toHaveCount(0);

    // Lesson Drill opens side-by-side with Workbench open
    await page.goto("/session/slope-intercept", { waitUntil: "load" });
    await page.getByRole("button", { name: /Start Practice/i }).click();
    await expect(page.getByTestId("session-problem-stem")).toBeVisible({ timeout: 15_000 });
    const surface = page.getByTestId("scratchpad-paper-surface");
    await expect(surface).toBeVisible({ timeout: 15_000 });

    // 2-zone calculator tablet pad: digits left of symbols
    const digitsBox = await page.getByTestId("math-keypad-digits").boundingBox();
    const symbolsBox = await page
      .locator('[data-testid="math-keypad-arithmetic-row"], [data-testid="math-keypad-algebra-grid"]')
      .first()
      .boundingBox();
    expect(digitsBox).not.toBeNull();
    expect(symbolsBox).not.toBeNull();
    expect(digitsBox!.x).toBeLessThan(symbolsBox!.x);

    // Check CTA strictly above the fold on 1180x820 WITH Workbench & tablet pad open
    const checkBtn = page.getByTestId("session-check-btn");
    const checkBox1180 = await checkBtn.boundingBox();
    expect(checkBox1180).not.toBeNull();
    expect(checkBox1180!.y + checkBox1180!.height).toBeLessThanOrEqual(820);

    // 1-row Scratchpad toolbar & full-height canvas (>= 500px)
    const toolbar = page.getByTestId("scratchpad-toolbar");
    const toolbarBox1180 = await toolbar.boundingBox();
    expect(toolbarBox1180!.height).toBeLessThanOrEqual(60);
    const surfaceBox1180 = await surface.boundingBox();
    expect(surfaceBox1180!.height).toBeGreaterThanOrEqual(500);

    // Apple Pencil palm rejection: pen auto-enables Pencil Only & ignores touch palm smudges
    const canvas = page.getByLabel("Scratchpad drawing canvas");
    await canvas.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const x = rect.left + 40;
      const y = rect.top + 40;
      el.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          cancelable: true,
          pointerId: 11,
          pointerType: "pen",
          button: 0,
          buttons: 1,
          pressure: 0.7,
          clientX: x,
          clientY: y,
        }),
      );
      el.dispatchEvent(
        new PointerEvent("pointermove", {
          bubbles: true,
          cancelable: true,
          pointerId: 11,
          pointerType: "pen",
          buttons: 1,
          pressure: 0.8,
          clientX: x + 40,
          clientY: y + 25,
        }),
      );
      el.dispatchEvent(
        new PointerEvent("pointerup", {
          bubbles: true,
          cancelable: true,
          pointerId: 11,
          pointerType: "pen",
          button: 0,
          buttons: 0,
          clientX: x + 40,
          clientY: y + 25,
        }),
      );
    });
    await expect(surface).toHaveAttribute("data-pencil-only", "true");
    await expect(surface).toHaveAttribute("data-stroke-count", "1");

    // Touch palm event is ignored while Pencil Only is active
    await canvas.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const x = rect.left + 90;
      const y = rect.top + 90;
      el.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          cancelable: true,
          pointerId: 22,
          pointerType: "touch",
          button: 0,
          buttons: 1,
          clientX: x,
          clientY: y,
        }),
      );
      el.dispatchEvent(
        new PointerEvent("pointerup", {
          bubbles: true,
          cancelable: true,
          pointerId: 22,
          pointerType: "touch",
          button: 0,
          buttons: 0,
          clientX: x,
          clientY: y,
        }),
      );
    });
    await expect(surface).toHaveAttribute("data-stroke-count", "1");

    // Magic Keyboard keydown auto-collapses Thumb Pad & exposes Show Keypad restore
    const answerInput = page.getByRole("textbox", { name: "Answer input" });
    await answerInput.focus();
    await page.keyboard.press("5");
    await expect(page.getByTestId("math-keypad-digits")).toHaveCount(0);
    const restoreBtn = page.getByTestId("session-inputmode-toggle");
    await expect(restoreBtn).toContainText("Show Keypad");
    await assertCleanSurface(page);

    // 1024x768 iPad Classic Landscape: 1-row Scratchpad toolbar & Check CTA strictly above 768px fold
    await page.setViewportSize({ width: 1024, height: 768 });
    await expect(toolbar).toBeVisible();
    const toolbarBox1024 = await toolbar.boundingBox();
    expect(toolbarBox1024!.height).toBeLessThanOrEqual(60);

    const checkBox1024 = await checkBtn.boundingBox();
    expect(checkBox1024).not.toBeNull();
    expect(checkBox1024!.y + checkBox1024!.height).toBeLessThanOrEqual(768);
    await assertCleanSurface(page);

    expect(errors.pageErrors).toEqual([]);
    expect(errors.consoleErrors).toEqual([]);
    expect(await errors.getCspViolations()).toEqual([]);
    await context.close();
  });
});
