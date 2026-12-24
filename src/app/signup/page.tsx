import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/AuthForm";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Create account",
};

export default function SignupPage() {
  const configured = isSupabaseConfigured();

  return (
    <main className="atelier-canvas flex min-h-dvh flex-1 items-center justify-center px-4 py-12 sm:px-6 sm:py-20">
      <div className="w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-7 shadow-[var(--sheet-shadow)]">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
        >
          <span aria-hidden>←</span>
          <span>Back</span>
        </Link>

        <h1 className="atelier-serif mt-2 text-3xl font-normal tracking-tight text-[var(--ink)]">
          Create your account
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          {configured
            ? "Pick a username and password to save your math progress across devices."
            : "Cloud accounts aren’t turned on right now. You can jump straight into math — your progress saves automatically on this device."}
        </p>

        {configured ? (
          <>
            <AuthForm mode="signup" />
            <p className="mt-6 border-t border-[var(--hairline)] pt-5 text-center text-sm text-[var(--muted)]">
              Just want to do math?{" "}
              <Link
                href="/today"
                className="font-medium text-[var(--ink)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--accent-text)] hover:decoration-[var(--accent)]"
              >
                Continue without an account
              </Link>
              .
            </p>
          </>
        ) : (
          <div className="mt-6 space-y-4">
            <Link
              href="/today"
              className="inline-flex min-h-11 w-full items-center justify-center rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              Start practicing →
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
