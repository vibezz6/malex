"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  PALETTE_OPTIONS,
  applyPalette,
  readStoredPalette,
  storePalette,
  type ColorPalette,
} from "./theme";

function readIsDarkMode(): boolean {
  if (typeof document === "undefined") return false;
  const doc = document.documentElement;
  return doc.dataset.theme === "dark" || doc.classList.contains("dark");
}

export function PalettePicker() {
  const [palette, setPalette] = useState<ColorPalette>("sakura");
  const [mounted, setMounted] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setPalette(readStoredPalette());
    setIsDark(readIsDarkMode());
    setMounted(true);

    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => {
      setIsDark(readIsDarkMode());
      setPalette(readStoredPalette());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-palette", "class"],
    });
    return () => observer.disconnect();
  }, []);

  function choose(next: ColorPalette) {
    setPalette(next);
    applyPalette(next);
    storePalette(next);
  }

  return (
    <div className="space-y-2.5">
      {mounted && isDark ? (
        <p
          data-testid="palette-dark-note"
          className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-2 text-xs leading-relaxed text-[var(--muted)]"
        >
          Light mode palettes — Obsidian Rose is active in Dark mode.
        </p>
      ) : null}
      <div
        role="radiogroup"
        aria-label="Color palette"
        className={cn("grid gap-3 sm:grid-cols-2", mounted && isDark && "opacity-75")}
      >
      {PALETTE_OPTIONS.map((option) => {
        const active = mounted && palette === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => choose(option.id)}
            className={cn(
              "flex flex-col items-start gap-2.5 rounded-[var(--radius-lg)] border p-4 text-left outline-none transition-colors focus-visible:shadow-[var(--focus-ring)]",
              active
                ? "border-[var(--accent)] bg-[var(--surface-2)]"
                : "border-[var(--hairline)] bg-[var(--surface)] hover:border-[var(--accent)]",
            )}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-4 w-4 rounded-full border border-black/10 dark:border-white/15"
                  style={{ backgroundColor: option.swatch }}
                  aria-hidden
                />
                <span
                  className="inline-block h-4 w-4 rounded-full border border-black/10 dark:border-white/15"
                  style={{ backgroundColor: option.wash }}
                  aria-hidden
                />
              </div>
              {active ? (
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-fg)]">
                  <Check className="h-3 w-3" aria-hidden />
                </span>
              ) : null}
            </div>
            <div>
              <p className="text-sm font-medium text-[var(--ink)]">{option.label}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted)]">
                {option.description}
              </p>
            </div>
          </button>
        );
      })}
      </div>
    </div>
  );
}
