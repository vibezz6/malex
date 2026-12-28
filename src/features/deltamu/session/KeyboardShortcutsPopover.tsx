"use client";

import { useEffect, useRef } from "react";

const SHORTCUT_ITEMS: ReadonlyArray<{ keys: string; label: string; hideInQuiz?: boolean }> = [
  { keys: "Enter", label: "Check answer / Continue" },
  { keys: "H", label: "Toggle hint", hideInQuiz: true },
  { keys: "G", label: "Walk me through (next step)", hideInQuiz: true },
  { keys: "S", label: "Toggle Scratchpad" },
  { keys: "T", label: "Toggle Math Tutor", hideInQuiz: true },
  { keys: "V", label: "Toggle Interactive Visual", hideInQuiz: true },
  { keys: "E", label: "Toggle Reference & Examples", hideInQuiz: true },
  { keys: "⌘Z / ⌘⇧Z", label: "Undo / Redo in Scratchpad" },
  { keys: "?", label: "Toggle this shortcuts list" },
];

export function KeyboardShortcutsPopover({
  open,
  onOpenChange,
  isQuiz = false,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  isQuiz?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        onOpenChange(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onOpenChange(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [onOpenChange, open]);

  const items = isQuiz
    ? SHORTCUT_ITEMS.filter((item) => !item.hideInQuiz)
    : SHORTCUT_ITEMS;

  return (
    <div ref={containerRef} className="relative hidden desktop-fine:inline-flex">
      <button
        ref={triggerRef}
        type="button"
        data-testid="hud-shortcuts-btn"
        aria-label="Keyboard shortcuts"
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Keyboard shortcuts (?)"
        onClick={() => onOpenChange(!open)}
        className={
          open
            ? "inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_40%,var(--hairline))] bg-[var(--accent-soft)] font-mono text-xs font-semibold text-[var(--accent-text)] transition-colors"
            : "inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-[var(--radius)] font-mono text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
        }
      >
        ?
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Keyboard shortcuts"
          data-testid="keyboard-shortcuts-popover"
          className="malex-menu-enter absolute right-0 top-full z-[var(--z-popover)] mt-2 w-72 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-3.5 shadow-[var(--sheet-hero-shadow)]"
        >
          <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
              Studio Shortcuts
            </p>
            <span className="font-mono text-[10px] text-[var(--muted)]">Esc to close</span>
          </div>
          <ul className="mt-2.5 space-y-1.5">
            {items.map((item) => (
              <li key={item.keys} className="flex items-center justify-between gap-3 text-xs">
                <span className="text-[var(--ink)]">{item.label}</span>
                <kbd className="shrink-0 rounded-[5px] border border-[var(--hairline)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--muted)]">
                  {item.keys}
                </kbd>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
