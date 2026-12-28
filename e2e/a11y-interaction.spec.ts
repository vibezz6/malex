import { expect, test } from "@playwright/test";

function parseRgb(str: string): { r: number; g: number; b: number } | null {
  const match = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return null;
  return { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]) };
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function parseColor(value: string): { r: number; g: number; b: number } | null {
  return parseRgb(value) ?? hexToRgb(value);
}

function luminance({ r, g, b }: { r: number; g: number; b: number }): number {
  const chan = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * chan[0]! + 0.7152 * chan[1]! + 0.0722 * chan[2]!;
}

function contrastRatio(
  fg: { r: number; g: number; b: number },
  bg: { r: number; g: number; b: number },
): number {
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

test.describe("Accessibility, Keyboard Navigation & Interaction Reliability", () => {
  test("top nav has full-height forgiving hitboxes, edge clicks navigate reliably, and More menu follows WAI-ARIA keyboard lifecycle", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/today", { waitUntil: "networkidle" });

    const primaryNav = page.getByRole("navigation", { name: "Primary" });
    await expect(primaryNav).toBeVisible();

    // Measure tab hitboxes and inter-tab gaps (no 24px dead zones)
    const navMetrics = await primaryNav.evaluate((nav) => {
      const items = [...nav.querySelectorAll("a, button")].map((el) => {
        const rect = el.getBoundingClientRect();
        return {
          text: (el.textContent ?? "").trim(),
          left: rect.left,
          right: rect.right,
          height: rect.height,
        };
      });
      const gaps: number[] = [];
      for (let i = 1; i < items.length; i += 1) {
        gaps.push(Math.round(items[i]!.left - items[i - 1]!.right));
      }
      return { items, gaps };
    });

    expect(navMetrics.items.length).toBeGreaterThanOrEqual(5);
    for (const item of navMetrics.items) {
      expect(item.height).toBeGreaterThanOrEqual(48);
    }
    for (const gap of navMetrics.gaps) {
      expect(gap).toBeLessThanOrEqual(8);
    }

    // Edge-click Map near its left edge (2px inside) and verify route navigates cleanly
    const mapLink = primaryNav.getByRole("link", { name: "Map" });
    const mapBox = await mapLink.boundingBox();
    expect(mapBox).not.toBeNull();
    await page.mouse.click(mapBox!.x + 2, mapBox!.y + mapBox!.height - 4);
    await expect(page).toHaveURL(/\/map(\?|$)/, { timeout: 15_000 });

    // Full WAI-ARIA More menu keyboard lifecycle: ArrowDown -> End -> Home -> Escape focus restore -> Tab close
    const moreBtn = primaryNav.getByRole("button", { name: /More/i });
    await moreBtn.focus();
    await page.keyboard.press("ArrowDown");

    const moreMenu = page.getByRole("menu", { name: /More/i });
    await expect(moreMenu).toBeVisible();
    const menuItems = moreMenu.getByRole("menuitem");
    const count = await menuItems.count();
    expect(count).toBeGreaterThanOrEqual(4);

    // Focus landed on first item
    await expect(menuItems.first()).toBeFocused();

    // End moves to last item, Home returns to first
    await page.keyboard.press("End");
    await expect(menuItems.last()).toBeFocused();
    await page.keyboard.press("Home");
    await expect(menuItems.first()).toBeFocused();

    // Escape closes menu and restores focus to More trigger
    await page.keyboard.press("Escape");
    await expect(moreMenu).toBeHidden();
    await expect(moreBtn).toBeFocused();

    // Reopen and press Tab to cleanly dismiss
    await page.keyboard.press("Enter");
    await expect(moreMenu).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(moreMenu).toBeHidden();
  });

  test("Skip to content shifts focus into #main and keyboard focus rings remain visible across core controls", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    for (const route of ["/", "/today", "/settings"]) {
      await page.goto(route, { waitUntil: "networkidle" });
      await page.keyboard.press("Tab");
      const skipLink = page.getByRole("link", { name: "Skip to content" });
      await expect(skipLink).toBeFocused();

      await page.keyboard.press("Enter");
      const activeId = await page.evaluate(() => document.activeElement?.id ?? "");
      expect(activeId).toBe("main");
    }

    // Verify visible focus ring on top nav link on /today
    await page.goto("/today", { waitUntil: "networkidle" });
    await page.keyboard.press("Tab"); // Skip
    await page.keyboard.press("Tab"); // Brand or Today
    await page.keyboard.press("Tab"); // Nav link
    const focusStyle = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return null;
      const cs = getComputedStyle(el);
      return {
        tag: el.tagName,
        outlineStyle: cs.outlineStyle,
        outlineWidth: parseFloat(cs.outlineWidth),
        boxShadow: cs.boxShadow,
      };
    });
    expect(focusStyle).not.toBeNull();
    const hasVisibleRing =
      (focusStyle!.outlineStyle !== "none" && focusStyle!.outlineWidth >= 2) ||
      focusStyle!.boxShadow !== "none";
    expect(hasVisibleRing).toBe(true);
  });

  test("CommandPalette traps Tab focus and restores focus to its trigger on Escape", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/today", { waitUntil: "networkidle" });

    const searchBtn = page.getByRole("button", { name: "Search ⌘K" }).first();
    await searchBtn.focus();
    await searchBtn.click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const searchbox = dialog.getByRole("searchbox", { name: /Search commands and concepts/i });
    await expect(searchbox).toBeFocused();

    // Tabbing multiple times stays trapped inside the dialog
    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press("Tab");
      const inside = await page.evaluate(() => {
        const dlg = document.querySelector('[role="dialog"]');
        return Boolean(dlg && dlg.contains(document.activeElement));
      });
      expect(inside).toBe(true);
    }

    // Escape closes and restores focus to trigger
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(searchBtn).toBeFocused();
  });

  test("zero-slip .atelier-press keeps hitbox stationary on outer-edge click, and WAI-ARIA tablists support Arrow navigation", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // Check /diagnostic active screen: single <h1> + Type/Choices WAI-ARIA tablist
    await page.goto("/diagnostic", { waitUntil: "networkidle" });
    await expect(page.locator("h1")).toHaveCount(1);

    const typeTab = page.getByRole("tab", { name: "Type" });
    const choicesTab = page.getByRole("tab", { name: "Choices" });
    await expect(typeTab).toHaveAttribute("aria-selected", "true");
    await typeTab.focus();
    await page.keyboard.press("ArrowRight");
    await expect(choicesTab).toBeFocused();
    await expect(choicesTab).toHaveAttribute("aria-selected", "true");

    // Verify zero-slip .atelier-press hitbox does not shrink during mousedown on a choice tile
    const firstChoice = page.locator("button.atelier-press").first();
    await expect(firstChoice).toBeVisible();
    const beforeBox = await firstChoice.boundingBox();
    expect(beforeBox).not.toBeNull();

    // Hold mousedown at 1px inside the right edge and check bounding box didn't shrink
    const edgeX = beforeBox!.x + beforeBox!.width - 1.5;
    const edgeY = beforeBox!.y + beforeBox!.height / 2;
    await page.mouse.move(edgeX, edgeY);
    await page.mouse.down();
    const duringBox = await firstChoice.boundingBox();
    await page.mouse.up();

    expect(duringBox).not.toBeNull();
    expect(Math.abs(duringBox!.width - beforeBox!.width)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(duringBox!.height - beforeBox!.height)).toBeLessThanOrEqual(0.5);

    // Check /notebook WAI-ARIA tablist (Concept Guide <-> My Notes keeps tab focus on ArrowRight)
    await page.goto("/notebook", { waitUntil: "networkidle" });
    const guideTab = page.getByRole("tab", { name: /Concept Guide/i });
    const notesTab = page.getByRole("tab", { name: /My Notes/i });
    await guideTab.focus();
    await page.keyboard.press("ArrowRight");
    await expect(notesTab).toBeFocused();
    await expect(notesTab).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("ArrowLeft");
    await expect(guideTab).toBeFocused();
    await expect(guideTab).toHaveAttribute("aria-selected", "true");
  });

  test("mobile 390×844: MobileNav stacks above KaTeX, traps & restores focus, zero overflow, and touch-action manipulation", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/today", { waitUntil: "networkidle" });

    // No horizontal overflow
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

    // Zero visible buttons/links with default touch-action: auto
    const autoTouchCount = await page.evaluate(() => {
      const els = [...document.querySelectorAll("button, a")].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
      });
      return els.filter((el) => getComputedStyle(el).touchAction === "auto").length;
    });
    expect(autoTouchCount).toBe(0);

    // Open MobileNav menu and verify stacking above KaTeX in <main>
    const menuBtn = page.getByRole("button", { name: /Open menu/i });
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();

    const mobileDialog = page.getByRole("dialog", { name: /Navigation menu/i });
    await expect(mobileDialog).toBeVisible();

    const hitInsideMenu = await mobileDialog.evaluate((dlg) => {
      const rect = dlg.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + Math.min(rect.height / 2, 120);
      const hit = document.elementFromPoint(cx, cy);
      return Boolean(hit && dlg.contains(hit));
    });
    expect(hitInsideMenu).toBe(true);

    // Escape closes and restores focus to Open menu trigger
    await page.keyboard.press("Escape");
    await expect(mobileDialog).toBeHidden();
    await expect(menuBtn).toBeFocused();

    // Mobile /map Topic Drawer opens as modal dialog, traps focus, and restores focus on Escape
    await page.goto("/map", { waitUntil: "networkidle" });
    const unit1Btn = page.getByRole("button", { name: /Unit 1/i }).first();
    await expect(unit1Btn).toBeVisible();
    if ((await unit1Btn.getAttribute("aria-expanded")) === "false") {
      await unit1Btn.click();
    }
    const topicTrigger = page.getByRole("button", { name: /Place Value/i }).first();
    await expect(topicTrigger).toBeVisible();
    await topicTrigger.click();

    const topicDialog = page.getByRole("dialog", { name: /Details for/i });
    await expect(topicDialog).toBeVisible();
    await page.keyboard.press("Tab");
    const focusInsideDrawer = await topicDialog.evaluate((dlg) =>
      dlg.contains(document.activeElement),
    );
    expect(focusInsideDrawer).toBe(true);

    await page.keyboard.press("Escape");
    await expect(topicDialog).toBeHidden();
    await expect(topicTrigger).toBeFocused();
  });

  test("all 5 themes satisfy WCAG 2.2 AA contrast at runtime and prefers-reduced-motion disables motion cleanly", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/today", { waitUntil: "networkidle" });

    const themes: { name: string; palette: string; theme: "light" | "dark" }[] = [
      { name: "Sakura Light", palette: "sakura", theme: "light" },
      { name: "Petal Blush", palette: "petal", theme: "light" },
      { name: "Peony Coral", palette: "peony", theme: "light" },
      { name: "Minimal Ink", palette: "minimal", theme: "light" },
      { name: "Obsidian Rose Dark", palette: "sakura", theme: "dark" },
    ];

    for (const cfg of themes) {
      const tokens = await page.evaluate(({ palette, theme }) => {
        const root = document.documentElement;
        root.dataset.palette = palette;
        root.dataset.theme = theme;
        root.classList.toggle("dark", theme === "dark");
        const cs = getComputedStyle(root);
        const startCta = document.querySelector<HTMLElement>('a[href^="/session/"]');
        const ctaStyle = startCta ? getComputedStyle(startCta) : null;
        return {
          bg: cs.getPropertyValue("--bg").trim(),
          surface: cs.getPropertyValue("--surface").trim(),
          ink: cs.getPropertyValue("--ink").trim(),
          muted: cs.getPropertyValue("--muted").trim(),
          focusColor: cs.getPropertyValue("--focus-color").trim(),
          ctaColor: ctaStyle?.color ?? "",
          ctaBg: ctaStyle?.backgroundColor ?? "",
        };
      }, cfg);

      const bg = parseColor(tokens.bg);
      const surface = parseColor(tokens.surface);
      const ink = parseColor(tokens.ink);
      const muted = parseColor(tokens.muted);
      const focusColor = parseColor(tokens.focusColor);
      const ctaFg = parseColor(tokens.ctaColor);
      const ctaBg = parseColor(tokens.ctaBg);

      expect(bg && surface && ink && muted && focusColor, `${cfg.name} tokens parsed`).toBeTruthy();
      expect(contrastRatio(ink!, surface!), `${cfg.name} ink/surface`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(muted!, bg!), `${cfg.name} muted/bg`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(focusColor!, surface!), `${cfg.name} focus/surface`).toBeGreaterThanOrEqual(3.0);
      if (ctaFg && ctaBg) {
        expect(contrastRatio(ctaFg, ctaBg), `${cfg.name} primary CTA`).toBeGreaterThanOrEqual(4.5);
      }
    }

    // Verify prefers-reduced-motion collapses animations cleanly
    await page.emulateMedia({ reducedMotion: "reduce" });
    const reducedDuration = await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>(".malex-card-enter") ?? document.body;
      return parseFloat(getComputedStyle(el).animationDuration || "0");
    });
    expect(reducedDuration).toBeLessThanOrEqual(0.05);
  });
});
