"use client";

import type { ConceptLabKind } from "./conceptLabRegistry";
import { useId, useMemo, useState } from "react";
import { MathText } from "@/features/stem/desk/StemMath";
import { formatLabNum } from "./conceptLabMath";
import {
  ConceptLabShell,
  LabMetricRow,
  LabPresetButton,
  LabSlider,
  SvgPlotGrid,
} from "./ConceptLabShell";
import {
  analyzeExponentPower,
  EXPONENT_POWER_MISSIONS,
  type ExponentLawMode,
  type ExponentPowerParams,
} from "./wave5Labs/exponentPowerLabMath";
import {
  analyzeAreaTileFactor,
  AREA_TILE_FACTOR_MISSIONS,
  type AreaTileFactorParams,
} from "./wave5Labs/areaTileFactorLabMath";
import {
  analyzeProbabilityTree,
  PROBABILITY_TREE_MISSIONS,
  type ProbabilityTreeParams,
  type ProbLabMode,
} from "./wave5Labs/probabilityTreeLabMath";
import {
  analyzeConics,
  CONICS_MISSIONS,
  type ConicKind,
  type ConicsParams,
} from "./wave5Labs/conicsLabMath";
import {
  analyzeTaylorApprox,
  TAYLOR_APPROX_MISSIONS,
  type TaylorApproxParams,
  type TaylorFuncId,
} from "./wave5Labs/taylorApproxLabMath";
import {
  analyzeMatrixTransform,
  MATRIX_TRANSFORM_MISSIONS,
  type MatrixTransformParams,
} from "./wave5Labs/matrixTransformLabMath";
import {
  analyzeGradientField,
  GRADIENT_FIELD_MISSIONS,
  type GradientFieldParams,
  type SurfacePresetId,
} from "./wave5Labs/gradientFieldLabMath";

const PLOT_W = 320;
const PLOT_H = 220;
const PAD = 22;

function toSvgPath(
  points: ReadonlyArray<{ x: number; y: number }>,
  xToSvg: (x: number) => number,
  yToSvg: (y: number) => number,
): string {
  return points
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${xToSvg(pt.x).toFixed(1)} ${yToSvg(pt.y).toFixed(1)}`)
    .join(" ");
}

// ============================================================================
// 1. EXPONENT & POWER LAWS LAB (Tier 4)
// ============================================================================

const EXPONENT_DEFAULT: ExponentPowerParams = { base: 2, m: 3, n: 2, mode: "product" };
const EXPONENT_BASES: readonly ExponentPowerParams["base"][] = [2, 3, 4, 5, 10];
const EXPONENT_MODES: readonly { id: ExponentLawMode; label: string }[] = [
  { id: "product", label: "Product" },
  { id: "quotient", label: "Quotient" },
  { id: "power", label: "Power" },
  { id: "negative", label: "Negative" },
];

export function ExponentPowerLab({ nodeId }: { nodeId?: string }) {
  const [params, setParams] = useState<ExponentPowerParams>(EXPONENT_DEFAULT);
  const info = useMemo(() => analyzeExponentPower(params), [params]);

  const numNodes = info.factorNodes.filter((f) => f.role === "numerator");
  const denNodes = info.factorNodes.filter((f) => f.role === "denominator");
  const canceledNodes = info.factorNodes.filter((f) => f.role === "canceled");
  const exactDisplay =
    info.exactDenominator === 1
      ? formatLabNum(info.exactNumerator, 0)
      : `${formatLabNum(info.exactNumerator, 0)}/${formatLabNum(info.exactDenominator, 0)}`;

  return (
    <ConceptLabShell
      title="Exponent & Power Laws"
      statusText={`Base ${info.base} · combined exponent ${info.combinedExponent}`}
      statusTone={info.combinedExponent < 0 ? "warn" : "accent"}
      onReset={() => setParams(EXPONENT_DEFAULT)}
      missions={EXPONENT_POWER_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox="0 0 320 156"
          role="img"
          aria-label={`Factor visual for base ${info.base} with combined exponent ${info.combinedExponent}`}
          className="block h-auto max-h-[220px] w-full min-w-0 max-w-full"
          fill="none"
        >
          <text
            x="16"
            y="22"
            className="fill-[var(--muted)] font-mono text-[10px]"
          >
            NUMERATOR FACTORS ({numNodes.length})
          </text>
          {numNodes.length === 0 ? (
            <rect
              x="16"
              y="30"
              width="34"
              height="24"
              rx="4"
              fill="var(--surface)"
              stroke="var(--hairline)"
            />
          ) : (
            numNodes.slice(0, 10).map((node, idx) => (
              <g key={`num-${node.index}-${idx}`} transform={`translate(${16 + idx * 29}, 30)`}>
                <rect
                  width="24"
                  height="24"
                  rx="4"
                  fill="var(--accent)"
                  fillOpacity="0.16"
                  stroke="var(--accent)"
                  strokeWidth="1.2"
                />
                <text
                  x="12"
                  y="15"
                  textAnchor="middle"
                  className="fill-[var(--ink)] font-mono text-[11px]"
                >
                  {node.label}
                </text>
              </g>
            ))
          )}
          {numNodes.length === 0 ? (
            <text x="33" y="45" textAnchor="middle" className="fill-[var(--ink)] font-mono text-[11px]">
              1
            </text>
          ) : null}

          <line x1="16" y1="68" x2="304" y2="68" stroke="var(--hairline)" strokeWidth="1.4" />

          <text
            x="16"
            y="84"
            className="fill-[var(--muted)] font-mono text-[10px]"
          >
            DENOMINATOR FACTORS ({denNodes.length})
            {canceledNodes.length > 0 ? ` · ${canceledNodes.length} CANCELED` : ""}
          </text>
          {denNodes.length === 0 ? (
            <>
              <rect
                x="16"
                y="92"
                width="34"
                height="24"
                rx="4"
                fill="var(--surface)"
                stroke="var(--hairline)"
              />
              <text x="33" y="107" textAnchor="middle" className="fill-[var(--muted)] font-mono text-[11px]">
                1
              </text>
            </>
          ) : (
            denNodes.slice(0, 10).map((node, idx) => (
              <g key={`den-${node.index}-${idx}`} transform={`translate(${16 + idx * 29}, 92)`}>
                <rect
                  width="24"
                  height="24"
                  rx="4"
                  fill="var(--ok)"
                  fillOpacity="0.14"
                  stroke="var(--ok)"
                  strokeWidth="1.2"
                />
                <text
                  x="12"
                  y="15"
                  textAnchor="middle"
                  className="fill-[var(--ink)] font-mono text-[11px]"
                >
                  {node.label}
                </text>
              </g>
            ))
          )}

          {canceledNodes.length > 0 ? (
            <g transform="translate(16, 126)">
              {canceledNodes.slice(0, 8).map((node, idx) => (
                <g key={`can-${node.index}-${idx}`} transform={`translate(${idx * 28}, 0)`}>
                  <rect
                    width="22"
                    height="20"
                    rx="4"
                    fill="var(--surface-2)"
                    stroke="var(--hairline)"
                    strokeDasharray="2 2"
                  />
                  <text
                    x="11"
                    y="13"
                    textAnchor="middle"
                    className="fill-[var(--muted)] font-mono text-[10px]"
                  >
                    {node.label}
                  </text>
                  <line x1="3" y1="17" x2="19" y2="3" stroke="var(--warn)" strokeWidth="1.2" />
                </g>
              ))}
            </g>
          ) : null}
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${info.equationLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: "Exponent", value: String(info.combinedExponent), tone: "accent" },
              { label: "Exact", value: exactDisplay, tone: "ok" },
              {
                label: "Scientific",
                value: `${formatLabNum(info.scientificMantissa, 2)}×10^${info.scientificExponent}`,
              },
              { label: "Decimal", value: formatLabNum(info.numericValue, 4) },
            ]}
          />
        </div>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Exponent law mode">
            {EXPONENT_MODES.map((m) => (
              <LabPresetButton
                key={m.id}
                active={params.mode === m.id}
                onClick={() => setParams((prev) => ({ ...prev, mode: m.id }))}
              >
                {m.label}
              </LabPresetButton>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Base value">
            {EXPONENT_BASES.map((b) => (
              <LabPresetButton
                key={b}
                active={params.base === b}
                onClick={() => setParams((prev) => ({ ...prev, base: b }))}
              >
                Base {b}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id="lab-exp-m"
            label="First exponent (m)"
            valueText={String(params.m)}
            min={-4}
            max={6}
            step={1}
            value={params.m}
            onChange={(m) => setParams((prev) => ({ ...prev, m: Math.round(m) }))}
          />
          {params.mode !== "negative" ? (
            <LabSlider
              id="lab-exp-n"
              label={params.mode === "power" ? "Outer power (n)" : "Second exponent (n)"}
              valueText={String(params.n)}
              min={params.mode === "power" ? -3 : -4}
              max={params.mode === "power" ? 4 : 6}
              step={1}
              value={params.n}
              onChange={(n) => setParams((prev) => ({ ...prev, n: Math.round(n) }))}
            />
          ) : null}
        </>
      }
    />
  );
}

// ============================================================================
// 2. AREA TILE & QUADRATIC FACTORING LAB (Tiers 4 & 7)
// ============================================================================

const AREA_TILE_DEFAULT: AreaTileFactorParams = { p: 1, q: 2 };

export function AreaTileFactorLab({ nodeId }: { nodeId?: string }) {
  const [params, setParams] = useState<AreaTileFactorParams>(AREA_TILE_DEFAULT);
  const info = useMemo(() => analyzeAreaTileFactor(params), [params]);

  const statusText = info.isPerfectSquare
    ? `Perfect square · b = ${info.b}, c = ${info.c}`
    : info.isDifferenceOfSquares
      ? `Difference of squares · b = 0, c = ${info.c}`
      : `b = p + q = ${info.b} · c = pq = ${info.c}`;

  const tileFill = (sign: "positive" | "negative" | "zero") =>
    sign === "positive"
      ? "var(--accent)"
      : sign === "negative"
        ? "var(--warn)"
        : "var(--muted)";

  const [tX2, tPx, tQx, tPq] = info.tiles;

  return (
    <ConceptLabShell
      title="Area Tile & Factoring"
      statusText={statusText}
      statusTone={info.isPerfectSquare || info.isDifferenceOfSquares ? "ok" : "accent"}
      onReset={() => setParams(AREA_TILE_DEFAULT)}
      missions={AREA_TILE_FACTOR_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox="0 0 320 184"
          role="img"
          aria-label={`Area tile model for (x + ${info.p})(x + ${info.q})`}
          className="block h-auto max-h-[230px] w-full min-w-0 max-w-full"
          fill="none"
        >
          {/* Outer dimension labels */}
          <text x="122" y="20" textAnchor="middle" className="fill-[var(--ink)] font-mono text-[11px]">
            x
          </text>
          <text x="234" y="20" textAnchor="middle" className="fill-[var(--accent)] font-mono text-[11px]">
            {info.p >= 0 ? `+${info.p}` : `${info.p}`}
          </text>
          <text x="42" y="68" textAnchor="middle" className="fill-[var(--ink)] font-mono text-[11px]">
            x
          </text>
          <text x="42" y="136" textAnchor="middle" className="fill-[var(--ok)] font-mono text-[11px]">
            {info.q >= 0 ? `+${info.q}` : `${info.q}`}
          </text>

          {/* 2x2 area grid */}
          {tX2 ? (
            <g>
              <rect
                x="62"
                y="30"
                width="120"
                height="72"
                rx="4"
                fill={tileFill(tX2.sign)}
                fillOpacity="0.16"
                stroke={tileFill(tX2.sign)}
                strokeWidth="1.4"
              />
              <text x="122" y="70" textAnchor="middle" className="fill-[var(--ink)] font-mono text-[13px] font-semibold">
                x²
              </text>
            </g>
          ) : null}

          {tPx ? (
            <g>
              <rect
                x="186"
                y="30"
                width="96"
                height="72"
                rx="4"
                fill={tileFill(tPx.sign)}
                fillOpacity={tPx.sign === "zero" ? "0.06" : "0.14"}
                stroke={tileFill(tPx.sign)}
                strokeWidth="1.25"
              />
              <text x="234" y="70" textAnchor="middle" className="fill-[var(--ink)] font-mono text-[12px]">
                {info.p === 0 ? "0" : `${info.p}x`}
              </text>
            </g>
          ) : null}

          {tQx ? (
            <g>
              <rect
                x="62"
                y="106"
                width="120"
                height="58"
                rx="4"
                fill={tileFill(tQx.sign)}
                fillOpacity={tQx.sign === "zero" ? "0.06" : "0.14"}
                stroke={tileFill(tQx.sign)}
                strokeWidth="1.25"
              />
              <text x="122" y="139" textAnchor="middle" className="fill-[var(--ink)] font-mono text-[12px]">
                {info.q === 0 ? "0" : `${info.q}x`}
              </text>
            </g>
          ) : null}

          {tPq ? (
            <g>
              <rect
                x="186"
                y="106"
                width="96"
                height="58"
                rx="4"
                fill={tileFill(tPq.sign)}
                fillOpacity={tPq.sign === "zero" ? "0.06" : "0.2"}
                stroke={tileFill(tPq.sign)}
                strokeWidth="1.4"
              />
              <text x="234" y="139" textAnchor="middle" className="fill-[var(--ink)] font-mono text-[13px] font-semibold">
                {String(info.c)}
              </text>
            </g>
          ) : null}
        </svg>
      }
      readout={
        <div className="space-y-1.5">
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${info.factoredLatex} = ${info.expandedLatex}$`} />
          </div>
          <div className="overflow-x-auto text-xs text-[var(--muted)]">
            <MathText text={`Vertex form: $${info.vertexFormLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: "Sum b", value: String(info.b), tone: "accent" },
              { label: "Product c", value: String(info.c), tone: "ok" },
              { label: "Roots", value: info.roots.map((r) => formatLabNum(r)).join(", ") },
              {
                label: "Vertex",
                value: `(${formatLabNum(info.vertexX)}, ${formatLabNum(info.vertexY)})`,
              },
            ]}
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-tile-p"
            label="First constant (p)"
            valueText={String(params.p)}
            min={-6}
            max={6}
            step={1}
            value={params.p}
            onChange={(p) => setParams((prev) => ({ ...prev, p: Math.round(p) }))}
          />
          <LabSlider
            id="lab-tile-q"
            label="Second constant (q)"
            valueText={String(params.q)}
            min={-6}
            max={6}
            step={1}
            value={params.q}
            onChange={(q) => setParams((prev) => ({ ...prev, q: Math.round(q) }))}
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Area tile presets">
            <LabPresetButton
              active={params.p === 3 && params.q === 3}
              onClick={() => setParams({ p: 3, q: 3 })}
            >
              Perfect square
            </LabPresetButton>
            <LabPresetButton
              active={params.p === 4 && params.q === -4}
              onClick={() => setParams({ p: 4, q: -4 })}
            >
              Difference of squares
            </LabPresetButton>
          </div>
        </>
      }
    />
  );
}

// ============================================================================
// 3. BAYES TREE & BINOMIAL DISTRIBUTION LAB (Tiers 6–8)
// ============================================================================

const PROB_DEFAULT: ProbabilityTreeParams = {
  mode: "bayes",
  prior: 0.5,
  sensitivity: 0.9,
  falsePositive: 0.1,
  n: 5,
  p: 0.5,
  k: 2,
};

export function ProbabilityTreeLab({ nodeId }: { nodeId?: string }) {
  const [params, setParams] = useState<ProbabilityTreeParams>(PROB_DEFAULT);
  const info = useMemo(() => analyzeProbabilityTree(params), [params]);

  const maxPmf = Math.max(0.05, ...info.binomialBars.map((bar) => bar.pmf));
  const statusText =
    info.mode === "bayes"
      ? `Posterior P(D|+) = ${(info.bayes.posteriorGivenPos * 100).toFixed(1)}%`
      : `P(X = ${info.k}) = ${info.pmfAtK.toFixed(3)} · E[X] = ${formatLabNum(info.expectedValue, 2)}`;

  return (
    <ConceptLabShell
      title={info.mode === "bayes" ? "Bayes Probability Tree" : "Binomial Distribution"}
      statusText={statusText}
      statusTone="accent"
      onReset={() => setParams(PROB_DEFAULT)}
      missions={PROBABILITY_TREE_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        info.mode === "bayes" ? (
          <svg
            viewBox="0 0 320 184"
            role="img"
            aria-label={`Bayes probability tree with posterior ${(info.bayes.posteriorGivenPos * 100).toFixed(1)} percent`}
            className="block h-auto max-h-[230px] w-full min-w-0 max-w-full"
            fill="none"
          >
            {/* Root to Prior branches */}
            <line x1="26" y1="92" x2="112" y2="48" stroke="var(--accent)" strokeWidth="1.8" />
            <line x1="26" y1="92" x2="112" y2="136" stroke="var(--muted)" strokeWidth="1.5" />
            <circle cx="26" cy="92" r="4" fill="var(--ink)" />
            <text x="64" y="56" className="fill-[var(--accent)] font-mono text-[10px]">
              D {(info.prior * 100).toFixed(0)}%
            </text>
            <text x="58" y="132" className="fill-[var(--muted)] font-mono text-[10px]">
              ¬D {((1 - info.prior) * 100).toFixed(0)}%
            </text>

            {/* Level 2 branches */}
            <line x1="112" y1="48" x2="210" y2="26" stroke="var(--ok)" strokeWidth="1.8" />
            <line x1="112" y1="48" x2="210" y2="70" stroke="var(--hairline)" strokeWidth="1.3" />
            <line x1="112" y1="136" x2="210" y2="114" stroke="var(--warn)" strokeWidth="1.8" />
            <line x1="112" y1="136" x2="210" y2="158" stroke="var(--hairline)" strokeWidth="1.3" />

            <circle cx="112" cy="48" r="3.5" fill="var(--accent)" />
            <circle cx="112" cy="136" r="3.5" fill="var(--muted)" />

            <text x="218" y="30" className="fill-[var(--ok)] font-mono text-[10px]">
              TP {(info.bayes.truePositive * 100).toFixed(1)}%
            </text>
            <text x="218" y="74" className="fill-[var(--muted)] font-mono text-[10px]">
              FN {(info.bayes.falseNegative * 100).toFixed(1)}%
            </text>
            <text x="218" y="118" className="fill-[var(--warn)] font-mono text-[10px]">
              FP {(info.bayes.falsePositive * 100).toFixed(1)}%
            </text>
            <text x="218" y="162" className="fill-[var(--muted)] font-mono text-[10px]">
              TN {(info.bayes.trueNegative * 100).toFixed(1)}%
            </text>
          </svg>
        ) : (
          <svg
            viewBox="0 0 320 184"
            role="img"
            aria-label={`Binomial distribution for n=${info.n}, p=${formatLabNum(info.p, 2)}, k=${info.k}`}
            className="block h-auto max-h-[230px] w-full min-w-0 max-w-full"
            fill="none"
          >
            <line x1="24" y1="154" x2="304" y2="154" stroke="var(--ink)" strokeWidth="1.2" />
            {info.binomialBars.map((bar) => {
              const count = info.binomialBars.length;
              const slotW = 272 / count;
              const barW = Math.max(8, slotW - 4);
              const x = 26 + bar.k * slotW + (slotW - barW) / 2;
              const h = (bar.pmf / maxPmf) * 124;
              const isSelected = bar.k === info.k;
              const isCdf = bar.k <= info.k;
              return (
                <g key={bar.k}>
                  <rect
                    x={x.toFixed(1)}
                    y={(154 - h).toFixed(1)}
                    width={barW.toFixed(1)}
                    height={Math.max(1, h).toFixed(1)}
                    rx="2"
                    fill={isSelected ? "var(--accent)" : isCdf ? "var(--ok)" : "var(--muted)"}
                    fillOpacity={isSelected ? "0.75" : isCdf ? "0.28" : "0.14"}
                    stroke={isSelected ? "var(--accent)" : "var(--hairline)"}
                    strokeWidth="1"
                  />
                  <text
                    x={(x + barW / 2).toFixed(1)}
                    y="168"
                    textAnchor="middle"
                    className={
                      isSelected
                        ? "fill-[var(--accent)] font-mono text-[10px] font-semibold"
                        : "fill-[var(--muted)] font-mono text-[9px]"
                    }
                  >
                    {bar.k}
                  </text>
                </g>
              );
            })}
          </svg>
        )
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${info.formulaLatex}$`} />
          </div>
          <LabMetricRow
            items={
              info.mode === "bayes"
                ? [
                    {
                      label: "P(D|+)",
                      value: `${(info.bayes.posteriorGivenPos * 100).toFixed(1)}%`,
                      tone: "accent",
                    },
                    {
                      label: "P(+)",
                      value: `${(info.bayes.totalPositive * 100).toFixed(1)}%`,
                      tone: "ok",
                    },
                    { label: "TP", value: info.bayes.truePositive.toFixed(3) },
                    { label: "FP", value: info.bayes.falsePositive.toFixed(3), tone: "warn" },
                  ]
                : [
                    { label: `P(X=${info.k})`, value: info.pmfAtK.toFixed(4), tone: "accent" },
                    { label: `P(X≤${info.k})`, value: info.cdfAtK.toFixed(4), tone: "ok" },
                    { label: "E[X]", value: formatLabNum(info.expectedValue, 2) },
                    { label: "Std Dev", value: formatLabNum(info.stdDev, 2) },
                  ]
            }
          />
        </div>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Probability lab mode">
            {([
              ["bayes", "Bayes Tree"],
              ["binomial", "Binomial"],
            ] as const satisfies readonly [ProbLabMode, string][]).map(([id, label]) => (
              <LabPresetButton
                key={id}
                active={params.mode === id}
                onClick={() => setParams((prev) => ({ ...prev, mode: id }))}
              >
                {label}
              </LabPresetButton>
            ))}
          </div>
          {params.mode === "bayes" ? (
            <>
              <LabSlider
                id="lab-prob-prior"
                label="Prior P(D)"
                valueText={params.prior.toFixed(2)}
                min={0.01}
                max={0.99}
                step={0.01}
                value={params.prior}
                onChange={(prior) => setParams((prev) => ({ ...prev, prior }))}
              />
              <LabSlider
                id="lab-prob-sens"
                label="Sensitivity P(+|D)"
                valueText={params.sensitivity.toFixed(2)}
                min={0.05}
                max={0.99}
                step={0.01}
                value={params.sensitivity}
                onChange={(sensitivity) => setParams((prev) => ({ ...prev, sensitivity }))}
              />
              <LabSlider
                id="lab-prob-fp"
                label="False positive P(+|¬D)"
                valueText={params.falsePositive.toFixed(2)}
                min={0.01}
                max={0.5}
                step={0.01}
                value={params.falsePositive}
                onChange={(falsePositive) => setParams((prev) => ({ ...prev, falsePositive }))}
              />
            </>
          ) : (
            <>
              <LabSlider
                id="lab-prob-n"
                label="Trials (n)"
                valueText={String(params.n)}
                min={1}
                max={12}
                step={1}
                value={params.n}
                onChange={(n) =>
                  setParams((prev) => {
                    const nextN = Math.round(n);
                    return { ...prev, n: nextN, k: Math.min(prev.k, nextN) };
                  })
                }
              />
              <LabSlider
                id="lab-prob-p"
                label="Success prob (p)"
                valueText={params.p.toFixed(2)}
                min={0.05}
                max={0.95}
                step={0.05}
                value={params.p}
                onChange={(p) => setParams((prev) => ({ ...prev, p }))}
              />
              <LabSlider
                id="lab-prob-k"
                label="Successes (k)"
                valueText={String(params.k)}
                min={0}
                max={params.n}
                step={1}
                value={Math.min(params.k, params.n)}
                onChange={(k) => setParams((prev) => ({ ...prev, k: Math.round(k) }))}
              />
            </>
          )}
        </>
      }
    />
  );
}

// ============================================================================
// 4. CONIC SECTIONS EXPLORER LAB (Tier 8)
// ============================================================================

const CONICS_DEFAULT: ConicsParams = { kind: "ellipse", h: 1, k: 1, a: 4, b: 2 };
const CONIC_KINDS: readonly { id: ConicKind; label: string }[] = [
  { id: "circle", label: "Circle" },
  { id: "ellipse", label: "Ellipse" },
  { id: "hyperbola", label: "Hyperbola" },
  { id: "parabola", label: "Parabola" },
];

export function ConicsLab({ nodeId }: { nodeId?: string }) {
  const clipId = `conic-${useId().replace(/:/g, "")}`;
  const [params, setParams] = useState<ConicsParams>(CONICS_DEFAULT);
  const info = useMemo(() => analyzeConics(params), [params]);

  const bound = 8;
  const xToSvg = (x: number) => PAD + ((x + bound) / (2 * bound)) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y + bound) / (2 * bound)) * (PLOT_H - 2 * PAD);

  return (
    <ConceptLabShell
      title="Conic Sections Explorer"
      statusText={`${info.kind[0]!.toUpperCase() + info.kind.slice(1)} · eccentricity e = ${formatLabNum(info.eccentricity, 2)}`}
      statusTone="accent"
      onReset={() => setParams(CONICS_DEFAULT)}
      missions={CONICS_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Interactive ${info.kind} conic centered at (${info.h}, ${info.k})`}
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={PAD} y={PAD} width={PLOT_W - 2 * PAD} height={PLOT_H - 2 * PAD} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <SvgPlotGrid
              width={PLOT_W}
              height={PLOT_H}
              xMin={-bound}
              xMax={bound}
              yMin={-bound}
              yMax={bound}
              xStep={2}
              yStep={2}
              xToSvg={xToSvg}
              yToSvg={yToSvg}
            />
            {info.asymptoteSlope !== null ? (
              <>
                <line
                  x1={xToSvg(-bound)}
                  y1={yToSvg(info.k + info.asymptoteSlope * (-bound - info.h))}
                  x2={xToSvg(bound)}
                  y2={yToSvg(info.k + info.asymptoteSlope * (bound - info.h))}
                  stroke="var(--muted)"
                  strokeWidth={1.1}
                  strokeDasharray="4 3"
                />
                <line
                  x1={xToSvg(-bound)}
                  y1={yToSvg(info.k - info.asymptoteSlope * (-bound - info.h))}
                  x2={xToSvg(bound)}
                  y2={yToSvg(info.k - info.asymptoteSlope * (bound - info.h))}
                  stroke="var(--muted)"
                  strokeWidth={1.1}
                  strokeDasharray="4 3"
                />
              </>
            ) : null}
            {info.directrixY !== null ? (
              <line
                x1={PAD}
                y1={yToSvg(info.directrixY)}
                x2={PLOT_W - PAD}
                y2={yToSvg(info.directrixY)}
                stroke="var(--warn)"
                strokeWidth={1.2}
                strokeDasharray="4 3"
              />
            ) : null}
            {info.curveSegments.map((seg, idx) => (
              <path
                key={idx}
                d={toSvgPath(seg, xToSvg, yToSvg)}
                stroke="var(--accent)"
                strokeWidth={2}
              />
            ))}
            <circle cx={xToSvg(info.h)} cy={yToSvg(info.k)} r={3} fill="var(--muted)" />
            {info.vertices.map((pt, idx) => (
              <circle key={`v-${idx}`} cx={xToSvg(pt.x)} cy={yToSvg(pt.y)} r={3.5} fill="var(--ink)" />
            ))}
            {info.foci.map((pt, idx) => (
              <circle key={`f-${idx}`} cx={xToSvg(pt.x)} cy={yToSvg(pt.y)} r={4} fill="var(--ok)" />
            ))}
          </g>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${info.equationLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: "Center", value: `(${formatLabNum(info.h)}, ${formatLabNum(info.k)})` },
              { label: "Eccentricity e", value: formatLabNum(info.eccentricity, 3), tone: "accent" },
              { label: "Focal dist c", value: formatLabNum(info.focalDistance, 2), tone: "ok" },
              {
                label: info.asymptoteSlope !== null ? "Asymptote ±b/a" : "Foci",
                value:
                  info.asymptoteSlope !== null
                    ? `±${formatLabNum(info.asymptoteSlope, 2)}`
                    : String(info.foci.length),
              },
            ]}
          />
        </div>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Conic type">
            {CONIC_KINDS.map((item) => (
              <LabPresetButton
                key={item.id}
                active={params.kind === item.id}
                onClick={() => setParams((prev) => ({ ...prev, kind: item.id }))}
              >
                {item.label}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id="lab-conic-h"
            label="Center x (h)"
            valueText={formatLabNum(params.h)}
            min={-4}
            max={4}
            step={0.5}
            value={params.h}
            onChange={(h) => setParams((prev) => ({ ...prev, h }))}
          />
          <LabSlider
            id="lab-conic-k"
            label="Center y (k)"
            valueText={formatLabNum(params.k)}
            min={-4}
            max={4}
            step={0.5}
            value={params.k}
            onChange={(k) => setParams((prev) => ({ ...prev, k }))}
          />
          <LabSlider
            id="lab-conic-a"
            label={params.kind === "circle" ? "Radius (r)" : "Horizontal parameter (a)"}
            valueText={formatLabNum(params.a)}
            min={1}
            max={5}
            step={0.5}
            value={params.a}
            onChange={(a) =>
              setParams((prev) => ({
                ...prev,
                a,
                b: prev.kind === "circle" ? a : prev.b,
              }))
            }
          />
          {params.kind !== "circle" && params.kind !== "parabola" ? (
            <LabSlider
              id="lab-conic-b"
              label="Vertical parameter (b)"
              valueText={formatLabNum(params.b)}
              min={1}
              max={5}
              step={0.5}
              value={params.b}
              onChange={(b) => setParams((prev) => ({ ...prev, b }))}
            />
          ) : null}
        </>
      }
    />
  );
}

// ============================================================================
// 5. TAYLOR POLYNOMIAL APPROXIMATOR LAB (Tier 9)
// ============================================================================

const TAYLOR_DEFAULT: TaylorApproxParams = { funcId: "sin", degree: 1, probeX: 0.5 };
const TAYLOR_FUNCS: readonly { id: TaylorFuncId; label: string }[] = [
  { id: "sin", label: "sin(x)" },
  { id: "cos", label: "cos(x)" },
  { id: "exp", label: "eˣ" },
  { id: "ln1px", label: "ln(1+x)" },
];

export function TaylorApproxLab({ nodeId }: { nodeId?: string }) {
  const clipId = `tay-${useId().replace(/:/g, "")}`;
  const [params, setParams] = useState<TaylorApproxParams>(TAYLOR_DEFAULT);
  const info = useMemo(() => analyzeTaylorApprox(params), [params]);

  const xMin = info.funcId === "ln1px" ? -1 : -3.2;
  const xMax = info.funcId === "ln1px" ? 1.2 : 3.2;
  const yMin = info.funcId === "exp" ? -1 : -2.5;
  const yMax = info.funcId === "exp" ? 8 : 2.5;
  const xToSvg = (x: number) => PAD + ((x - xMin) / (xMax - xMin)) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y - yMin) / (yMax - yMin)) * (PLOT_H - 2 * PAD);

  const exactPts = info.samples.map((s) => ({ x: s.x, y: s.exactY }));
  const approxPts = info.samples.map((s) => ({
    x: s.x,
    y: Math.max(yMin - 2, Math.min(yMax + 2, s.approxY)),
  }));

  return (
    <ConceptLabShell
      title="Taylor Polynomial Approximator"
      statusText={`Degree ${info.degree} · |error| = ${info.absError.toExponential(2)}`}
      statusTone={info.absError < 0.01 ? "ok" : "accent"}
      onReset={() => setParams(TAYLOR_DEFAULT)}
      missions={TAYLOR_APPROX_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Taylor polynomial degree ${info.degree} approximating ${info.funcId}`}
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={PAD} y={PAD} width={PLOT_W - 2 * PAD} height={PLOT_H - 2 * PAD} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <SvgPlotGrid
              width={PLOT_W}
              height={PLOT_H}
              xMin={xMin}
              xMax={xMax}
              yMin={yMin}
              yMax={yMax}
              xStep={info.funcId === "ln1px" ? 0.5 : 1}
              yStep={info.funcId === "exp" ? 2 : 1}
              xToSvg={xToSvg}
              yToSvg={yToSvg}
            />
            <path d={toSvgPath(exactPts, xToSvg, yToSvg)} stroke="var(--ink)" strokeWidth={2} />
            <path
              d={toSvgPath(approxPts, xToSvg, yToSvg)}
              stroke="var(--accent)"
              strokeWidth={2}
              strokeDasharray="5 3"
            />
            <line
              x1={xToSvg(info.probeX)}
              y1={yToSvg(info.exactValue)}
              x2={xToSvg(info.probeX)}
              y2={yToSvg(info.approxValue)}
              stroke="var(--warn)"
              strokeWidth={2}
            />
            <circle cx={xToSvg(info.probeX)} cy={yToSvg(info.exactValue)} r={3.5} fill="var(--ok)" />
            <circle cx={xToSvg(info.probeX)} cy={yToSvg(info.approxValue)} r={3.5} fill="var(--accent)" />
          </g>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${info.functionLatex} \\approx ${info.polynomialLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: "Exact f(x)", value: formatLabNum(info.exactValue, 4), tone: "ok" },
              { label: `P_${info.degree}(x)`, value: formatLabNum(info.approxValue, 4), tone: "accent" },
              { label: "|Error|", value: info.absError.toExponential(2), tone: info.absError < 0.01 ? "ok" : "warn" },
              { label: "Radius R", value: info.radiusOfConvergenceLabel },
            ]}
          />
        </div>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Target function">
            {TAYLOR_FUNCS.map((fn) => (
              <LabPresetButton
                key={fn.id}
                active={params.funcId === fn.id}
                onClick={() =>
                  setParams((prev) => ({
                    ...prev,
                    funcId: fn.id,
                    probeX: fn.id === "ln1px" ? Math.max(-0.85, Math.min(0.95, prev.probeX)) : prev.probeX,
                  }))
                }
              >
                {fn.label}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id="lab-taylor-deg"
            label="Polynomial degree (n)"
            valueText={String(params.degree)}
            min={0}
            max={9}
            step={1}
            value={params.degree}
            onChange={(degree) => setParams((prev) => ({ ...prev, degree: Math.round(degree) }))}
          />
          <LabSlider
            id="lab-taylor-x"
            label="Probe x"
            valueText={formatLabNum(params.probeX, 2)}
            min={params.funcId === "ln1px" ? -0.85 : -3}
            max={params.funcId === "ln1px" ? 0.95 : 3}
            step={params.funcId === "ln1px" ? 0.05 : 0.25}
            value={params.probeX}
            onChange={(probeX) => setParams((prev) => ({ ...prev, probeX }))}
          />
        </>
      }
    />
  );
}

// ============================================================================
// 6. 2x2 MATRIX TRANSFORMATION & EIGENLAB (Tier 10)
// ============================================================================

const MATRIX_DEFAULT: MatrixTransformParams = { a: 1, b: 1, c: 1, d: 1, vx: 1, vy: 0 };

export function MatrixTransformLab({ nodeId }: { nodeId?: string }) {
  const clipId = `mat-${useId().replace(/:/g, "")}`;
  const [params, setParams] = useState<MatrixTransformParams>(MATRIX_DEFAULT);
  const info = useMemo(() => analyzeMatrixTransform(params), [params]);

  const bound = 5;
  const xToSvg = (x: number) => PAD + ((x + bound) / (2 * bound)) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y + bound) / (2 * bound)) * (PLOT_H - 2 * PAD);

  const unitPoly = info.unitSquareImage
    .map((pt) => `${xToSvg(pt.x).toFixed(1)},${yToSvg(pt.y).toFixed(1)}`)
    .join(" ");

  return (
    <ConceptLabShell
      title="2×2 Matrix Transformation"
      statusText={
        info.invertible
          ? `Invertible · det(A) = ${formatLabNum(info.determinant, 2)}${info.orientationFlipped ? " (flipped)" : ""}`
          : "Singular · det(A) = 0 (collapsed area)"
      }
      statusTone={!info.invertible ? "warn" : info.probeIsEigenvector ? "ok" : "accent"}
      onReset={() => setParams(MATRIX_DEFAULT)}
      missions={MATRIX_TRANSFORM_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`2 by 2 linear transformation with determinant ${formatLabNum(info.determinant, 2)}`}
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={PAD} y={PAD} width={PLOT_W - 2 * PAD} height={PLOT_H - 2 * PAD} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <SvgPlotGrid
              width={PLOT_W}
              height={PLOT_H}
              xMin={-bound}
              xMax={bound}
              yMin={-bound}
              yMax={bound}
              xStep={1}
              yStep={1}
              xToSvg={xToSvg}
              yToSvg={yToSvg}
            />
            {/* Original unit square */}
            <polygon
              points={`${xToSvg(0)},${yToSvg(0)} ${xToSvg(1)},${yToSvg(0)} ${xToSvg(1)},${yToSvg(1)} ${xToSvg(0)},${yToSvg(1)}`}
              stroke="var(--muted)"
              strokeWidth={1.1}
              strokeDasharray="3 3"
            />
            {/* Transformed unit square */}
            <polygon
              points={unitPoly}
              fill={info.orientationFlipped ? "var(--warn)" : "var(--accent)"}
              fillOpacity={0.18}
              stroke={info.orientationFlipped ? "var(--warn)" : "var(--accent)"}
              strokeWidth={1.6}
            />
            {/* Transformed basis vectors */}
            <line
              x1={xToSvg(0)}
              y1={yToSvg(0)}
              x2={xToSvg(info.e1Image.x)}
              y2={yToSvg(info.e1Image.y)}
              stroke="var(--accent)"
              strokeWidth={2}
            />
            <line
              x1={xToSvg(0)}
              y1={yToSvg(0)}
              x2={xToSvg(info.e2Image.x)}
              y2={yToSvg(info.e2Image.y)}
              stroke="var(--ok)"
              strokeWidth={2}
            />
            {/* Probe vector v and image Av */}
            <line
              x1={xToSvg(0)}
              y1={yToSvg(0)}
              x2={xToSvg(info.probeVector.x)}
              y2={yToSvg(info.probeVector.y)}
              stroke="var(--ink)"
              strokeWidth={1.6}
              strokeDasharray="4 2"
            />
            <circle cx={xToSvg(info.probeVector.x)} cy={yToSvg(info.probeVector.y)} r={3} fill="var(--ink)" />
            <line
              x1={xToSvg(0)}
              y1={yToSvg(0)}
              x2={xToSvg(info.transformedVector.x)}
              y2={yToSvg(info.transformedVector.y)}
              stroke={info.probeIsEigenvector ? "var(--ok)" : "var(--warn)"}
              strokeWidth={2.2}
            />
            <circle
              cx={xToSvg(info.transformedVector.x)}
              cy={yToSvg(info.transformedVector.y)}
              r={3.8}
              fill={info.probeIsEigenvector ? "var(--ok)" : "var(--warn)"}
            />
          </g>
        </svg>
      }
      readout={
        <div className="space-y-1.5">
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$A = ${info.matrixLatex}$`} />
          </div>
          <div className="overflow-x-auto text-xs text-[var(--muted)]">
            <MathText text={`Characteristic: $${info.characteristicLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: "det(A)", value: formatLabNum(info.determinant, 2), tone: info.invertible ? "accent" : "warn" },
              { label: "tr(A)", value: formatLabNum(info.trace, 2) },
              {
                label: "Av",
                value: `(${formatLabNum(info.transformedVector.x, 1)}, ${formatLabNum(info.transformedVector.y, 1)})`,
                tone: info.probeIsEigenvector ? "ok" : "ink",
              },
              {
                label: "Eigenvector?",
                value: info.probeIsEigenvector ? "Yes" : "No",
                tone: info.probeIsEigenvector ? "ok" : "ink",
              },
            ]}
          />
        </div>
      }
      controls={
        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
          <LabSlider
            id="lab-mat-a"
            label="a (1,1)"
            valueText={formatLabNum(params.a)}
            min={-4}
            max={4}
            step={0.5}
            value={params.a}
            onChange={(a) => setParams((prev) => ({ ...prev, a }))}
          />
          <LabSlider
            id="lab-mat-b"
            label="b (1,2)"
            valueText={formatLabNum(params.b)}
            min={-4}
            max={4}
            step={0.5}
            value={params.b}
            onChange={(b) => setParams((prev) => ({ ...prev, b }))}
          />
          <LabSlider
            id="lab-mat-c"
            label="c (2,1)"
            valueText={formatLabNum(params.c)}
            min={-4}
            max={4}
            step={0.5}
            value={params.c}
            onChange={(c) => setParams((prev) => ({ ...prev, c }))}
          />
          <LabSlider
            id="lab-mat-d"
            label="d (2,2)"
            valueText={formatLabNum(params.d)}
            min={-4}
            max={4}
            step={0.5}
            value={params.d}
            onChange={(d) => setParams((prev) => ({ ...prev, d }))}
          />
          <LabSlider
            id="lab-mat-vx"
            label="Probe vₓ"
            valueText={formatLabNum(params.vx)}
            min={-3}
            max={3}
            step={0.5}
            value={params.vx}
            onChange={(vx) => setParams((prev) => ({ ...prev, vx }))}
          />
          <LabSlider
            id="lab-mat-vy"
            label="Probe vᵧ"
            valueText={formatLabNum(params.vy)}
            min={-3}
            max={3}
            step={0.5}
            value={params.vy}
            onChange={(vy) => setParams((prev) => ({ ...prev, vy }))}
          />
        </div>
      }
    />
  );
}

// ============================================================================
// 7. MULTIVARIABLE GRADIENT FIELD LAB (Tier 10)
// ============================================================================

const GRADIENT_DEFAULT: GradientFieldParams = {
  surface: "paraboloid",
  x: 0,
  y: 0,
  angleDeg: 0,
};
const GRADIENT_SURFACES: readonly { id: SurfacePresetId; label: string }[] = [
  { id: "paraboloid", label: "Paraboloid" },
  { id: "saddle", label: "Saddle" },
  { id: "hill", label: "Hill" },
  { id: "tilted-bowl", label: "Tilted Bowl" },
];

export function GradientFieldLab({ nodeId }: { nodeId?: string }) {
  const clipId = `grad-${useId().replace(/:/g, "")}`;
  const [params, setParams] = useState<GradientFieldParams>(GRADIENT_DEFAULT);
  const info = useMemo(() => analyzeGradientField(params), [params]);

  const bound = 3.5;
  const xToSvg = (x: number) => PAD + ((x + bound) / (2 * bound)) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y + bound) / (2 * bound)) * (PLOT_H - 2 * PAD);

  const gradScale = info.gradMagnitude > 0 ? Math.min(1.2, info.gradMagnitude) / info.gradMagnitude : 0;
  const gxEnd = info.x + info.dfDx * gradScale;
  const gyEnd = info.y + info.dfDy * gradScale;

  return (
    <ConceptLabShell
      title="Gradient & Directional Derivative"
      statusText={
        info.isCriticalPoint
          ? `Critical point · ∇f = (0, 0)`
          : `D_u f = ${formatLabNum(info.directionalDerivative, 2)} · steepest ${formatLabNum(info.steepestAscentDeg, 0)}°`
      }
      statusTone={info.isCriticalPoint ? "ok" : "accent"}
      onReset={() => setParams(GRADIENT_DEFAULT)}
      missions={GRADIENT_FIELD_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Gradient vector field for ${info.surface} at (${info.x}, ${info.y})`}
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={PAD} y={PAD} width={PLOT_W - 2 * PAD} height={PLOT_H - 2 * PAD} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <SvgPlotGrid
              width={PLOT_W}
              height={PLOT_H}
              xMin={-bound}
              xMax={bound}
              yMin={-bound}
              yMax={bound}
              xStep={1}
              yStep={1}
              xToSvg={xToSvg}
              yToSvg={yToSvg}
            />
            {/* Background gradient field arrows */}
            {info.fieldArrows.map((arrow, idx) => {
              const scale = arrow.magnitude > 1e-6 ? Math.min(0.45, arrow.magnitude * 0.14) / arrow.magnitude : 0;
              const tx = arrow.x + arrow.gx * scale;
              const ty = arrow.y + arrow.gy * scale;
              return (
                <g key={idx}>
                  <line
                    x1={xToSvg(arrow.x)}
                    y1={yToSvg(arrow.y)}
                    x2={xToSvg(tx)}
                    y2={yToSvg(ty)}
                    stroke="var(--muted)"
                    strokeWidth={1.1}
                    strokeOpacity={0.55}
                  />
                  <circle cx={xToSvg(tx)} cy={yToSvg(ty)} r={1.6} fill="var(--muted)" fillOpacity={0.65} />
                </g>
              );
            })}
            {/* Probe point, gradient vector ∇f, and unit direction u */}
            <line
              x1={xToSvg(info.x)}
              y1={yToSvg(info.y)}
              x2={xToSvg(info.x + info.unitDirX)}
              y2={yToSvg(info.y + info.unitDirY)}
              stroke="var(--ok)"
              strokeWidth={2}
              strokeDasharray="4 2"
            />
            {!info.isCriticalPoint ? (
              <>
                <line
                  x1={xToSvg(info.x)}
                  y1={yToSvg(info.y)}
                  x2={xToSvg(gxEnd)}
                  y2={yToSvg(gyEnd)}
                  stroke="var(--accent)"
                  strokeWidth={2.4}
                />
                <circle cx={xToSvg(gxEnd)} cy={yToSvg(gyEnd)} r={3.2} fill="var(--accent)" />
              </>
            ) : null}
            <circle cx={xToSvg(info.x)} cy={yToSvg(info.y)} r={4.2} fill="var(--ink)" />
          </g>
        </svg>
      }
      readout={
        <div className="space-y-1.5">
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${info.surfaceLatex}$`} />
          </div>
          <div className="overflow-x-auto text-xs text-[var(--muted)]">
            <MathText text={`$${info.gradientLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              {
                label: "∇f(x,y)",
                value: `(${formatLabNum(info.dfDx, 1)}, ${formatLabNum(info.dfDy, 1)})`,
                tone: "accent",
              },
              { label: "D_u f", value: formatLabNum(info.directionalDerivative, 2), tone: "ok" },
              { label: "||∇f||", value: formatLabNum(info.gradMagnitude, 2) },
              { label: "Steepest θ", value: `${formatLabNum(info.steepestAscentDeg, 0)}°` },
            ]}
          />
        </div>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Surface preset">
            {GRADIENT_SURFACES.map((surf) => (
              <LabPresetButton
                key={surf.id}
                active={params.surface === surf.id}
                onClick={() => setParams((prev) => ({ ...prev, surface: surf.id }))}
              >
                {surf.label}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id="lab-grad-x"
            label="Probe x"
            valueText={formatLabNum(params.x)}
            min={-3}
            max={3}
            step={0.5}
            value={params.x}
            onChange={(x) => setParams((prev) => ({ ...prev, x }))}
          />
          <LabSlider
            id="lab-grad-y"
            label="Probe y"
            valueText={formatLabNum(params.y)}
            min={-3}
            max={3}
            step={0.5}
            value={params.y}
            onChange={(y) => setParams((prev) => ({ ...prev, y }))}
          />
          <LabSlider
            id="lab-grad-angle"
            label="Direction angle (θ)"
            valueText={`${params.angleDeg}°`}
            min={0}
            max={360}
            step={15}
            value={params.angleDeg}
            onChange={(angleDeg) => setParams((prev) => ({ ...prev, angleDeg: Math.round(angleDeg) }))}
          />
        </>
      }
    />
  );
}

export function Wave5ConceptLabGroup({
  kind,
  nodeId,
}: {
  kind: ConceptLabKind;
  nodeId: string;
}) {
  switch (kind) {
    case "exponent-power":
      return <ExponentPowerLab nodeId={nodeId} />;
    case "area-tile-factor":
      return <AreaTileFactorLab nodeId={nodeId} />;
    case "probability-tree":
      return <ProbabilityTreeLab nodeId={nodeId} />;
    case "conics":
      return <ConicsLab nodeId={nodeId} />;
    case "taylor-approx":
      return <TaylorApproxLab nodeId={nodeId} />;
    case "matrix-transform":
      return <MatrixTransformLab nodeId={nodeId} />;
    case "gradient-field":
      return <GradientFieldLab nodeId={nodeId} />;
    default:
      return null;
  }
}
