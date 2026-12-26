import { expect, test, type Page } from "@playwright/test";

const JARGON_RE = /\b(FSRS|FIRe|Frontier|Tier\s+\d+)\b/i;

const UNIT_1_NODE_IDS = [
  "place-value",
  "multi-digit-ops",
  "order-of-ops",
  "factors-multiples",
  "integers-negatives",
] as const;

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

test.describe("Wave 3 — Whisper-Clean Atelier Craft, Momentum & Ergonomics", () => {
  test("Session craft: single focus border, harmonized KaTeX stem scale, 1-tap Try Visual, nav-only desktop header & lazy workbench", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    const collectors = await attachErrorCollectors(page);

    await page.goto("/session/place-value");
    const startBtn = page.getByRole("button", { name: /start practice/i }).first();
    await expect(startBtn).toBeVisible({ timeout: 15_000 });
    await assertCleanSurface(page);

    // Locked decision: desktop top bar stays cleanly nav-only (no Malex wordmark inside header)
    const headerBrandLinks = await page.evaluate(() => {
      const header = document.querySelector("header");
      if (!header) return [];
      return Array.from(header.querySelectorAll("a, span"))
        .filter((el) => {
          const rect = el.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && /^\s*Malex\s*$/i.test(el.textContent ?? "");
        })
        .map((el) => el.textContent?.trim());
    });
    expect(headerBrandLinks).toEqual([]);

    // 1-tap Try Visual sits beside Start Practice and expands the visual lab
    const tryVisualBtn = page.getByTestId("learn-try-visual-btn");
    await expect(tryVisualBtn).toBeVisible();
    await tryVisualBtn.click();
    await expect(page.getByTestId("learn-visual-lab-disclosure")).toBeVisible({ timeout: 10_000 });

    // Start Practice and verify single Atelier focus ring + harmonized KaTeX stem scale
    await startBtn.click();
    const answerInput = page.getByRole("textbox", { name: "Answer input" });
    await expect(answerInput).toBeVisible({ timeout: 15_000 });
    await answerInput.focus();

    const focusMetrics = await page.evaluate(() => {
      const input = document.querySelector<HTMLElement>(
        'input[aria-label="Answer input"], [role="textbox"][aria-label="Answer input"]',
      );
      const host = input?.closest<HTMLElement>("[data-testid=\"math-input-box\"], .atelier-focus-host") ?? null;
      const inputStyle = input ? getComputedStyle(input) : null;
      const hostStyle = host ? getComputedStyle(host) : null;
      return {
        hasInput: Boolean(input),
        hasHost: Boolean(host),
        inputOutlineStyle: inputStyle?.outlineStyle ?? "",
        inputOutlineWidth: parseFloat(inputStyle?.outlineWidth ?? "0"),
        inputBoxShadow: inputStyle?.boxShadow ?? "none",
        hostBoxShadow: hostStyle?.boxShadow ?? "none",
      };
    });
    expect(focusMetrics.hasInput).toBe(true);
    expect(focusMetrics.hasHost).toBe(true);
    // Single crisp focus border on host, no duplicate outline ring on inner input
    expect(
      focusMetrics.inputOutlineStyle === "none" || focusMetrics.inputOutlineWidth === 0,
    ).toBe(true);
    expect(focusMetrics.inputBoxShadow).toBe("none");
    expect(focusMetrics.hostBoxShadow).not.toBe("none");

    // Harmonized inline .katex scale inside bold problem stems (~1.04em, never towering 1.21em)
    const katexRatio = await page.evaluate(() => {
      const stem = document.querySelector<HTMLElement>('[data-testid="session-problem-stem"]');
      const katex = stem?.querySelector<HTMLElement>(".katex") ?? null;
      if (!stem || !katex) return null;
      const stemSize = parseFloat(getComputedStyle(stem).fontSize);
      const katexSize = parseFloat(getComputedStyle(katex).fontSize);
      return katexSize / stemSize;
    });
    if (katexRatio !== null) {
      expect(katexRatio).toBeGreaterThanOrEqual(0.95);
      expect(katexRatio).toBeLessThanOrEqual(1.12);
    }

    // Open lazy-loaded MathWorkbench via Scratchpad toggle and verify Draw + Calculator load cleanly
    const scratchpadBtn = page.getByRole("button", { name: /scratchpad/i }).first();
    await expect(scratchpadBtn).toBeVisible();
    await scratchpadBtn.click();
    await expect(page.getByRole("tab", { name: /draw/i })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole("tab", { name: /tools|calculator/i })).toBeVisible();
    await page.getByRole("tab", { name: /tools|calculator/i }).click();
    await expect(page.getByRole("tab", { name: /tools|calculator/i })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await assertCleanSurface(page);
    expect(await collectors.getCspViolations()).toEqual([]);
    expect(collectors.consoleErrors).toEqual([]);
    expect(collectors.pageErrors).toEqual([]);
  });

  test("Mobile 375x812 above-the-fold CTAs on /today, /session, /review + compressed-review badge & single-line /character forecast", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 375, height: 812 });
    const collectors = await attachErrorCollectors(page);

    // Seed 3 due topics (order-of-ops encompasses place-value & multi-digit-ops) + 5 mastered nodes for forecast
    await page.addInitScript(() => {
      if (window.localStorage.getItem("__wave3_mobile_seeded")) return;
      window.localStorage.setItem("__wave3_mobile_seeded", "1");
      const now = Date.now();
      const tenDaysAgo = now - 10 * 86_400_000;
      const yesterday = now - 86_400_000;
      const mastery: Record<string, unknown> = {};
      for (const id of ["place-value", "multi-digit-ops", "order-of-ops"]) {
        mastery[id] = {
          nodeId: id,
          status: "mastered",
          masteryScore: 100,
          stabilityDays: 3,
          reps: 4,
          lapses: 0,
          lastReviewedAt: tenDaysAgo,
          dueAt: yesterday,
          avgResponseMs: 6500,
          updatedAt: tenDaysAgo,
          everMastered: true,
        };
      }
      for (const id of ["factors-multiples", "integers-negatives"]) {
        mastery[id] = {
          nodeId: id,
          status: "mastered",
          masteryScore: 100,
          stabilityDays: 14,
          reps: 4,
          lapses: 0,
          lastReviewedAt: now - 3_600_000,
          dueAt: now + 10 * 86_400_000,
          avgResponseMs: 5500,
          updatedAt: now - 3_600_000,
          everMastered: true,
        };
      }
      window.localStorage.setItem(
        "deltamu_state_v1",
        JSON.stringify({
          version: 1,
          dailyGoalXp: 50,
          diagnosticCompletedAt: tenDaysAgo,
          mastery,
          events: [
            {
              id: "ev-1",
              nodeId: "place-value",
              correct: true,
              responseMs: 6000,
              xpDelta: 15,
              at: now - 1_800_000,
              mode: "lesson",
            },
          ],
          mistakeHistory: [],
          lifetimeXp: 140,
          earnedBadges: {},
          updatedAt: now,
        }),
      );
    });

    // 1. /today: compact inline Est. completion & Hero CTA strictly above the fold on 375x812
    await page.goto("/today");
    await expect(page.getByTestId("today-header")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("today-calculus-eta")).toBeVisible();
    const todayHeroCta = page.locator("main a, main button").filter({ hasText: /start|review|practice|continue/i }).first();
    await expect(todayHeroCta).toBeVisible();
    const todayCtaBox = await todayHeroCta.boundingBox();
    expect(todayCtaBox).not.toBeNull();
    expect(todayCtaBox!.y + todayCtaBox!.height).toBeLessThanOrEqual(812);
    expect(todayCtaBox!.height).toBeGreaterThanOrEqual(44);
    await assertCleanSurface(page);

    // 2. /session/place-value: compact drill header lifts stem, input, keypad & Check button above the fold
    await page.goto("/session/place-value");
    await page.getByRole("button", { name: /start practice/i }).first().click();
    await expect(page.getByTestId("session-drill-header")).toBeVisible({ timeout: 15_000 });
    const checkBtn = page.getByTestId("session-check-btn");
    await expect(checkBtn).toBeVisible();
    const checkBox = await checkBtn.boundingBox();
    expect(checkBox).not.toBeNull();
    expect(checkBox!.y + checkBox!.height).toBeLessThanOrEqual(812);
    expect(checkBox!.height).toBeGreaterThanOrEqual(44);
    await assertCleanSurface(page);

    // 3. /review: CTA above the fold + Recommended first compressed-review badge + stacked due rows
    await page.goto("/review");
    const recBadge = page.getByTestId("review-recommended-first-badge").first();
    await expect(recBadge).toBeVisible({ timeout: 15_000 });
    await expect(recBadge).toContainText(/Recommended first · refreshes [2-9]\d* skills/i);
    const reviewCta = page.getByRole("link", { name: /start.*review/i }).first();
    await expect(reviewCta).toBeVisible();
    const reviewCtaBox = await reviewCta.boundingBox();
    expect(reviewCtaBox).not.toBeNull();
    expect(reviewCtaBox!.y + reviewCtaBox!.height).toBeLessThanOrEqual(812);
    expect(reviewCtaBox!.height).toBeGreaterThanOrEqual(44);
    await expect(page.getByTestId("review-row-strength").first()).toBeVisible();
    await assertCleanSurface(page);

    // 4. /character: forecast date stays on a single line (no 2-line wrap) on 375px
    await page.goto("/character");
    const forecastCard = page.getByTestId("progress-calculus-eta");
    await expect(forecastCard).toBeVisible({ timeout: 15_000 });
    const forecastMetrics = await forecastCard.locator("dd").evaluate((el) => {
      const cs = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return { whiteSpace: cs.whiteSpace, height: rect.height };
    });
    expect(forecastMetrics.whiteSpace).toBe("nowrap");
    expect(forecastMetrics.height).toBeLessThanOrEqual(42);
    await assertCleanSurface(page);

    expect(await collectors.getCspViolations()).toEqual([]);
    expect(collectors.consoleErrors).toEqual([]);
    expect(collectors.pageErrors).toEqual([]);
  });

  test("All 4 light palettes + dark modes (Obsidian Rose & Minimal Dark) render cleanly with zero errors or overflow", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    const collectors = await attachErrorCollectors(page);

    const combinations: ReadonlyArray<{
      theme: "light" | "dark";
      palette: "sakura" | "petal" | "peony" | "minimal";
      label: string;
    }> = [
      { theme: "light", palette: "sakura", label: "Light Sakura" },
      { theme: "light", palette: "petal", label: "Light Petal" },
      { theme: "light", palette: "peony", label: "Light Peony" },
      { theme: "light", palette: "minimal", label: "Light Minimal" },
      { theme: "dark", palette: "sakura", label: "Dark Obsidian Rose" },
      { theme: "dark", palette: "minimal", label: "Dark Minimal" },
    ];

    await page.goto("/today");
    await expect(page.getByRole("main")).toBeVisible({ timeout: 15_000 });

    for (const combo of combinations) {
      await page.evaluate(({ theme, palette }) => {
        localStorage.setItem("theme", theme);
        localStorage.setItem("deltamu_palette", palette);
        const doc = document.documentElement;
        doc.dataset.theme = theme;
        doc.classList.toggle("dark", theme === "dark");
        doc.dataset.palette = palette;
      }, combo);

      for (const route of ["/today", "/map", "/session/place-value"]) {
        await page.goto(route);
        await expect(page.getByRole("main")).toBeVisible({ timeout: 15_000 });
        const applied = await page.evaluate(() => ({
          isDark: document.documentElement.classList.contains("dark"),
          palette: document.documentElement.dataset.palette ?? "",
        }));
        expect(applied.isDark, `${combo.label} on ${route}`).toBe(combo.theme === "dark");
        expect(applied.palette, `${combo.label} on ${route}`).toBe(combo.palette);
        await assertCleanSurface(page);
      }
    }

    expect(await collectors.getCspViolations()).toEqual([]);
    expect(collectors.consoleErrors).toEqual([]);
    expect(collectors.pageErrors).toEqual([]);
  });

  test("Alive-on-open /map (Unit 1 expanded + Ready vs Locked Unit Check), searchable /labs + bottom pagination, non-clipped /notebook, and WAI-ARIA tabbed /settings", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    const collectors = await attachErrorCollectors(page);

    // 1. /map Day 0: Unit 1 · Foundations expanded by default, Next ready pill, locked Unit Check
    await page.goto("/map");
    await expect(
      page.getByRole("button", { name: /Collapse Unit 1 · Foundations/i }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("map-next-ready-pill")).toBeVisible();
    await expect(
      page.locator('[data-unit-check-tier="1"][data-unit-check-state="locked"]:visible').first(),
    ).toBeVisible();

    // Expand active / Collapse all toolbar toggle collapses then re-expands active unit
    const expandCollapseBtn = page.getByTestId("map-expand-collapse-toggle");
    await expect(expandCollapseBtn).toContainText(/Collapse all/i);
    await expandCollapseBtn.click();
    await expect(expandCollapseBtn).toContainText(/Expand active/i);
    await expect(
      page.getByRole("button", { name: /Expand Unit 1 · Foundations/i }),
    ).toBeVisible();
    await expandCollapseBtn.click();
    await expect(
      page.getByRole("button", { name: /Collapse Unit 1 · Foundations/i }),
    ).toBeVisible();
    await assertCleanSurface(page);

    // Master Unit 1 nodes -> Unit 1 Check flips to Ready (accent)
    await page.evaluate((unit1Ids) => {
      const now = Date.now();
      const mastery: Record<string, unknown> = {};
      for (const id of unit1Ids) {
        mastery[id] = {
          nodeId: id,
          status: "mastered",
          masteryScore: 100,
          stabilityDays: 14,
          reps: 4,
          lapses: 0,
          lastReviewedAt: now - 3_600_000,
          dueAt: now + 10 * 86_400_000,
          avgResponseMs: 5000,
          updatedAt: now,
          everMastered: true,
        };
      }
      localStorage.setItem(
        "deltamu_state_v1",
        JSON.stringify({
          version: 1,
          dailyGoalXp: 50,
          diagnosticCompletedAt: now - 86_400_000,
          mastery,
          events: [],
          mistakeHistory: [],
          lifetimeXp: 125,
          earnedBadges: {},
          updatedAt: now,
        }),
      );
    }, UNIT_1_NODE_IDS);

    await page.reload();
    // Unit 2 auto-expands as new active working unit; expand mastered Unit 1 bar to confirm Ready Check
    await expect(
      page.getByRole("button", { name: /Collapse Unit 2 · Fractions & Decimals/i }),
    ).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: /Unit 1 · Mastered/i }).click();
    await expect(
      page.locator('[data-unit-check-tier="1"][data-unit-check-state="ready"]:visible').first(),
    ).toBeVisible();

    // 2. /labs: instant client-side search across all 42 visuals + mirrored bottom pagination
    await page.goto("/labs");
    const labsSearch = page.getByTestId("labs-search-input");
    await expect(labsSearch).toBeVisible({ timeout: 15_000 });
    await labsSearch.fill("matrix");
    await expect(page.getByText("Matrix Operations")).toBeVisible();
    await expect(page.getByTestId("labs-search-count")).toContainText(/across 42 visuals/i);

    await page.getByRole("button", { name: "Clear visual search" }).click();
    await page.getByTestId("labs-show-upcoming-toggle").click();
    const bottomPagination = page.getByTestId("labs-bottom-pagination");
    await expect(bottomPagination).toBeVisible();
    await expect(bottomPagination).toContainText("Page 1 of");
    await bottomPagination.getByRole("button", { name: "Next page" }).click();
    await expect(bottomPagination).toContainText("Page 2 of");
    await assertCleanSurface(page);

    // 3. /notebook: sidebar footer hint sits completely inside aside (not clipped)
    await page.goto("/notebook");
    const hint = page.getByTestId("notebook-unlocked-hint");
    await expect(hint).toBeVisible({ timeout: 15_000 });
    const hintFits = await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>('[data-testid="notebook-unlocked-hint"]');
      const aside = el?.closest("aside");
      if (!el || !aside) return false;
      const er = el.getBoundingClientRect();
      const ar = aside.getBoundingClientRect();
      return er.height > 0 && er.bottom <= ar.bottom + 2;
    });
    expect(hintFits, "Notebook unlocked hint is not clipped inside sticky aside").toBe(true);
    await assertCleanSurface(page);

    // 4. /settings: WAI-ARIA tab switcher + keyboard navigation + #account / #data deep links
    await page.goto("/settings");
    const tablist = page.getByTestId("settings-tablist");
    await expect(tablist).toBeVisible({ timeout: 15_000 });
    const appearanceTab = tablist.getByRole("tab", { name: "Appearance" });
    const accountTab = tablist.getByRole("tab", { name: "Account" });
    const dataTab = tablist.getByRole("tab", { name: "Data & Reset" });

    await expect(appearanceTab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("radio", { name: "Dark" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Export Malex backup" })).toBeHidden();

    // Keyboard ArrowRight switches to Account, then Data & Reset
    await appearanceTab.focus();
    await page.keyboard.press("ArrowRight");
    await expect(accountTab).toHaveAttribute("aria-selected", "true");
    await expect(page).toHaveURL(/#account$/);

    await page.keyboard.press("ArrowRight");
    await expect(dataTab).toHaveAttribute("aria-selected", "true");
    await expect(page).toHaveURL(/#data$/);
    await expect(page.getByRole("button", { name: "Export Malex backup" })).toBeVisible();

    // Direct #account hash deep link opens Account tab immediately
    await page.goto("/settings#account");
    await expect(page.getByRole("tab", { name: "Account" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await assertCleanSurface(page);

    expect(await collectors.getCspViolations()).toEqual([]);
    expect(collectors.consoleErrors).toEqual([]);
    expect(collectors.pageErrors).toEqual([]);
  });
});
