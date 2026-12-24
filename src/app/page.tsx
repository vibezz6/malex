import Link from "next/link";
import { ArrowRight, Compass, Layers, Sparkles } from "lucide-react";
import { QuickThemeButton } from "@/lib/theme/QuickThemeButton";
import { LandingWarmupCard } from "@/features/deltamu/LandingWarmupCard";
import { CALCULUS_TRACK_TIERS, KNOWLEDGE_GRAPH, TIER_LABELS } from "@/features/deltamu/graph";

const NODE_COUNT = KNOWLEDGE_GRAPH.length;

const PILLARS = [
  {
    icon: Compass,
    title: "3-Minute Placement",
    body: "A short adaptive check finds what you already know and opens the right starting unit.",
  },
  {
    icon: Layers,
    title: `${NODE_COUNT}-Topic Course Path`,
    body: "Every idea builds step by step from arithmetic foundations through Calculus — no guesswork on what comes next.",
  },
  {
    icon: Sparkles,
    title: "Calm Math Desk",
    body: "Step-by-step practice, smart review, and a scratchpad designed for clear focus.",
  },
] as const;

const ATLAS = CALCULUS_TRACK_TIERS.map((tier) => ({
  tier,
  label: tier === 9 ? "Calculus" : TIER_LABELS[tier].title.replace(/^Tier \d+ · /, ""),
}));

export default function LandingPage() {
  return (
    <div className="atelier-canvas min-h-dvh min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-8">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-[var(--radius)] focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-sm focus:text-[var(--ink)] focus:shadow-[var(--focus-ring)]"
      >
        Skip to content
      </a>
      <div className="mx-auto w-full min-w-0 max-w-5xl">
        {/* Calm single-row editorial top bar */}
        <header className="flex min-w-0 items-center justify-between gap-3 border-b border-[var(--hairline)] pb-4">
          <Link
            href="/"
            className="atelier-serif inline-flex min-h-11 items-center text-lg font-medium tracking-tight text-[var(--ink)] transition-colors hover:text-[var(--accent-text)] sm:min-h-10"
          >
            Malex
          </Link>
          <nav aria-label="Landing" className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Link
              href="/today"
              className="inline-flex min-h-11 items-center rounded-[var(--radius)] px-2.5 text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)] sm:min-h-10 sm:px-3"
            >
              Open Today
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center rounded-[var(--radius)] px-2.5 text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)] sm:min-h-10 sm:px-3"
            >
              Sign in
            </Link>
            <QuickThemeButton />
          </nav>
        </header>

        <main id="main">
          {/* Sunlit 2-column hero */}
          <div className="mt-10 grid min-w-0 items-center gap-10 sm:mt-14 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
            <section className="min-w-0">
              <p className="inline-flex items-center gap-2 rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)] shadow-[var(--sheet-shadow)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden />
                <span>Units 1–9 · Basics to Calculus</span>
              </p>

              <h1 className="atelier-serif mt-5 max-w-xl text-4xl font-normal leading-[1.08] tracking-tight text-[var(--ink)] text-balance sm:text-[3.125rem]">
                Master math from basics to Calculus — without mental fog.
              </h1>

              <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-[var(--muted)] sm:text-base">
                A calm, adaptive math studio that finds where to start and brings skills back right
                before they fade.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link
                  href="/diagnostic"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)]"
                >
                  <span>Start 3-Min Placement</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>

                <Link
                  href="/today"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] px-2 text-sm font-medium text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--accent)]"
                >
                  <span>Open Today</span>
                </Link>
              </div>
            </section>

            {/* Calm 1-problem tryout card */}
            <LandingWarmupCard />
          </div>

          {/* Concise 3-pillar summary */}
          <ul className="mt-14 grid min-w-0 gap-4 sm:grid-cols-3">
            {PILLARS.map(({ icon: Icon, title, body }) => (
              <li
                key={title}
                className="min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)]"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <p className="mt-3 text-[15px] font-semibold text-[var(--ink)]">{title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{body}</p>
              </li>
            ))}
          </ul>

          {/* Quiet 9-unit progression strip */}
          <section aria-label="Curriculum progression" className="mt-10 min-w-0 pb-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
                Units 1–9 · Foundations to Calculus
              </p>
              <Link
                href="/map?view=tree"
                className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-[var(--accent-text)] transition-colors hover:text-[var(--ink)] sm:min-h-9"
              >
                <span>Explore course map</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>

            <ol
              data-testid="landing-atlas-grid"
              className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3"
            >
              {ATLAS.map((item) => (
                <li
                  key={item.tier}
                  className="flex min-w-0 items-baseline gap-2.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2.5 shadow-[var(--sheet-shadow)]"
                >
                  <span className="tabular shrink-0 font-mono text-[10px] font-medium text-[var(--accent-text)]">
                    Unit {item.tier}
                  </span>
                  <span className="min-w-0 truncate text-xs font-medium text-[var(--ink)]">
                    {item.label}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </main>
      </div>
    </div>
  );
}
