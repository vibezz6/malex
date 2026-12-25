import type { FractionBarSpec } from "@/features/stem/sampleLessons";

/**
 * FractionBar — a calm inline SVG bar split into equal parts, with `filled` shaded.
 */
export function FractionBar({ spec }: { spec: FractionBarSpec }) {
  const parts = Math.max(1, spec.parts);
  const filled = Math.max(0, Math.min(spec.filled, parts));
  const W = 280;
  const H = 38;
  const gap = parts > 10 ? 1.5 : 2.5;
  const cellW = (W - gap * (parts - 1) - 2) / parts;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 w-full max-w-[280px]"
      role="img"
      aria-label={`${filled} of ${parts} parts shaded`}
      fill="none"
    >
      {Array.from({ length: parts }).map((_, i) => (
        <rect
          key={i}
          x={1 + i * (cellW + gap)}
          y={7}
          width={Math.max(2, cellW)}
          height={24}
          rx={3}
          fill={i < filled ? "var(--accent-bg-strong)" : "var(--bg-sunken)"}
          stroke={i < filled ? "var(--accent-border)" : "var(--rule)"}
          strokeWidth={1.1}
        />
      ))}
    </svg>
  );
}
