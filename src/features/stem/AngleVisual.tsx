import type { AngleSpec } from "@/features/stem/sampleLessons";

/**
 * AngleVisual — calm angle diagram with shaded wedge, sampled arc, and crisp rays.
 */
export function AngleVisual({ spec }: { spec: AngleSpec }) {
  const deg = Math.max(1, Math.min(359, spec.degrees));
  const rad = (d: number) => (d * Math.PI) / 180;
  const cx = 26;
  const cy = 96;
  const r = 78;
  const ar = 28;
  const lr = 46;
  const ux = cx + r * Math.cos(rad(deg));
  const uy = cy - r * Math.sin(rad(deg));
  const steps = 24;
  const arcPoints = Array.from({ length: steps + 1 }, (_, i) => {
    const t = (deg * i) / steps;
    return [cx + ar * Math.cos(rad(t)), cy - ar * Math.sin(rad(t))] as const;
  });
  const arc = arcPoints.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
  const wedgePath = `M ${cx} ${cy} L ${arcPoints
    .map(([px, py]) => `${px.toFixed(1)} ${py.toFixed(1)}`)
    .join(" L ")} Z`;
  const lx = cx + lr * Math.cos(rad(deg / 2));
  const ly = cy - lr * Math.sin(rad(deg / 2));
  const W = Math.ceil(cx + r + 16);
  const H = Math.ceil(cy + 16);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 w-full"
      style={{ maxWidth: `${W}px` }}
      role="img"
      aria-label={`${deg} degree angle`}
      fill="none"
    >
      <path d={wedgePath} fill="var(--accent-bg)" />
      <line
        x1={cx}
        y1={cy}
        x2={cx + r}
        y2={cy}
        stroke="var(--rule-strong)"
        strokeWidth={1.75}
        strokeLinecap="round"
      />
      <line
        x1={cx}
        y1={cy}
        x2={ux.toFixed(1)}
        y2={uy.toFixed(1)}
        stroke="var(--rule-strong)"
        strokeWidth={1.75}
        strokeLinecap="round"
      />
      <polyline
        points={arc}
        stroke="var(--accent-border)"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x={lx.toFixed(1)}
        y={ly.toFixed(1)}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-[var(--accent-text)] font-mono text-[10px] font-semibold"
      >
        {spec.label ?? `${deg}°`}
      </text>
    </svg>
  );
}
