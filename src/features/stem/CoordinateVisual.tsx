import type { CoordinateSpec } from "@/features/stem/sampleLessons";

/**
 * CoordinateVisual — archival coordinate grid for linear, quadratic, and system lessons.
 * Plots points, labeled axes, and line segments on an equal-scale window across all 5 themes.
 */
export function CoordinateVisual({ spec }: { spec: CoordinateSpec }) {
  if (!spec.window) return <LegacyCoordinate spec={spec} />;
  return <WindowCoordinate spec={spec} />;
}

function LegacyCoordinate({ spec }: { spec: CoordinateSpec }) {
  const size = 192;
  const padding = 24;
  const grid = 5;
  const step = (size - 2 * padding) / (grid - 1);
  const toX = (x: number) => size / 2 + (x * step) / 2;
  const toY = (y: number) => size / 2 - (y * step) / 2;

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="mt-3 w-full max-w-[196px]"
      role="img"
      aria-label={spec.label ? `Coordinate plane, ${spec.label}` : "Coordinate plane"}
      fill="none"
    >
      {Array.from({ length: grid }).map((_, i) => {
        const pos = padding + i * step;
        return (
          <g key={i}>
            <line
              x1={pos}
              y1={padding}
              x2={pos}
              y2={size - padding}
              stroke="var(--rule)"
              strokeWidth="0.65"
            />
            <line
              x1={padding}
              y1={pos}
              x2={size - padding}
              y2={pos}
              stroke="var(--rule)"
              strokeWidth="0.65"
            />
          </g>
        );
      })}

      <line
        x1={padding - 4}
        y1={size / 2}
        x2={size - padding + 4}
        y2={size / 2}
        stroke="var(--muted)"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <line
        x1={size / 2}
        y1={padding - 4}
        x2={size / 2}
        y2={size - padding + 4}
        stroke="var(--muted)"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <text
        x={size - padding + 9}
        y={size / 2 + 3}
        fontSize="9"
        fontStyle="italic"
        fill="var(--muted)"
        fontFamily="Georgia, serif"
      >
        x
      </text>
      <text
        x={size / 2 + 6}
        y={padding - 5}
        fontSize="9"
        fontStyle="italic"
        fill="var(--muted)"
        fontFamily="Georgia, serif"
      >
        y
      </text>

      {(spec.segments ?? []).map((seg, i) => (
        <line
          key={`seg-${i}`}
          x1={toX(seg.x1)}
          y1={toY(seg.y1)}
          x2={toX(seg.x2)}
          y2={toY(seg.y2)}
          stroke={seg.tone === "ink" ? "var(--ink)" : "var(--accent-border)"}
          strokeWidth="2"
          strokeLinecap="round"
        />
      ))}

      {(spec.points || [{ x: 1, y: 2, label: "(1,2)" }]).map((p, i) => {
        const px = toX(p.x);
        const py = toY(p.y);
        return (
          <g key={i}>
            <circle
              cx={px}
              cy={py}
              r="3.8"
              fill="var(--accent-border)"
              stroke="var(--surface)"
              strokeWidth="1.5"
            />
            {p.label && (
              <text
                x={px + 6}
                y={py - 5}
                fontSize="9"
                fontWeight="600"
                fill="var(--text-heading)"
                fontFamily="monospace"
              >
                {p.label}
              </text>
            )}
          </g>
        );
      })}

      {spec.label && (
        <text
          x={size / 2}
          y={size - 5}
          fontSize="10"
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

function WindowCoordinate({ spec }: { spec: CoordinateSpec }) {
  const windowBox = spec.window!;
  const size = 236;
  const pad = 34;
  const spanX = Math.max(windowBox.maxX - windowBox.minX, 1);
  const spanY = Math.max(windowBox.maxY - windowBox.minY, 1);
  const span = Math.max(spanX, spanY);
  const unit = (size - 2 * pad) / span;
  const originX = pad + ((span - spanX) * unit) / 2;
  const originY = size - pad - ((span - spanY) * unit) / 2;
  const toX = (x: number) => originX + (x - windowBox.minX) * unit;
  const toY = (y: number) => originY - (y - windowBox.minY) * unit;

  const xStart = Math.ceil(windowBox.minX);
  const xEnd = Math.floor(windowBox.maxX);
  const yStart = Math.ceil(windowBox.minY);
  const yEnd = Math.floor(windowBox.maxY);
  const verticals = span <= 14 ? range(xStart, xEnd) : [];
  const horizontals = span <= 14 ? range(yStart, yEnd) : [];

  const hasXAxis = windowBox.minY <= 0 && windowBox.maxY >= 0;
  const hasYAxis = windowBox.minX <= 0 && windowBox.maxX >= 0;
  const xAxisY = hasXAxis ? toY(0) : toY(windowBox.minY);
  const yAxisX = hasYAxis ? toX(0) : toX(windowBox.minX);
  const tickStride = span <= 8 ? 2 : 3;

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="mt-3 w-full max-w-[236px]"
      role="img"
      aria-label={spec.label ? `Coordinate plane, ${spec.label}` : "Coordinate plane"}
      fill="none"
    >
      {verticals.map((x) => (
        <line
          key={`vx-${x}`}
          x1={toX(x)}
          y1={toY(windowBox.maxY)}
          x2={toX(x)}
          y2={toY(windowBox.minY)}
          stroke={x === 0 ? "var(--muted)" : "var(--rule)"}
          strokeWidth={x === 0 ? 1.35 : 0.65}
          strokeLinecap="round"
        />
      ))}
      {horizontals.map((y) => (
        <line
          key={`hy-${y}`}
          x1={toX(windowBox.minX)}
          y1={toY(y)}
          x2={toX(windowBox.maxX)}
          y2={toY(y)}
          stroke={y === 0 ? "var(--muted)" : "var(--rule)"}
          strokeWidth={y === 0 ? 1.35 : 0.65}
          strokeLinecap="round"
        />
      ))}

      {/* Crisp axis end-labels */}
      <text
        x={toX(windowBox.maxX) + 8}
        y={xAxisY + 3}
        fontSize="9.5"
        fontStyle="italic"
        fill="var(--muted)"
        fontFamily="Georgia, serif"
      >
        x
      </text>
      <text
        x={yAxisX + 5}
        y={toY(windowBox.maxY) - 6}
        fontSize="9.5"
        fontStyle="italic"
        fill="var(--muted)"
        fontFamily="Georgia, serif"
      >
        y
      </text>

      {/* Subtle numeric tick labels so coordinates are directly readable */}
      {verticals
        .filter((x) => x !== 0 && Math.abs(x) % tickStride === 0)
        .map((x) => (
          <text
            key={`tx-${x}`}
            x={toX(x)}
            y={Math.min(size - 20, xAxisY + 12)}
            fontSize="8"
            fill="var(--muted)"
            textAnchor="middle"
            fontFamily="monospace"
          >
            {x}
          </text>
        ))}
      {horizontals
        .filter((y) => y !== 0 && Math.abs(y) % tickStride === 0)
        .map((y) => (
          <text
            key={`ty-${y}`}
            x={Math.max(14, yAxisX - 6)}
            y={toY(y) + 2.8}
            fontSize="8"
            fill="var(--muted)"
            textAnchor="end"
            fontFamily="monospace"
          >
            {y}
          </text>
        ))}

      {(spec.segments ?? []).map((seg, i) => (
        <line
          key={`seg-${i}`}
          x1={toX(seg.x1)}
          y1={toY(seg.y1)}
          x2={toX(seg.x2)}
          y2={toY(seg.y2)}
          stroke={seg.tone === "ink" ? "var(--ink)" : "var(--accent-border)"}
          strokeWidth="2"
          strokeLinecap="round"
        />
      ))}

      {(spec.points ?? []).map((p, i) => {
        const px = toX(p.x);
        const py = toY(p.y);
        const labelY = py < pad + 14 ? py + 15 : py - 8;
        const nearRight = px > size - pad - 28;
        return (
          <g key={i}>
            <circle
              cx={px}
              cy={py}
              r="3.8"
              fill="var(--accent-border)"
              stroke="var(--surface)"
              strokeWidth="1.5"
            />
            {p.label ? (
              <text
                x={nearRight ? px - 6 : px + 6}
                y={labelY}
                textAnchor={nearRight ? "end" : "start"}
                fontSize="9"
                fontWeight="600"
                fill="var(--text-heading)"
                fontFamily="monospace"
              >
                {p.label}
              </text>
            ) : null}
          </g>
        );
      })}

      {spec.label ? (
        <text
          x={size / 2}
          y={size - 6}
          fontSize="10"
          fill="var(--muted)"
          textAnchor="middle"
          fontFamily="var(--font-sans), system-ui, sans-serif"
        >
          {spec.label}
        </text>
      ) : null}
    </svg>
  );
}

function range(from: number, to: number): number[] {
  const out: number[] = [];
  for (let n = from; n <= to; n++) out.push(n);
  return out;
}
