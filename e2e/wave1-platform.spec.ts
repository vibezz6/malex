import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

test.describe("Wave 1 — Platform Architecture, Speed & Cross-Device Vault", () => {
  test("PWA manifest, icons, security headers, and zero CSP/console errors across core routes", async ({
    page,
    request,
  }) => {
    test.setTimeout(90_000);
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

    // 1. Validate /manifest.webmanifest and every referenced icon asset
    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifest = (await manifestRes.json()) as {
      name: string;
      short_name: string;
      start_url: string;
      display: string;
      icons: Array<{ src: string; type?: string }>;
    };
    expect(manifest.short_name).toBe("Malex");
    expect(manifest.start_url).toBe("/today");
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons.length).toBeGreaterThanOrEqual(4);
    for (const icon of manifest.icons) {
      const iconRes = await request.get(icon.src);
      expect(iconRes.status(), `Icon ${icon.src} should load`).toBe(200);
      expect((await iconRes.body()).byteLength).toBeGreaterThan(100);
    }

    // 2. Visit all key routes and assert security headers + zero CSP/console/KaTeX errors
    for (const route of [
      "/",
      "/today",
      "/map",
      "/labs",
      "/session/place-value",
      "/diagnostic",
      "/notebook",
      "/settings",
    ]) {
      const res = await page.goto(route);
      expect(res?.status(), `${route} status`).toBe(200);
      const headers = res?.headers() ?? {};
      expect(headers["content-security-policy"]).toContain("default-src 'self'");
      expect(headers["permissions-policy"]).toContain("camera=()");
      expect(headers["x-content-type-options"]).toBe("nosniff");
      await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
        "href",
        "/manifest.webmanifest",
      );
      await expect(page.getByRole("main")).toBeVisible({ timeout: 15_000 });
      await expect(page.locator(".katex-error")).toHaveCount(0);
    }

    // 3. Lazy-loaded Concept Lab renders smoothly from /labs
    await page.goto("/labs");
    await page.getByRole("button", { name: /^open .* visual$/i }).first().click();
    await expect(page.getByRole("region", { name: /interactive lab:/i })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator(".katex-error")).toHaveCount(0);

    const cspViolations = await page.evaluate(
      () => (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [],
    );
    expect(cspViolations).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("unified Settings JSON backup exports and restores mastery, notes, and lab missions into a fresh browser context", async ({
    page,
    browser,
    baseURL,
  }) => {
    test.setTimeout(90_000);

    // Seed 1 mastered topic + 1 completed lab mission
    await page.addInitScript(() => {
      if (window.localStorage.getItem("__wave1_seeded")) return;
      window.localStorage.setItem("__wave1_seeded", "1");
      const now = Date.now();
      window.localStorage.setItem("malex_lab_missions_v1", JSON.stringify(["place-value-zoom-tenths"]));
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
              stabilityDays: 10,
              reps: 4,
              lapses: 0,
              lastReviewedAt: now,
              dueAt: now + 86_400_000,
              avgResponseMs: 5000,
              updatedAt: now,
              everMastered: true,
            },
          },
          events: [],
          mistakeHistory: [],
          lifetimeXp: 25,
          earnedBadges: {},
          updatedAt: now,
        }),
      );
    });

    // Save a personal note in /notebook
    await page.goto("/notebook?tab=notes");
    await page.getByLabel(/new note/i).fill("Wave 1 unified vault note: $x^2 - 1 = (x-1)(x+1)$.");
    await page.getByRole("button", { name: /save note/i }).click();
    await expect(page.getByText(/Wave 1 unified vault note/i)).toBeVisible();

    // Export unified backup from /settings#data
    await page.goto("/settings#data");
    await expect(page.getByTestId("settings-sync-status")).toContainText("Saved on this device");
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: /export malex backup/i }).click();
    const download = await downloadPromise;
    const backupPath = join(mkdtempSync(join(tmpdir(), "malex-wave1-")), "vault-backup.json");
    await download.saveAs(backupPath);

    const exported = JSON.parse(readFileSync(backupPath, "utf8")) as {
      app: string;
      state: {
        mastery: Record<string, unknown>;
        notes?: Array<{ text: string }>;
        completedLabMissions?: Record<string, number>;
      };
    };
    expect(exported.app).toBe("Malex");
    expect(exported.state.mastery["place-value"]).toBeTruthy();
    expect(exported.state.notes?.some((n) => n.text.includes("Wave 1 unified vault note"))).toBe(true);
    expect(exported.state.completedLabMissions?.["place-value-zoom-tenths"]).toBeGreaterThan(0);

    // Import into a brand-new empty browser context (simulating a second device)
    const deviceB = await browser.newContext({ baseURL });
    const pageB = await deviceB.newPage();
    try {
      await pageB.goto("/settings#data");
      await pageB.getByRole("button", { name: /export malex backup/i }).waitFor({ timeout: 15_000 });
      await pageB.locator("#deltamu-import-file").setInputFiles(backupPath);
      await expect(pageB.getByText(/restored backup/i)).toBeVisible({ timeout: 10_000 });
      await expect(pageB.getByText(/1 of 90 topics mastered/i)).toBeVisible();

      // Verify restored note on /notebook
      await pageB.goto("/notebook?tab=notes");
      await expect(pageB.getByText(/Wave 1 unified vault note/i)).toBeVisible({ timeout: 10_000 });
      await expect(pageB.locator(".katex-error")).toHaveCount(0);

      // Verify restored Concept Lab mission on /labs
      await pageB.goto("/labs");
      await expect(pageB.getByTestId("labs-missions-total")).toContainText("1 / 126 done", {
        timeout: 15_000,
      });
    } finally {
      await deviceB.close();
    }
  });

  test("offline resilience: Settings reports offline state honestly and local note capture works offline with zero errors", async ({
    page,
    context,
  }) => {
    test.setTimeout(60_000);
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() !== "error") return;
      const text = msg.text();
      if (text.includes("_next/webpack-hmr")) return;
      consoleErrors.push(text);
    });

    await page.goto("/settings#data");
    const syncStatus = page.getByTestId("settings-sync-status");
    await expect(syncStatus).toBeVisible({ timeout: 15_000 });
    await expect(syncStatus).toContainText("Saved on this device");

    await context.setOffline(true);
    await expect(syncStatus).toContainText(/Offline · changes are saved on this device/i, {
      timeout: 5_000,
    });
    await context.setOffline(false);
    await expect(syncStatus).toContainText(/Saved on this device/i, { timeout: 5_000 });

    // Capture a study note while offline and confirm persistence after reconnecting
    await page.goto("/notebook?tab=notes");
    await context.setOffline(true);
    await page.getByLabel(/new note/i).fill("Offline note written without network.");
    await page.getByRole("button", { name: /save note/i }).click();
    await expect(page.getByText("Offline note written without network.")).toBeVisible();

    await context.setOffline(false);
    await page.reload();
    await page.goto("/notebook?tab=notes");
    await expect(page.getByText("Offline note written without network.")).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
