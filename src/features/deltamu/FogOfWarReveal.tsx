"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import { buildFogOfWarConstellation, type FogStarNode } from "./fogOfWar";
import type { DiagnosticResult } from "./types";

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

  return (
    <div
      aria-label="Fog of war frontier map"
      className="mt-5 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface-2)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink)]">
          <Compass className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
          <span>Frontier Breach · Tier {constellation.breachTier}</span>
        </span>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--ok)]" aria-hidden />
            <span>{constellation.creditedCount} credited</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--accent)]" aria-hidden />
            <span>{constellation.frontierCount} unlocked</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full bg-[var(--muted)] opacity-45"
              aria-hidden
            />
            <span>{constellation.unchartedCount} in fog</span>
          </span>
        </div>
      </div>

      <div className="relative px-2 py-2 sm:px-3">
        <svg
          viewBox={`0 0 ${constellation.width} ${constellation.height}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label={`Knowledge constellation showing ${constellation.creditedCount} credited topics, ${constellation.frontierCount} frontier topics at Tier ${constellation.breachTier}, and ${constellation.unchartedCount} unexplored topics in the fog.`}
        >
          <defs>
            <linearGradient id="malex-fog-veil" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--surface-2)" stopOpacity="0" />
              <stop offset="18%" stopColor="var(--surface-2)" stopOpacity="0.48" />
              <stop offset="100%" stopColor="var(--surface-2)" stopOpacity="0.82" />
            </linearGradient>
          </defs>

          {/* Subtle fog veil beyond the breach frontier */}
          <rect
            x={constellation.breachX + 12}
            y={8}
            width={Math.max(0, constellation.width - (constellation.breachX + 12))}
            height={constellation.height - 34}
            rx={8}
            fill="url(#malex-fog-veil)"
          />

          {/* Vertical breach line */}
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

          {/* Fogged unexplored stars */}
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

          {/* Credited foundation stars */}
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

          {/* Active frontier breach beacons (interactive) */}
          {frontierNodes.map((node) => {
            const isSelected = selected?.id === node.id;
            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-label={`Select frontier topic: Tier ${node.tier} ${node.title}`}
                onClick={() => setSelectedId(node.id)}
                onMouseEnter={() => setSelectedId(node.id)}
                onFocus={() => setSelectedId(node.id)}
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

          {/* Tier axis labels T1..T10 */}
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
              T{col.tier}
            </text>
          ))}
        </svg>
      </div>

      {/* Selected frontier beacon readout */}
      {selected ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-xs">
          <div className="min-w-0">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
              Tier {selected.tier} Beacon
            </span>
            <p className="truncate font-medium text-[var(--ink)]">{selected.title}</p>
          </div>
          <Link
            href={`/session/${selected.id}`}
            className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-[var(--radius)] border border-[var(--accent)]/40 bg-[var(--accent-soft)]/70 px-3 font-medium text-[var(--accent-text)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
          >
            <span>Open topic</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      ) : null}
    </div>
  );
}
