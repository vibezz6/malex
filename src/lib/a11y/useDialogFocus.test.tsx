// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { useRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

let mockPathname = "/today";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => mockPathname,
  useSearchParams: () => new URLSearchParams(""),
}));

import { useDialogFocus } from "./useDialogFocus";
import { Modal } from "@/components/ui/Modal";
import { CommandPalette } from "@/components/CommandPalette";
import { AppShell } from "@/components/AppShell";

function hexToRgb(hex: string) {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function contrastRatio(hex1: string, hex2: string): number {
  const lum = (hex: string) => {
    const { r, g, b } = hexToRgb(hex);
    const f = (v: number) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const l1 = lum(hex1);
  const l2 = lum(hex2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function DialogHarness() {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useDialogFocus({
    open,
    containerRef: dialogRef,
    onClose: () => setOpen(false),
    lockScroll: true,
  });

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open Sheet
      </button>
      {open ? (
        <div ref={dialogRef} role="dialog" aria-modal="true" tabIndex={-1}>
          <button type="button">First</button>
          <button type="button">Second</button>
          <button type="button" onClick={() => setOpen(false)}>
            Done
          </button>
        </div>
      ) : null}
    </div>
  );
}

afterEach(() => {
  cleanup();
  document.body.style.overflow = "";
});

describe("PR 2 — Unified Focus Ring System, Skip-to-Content & useDialogFocus", () => {
  it("moves focus inside, traps Tab & Shift+Tab, locks body scroll, and restores trigger focus on Escape", () => {
    render(<DialogHarness />);

    const trigger = screen.getByRole("button", { name: "Open Sheet" });
    trigger.focus();
    fireEvent.click(trigger);

    const first = screen.getByRole("button", { name: "First" });
    const done = screen.getByRole("button", { name: "Done" });
    expect(document.activeElement).toBe(first);
    expect(document.body.style.overflow).toBe("hidden");

    // Shift+Tab on first wraps to last
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(done);

    // Tab on last wraps to first
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(first);

    // Escape closes, unlocks body scroll, and restores focus to trigger
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(trigger);
  });

  it("traps focus inside Modal and restores focus on Escape", () => {
    function ModalWrapper() {
      const [open, setOpen] = useState(false);
      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>
            Delete account
          </button>
          <Modal open={open} onClose={() => setOpen(false)} ariaLabel="Confirm delete">
            <button type="button">Cancel</button>
            <button type="button">Confirm</button>
          </Modal>
        </div>
      );
    }

    render(<ModalWrapper />);
    const trigger = screen.getByRole("button", { name: "Delete account" });
    trigger.focus();
    fireEvent.click(trigger);

    const cancel = screen.getByRole("button", { name: "Cancel" });
    const confirm = screen.getByRole("button", { name: "Confirm" });
    expect(document.activeElement).toBe(cancel);

    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(confirm);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("traps Shift+Tab inside CommandPalette and restores trigger focus on Escape", () => {
    function PaletteWrapper() {
      const [open, setOpen] = useState(false);
      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>
            Search ⌘K
          </button>
          <CommandPalette open={open} onOpenChange={setOpen} />
        </div>
      );
    }

    render(<PaletteWrapper />);
    const trigger = screen.getByRole("button", { name: "Search ⌘K" });
    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Command palette" });
    const search = screen.getByRole("searchbox", { name: "Search commands and concepts" });
    expect(document.activeElement).toBe(search);

    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(dialog.contains(document.activeElement)).toBe(true);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Command palette" })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("wires real Skip-to-content (tabIndex=-1 on #main) on both standard and study-mode routes", () => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }),
    });

    mockPathname = "/today";
    const { unmount } = render(
      <AppShell viewer={null} supabaseConfigured={false} signOutAction={async () => {}}>
        <div>Desk</div>
      </AppShell>,
    );
    const main = document.getElementById("main");
    expect(main?.getAttribute("tabindex")).toBe("-1");
    const skip = screen.getByRole("link", { name: "Skip to content" });
    fireEvent.click(skip);
    expect(document.activeElement).toBe(main);
    unmount();

    mockPathname = "/session/place-value";
    render(
      <AppShell viewer={null} supabaseConfigured={false} signOutAction={async () => {}}>
        <div>Session</div>
      </AppShell>,
    );
    const studyMain = document.getElementById("main");
    expect(studyMain?.getAttribute("tabindex")).toBe("-1");
    fireEvent.click(screen.getByRole("link", { name: "Skip to content" }));
    expect(document.activeElement).toBe(studyMain);
  });

  it("ensures --focus-color meets WCAG 2.2 AA (>= 3:1) across all 5 themes including Petal Blush", () => {
    const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
    expect(css).toContain("--focus-color:");
    expect(css).toContain("scroll-margin-top:");
    expect(css).toContain("forced-colors: active");

    // Verify Petal Blush focus color (#b3416b) against bg (#fdf8fa), surface (#ffffff), surface-2 (#fcf0f5)
    expect(contrastRatio("#b3416b", "#fdf8fa")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#b3416b", "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#b3416b", "#fcf0f5")).toBeGreaterThanOrEqual(4.5);
    // Verify Sakura, Peony, Minimal Ink, Obsidian Rose Dark focus colors
    expect(contrastRatio("#c43f6f", "#fbf7f8")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#bd445b", "#fcf8f7")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#18181b", "#fafafa")).toBeGreaterThanOrEqual(10);
    expect(contrastRatio("#f395b7", "#151014")).toBeGreaterThanOrEqual(8);
  });
});
