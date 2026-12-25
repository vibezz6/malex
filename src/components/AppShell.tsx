"use client";

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronDown, Search, Settings } from "lucide-react";
import { CommandPalette } from "@/components/CommandPalette";
import { MobileNav } from "@/components/MobileNav";
import {
  APP_NAV_LINKS,
  MOBILE_TAB_CODES,
  PRIMARY_NAV_CODES,
  SECONDARY_NAV_CODES,
  isOsNavActive,
  isStudyPath,
  type OsNavLink,
} from "@/components/osNav";
import { QuickThemeButton } from "@/lib/theme/QuickThemeButton";
import { DeltaMuProvider, useOptionalDeltaMuContext } from "@/features/deltamu/DeltaMuContext";
import { createInitialState } from "@/features/deltamu/mastery";
import { computeOperativeProfile } from "@/features/deltamu/operative";
import { clearLocalDeltaMuStorage } from "@/features/deltamu/storage";
import { cn } from "@/lib/cn";

export { APP_NAV_LINKS };

const SKIP =
  "sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-[var(--radius)] focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-sm focus:text-[var(--ink)] focus:shadow-[var(--focus-ring)]";

function mainClassName(pathname: string): string {
  if (pathname === "/map" || pathname.startsWith("/map/")) {
    return "w-full min-w-0 flex-1 px-0 py-0 pb-20 md:pb-0 md:flex md:flex-none md:h-[calc(100dvh-var(--nav-h))] md:min-h-0 md:flex-col md:overflow-hidden";
  }
  if (pathname === "/today") {
    return "mx-auto w-full min-w-0 max-w-5xl flex-1 px-4 py-6 pb-24 sm:px-6 md:py-10 md:pb-14";
  }
  if (pathname === "/review") {
    return "mx-auto flex w-full min-w-0 max-w-5xl flex-1 flex-col px-4 py-6 pb-24 sm:px-6 md:py-8 md:pb-12";
  }
  if (pathname === "/labs" || pathname === "/notebook" || pathname === "/mentor") {
    return "mx-auto flex w-full min-w-0 max-w-6xl flex-1 flex-col px-4 py-6 pb-24 sm:px-6 md:py-8 md:pb-12";
  }
  return "mx-auto w-full min-w-0 max-w-5xl flex-1 px-4 py-6 pb-24 sm:px-6 sm:py-8 md:px-8 md:pb-12";
}

function SearchViewProbe({ onView }: { onView: (view: string | null) => void }) {
  const view = useSearchParams().get("view");
  useLayoutEffect(() => {
    onView(view);
  }, [onView, view]);
  return null;
}

export function AppShell(props: {
  viewer: string | null;
  supabaseConfigured: boolean;
  signOutAction: () => Promise<void>;
  children: React.ReactNode;
}) {
  return (
    <DeltaMuProvider>
      <AppShellInner {...props} />
    </DeltaMuProvider>
  );
}

function AppShellInner({
  viewer,
  supabaseConfigured,
  signOutAction,
  children,
}: {
  viewer: string | null;
  supabaseConfigured: boolean;
  signOutAction: () => Promise<void>;
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const deltaMu = useOptionalDeltaMuContext();
  const [view, setView] = useState<string | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement | null>(null);
  const ready = deltaMu?.ready ?? false;
  const profile = useMemo(
    () =>
      computeOperativeProfile(
        deltaMu?.state ?? createInitialState(0),
        ready ? Date.now() : 0,
      ),
    [deltaMu?.state, ready],
  );

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [moreOpen]);

  const onSignOut = () => {
    if (deltaMu) deltaMu.resetForSignOut();
    else clearLocalDeltaMuStorage();
  };

  const active = (link: OsNavLink) => isOsNavActive(link, pathname, view);

  if (isStudyPath(pathname)) {
    return (
      <div className="min-h-full bg-[var(--bg)]">
        <a href="#main" className={SKIP}>
          Skip to content
        </a>
        <main id="main">{children}</main>
      </div>
    );
  }

  const primaryLinks = APP_NAV_LINKS.filter((link) =>
    (PRIMARY_NAV_CODES as readonly string[]).includes(link.code),
  );
  const secondaryLinks = APP_NAV_LINKS.filter((link) =>
    (SECONDARY_NAV_CODES as readonly string[]).includes(link.code),
  );
  const depthLinks = secondaryLinks.filter((link) => link.group === "depth");
  const toolLinks = secondaryLinks.filter((link) => link.group === "tools");
  const secondaryActive = secondaryLinks.some((link) => active(link));
  const tabs = APP_NAV_LINKS.filter((link) =>
    (MOBILE_TAB_CODES as readonly string[]).includes(link.code),
  );

  return (
    <div className="atelier-canvas flex min-h-full min-w-0 flex-col">
      <a href="#main" className={SKIP}>
        Skip to content
      </a>
      <Suspense fallback={null}>
        <SearchViewProbe onView={setView} />
      </Suspense>

      {/* Calm Desktop Top Bar: Today · Map · Review · Progress · More ▾ | Search · Theme · Settings */}
      <header className="sticky top-0 z-30 hidden h-[var(--nav-h)] border-b border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_94%,transparent)] backdrop-blur-sm md:block">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-6">
          <nav aria-label="Primary" className="flex items-center gap-6">
            {primaryLinks.map((link) => (
              <TopLink
                key={link.code}
                link={link}
                active={active(link)}
                dueReviewCount={profile.dueReviewCount}
              />
            ))}

            <div ref={moreRef} className="relative">
              <button
                type="button"
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                onClick={() => setMoreOpen((v) => !v)}
                className={cn(
                  "inline-flex min-h-11 items-center gap-1 border-b-2 px-0.5 text-sm outline-none transition-colors focus-visible:shadow-[var(--focus-ring)]",
                  secondaryActive || moreOpen
                    ? "border-[var(--accent)] text-[var(--ink)]"
                    : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]",
                )}
              >
                <span>More</span>
                <ChevronDown
                  className={cn("h-3.5 w-3.5 transition-transform", moreOpen && "rotate-180")}
                  aria-hidden
                />
              </button>

              {moreOpen ? (
                <div
                  role="menu"
                  className="malex-dialog-enter absolute left-1/2 top-full z-50 mt-2 w-64 -translate-x-1/2 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-2 shadow-[var(--sheet-hero-shadow)]"
                >
                  <p className="px-2.5 pb-1 pt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                    Extra Practice
                  </p>
                  {depthLinks.map((link) => {
                    const isCurrent = active(link);
                    return (
                      <Link
                        key={link.code}
                        href={link.href}
                        role="menuitem"
                        aria-current={isCurrent ? "page" : undefined}
                        onClick={() => setMoreOpen(false)}
                        className={cn(
                          "flex min-h-11 items-center justify-between gap-2 rounded-[var(--radius)] px-2.5 py-1.5 transition-colors",
                          isCurrent
                            ? "bg-[var(--surface-2)] text-[var(--ink)]"
                            : "text-[var(--ink)] hover:bg-[var(--surface-2)]",
                        )}
                      >
                        <span className="min-w-0">
                          <span className={cn("block text-sm", isCurrent ? "font-medium" : "font-normal")}>
                            {link.label}
                          </span>
                          <span className="block text-[11px] text-[var(--muted)]">
                            {link.description}
                          </span>
                        </span>
                        {isCurrent ? (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" aria-hidden />
                        ) : null}
                      </Link>
                    );
                  })}
                  <div className="my-1.5 border-t border-[var(--hairline)]" />
                  <p className="px-2.5 pb-1 pt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                    Help & Notes
                  </p>
                  {toolLinks.map((link) => {
                    const isCurrent = active(link);
                    return (
                      <Link
                        key={link.code}
                        href={link.href}
                        role="menuitem"
                        aria-current={isCurrent ? "page" : undefined}
                        onClick={() => setMoreOpen(false)}
                        className={cn(
                          "flex min-h-11 items-center justify-between gap-2 rounded-[var(--radius)] px-2.5 py-1.5 transition-colors",
                          isCurrent
                            ? "bg-[var(--surface-2)] text-[var(--ink)]"
                            : "text-[var(--ink)] hover:bg-[var(--surface-2)]",
                        )}
                      >
                        <span className="min-w-0">
                          <span className={cn("block text-sm", isCurrent ? "font-medium" : "font-normal")}>
                            {link.label}
                          </span>
                          <span className="block text-[11px] text-[var(--muted)]">
                            {link.description}
                          </span>
                        </span>
                        {isCurrent ? (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" aria-hidden />
                        ) : null}
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </nav>

          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Search ⌘K"
              title="Search (⌘K)"
              className="atelier-press inline-flex h-9 shrink-0 items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/70 px-2.5 text-xs text-[var(--muted)] outline-none transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
            >
              <Search className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <kbd className="font-mono text-[10px] tracking-wider text-[var(--muted)]">⌘K</kbd>
            </button>

            <QuickThemeButton />

            <Link
              href="/settings"
              aria-label="Settings"
              title="Settings"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius)] border border-transparent text-[var(--muted)] outline-none hover:border-[var(--hairline)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
            >
              <Settings className="h-[17px] w-[17px]" aria-hidden />
            </Link>

            <AccountControl
              viewer={viewer}
              supabaseConfigured={supabaseConfigured}
              signOutAction={signOutAction}
              onSignOut={onSignOut}
              compact
            />
          </div>
        </div>
      </header>

      {/* Calm Mobile Header (>=44px touch targets) */}
      <header className="flex h-14 items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_95%,transparent)] px-3 backdrop-blur-sm md:hidden">
        <Link
          href="/today"
          className="atelier-serif inline-flex min-h-11 items-center px-1.5 text-base font-medium tracking-tight text-[var(--ink)]"
        >
          Malex
        </Link>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            aria-label="Search ⌘K"
            title="Search (⌘K)"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius)] text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
          >
            <Search className="h-[17px] w-[17px]" aria-hidden />
          </button>
          <QuickThemeButton />
          <Link
            href="/settings"
            aria-label="Settings"
            title="Settings"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius)] text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
          >
            <Settings className="h-[17px] w-[17px]" aria-hidden />
          </Link>
          <MobileNav
            links={APP_NAV_LINKS}
            pathname={pathname}
            isActive={active}
            dueReviewCount={profile.dueReviewCount}
            viewer={viewer}
            supabaseConfigured={supabaseConfigured}
            signOutAction={signOutAction}
            onSignOut={onSignOut}
          />
        </div>
      </header>

      <main id="main" className={mainClassName(pathname)}>
        {children}
      </main>

      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />

      {/* Whisper-Clean Mobile Bottom Bar (4 clean tabs with safe-area padding) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_96%,transparent)] pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
      >
        <div className="flex">
          {tabs.map((link) => {
            const isCurrent = active(link);
            const showDue = link.code === "04" && profile.dueReviewCount > 0;
            return (
              <Link
                key={link.code}
                href={link.href}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "flex min-h-13 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap border-t-2 px-1 text-center text-xs font-medium",
                  isCurrent
                    ? "border-[var(--accent)] text-[var(--ink)]"
                    : "border-transparent text-[var(--muted)]",
                )}
              >
                <span className="truncate">{link.shortLabel}</span>
                {showDue ? (
                  <>
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
                      aria-hidden="true"
                    />
                    <span className="sr-only">{profile.dueReviewCount} due</span>
                  </>
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function TopLink({
  link,
  active,
  dueReviewCount,
}: {
  link: OsNavLink;
  active: boolean;
  dueReviewCount: number;
}) {
  const showDue = link.code === "04" && dueReviewCount > 0;
  return (
    <Link
      href={link.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-0.5 text-sm outline-none transition-colors focus-visible:shadow-[var(--focus-ring)]",
        active
          ? "border-[var(--accent)] font-medium text-[var(--ink)]"
          : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]",
      )}
    >
      <span>{link.label}</span>
      {showDue ? (
        <span
          className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
          aria-label={`${dueReviewCount} due`}
        />
      ) : null}
    </Link>
  );
}

function AccountControl({
  viewer,
  supabaseConfigured,
  signOutAction,
  onSignOut,
  compact = false,
}: {
  viewer: string | null;
  supabaseConfigured: boolean;
  signOutAction: () => Promise<void>;
  onSignOut: () => void;
  compact?: boolean;
}) {
  const itemClass = compact
    ? "inline-flex min-h-10 items-center rounded-[var(--radius)] px-2.5 text-xs text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
    : "inline-flex min-h-10 w-full items-center justify-center truncate rounded-[var(--radius)] px-2 text-xs text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]";
  if (viewer) {
    return (
      <form action={signOutAction} onSubmit={onSignOut} className={compact ? "shrink-0" : "min-w-0 flex-1"}>
        <button type="submit" title={viewer} className={itemClass}>
          Sign out
        </button>
      </form>
    );
  }
  if (!supabaseConfigured) return null;
  return (
    <Link href="/login" className={itemClass}>
      Sign in
    </Link>
  );
}
