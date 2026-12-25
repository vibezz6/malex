import type { NumberLineSpec } from "@/features/stem/sampleLessons";

/**
 * NumberLine — a calm inline SVG number line for integer, negative, and distance concepts.
 */
export function NumberLine({ spec }: { spec: NumberLineSpec }) {
  const { min, max } = spec;
  const marks = spec.marks ?? [];
  const W = 360;
  const H = 64;
  const pad = 22;
  const span = max - min || 1;
  const x = (v: number) => pad + ((v - min) / span) * (W - 2 * pad);
  const axisY = 34;

  const ticks: number[] = [];
  const dense = span <= 20;
  if (dense) {
    for (let v = Math.ceil(min); v <= Math.floor(max); v++) ticks.push(v);
  } else {
    ticks.push(min, max);
  }
  const labelTick = (v: number) => v === 0 || v === min || v === max;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 w-full max-w-[360px]"
      role="img"
      aria-label={`Number line from ${min} to ${max}`}
      fill="none"
    >
      <line
        x1={pad - 6}
        y1={axisY}
        x2={W - pad + 6}
        y2={axisY}
        stroke="var(--rule-strong)"
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <path
        d={`M ${pad - 2} ${axisY - 3.5} L ${pad - 7} ${axisY} L ${pad - 2} ${axisY + 3.5} M ${W - pad + 2} ${axisY - 3.5} L ${W - pad + 7} ${axisY} L ${W - pad + 2} ${axisY + 3.5}`}
        stroke="var(--rule-strong)"
        strokeWidth={1.25}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {spec.segment ? (
        <line
          x1={x(spec.segment.from)}
          y1={axisY}
          x2={x(spec.segment.to)}
          y2={axisY}
          stroke="var(--accent-border)"
          strokeWidth={3.25}
          strokeLinecap="round"
        />
      ) : null}

      {ticks.map((v) => (
        <g key={v}>
          <line
            x1={x(v)}
            y1={axisY - (v === 0 ? 5.5 : 3.5)}
            x2={x(v)}
            y2={axisY + (v === 0 ? 5.5 : 3.5)}
            stroke={v === 0 ? "var(--ink)" : "var(--text-subtle)"}
            strokeWidth={v === 0 ? 1.35 : 1}
            strokeLinecap="round"
          />
          {labelTick(v) ? (
            <text
              x={x(v)}
              y={axisY + 19}
              textAnchor="middle"
              className="fill-[var(--text-subtle)] font-mono text-[9.5px]"
            >
              {v}
            </text>
          ) : null}
        </g>
      ))}

      {marks.map((m, i) => (
        <g key={i}>
          <circle
            cx={x(m.at)}
            cy={axisY}
            r={4.75}
            fill={m.tone === "accent" ? "var(--accent-border)" : "var(--text-muted)"}
            stroke="var(--bg-panel)"
            strokeWidth={1.75}
          />
          {m.label ? (
            <text
              x={x(m.at)}
              y={axisY - 12}
              textAnchor="middle"
              className="fill-[var(--text-heading)] font-mono text-[10px] font-semibold"
            >
              {m.label}
            </text>
          ) : null}
        </g>
      ))}
    </svg>
  );
}
