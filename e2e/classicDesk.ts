import { expect, type Page } from "@playwright/test";

/** Expand the collapsed Classic Desk <details> archive on /today?classic=1. */
export async function openClassicDesk(page: Page) {
  const currentUrl = page.url();
  if (!/[?&]classic=1(?:&|$)/.test(currentUrl)) {
    const target = currentUrl.includes("/today")
      ? currentUrl.includes("?")
        ? `${currentUrl}&classic=1`
        : `${currentUrl}?classic=1`
      : "/today?classic=1";
    await page.goto(target);
  }
  const summary = page.locator("summary", {
    hasText: /classic (paper-first )?desk/i,
  });
  await expect(summary).toBeVisible({ timeout: 15_000 });
  const details = summary.locator("..");
  if ((await details.getAttribute("open")) === null) {
    await summary.getByText(/classic (paper-first )?desk/i).click();
    await expect(details).toHaveAttribute("open", "");
  }
}
