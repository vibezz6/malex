import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { QuickThemeButton } from "@/lib/theme/QuickThemeButton";
import { LandingWarmupCard } from "@/features/deltamu/LandingWarmupCard";
import { CALCULUS_TRACK_TIERS, KNOWLEDGE_GRAPH, TIER_LABELS } from "@/features/deltamu/graph";

const NODE_COUNT = KNOWLEDGE_GRAPH.length;

const ATLAS = CALCULUS_TRACK_TIERS.map((tier) => ({
  tier,
  label: tier === 9 ? "Calculus" : TIER_LABELS[tier].title.replace(/^Tier \d+ · /, ""),
  topicCount: KNOWLEDGE_GRAPH.filter((node) => node.tier === tier).length,
}));

const CALCULUS_TRACK_COUNT = ATLAS.reduce((sum, item) => sum + item.topicCount, 0);
const UNIT10_COUNT = NODE_COUNT - CALCULUS_TRACK_COUNT;

const PRINCIPLES = [
  {
    index: "01",
    title: "Find your exact starting point",
    body: "A 3-minute adaptive check maps what you already know and opens the right unit immediately.",
  },
  {
    index: "02",
    title: `${NODE_COUNT} topics, one clean path`,
    body: `${CALCULUS_TRACK_COUNT} Calculus Track topics across Units 1–9 from Foundations through Calculus, plus ${UNIT10_COUNT} optional Linear Algebra topics in Unit 10.`,
  },
  {
    index: "03",
    title: "Keep it without cramming",
    body: "Smart review brings concepts back right before they fade, with a calm tutor and scratchpad beside every problem.",
  },
] as const;

export default function LandingPage() {
  return (
    <div className="atelier-canvas min-h-dvh min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-8">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[var(--z-skip)] focus:rounded-[var(--radius)] focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--ink)] focus:shadow-[var(--focus-ring)]"
      >
        Skip to content
      </a>
      <div className="mx-auto w-full min-w-0 max-w-5xl">
        {/* Calm single-row editorial top bar */}
        <header className="flex min-w-0 items-center justify-between gap-3 border-b border-[var(--hairline)] pb-4">
          <Link
            href="/"
            className="atelier-serif inline-flex min-h-11 items-center text-xl font-medium tracking-tight text-[var(--ink)] transition-colors hover:text-[var(--accent-text)] sm:min-h-10"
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

        <main id="main" tabIndex={-1}>
          {/* Sunlit 2-column editorial studio entrance */}
          <div className="mt-10 grid min-w-0 items-center gap-10 sm:mt-14 lg:grid-cols-[1.06fr_0.94fr] lg:gap-14">
            <section className="min-w-0">
              <p className="inline-flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden />
                <span>Units 1–9 · Basics to Calculus</span>
              </p>

              <h1 className="atelier-serif mt-4 max-w-xl text-4xl font-normal leading-[1.06] tracking-tight text-[var(--ink)] text-balance sm:text-[3.35rem]">
                Master math from basics to Calculus — without mental fog.
              </h1>

              <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-[var(--muted)] sm:text-[17px] sm:leading-[1.65]">
                A calm, adaptive math studio that finds where to start and brings skills back right
                before they fade.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href="/diagnostic"
                  className="atelier-press inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)]"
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

            {/* Elevated tactile tryout sheet */}
            <LandingWarmupCard />
          </div>

          {/* Unboxed editorial 3-part studio principles (replaces generic SaaS boxes) */}
          <section aria-label="How Malex works" className="mt-16 border-t border-[var(--hairline)] pt-9 sm:mt-20">
            <ol
              data-testid="landing-studio-principles"
              className="grid min-w-0 gap-8 sm:grid-cols-3 sm:gap-10"
            >
              {PRINCIPLES.map((item) => (
                <li key={item.index} className="min-w-0">
                  <p className="tabular font-mono text-[11px] font-medium tracking-[0.18em] text-[var(--accent-text)]">
                    {item.index}
                  </p>
                  <h2 className="atelier-serif mt-2 text-xl font-normal leading-snug tracking-tight text-[var(--ink)]">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{item.body}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* Cohesive 9-unit curriculum ledger */}
          <section aria-label="Curriculum progression" className="mt-14 min-w-0 pb-10">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p
                data-testid="landing-track-summary"
                className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]"
              >
                Units 1–9 · {CALCULUS_TRACK_COUNT} Calculus Track topics · +{UNIT10_COUNT} Unit 10 Linear Algebra ({NODE_COUNT} total)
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
              className="atelier-ledger mt-3 grid grid-cols-1 overflow-hidden sm:grid-cols-3"
            >
              {ATLAS.map((item, idx) => (
                <li
                  key={item.tier}
                  className={`min-w-0 border-[var(--hairline)] ${idx > 0 ? "border-t sm:border-t-0" : ""} ${idx >= 3 ? "sm:border-t" : ""} ${idx % 3 !== 0 ? "sm:border-l" : ""}`}
                >
                  <Link
                    href={`/map?view=tree&tier=${item.tier}`}
                    className="group flex min-h-12 items-baseline justify-between gap-3 px-4 py-3 transition-colors hover:bg-[var(--surface-2)]/70"
                  >
                    <span className="flex min-w-0 items-baseline gap-2.5">
                      <span className="tabular shrink-0 font-mono text-[10px] font-medium text-[var(--accent-text)]">
                        Unit {item.tier}
                      </span>
                      <span className="min-w-0 truncate text-[13px] font-medium text-[var(--ink)] transition-colors group-hover:text-[var(--accent-text)]">
                        {item.label}
                      </span>
                    </span>
                    <span className="tabular shrink-0 font-mono text-[10px] text-[var(--muted)]">
                      {item.topicCount}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        </main>
      </div>
    </div>
  );
}
