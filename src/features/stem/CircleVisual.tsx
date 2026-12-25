import type { CircleSpec } from "@/features/stem/sampleLessons";

/**
 * CircleVisual — calm inline SVG for circle lessons (circumference = 2πr, area = πr²).
 * Shows a circle with optional radius line, arc highlight, or diameter.
 */
export function CircleVisual({ spec }: { spec: CircleSpec }) {
  const mathR = spec.radius;
  const r = 46;
  const size = r * 2 + 44;
  const cx = size / 2;
  const cy = size / 2 - 2;

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="mt-3 w-full max-w-[220px]"
      role="img"
      aria-label={`Circle with radius ${mathR}`}
      fill="none"
    >
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="var(--bg-sunken)"
        stroke="var(--rule-strong)"
        strokeWidth="1.5"
      />

      {/* Subtle center crosshair */}
      <path
        d={`M ${cx - 2.5} ${cy} L ${cx + 2.5} ${cy} M ${cx} ${cy - 2.5} L ${cx} ${cy + 2.5}`}
        stroke="var(--accent-text)"
        strokeWidth="1.25"
        strokeLinecap="round"
      />

      {/* Radius line */}
      <line
        x1={cx}
        y1={cy}
        x2={cx + r}
        y2={cy}
        stroke="var(--accent-border)"
        strokeWidth="1.75"
        strokeDasharray="3.5 2.5"
        strokeLinecap="round"
      />

      {/* Label for radius (WCAG-safe across all 5 palettes) */}
      <text
        x={cx + r / 2}
        y={cy - 7}
        fontSize="10"
        fontWeight="600"
        textAnchor="middle"
        fill="var(--accent-text)"
        fontFamily="monospace"
      >
        r={mathR}
      </text>

      {/* Optional arc highlight */}
      {spec.highlight === "arc" && (
        <path
          d={`M ${cx + r} ${cy} A ${r} ${r} 0 0 1 ${cx} ${cy - r}`}
          stroke="var(--accent-border)"
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {/* Optional diameter */}
      {spec.highlight === "diameter" && (
        <line
          x1={cx - r}
          y1={cy}
          x2={cx + r}
          y2={cy}
          stroke="var(--accent-border)"
          strokeWidth="1.5"
          strokeDasharray="2.5 2.5"
          strokeLinecap="round"
        />
      )}

      {spec.label && (
        <text
          x={cx}
          y={cy + r + 16}
          fontSize="10.5"
          fill="var(--muted)"
          textAnchor="middle"
          fontFamily="var(--font-sans), system-ui, sans-serif"
        >
          {spec.label}
        </text>
      )}
    </svg>
  );
}
