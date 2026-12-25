"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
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
  "sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[var(--z-skip)] focus:rounded-[var(--radius)] focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--ink)] focus:shadow-[var(--focus-ring)]";

function routeAnnouncementLabel(pathname: string): string {
  if (pathname === "/today" || pathname.startsWith("/dashboard")) return "Today";
  if (pathname === "/map" || pathname.startsWith("/map/")) return "Course Map";
  if (pathname === "/review") return "Smart Review";
  if (pathname === "/character") return "Progress";
  if (pathname === "/labs") return "Interactive Visuals";
  if (pathname === "/session/clinic") return "Spot the Mistake";
  if (pathname.startsWith("/session/clinic/")) return "Spot the Mistake exercise";
  if (pathname.startsWith("/session/multistep")) return "Multi-Step practice";
  if (pathname.startsWith("/session/")) return "Math session";
  if (pathname === "/diagnostic" || pathname.startsWith("/diagnostic/")) return "Placement check";
  if (pathname === "/mentor") return "Math Tutor";
  if (pathname === "/notebook") return "Notes";
  if (pathname === "/settings") return "Settings";
  return "";
}

function isPlainLeftClick(event: ReactMouseEvent<HTMLAnchorElement>): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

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
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [routeAnnouncement, setRouteAnnouncement] = useState("");
  const moreRef = useRef<HTMLDivElement | null>(null);
  const moreTriggerRef = useRef<HTMLButtonElement | null>(null);
  const menuItemRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const pendingFocusIndexRef = useRef<number | null>(null);
  const prevPathRef = useRef<string>(pathname);
  const ready = deltaMu?.ready ?? false;
  const profile = useMemo(
    () =>
      computeOperativeProfile(
        deltaMu?.state ?? createInitialState(0),
        ready ? Date.now() : 0,
      ),
    [deltaMu?.state, ready],
  );

  // Clear menus & optimistic shimmer when navigation completes; politely announce route change.
  useEffect(() => {
    setMoreOpen(false);
    setPendingHref(null);
    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname;
      const label = routeAnnouncementLabel(pathname);
      if (label) setRouteAnnouncement(`Navigated to ${label}`);
    }
  }, [pathname, view]);

  // Safety clear in case a navigation is aborted or targets the current route.
  useEffect(() => {
    if (!pendingHref) return;
    const timer = window.setTimeout(() => setPendingHref(null), 4000);
    return () => window.clearTimeout(timer);
  }, [pendingHref]);

  // Close `More` menu on outside pointerdown or Escape (with focus restoration).
  useEffect(() => {
    if (!moreOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setMoreOpen(false);
        moreTriggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [moreOpen]);

  // Move focus into the requested menu item right after opening via keyboard.
  useEffect(() => {
    if (!moreOpen) {
      pendingFocusIndexRef.current = null;
      return;
    }
    const targetIdx = pendingFocusIndexRef.current;
    if (targetIdx === null) return;
    pendingFocusIndexRef.current = null;
    const items = menuItemRefs.current.filter((el): el is HTMLAnchorElement => el !== null);
    if (items.length === 0) return;
    const resolvedIdx = targetIdx < 0 ? items.length - 1 : Math.min(targetIdx, items.length - 1);
    items[resolvedIdx]?.focus();
  }, [moreOpen]);

  const beginNavigation = useCallback(
    (href: string, event: ReactMouseEvent<HTMLAnchorElement>) => {
      if (!isPlainLeftClick(event)) return;
      const nextBase = href.split("?")[0] ?? href;
      if (nextBase !== pathname) {
        setPendingHref(href);
      }
    },
    [pathname],
  );

  const onSignOut = () => {
    if (deltaMu) deltaMu.resetForSignOut();
    else clearLocalDeltaMuStorage();
  };

  const effectivePath = pendingHref ? (pendingHref.split("?")[0] ?? pathname) : pathname;
  const active = (link: OsNavLink) => isOsNavActive(link, effectivePath, view);

  if (isStudyPath(pathname)) {
    return (
      <div className="min-h-full bg-[var(--bg)]">
        <a
          href="#main"
          onClick={() => document.getElementById("main")?.focus()}
          className={SKIP}
        >
          Skip to content
        </a>
        <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {routeAnnouncement}
        </div>
        <main id="main" tabIndex={-1}>{children}</main>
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

  const focusMenuItem = (index: number) => {
    const items = menuItemRefs.current.filter((el): el is HTMLAnchorElement => el !== null);
    if (items.length === 0) return;
    const normalized = ((index % items.length) + items.length) % items.length;
    items[normalized]?.focus();
  };

  const handleMoreTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (moreOpen) {
        focusMenuItem(0);
      } else {
        pendingFocusIndexRef.current = 0;
        setMoreOpen(true);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (moreOpen) {
        focusMenuItem(-1);
      } else {
        pendingFocusIndexRef.current = -1;
        setMoreOpen(true);
      }
    }
  };

  const handleMoreMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = menuItemRefs.current.filter((el): el is HTMLAnchorElement => el !== null);
    if (items.length === 0) return;
    const currentIndex = items.findIndex((el) => el === document.activeElement);

    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusMenuItem(currentIndex < 0 ? 0 : currentIndex + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      focusMenuItem(currentIndex < 0 ? items.length - 1 : currentIndex - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusMenuItem(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusMenuItem(items.length - 1);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setMoreOpen(false);
      moreTriggerRef.current?.focus();
    } else if (event.key === "Tab") {
      setMoreOpen(false);
    }
  };

  menuItemRefs.current = [];
  let menuItemCursor = 0;

  return (
    <div className="atelier-canvas flex min-h-full min-w-0 flex-col">
      <a
        href="#main"
        onClick={() => document.getElementById("main")?.focus()}
        className={SKIP}
      >
        Skip to content
      </a>
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {routeAnnouncement}
      </div>
      {pendingHref ? (
        <div
          aria-hidden="true"
          data-testid="route-progress-shimmer"
          className="pointer-events-none fixed inset-x-0 top-0 z-[var(--z-skip)] h-[2px] overflow-hidden bg-[color-mix(in_srgb,var(--accent)_16%,transparent)]"
        >
          <div className="malex-route-bar h-full w-1/2 rounded-full bg-[var(--accent)]" />
        </div>
      ) : null}
      <Suspense fallback={null}>
        <SearchViewProbe onView={setView} />
      </Suspense>

      {/* Calm Desktop Top Bar: full-height forgiving tabs (Today · Map · Review · Progress · More) */}
      <header className="sticky top-0 z-[var(--z-header)] hidden h-[var(--nav-h)] border-b border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_94%,transparent)] backdrop-blur-sm md:block">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-6">
          <nav aria-label="Primary" className="flex h-full items-stretch gap-1">
            {primaryLinks.map((link) => (
              <TopLink
                key={link.code}
                link={link}
                active={active(link)}
                dueReviewCount={profile.dueReviewCount}
                onNavigate={beginNavigation}
              />
            ))}

            <div
              ref={moreRef}
              className="relative flex h-full items-stretch"
              onBlur={(event) => {
                if (!moreOpen) return;
                const nextFocused = event.relatedTarget as Node | null;
                if (nextFocused && moreRef.current?.contains(nextFocused)) return;
                if (nextFocused) setMoreOpen(false);
              }}
            >
              <button
                ref={moreTriggerRef}
                type="button"
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                aria-controls="more-nav-menu"
                onClick={() => setMoreOpen((v) => !v)}
                onKeyDown={handleMoreTriggerKeyDown}
                className={cn(
                  "relative inline-flex h-full shrink-0 items-center gap-1 rounded-[var(--radius)] px-3 text-sm transition-colors focus-visible:outline-offset-[-3px]",
                  secondaryActive || moreOpen
                    ? "font-medium text-[var(--ink)]"
                    : "text-[var(--muted)] hover:bg-[var(--surface-2)]/75 hover:text-[var(--ink)]",
                )}
              >
                <span>More</span>
                <ChevronDown
                  className={cn("h-3.5 w-3.5 transition-transform duration-150", moreOpen && "rotate-180")}
                  aria-hidden
                />
                {secondaryActive || moreOpen ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-2.5 bottom-0 h-[2px] rounded-full bg-[var(--accent)]"
                  />
                ) : null}
              </button>

              {moreOpen ? (
                <div className="absolute left-0 top-full z-[var(--z-popover)] pt-1.5">
                  <div
                    id="more-nav-menu"
                    role="menu"
                    aria-label="More destinations"
                    onKeyDown={handleMoreMenuKeyDown}
                    className="malex-menu-enter overscroll-contain w-64 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-2 shadow-[var(--sheet-hero-shadow)]"
                  >
                    <p className="px-2.5 pb-1 pt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                      Extra Practice
                    </p>
                    {depthLinks.map((link) => {
                      const isCurrent = active(link);
                      const idx = menuItemCursor++;
                      return (
                        <Link
                          key={link.code}
                          ref={(el) => {
                            menuItemRefs.current[idx] = el;
                          }}
                          href={link.href}
                          role="menuitem"
                          tabIndex={-1}
                          aria-current={isCurrent ? "page" : undefined}
                          onClick={(event) => {
                            beginNavigation(link.href, event);
                            setMoreOpen(false);
                          }}
                          className={cn(
                            "flex min-h-11 items-center justify-between gap-2 rounded-[var(--radius)] px-2.5 py-1.5 outline-none transition-colors focus-visible:bg-[var(--surface-2)] focus-visible:shadow-[var(--focus-ring)]",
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
                    <div role="separator" className="my-1.5 border-t border-[var(--hairline)]" />
                    <p className="px-2.5 pb-1 pt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                      Help &amp; Notes
                    </p>
                    {toolLinks.map((link) => {
                      const isCurrent = active(link);
                      const idx = menuItemCursor++;
                      return (
                        <Link
                          key={link.code}
                          ref={(el) => {
                            menuItemRefs.current[idx] = el;
                          }}
                          href={link.href}
                          role="menuitem"
                          tabIndex={-1}
                          aria-current={isCurrent ? "page" : undefined}
                          onClick={(event) => {
                            beginNavigation(link.href, event);
                            setMoreOpen(false);
                          }}
                          className={cn(
                            "flex min-h-11 items-center justify-between gap-2 rounded-[var(--radius)] px-2.5 py-1.5 outline-none transition-colors focus-visible:bg-[var(--surface-2)] focus-visible:shadow-[var(--focus-ring)]",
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
              onClick={(event) => beginNavigation("/settings", event)}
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

      {/* Calm Mobile Header (>=44px touch targets; z-header ensures menu always paints above main/KaTeX) */}
      <header className="sticky top-0 z-[var(--z-header)] flex h-14 items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_95%,transparent)] px-3 backdrop-blur-sm md:hidden">
        <Link
          href="/today"
          onClick={(event) => beginNavigation("/today", event)}
          className="atelier-serif inline-flex min-h-11 items-center rounded-[var(--radius)] px-2 text-base font-medium tracking-tight text-[var(--ink)] active:bg-[var(--surface-2)]"
        >
          Malex
        </Link>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            aria-label="Search ⌘K"
            title="Search (⌘K)"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius)] text-[var(--muted)] outline-none hover:text-[var(--ink)] active:bg-[var(--surface-2)] focus-visible:shadow-[var(--focus-ring)]"
          >
            <Search className="h-[17px] w-[17px]" aria-hidden />
          </button>
          <QuickThemeButton />
          <Link
            href="/settings"
            aria-label="Settings"
            title="Settings"
            onClick={(event) => beginNavigation("/settings", event)}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius)] text-[var(--muted)] outline-none hover:text-[var(--ink)] active:bg-[var(--surface-2)] focus-visible:shadow-[var(--focus-ring)]"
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
            onNavigate={beginNavigation}
          />
        </div>
      </header>

      <main id="main" tabIndex={-1} className={mainClassName(pathname)}>
        {children}
      </main>

      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />

      {/* Whisper-Clean Mobile Bottom Bar (4 clean tabs with safe-area padding) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-[var(--z-bottom-nav)] border-t border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_96%,transparent)] pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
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
                onClick={(event) => beginNavigation(link.href, event)}
                className={cn(
                  "flex min-h-13 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap border-t-2 px-1 text-center text-xs font-medium transition-colors active:bg-[var(--surface-2)]",
                  isCurrent
                    ? "border-[var(--accent)] text-[var(--ink)]"
                    : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]",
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
  onNavigate,
}: {
  link: OsNavLink;
  active: boolean;
  dueReviewCount: number;
  onNavigate: (href: string, event: ReactMouseEvent<HTMLAnchorElement>) => void;
}) {
  const showDue = link.code === "04" && dueReviewCount > 0;
  return (
    <Link
      href={link.href}
      aria-current={active ? "page" : undefined}
      onClick={(event) => onNavigate(link.href, event)}
      className={cn(
        "relative inline-flex h-full shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius)] px-3 text-sm transition-colors focus-visible:outline-offset-[-3px]",
        active
          ? "font-medium text-[var(--ink)]"
          : "text-[var(--muted)] hover:bg-[var(--surface-2)]/75 hover:text-[var(--ink)]",
      )}
    >
      <span>{link.label}</span>
      {showDue ? (
        <>
          <span
            className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
            aria-hidden="true"
          />
          <span className="sr-only">{dueReviewCount} due</span>
        </>
      ) : null}
      {active ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-2.5 bottom-0 h-[2px] rounded-full bg-[var(--accent)]"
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
