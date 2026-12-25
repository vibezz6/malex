import type { Metadata } from "next";
import type { ReactNode } from "react";
import { APP_VERSION } from "@/lib/app/meta";
import { PalettePicker } from "@/lib/theme/PalettePicker";
import { ThemeToggle } from "@/lib/theme/ThemeToggle";
import { FlaggedProblemsSection } from "@/features/deltamu/FlaggedProblemsSection";
import { formatAuthDisplayLabel } from "@/lib/auth/username";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { AccountSection } from "./AccountSection";
import { DataPrivacySection } from "./DataPrivacySection";

export const metadata: Metadata = {
  title: "Settings",
};

interface Viewer {
  configured: boolean;
  signedIn: boolean;
  displayName: string;
  email: string | null;
}

/**
 * Resolve the current viewer for the account section. Unconfigured or anonymous
 * visitors get a calm, signed-out shape so the page always renders (HTTP 200).
 */
async function getViewer(): Promise<Viewer> {
  if (!isSupabaseConfigured()) {
    return { configured: false, signedIn: false, displayName: "", email: null };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { configured: true, signedIn: false, displayName: "", email: null };
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle();

    return {
      configured: true,
      signedIn: true,
      displayName: profile?.display_name ?? "",
      email: formatAuthDisplayLabel(user.email),
    };
  } catch {
    return { configured: true, signedIn: false, displayName: "", email: null };
  }
}

export default async function SettingsPage() {
  const viewer = await getViewer();

  return (
    <div className="mx-auto w-full min-w-0 max-w-3xl pb-12">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        Settings
      </p>
      <h1 className="atelier-serif mt-2.5 text-3xl leading-tight tracking-tight text-[var(--ink)] sm:text-4xl">
        Preferences &amp; account
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
        Choose how Malex looks, manage your account, or back up your progress.
      </p>

      <nav
        aria-label="Settings sections"
        className="mt-6 flex flex-wrap gap-2 border-b border-[var(--hairline)] pb-4 text-sm text-[var(--muted)]"
      >
        <a
          href="#appearance"
          className="atelier-press inline-flex min-h-11 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 text-sm font-medium text-[var(--ink)] shadow-[var(--sheet-shadow)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-10"
        >
          Appearance
        </a>
        <a
          href="#account"
          className="atelier-press inline-flex min-h-11 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 text-sm font-medium text-[var(--ink)] shadow-[var(--sheet-shadow)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-10"
        >
          Account
        </a>
        <a
          href="#data"
          className="atelier-press inline-flex min-h-11 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 text-sm font-medium text-[var(--ink)] shadow-[var(--sheet-shadow)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] focus-visible:shadow-[var(--focus-ring)] sm:min-h-10"
        >
          Data &amp; Reset
        </a>
      </nav>

      <div className="mt-8 space-y-6">
        <div id="appearance" className="scroll-mt-20">
          <Section
            title="Appearance"
            description="Choose your light or dark mode and color palette."
          >
            <div className="space-y-6">
              <div className="space-y-2.5">
                <div>
                  <h3 className="text-sm font-medium text-[var(--ink)]">Surface Mode</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted)]">
                    Light · System · Dark
                  </p>
                </div>
                <ThemeToggle />
              </div>

              <div className="space-y-3 border-t border-[var(--hairline)] pt-5">
                <div>
                  <h3 className="text-sm font-medium text-[var(--ink)]">Color Palette</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted)]">
                    Sakura Pink · Petal Blush · Peony Coral · Minimal Ink
                  </p>
                </div>
                <PalettePicker />
              </div>
            </div>
          </Section>
        </div>

        <div id="account" className="scroll-mt-20">
          <Section
            title="Account"
            description="Sync your progress across devices whenever you’re ready."
          >
            <AccountSection
              configured={viewer.configured}
              signedIn={viewer.signedIn}
              initialName={viewer.displayName}
              email={viewer.email}
            />
          </Section>
        </div>

        <div id="data" className="scroll-mt-20">
          <Section
            title="Data & Reset"
            description="Back up your progress and notes to a file, restore from a backup, or start fresh."
          >
            <DataPrivacySection
              configured={viewer.configured}
              signedIn={viewer.signedIn}
            />
          </Section>
        </div>

        <FlaggedProblemsSection />
      </div>

      <p className="mt-8 text-center font-mono text-[11px] text-[var(--muted)]">
        Malex v{APP_VERSION}
      </p>
    </div>
  );
}

/** A calm titled block — Whisper-Clean Atelier card. */
function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="atelier-ledger space-y-4 p-5 sm:p-6">
      <div>
        <h2 className="prep-title">{title}</h2>
        {description ? (
          <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
            {description}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  );
}
