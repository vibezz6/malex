import type { PercentGridSpec } from "@/features/stem/sampleLessons";

/**
 * PercentGrid — a calm 10x10 grid with `percent` of the 100 cells shaded.
 */
export function PercentGrid({ spec }: { spec: PercentGridSpec }) {
  const pct = Math.max(0, Math.min(100, Math.round(spec.percent)));
  const cell = 14;
  const gap = 2.2;
  const pad = 1.5;
  const at = (i: number) => pad + i * (cell + gap);
  const W = 10 * (cell + gap) - gap + 2 * pad;
  const H = W;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 w-full max-w-[164px]"
      role="img"
      aria-label={`${pct} out of 100 cells shaded`}
      fill="none"
    >
      {Array.from({ length: 100 }).map((_, i) => {
        const on = i < pct;
        return (
          <rect
            key={i}
            x={at(i % 10)}
            y={at(Math.floor(i / 10))}
            width={cell}
            height={cell}
            rx={2}
            fill={on ? "var(--accent-bg-strong)" : "var(--bg-sunken)"}
            stroke={on ? "var(--accent-border)" : "var(--rule)"}
            strokeWidth={0.85}
          />
        );
      })}
    </svg>
  );
}
