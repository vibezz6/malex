/** DeltaMu Whisper-Clean destinations.
 *  Primary top bar keeps 4 calm destinations (Today · Map · Review · Progress);
 *  depth modes & studio tools live cleanly inside the `More` menu and Command Palette (`⌘K`).
 */
export const APP_NAV_LINKS = [
  { code: "01", href: "/today", label: "Today", shortLabel: "Today", group: "primary", description: "Daily study queue & pace" },
  { code: "02", href: "/map?view=tree", label: "Map", shortLabel: "Map", group: "primary", description: "Foundations → Calculus I graph" },
  { code: "04", href: "/review", label: "Review", shortLabel: "Review", group: "primary", description: "FIRe memory curve & slips" },
  { code: "05", href: "/character", label: "Progress", shortLabel: "Progress", group: "primary", description: "Units I–IX mastery & depth" },
  { code: "08", href: "/labs", label: "Concept Labs", shortLabel: "Labs", group: "depth", description: "42 visual instruments" },
  { code: "09", href: "/session/clinic", label: "Flaw Clinics", shortLabel: "Clinics", group: "depth", description: "12 spot & repair drills" },
  { code: "10", href: "/map?view=tree&filter=has-multistep", label: "Multistep Synthesis", shortLabel: "Multistep", group: "depth", description: "49 part a→b→c chains" },
  { code: "06", href: "/mentor", label: "AI Mentor", shortLabel: "Mentor", group: "tools", description: "Socratic math guidance" },
  { code: "07", href: "/notebook", label: "Study Notes", shortLabel: "Study Notes", group: "tools", description: "Saved notes & vault" },
] as const;

export type OsNavLink = (typeof APP_NAV_LINKS)[number];

export const PRIMARY_NAV_CODES = ["01", "02", "04", "05"] as const;
export const SECONDARY_NAV_CODES = ["08", "09", "10", "06", "07"] as const;
export const MOBILE_TAB_CODES = ["01", "02", "04", "05"] as const;

export function isDeskPath(pathname: string): boolean {
  return /^\/learn\/[^/]+$/.test(pathname);
}

/** Focus-mode routes hide the global navigation chrome to prevent mental fog.
 *  Directory browse routes like exact `/session/clinic` stay inside AppShell. */
export function isStudyPath(pathname: string): boolean {
  if (pathname === "/session/clinic") return false;
  return (
    pathname.startsWith("/session/") ||
    pathname === "/diagnostic" ||
    pathname.startsWith("/diagnostic/") ||
    isDeskPath(pathname)
  );
}

export function isOsNavActive(
  link: { code: string; href: string },
  pathname: string,
  view?: string | null,
): boolean {
  void view;
  if (link.code === "01") {
    return pathname === "/today" || pathname.startsWith("/dashboard");
  }
  if (link.code === "02") {
    return pathname === "/map" || pathname.startsWith("/map/");
  }
  if (link.code === "09") {
    return pathname === "/session/clinic";
  }
  if (link.code === "10") {
    return pathname === "/session/multistep" || pathname.startsWith("/session/multistep/");
  }
  const base = link.href.split("?")[0] ?? link.href;
  return pathname === base || pathname.startsWith(`${base}/`);
}
