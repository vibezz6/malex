// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

let mockPathname = "/today";
const pushMock = vi.fn();
const replaceMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: pushMock }),
  usePathname: () => mockPathname,
  useSearchParams: () => new URLSearchParams(""),
}));

import { AppShell } from "./AppShell";

function installMemoryStorage() {
  const make = (): Storage => {
    const map = new Map<string, string>();
    return {
      get length() {
        return map.size;
      },
      clear() {
        map.clear();
      },
      getItem(k) {
        return map.has(k) ? map.get(k)! : null;
      },
      key(i) {
        return Array.from(map.keys())[i] ?? null;
      },
      removeItem(k) {
        map.delete(k);
      },
      setItem(k, v) {
        map.set(k, String(v));
      },
    };
  };
  Object.defineProperty(window, "localStorage", { configurable: true, value: make() });
  Object.defineProperty(window, "sessionStorage", { configurable: true, value: make() });
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

describe("PR 1 — Navigation Ergonomics, WAI-ARIA More Menu & Z-Index Contract", () => {
  beforeEach(() => {
    mockPathname = "/today";
    installMemoryStorage();
    pushMock.mockReset();
    replaceMock.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders generous full-height desktop nav hitboxes with zero 24px dead gaps", () => {
    render(
      <AppShell viewer={null} supabaseConfigured={false} signOutAction={async () => {}}>
        <div>Desk</div>
      </AppShell>,
    );

    const primaryNav = screen.getByRole("navigation", { name: "Primary" });
    expect(primaryNav.className).toContain("h-full");
    expect(primaryNav.className).toContain("gap-1");
    expect(primaryNav.className).not.toContain("gap-6");

    const todayLink = primaryNav.querySelector('a[href="/today"]')!;
    const mapLink = primaryNav.querySelector('a[href="/map?view=tree"]')!;
    expect(todayLink.className).toContain("h-full");
    expect(todayLink.className).toContain("px-3");
    expect(todayLink.getAttribute("aria-current")).toBe("page");
    expect(mapLink.className).toContain("px-3");
    expect(mapLink.getAttribute("aria-current")).toBeNull();
  });

  it("supports full WAI-ARIA keyboard navigation and focus restoration on the More menu", () => {
    render(
      <AppShell viewer={null} supabaseConfigured={false} signOutAction={async () => {}}>
        <div>Desk</div>
      </AppShell>,
    );

    const moreTrigger = screen.getByRole("button", { name: /more/i });
    expect(moreTrigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(moreTrigger.getAttribute("aria-expanded")).toBe("false");

    // ArrowDown opens menu and focuses first menuitem (Visuals)
    moreTrigger.focus();
    fireEvent.keyDown(moreTrigger, { key: "ArrowDown" });

    const menu = screen.getByRole("menu", { name: "More destinations" });
    expect(moreTrigger.getAttribute("aria-expanded")).toBe("true");
    const items = screen.getAllByRole("menuitem");
    expect(items.length).toBe(5);
    expect(document.activeElement).toBe(items[0]);

    // ArrowDown -> next item
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement).toBe(items[1]);

    // End -> last item
    fireEvent.keyDown(menu, { key: "End" });
    expect(document.activeElement).toBe(items[items.length - 1]);

    // ArrowDown wraps back to first item
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement).toBe(items[0]);

    // ArrowUp wraps to last item
    fireEvent.keyDown(menu, { key: "ArrowUp" });
    expect(document.activeElement).toBe(items[items.length - 1]);

    // Home -> first item
    fireEvent.keyDown(menu, { key: "Home" });
    expect(document.activeElement).toBe(items[0]);

    // Escape closes menu and restores focus to More trigger
    fireEvent.keyDown(menu, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(moreTrigger);

    // ArrowUp on trigger opens and focuses last item; Tab closes cleanly
    fireEvent.keyDown(moreTrigger, { key: "ArrowUp" });
    const reopenedItems = screen.getAllByRole("menuitem");
    expect(document.activeElement).toBe(reopenedItems[reopenedItems.length - 1]);
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Tab" });
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("shows instant optimistic active-tab state and calm top route shimmer on plain click", () => {
    render(
      <AppShell viewer={null} supabaseConfigured={false} signOutAction={async () => {}}>
        <div>Desk</div>
      </AppShell>,
    );

    const primaryNav = screen.getByRole("navigation", { name: "Primary" });
    const mapLink = primaryNav.querySelector('a[href="/map?view=tree"]')!;
    expect(screen.queryByTestId("route-progress-shimmer")).toBeNull();

    // Modified click (metaKey) should NOT trigger optimistic highlight or shimmer
    fireEvent.click(mapLink, { metaKey: true, button: 0 });
    expect(screen.queryByTestId("route-progress-shimmer")).toBeNull();

    // Plain left click triggers instant optimistic feedback
    fireEvent.click(mapLink, { button: 0 });
    expect(screen.getByTestId("route-progress-shimmer")).not.toBeNull();
    expect(mapLink.getAttribute("aria-current")).toBe("page");
  });

  it("assigns mobile header z-header strictly above main & bottom bar and restores MobileNav focus on Escape", () => {
    const { container } = render(
      <AppShell viewer={null} supabaseConfigured={false} signOutAction={async () => {}}>
        <div>Desk</div>
      </AppShell>,
    );

    const headers = Array.from(container.querySelectorAll("header"));
    expect(headers.length).toBe(2);
    for (const h of headers) {
      expect(h.className).toContain("z-[var(--z-header)]");
    }

    const bottomNav = screen.getByRole("navigation", { name: "Mobile navigation" });
    expect(bottomNav.className).toContain("z-[var(--z-bottom-nav)]");

    const openMenuBtn = screen.getByRole("button", { name: "Open menu" });
    openMenuBtn.focus();
    fireEvent.click(openMenuBtn);
    expect(screen.getByRole("dialog", { name: "Navigation menu" })).not.toBeNull();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Navigation menu" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Open menu" }));
  });

  it("defines a strictly monotonic z-index scale in globals.css", () => {
    const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
    const tokens = [
      "--z-base",
      "--z-canvas-edges",
      "--z-canvas-nodes",
      "--z-canvas-hud",
      "--z-sticky",
      "--z-bottom-nav",
      "--z-header",
      "--z-popover",
      "--z-backdrop",
      "--z-sheet",
      "--z-modal",
      "--z-skip",
    ];
    const values = tokens.map((name) => {
      const m = css.match(new RegExp(`${name}:\\s*(\\d+)`));
      expect(m, `missing CSS token ${name}`).not.toBeNull();
      return Number(m![1]);
    });
    for (let i = 1; i < values.length; i++) {
      expect(values[i], `${tokens[i]} must exceed ${tokens[i - 1]}`).toBeGreaterThan(values[i - 1]!);
    }
  });
});
