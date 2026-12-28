"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Compass, Map as MapIcon } from "lucide-react";
import { prefetchStudyTopic } from "./adaptivePrefetch";
import { buildFogOfWarConstellation, type FogStarNode } from "./fogOfWar";
import { TIER_LABELS } from "./graph";
import type { DiagnosticResult, MathTier } from "./types";

function plainUnitName(tier: MathTier): string {
  return TIER_LABELS[tier].title.replace(/^Tier \d+ · /, "");
}

export function FogOfWarReveal({ result }: { result: DiagnosticResult }) {
  const constellation = useMemo(() => buildFogOfWarConstellation(result), [result]);
  const frontierNodes = useMemo(
    () =>
      constellation.nodes
        .filter((n) => n.status === "frontier")
        .sort((a, b) => a.tier - b.tier),
    [constellation.nodes],
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    () => frontierNodes[0]?.id ?? null,
  );

  const selected: FogStarNode | null =
    frontierNodes.find((n) => n.id === selectedId) ?? frontierNodes[0] ?? null;

  const breachUnitName = plainUnitName(constellation.breachTier);
  const totalCount = constellation.nodes.length;
  const creditedPct =
    totalCount > 0 ? Math.round((constellation.creditedCount / totalCount) * 100) : 0;

  return (
    <div
      data-testid="fog-of-war-reveal"
      aria-label="Placement progress map"
      className="mt-5 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface-2)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] px-3.5 py-2.5 sm:px-4">
        <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink)]">
          <Compass className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden />
          <span className="truncate">
            Starting Point · Unit {constellation.breachTier} ({breachUnitName})
          </span>
        </span>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--ok)]" aria-hidden />
            <span>{constellation.creditedCount} credited</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--accent)]" aria-hidden />
            <span>{constellation.frontierCount} ready</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full bg-[var(--muted)] opacity-45"
              aria-hidden
            />
            <span>{constellation.unchartedCount} upcoming</span>
          </span>
        </div>
      </div>

      <div className="relative px-2 py-2 sm:px-3">
        <svg
          viewBox={`0 0 ${constellation.width} ${constellation.height}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label={`Course placement map showing ${constellation.creditedCount} credited topics, ${constellation.frontierCount} ready topics at Unit ${constellation.breachTier} (${breachUnitName}), and ${constellation.unchartedCount} upcoming topics.`}
        >
          <defs>
            <linearGradient id="malex-fog-veil" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--surface-2)" stopOpacity="0" />
              <stop offset="18%" stopColor="var(--surface-2)" stopOpacity="0.48" />
              <stop offset="100%" stopColor="var(--surface-2)" stopOpacity="0.82" />
            </linearGradient>
          </defs>

          {/* Subtle veil beyond the starting unit */}
          <rect
            x={constellation.breachX + 12}
            y={8}
            width={Math.max(0, constellation.width - (constellation.breachX + 12))}
            height={constellation.height - 34}
            rx={8}
            fill="url(#malex-fog-veil)"
          />

          {/* Vertical starting-point marker */}
          <line
            x1={constellation.breachX}
            y1={14}
            x2={constellation.breachX}
            y2={constellation.height - 28}
            stroke="var(--accent)"
            strokeOpacity={0.45}
            strokeWidth={1.25}
            strokeDasharray="3 4"
          />

          {/* Prerequisite filaments */}
          {constellation.filaments.map((edge) => {
            if (edge.kind === "lit") {
              return (
                <line
                  key={edge.id}
                  x1={edge.fromX}
                  y1={edge.fromY}
                  x2={edge.toX}
                  y2={edge.toY}
                  stroke="var(--ok)"
                  strokeOpacity={0.55}
                  strokeWidth={1.3}
                />
              );
            }
            if (edge.kind === "breach") {
              return (
                <line
                  key={edge.id}
                  x1={edge.fromX}
                  y1={edge.fromY}
                  x2={edge.toX}
                  y2={edge.toY}
                  stroke="var(--accent)"
                  strokeOpacity={0.68}
                  strokeWidth={1.5}
                />
              );
            }
            return (
              <line
                key={edge.id}
                x1={edge.fromX}
                y1={edge.fromY}
                x2={edge.toX}
                y2={edge.toY}
                stroke="var(--hairline)"
                strokeOpacity={0.55}
                strokeWidth={0.85}
              />
            );
          })}

          {/* Upcoming topics */}
          {constellation.nodes
            .filter((n) => n.status === "fog")
            .map((node) => (
              <circle
                key={node.id}
                cx={node.x}
                cy={node.y}
                r={2.2}
                fill="var(--muted)"
                fillOpacity={0.34}
              />
            ))}

          {/* Credited topics */}
          {constellation.nodes
            .filter((n) => n.status === "credited")
            .map((node) => (
              <g key={node.id}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={6.5}
                  fill="var(--ok)"
                  fillOpacity={0.14}
                />
                <circle cx={node.x} cy={node.y} r={3.4} fill="var(--ok)" />
              </g>
            ))}

          {/* Ready starting topics (interactive) */}
          {frontierNodes.map((node) => {
            const isSelected = selected?.id === node.id;
            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-label={`Select ready topic: Unit ${node.tier} ${node.title}`}
                onClick={() => setSelectedId(node.id)}
                onMouseEnter={() => {
                  setSelectedId(node.id);
                  prefetchStudyTopic(node.id, { includeLab: true });
                }}
                onFocus={() => {
                  setSelectedId(node.id);
                  prefetchStudyTopic(node.id, { includeLab: true });
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedId(node.id);
                  }
                }}
                className="cursor-pointer outline-none"
              >
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isSelected ? 10.5 : 8}
                  fill="var(--accent)"
                  fillOpacity={isSelected ? 0.2 : 0.11}
                />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isSelected ? 8 : 6.2}
                  fill="none"
                  stroke="var(--accent)"
                  strokeOpacity={isSelected ? 0.9 : 0.5}
                  className={isSelected ? "os-reticle" : undefined}
                />
                <circle cx={node.x} cy={node.y} r={4.2} fill="var(--accent)" />
              </g>
            );
          })}

          {/* Unit axis labels U1..U10 */}
          {constellation.tiers.map((col) => (
            <text
              key={col.tier}
              x={col.x}
              y={constellation.height - 10}
              textAnchor="middle"
              fontSize={9.5}
              fontFamily="var(--font-mono), ui-monospace, monospace"
              fill={col.isBreachTier ? "var(--accent-text)" : "var(--muted)"}
              fontWeight={col.isBreachTier ? 700 : 500}
              opacity={
                col.isBreachTier || col.creditedCount > 0 || col.frontierCount > 0
                  ? 1
                  : 0.55
              }
            >
              U{col.tier}
            </text>
          ))}
        </svg>
      </div>

      {/* Plain-English unit progress summary */}
      <div
        data-testid="fog-unit-progress"
        className="border-t border-[var(--hairline)] bg-[var(--shelf)] px-3.5 py-2.5 sm:px-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[var(--ink)]">
            {constellation.creditedCount > 0
              ? `${constellation.creditedCount} of ${totalCount} topics credited — starting at Unit ${constellation.breachTier} (${breachUnitName})`
              : `Fresh start in Unit ${constellation.breachTier} (${breachUnitName}) · ${constellation.frontierCount} ${constellation.frontierCount === 1 ? "topic" : "topics"} ready`}
          </span>
          <span className="tabular font-mono text-[11px] text-[var(--muted)]">
            {creditedPct}% placed
          </span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--sunken)]">
          <div
            className="malex-progress-glide h-full rounded-full bg-[var(--ok)]"
            style={{ width: `${Math.max(constellation.creditedCount > 0 ? 4 : 0, creditedPct)}%` }}
          />
        </div>
      </div>

      {/* Selected ready topic readout + 1-tap launch or Course Map */}
      {selected ? (
        <div
          data-testid="fog-reveal-selected"
          className="flex flex-col gap-2.5 border-t border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-3 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-4"
        >
          <div className="min-w-0">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
              Unit {selected.tier} · {plainUnitName(selected.tier)} · Ready
            </span>
            <p className="truncate text-sm font-medium text-[var(--ink)]">{selected.title}</p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              href={`/session/${selected.id}`}
              data-prefetch-node={selected.id}
              onPointerEnter={() => prefetchStudyTopic(selected.id, { includeLab: true })}
              onFocus={() => prefetchStudyTopic(selected.id, { includeLab: true })}
              className="atelier-press inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_40%,var(--hairline))] bg-[var(--accent-soft)]/70 px-3.5 font-medium text-[var(--accent-text)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] sm:min-h-9 sm:flex-none"
            >
              <span>Open topic</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            </Link>
            <Link
              href="/map"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] sm:min-h-9"
            >
              <MapIcon className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>Course Map</span>
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
