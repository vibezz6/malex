"use client";

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useDialogFocus } from "@/lib/a11y/useDialogFocus";
import type { OsNavLink } from "@/components/osNav";

interface MobileNavProps {
  links: ReadonlyArray<OsNavLink>;
  pathname: string;
  isActive: (link: OsNavLink) => boolean;
  dueReviewCount: number;
  viewer: string | null;
  supabaseConfigured: boolean;
  signOutAction: () => Promise<void>;
  onSignOut: () => void;
  onNavigate?: (href: string, event: ReactMouseEvent<HTMLAnchorElement>) => void;
}

/**
 * Mobile disclosure for every OS destination plus account controls.
 * Hidden at `md` and up, where the top editorial bar is the primary navigation.
 */
export function MobileNav({
  links,
  pathname,
  isActive,
  dueReviewCount,
  viewer,
  supabaseConfigured,
  signOutAction,
  onSignOut,
  onNavigate,
}: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useDialogFocus({
    open,
    containerRef: menuRef,
    onClose: () => setOpen(false),
    lockScroll: false,
    trapFocus: true,
    restoreFocus: true,
  });

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative md:hidden">
      <button
        ref={triggerRef}
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-nav-menu"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius)] border border-transparent text-[var(--muted)] outline-none hover:border-[var(--hairline)] hover:text-[var(--ink)] active:bg-[var(--surface-2)] focus-visible:shadow-[var(--focus-ring)]"
      >
        {open ? (
          <X className="h-[18px] w-[18px]" aria-hidden />
        ) : (
          <Menu className="h-[18px] w-[18px]" aria-hidden />
        )}
      </button>

      {open ? (
        <div
          ref={menuRef}
          id="mobile-nav-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          tabIndex={-1}
          className="malex-menu-enter overscroll-contain absolute right-0 top-full z-[var(--z-popover)] mt-2 max-h-[calc(100dvh-5.5rem)] w-64 overflow-y-auto rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-2 shadow-[var(--sheet-hero-shadow)] outline-none"
        >
          <nav aria-label="All destinations" className="space-y-1">
            {(
              [
                ["primary", "Study"],
                ["depth", "Extra Practice"],
                ["tools", "Help & Notes"],
              ] as const
            ).map(([groupKey, heading], groupIdx) => {
              const groupLinks = links.filter((link) => link.group === groupKey);
              if (groupLinks.length === 0) return null;
              return (
                <div
                  key={groupKey}
                  className={groupIdx > 0 ? "border-t border-[var(--hairline)] pt-1.5" : undefined}
                >
                  <p className="px-3 pb-0.5 pt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                    {heading}
                  </p>
                  {groupLinks.map((link) => {
                    const active = isActive(link);
                    const showDue = link.code === "04" && dueReviewCount > 0;
                    return (
                      <Link
                        key={link.code}
                        href={link.href}
                        aria-current={active ? "page" : undefined}
                        onClick={(event) => {
                          onNavigate?.(link.href, event);
                          setOpen(false);
                        }}
                        className={cn(
                          "flex min-h-11 items-center justify-between gap-3 rounded-[var(--radius)] px-3 text-sm outline-none transition-colors active:bg-[var(--surface-2)] focus-visible:shadow-[var(--focus-ring)]",
                          active
                            ? "bg-[var(--surface-2)] font-medium text-[var(--ink)]"
                            : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]",
                        )}
                      >
                        <span className="min-w-0 flex-1 truncate">{link.label}</span>
                        {showDue ? (
                          <>
                            <span
                              className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]"
                              aria-hidden="true"
                            />
                            <span className="sr-only">{dueReviewCount} due</span>
                          </>
                        ) : null}
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </nav>
          <div className="mt-1 border-t border-[var(--hairline)] p-1">
            {viewer ? (
              <form action={signOutAction} onSubmit={onSignOut}>
                <button
                  type="submit"
                  className="flex min-h-11 w-full items-center rounded-[var(--radius)] px-3 text-left text-sm text-[var(--muted)] outline-none hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
                >
                  Sign out
                </button>
              </form>
            ) : supabaseConfigured ? (
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center rounded-[var(--radius)] px-3 text-sm text-[var(--muted)] outline-none hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
              >
                Sign in
              </Link>
            ) : (
              <p className="px-3 py-2 text-xs text-[var(--muted)]">Local device</p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
