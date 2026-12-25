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
  analyzeComplexPlane,
  COMPLEX_PLANE_MISSIONS,
  type ComplexPlaneParams,
} from "./wave6Labs/complexPlaneLabMath";
import {
  analyzeParametricPolar,
  PARAMETRIC_POLAR_MISSIONS,
  type ParametricPolarParams,
  type PolarCurveKind,
} from "./wave6Labs/parametricPolarLabMath";
import {
  analyzeObliqueTriangle,
  LAW_SINES_COSINES_MISSIONS,
  type ObliqueTriangleParams,
} from "./wave6Labs/lawSinesCosinesLabMath";
import {
  analyzeBinomialDist,
  BINOMIAL_DIST_MISSIONS,
  type BinomialDistParams,
} from "./wave6Labs/binomialDistLabMath";
import {
  analyzeAreaVolume,
  AREA_VOLUME_MISSIONS,
  type AreaVolumeParams,
  type RegionPresetId,
} from "./wave6Labs/areaVolumeIntegralLabMath";
import {
  analyzeOdeSlopeField,
  ODE_SLOPE_FIELD_MISSIONS,
  type OdePresetId,
  type OdeSlopeFieldParams,
} from "./wave6Labs/odeSlopeFieldLabMath";
import {
  analyzeInfiniteSeries,
  INFINITE_SERIES_MISSIONS,
  type InfiniteSeriesParams,
  type SeriesKind,
} from "./wave6Labs/infiniteSeriesLabMath";
import {
  analyzeOrthogonalProjection,
  ORTHOGONALITY_PROJ_MISSIONS,
  type OrthogonalityProjParams,
} from "./wave6Labs/orthogonalityProjLabMath";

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
// 1. COMPLEX PLANE & POLAR MULTIPLICATION LAB (Tier 7)
// ============================================================================

const COMPLEX_DEFAULT: ComplexPlaneParams = { a: 2, b: 2, c: 1, d: 1 };

export function ComplexPlaneLab({ nodeId }: { nodeId?: string }) {
  const clipId = `cplane-${useId().replace(/:/g, "")}`;
  const [params, setParams] = useState<ComplexPlaneParams>(COMPLEX_DEFAULT);
  const info = useMemo(() => analyzeComplexPlane(params), [params]);

  const maxAbs = Math.max(
    6,
    Math.abs(info.z1.re),
    Math.abs(info.z1.im),
    Math.abs(info.z2.re),
    Math.abs(info.z2.im),
    Math.abs(info.sum.re),
    Math.abs(info.sum.im),
    Math.abs(info.product.re),
    Math.abs(info.product.im),
  );
  const bound = Math.min(20, Math.ceil(maxAbs + 1));
  const step = bound > 10 ? 2 : 1;
  const xToSvg = (x: number) => PAD + ((x + bound) / (2 * bound)) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y + bound) / (2 * bound)) * (PLOT_H - 2 * PAD);
  const ox = xToSvg(0);
  const oy = yToSvg(0);

  return (
    <ConceptLabShell
      title="Complex Plane & Polar Multiplication"
      statusText={`|z₁·z₂| = ${formatLabNum(info.product.modulus, 2)} · arg = ${formatLabNum(info.product.argDeg, 1)}°`}
      statusTone="accent"
      onReset={() => setParams(COMPLEX_DEFAULT)}
      missions={COMPLEX_PLANE_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label="Argand complex plane showing z1, z2, sum, conjugate, and product"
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
              xStep={step}
              yStep={step}
              xToSvg={xToSvg}
              yToSvg={yToSvg}
            />
            {/* Conjugate dashed vector */}
            <line
              x1={ox}
              y1={oy}
              x2={xToSvg(info.conjugateZ1.re)}
              y2={yToSvg(info.conjugateZ1.im)}
              stroke="var(--muted)"
              strokeWidth={1.2}
              strokeDasharray="3 3"
            />
            {/* Sum parallelogram helper */}
            <line
              x1={xToSvg(info.z1.re)}
              y1={yToSvg(info.z1.im)}
              x2={xToSvg(info.sum.re)}
              y2={yToSvg(info.sum.im)}
              stroke="var(--hairline)"
              strokeWidth={1}
              strokeDasharray="3 2"
            />
            <line
              x1={ox}
              y1={oy}
              x2={xToSvg(info.sum.re)}
              y2={yToSvg(info.sum.im)}
              stroke="var(--muted)"
              strokeWidth={1.4}
            />
            {/* z1 */}
            <line
              x1={ox}
              y1={oy}
              x2={xToSvg(info.z1.re)}
              y2={yToSvg(info.z1.im)}
              stroke="var(--accent)"
              strokeWidth={2.2}
            />
            <circle cx={xToSvg(info.z1.re)} cy={yToSvg(info.z1.im)} r={4} fill="var(--accent)" />
            {/* z2 */}
            <line
              x1={ox}
              y1={oy}
              x2={xToSvg(info.z2.re)}
              y2={yToSvg(info.z2.im)}
              stroke="var(--ok)"
              strokeWidth={2}
            />
            <circle cx={xToSvg(info.z2.re)} cy={yToSvg(info.z2.im)} r={3.6} fill="var(--ok)" />
            {/* z1 * z2 */}
            <line
              x1={ox}
              y1={oy}
              x2={xToSvg(info.product.re)}
              y2={yToSvg(info.product.im)}
              stroke="var(--ochre)"
              strokeWidth={2.2}
            />
            <circle
              cx={xToSvg(info.product.re)}
              cy={yToSvg(info.product.im)}
              r={4.2}
              fill="var(--ochre)"
            />
          </g>
          <text x={PLOT_W - PAD - 4} y={oy - 4} textAnchor="end" className="fill-[var(--muted)] font-mono text-[9px]">
            Re
          </text>
          <text x={ox + 5} y={PAD + 10} className="fill-[var(--muted)] font-mono text-[9px]">
            Im
          </text>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$z_1 = ${info.z1.latex}, \\; z_2 = ${info.z2.latex}, \\; z_1 z_2 = ${info.product.latex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: "|z₁|", value: formatLabNum(info.z1.modulus, 2), tone: "accent" },
              { label: "|z₂|", value: formatLabNum(info.z2.modulus, 2), tone: "ok" },
              { label: "|z₁ · z₂|", value: formatLabNum(info.product.modulus, 2), tone: "warn" },
              { label: "z₁ + z₂", value: `(${formatLabNum(info.sum.re)}, ${formatLabNum(info.sum.im)}i)` },
            ]}
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-cplane-a"
            label="Re(z₁) = a"
            valueText={formatLabNum(params.a)}
            min={-5}
            max={5}
            step={0.5}
            value={params.a}
            onChange={(a) => setParams((p) => ({ ...p, a }))}
          />
          <LabSlider
            id="lab-cplane-b"
            label="Im(z₁) = b"
            valueText={formatLabNum(params.b)}
            min={-5}
            max={5}
            step={0.5}
            value={params.b}
            onChange={(b) => setParams((p) => ({ ...p, b }))}
          />
          <LabSlider
            id="lab-cplane-c"
            label="Re(z₂) = c"
            valueText={formatLabNum(params.c)}
            min={-4}
            max={4}
            step={0.5}
            value={params.c}
            onChange={(c) => setParams((p) => ({ ...p, c }))}
          />
          <LabSlider
            id="lab-cplane-d"
            label="Im(z₂) = d"
            valueText={formatLabNum(params.d)}
            min={-4}
            max={4}
            step={0.5}
            value={params.d}
            onChange={(d) => setParams((p) => ({ ...p, d }))}
          />
        </>
      }
    />
  );
}

// ============================================================================
// 2. PARAMETRIC & POLAR CURVE TRACER LAB (Tier 8)
// ============================================================================

const POLAR_DEFAULT: ParametricPolarParams = { kind: "rose", a: 2.5, k: 3, thetaDeg: 30 };
const POLAR_KINDS: readonly { id: PolarCurveKind; label: string }[] = [
  { id: "rose", label: "Rose" },
  { id: "limacon", label: "Limaçon" },
  { id: "circle", label: "Circle" },
];

export function ParametricPolarLab({ nodeId }: { nodeId?: string }) {
  const [params, setParams] = useState<ParametricPolarParams>(POLAR_DEFAULT);
  const info = useMemo(() => analyzeParametricPolar(params), [params]);

  const W = 260;
  const H = 220;
  const cx = 130;
  const cy = 110;
  const maxR = Math.max(
    4,
    ...info.samples.map((s) => Math.hypot(s.x, s.y)),
  );
  const scale = 86 / maxR;
  const xToSvg = (x: number) => cx + x * scale;
  const yToSvg = (y: number) => cy - y * scale;

  const statusText =
    info.kind === "rose"
      ? `${info.petalCount} petals · r(${info.thetaDeg}°) = ${formatLabNum(info.rAtProbe, 2)}`
      : info.kind === "limacon"
        ? `${info.hasInnerLoop ? "Inner loop (b > a)" : "No inner loop"} · r = ${formatLabNum(info.rAtProbe, 2)}`
        : `Diameter ${formatLabNum(2 * info.a)} · r = ${formatLabNum(info.rAtProbe, 2)}`;

  return (
    <ConceptLabShell
      title="Parametric & Polar Curves"
      statusText={statusText}
      statusTone={info.hasInnerLoop ? "warn" : "accent"}
      onReset={() => setParams(POLAR_DEFAULT)}
      missions={PARAMETRIC_POLAR_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Interactive polar curve explorer for ${info.kind}`}
          className="mx-auto block h-auto w-full max-w-[280px]"
          fill="none"
        >
          {[0.33, 0.66, 1].map((frac) => (
            <circle
              key={frac}
              cx={cx}
              cy={cy}
              r={(86 * frac).toFixed(1)}
              stroke="var(--hairline)"
              strokeWidth={0.9}
              strokeDasharray="2 3"
            />
          ))}
          <line x1={22} y1={cy} x2={W - 22} y2={cy} stroke="var(--rule)" strokeWidth={1} />
          <line x1={cx} y1={16} x2={cx} y2={H - 16} stroke="var(--rule)" strokeWidth={1} />
          <path
            d={toSvgPath(info.samples, xToSvg, yToSvg)}
            stroke="var(--accent)"
            strokeWidth={2}
          />
          <line
            x1={cx}
            y1={cy}
            x2={xToSvg(info.xAtProbe)}
            y2={yToSvg(info.yAtProbe)}
            stroke="var(--ok)"
            strokeWidth={1.6}
            strokeDasharray="3 2"
          />
          <circle cx={xToSvg(info.xAtProbe)} cy={yToSvg(info.yAtProbe)} r={4.2} fill="var(--ok)" />
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${info.equationLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: "r(θ)", value: formatLabNum(info.rAtProbe, 2), tone: "accent" },
              {
                label: "(x, y)",
                value: `(${formatLabNum(info.xAtProbe, 2)}, ${formatLabNum(info.yAtProbe, 2)})`,
                tone: "ok",
              },
              {
                label: info.kind === "rose" ? "Petals" : "Shape",
                value:
                  info.kind === "rose"
                    ? String(info.petalCount ?? "—")
                    : info.kind === "limacon"
                      ? info.hasInnerLoop
                        ? "Inner Loop"
                        : "Dimpled/Convex"
                      : "Polar Circle",
              },
            ]}
          />
        </div>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Polar curve family">
            {POLAR_KINDS.map((item) => (
              <LabPresetButton
                key={item.id}
                active={params.kind === item.id}
                onClick={() =>
                  setParams((p) => ({
                    ...p,
                    kind: item.id,
                    k: item.id === "rose" ? Math.max(1, Math.min(5, Math.round(p.k))) : Math.min(4, p.k),
                  }))
                }
              >
                {item.label}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id="lab-polar-a"
            label="Amplitude (a)"
            valueText={formatLabNum(params.a)}
            min={1}
            max={4}
            step={0.5}
            value={params.a}
            onChange={(a) => setParams((p) => ({ ...p, a }))}
          />
          {params.kind !== "circle" ? (
            <LabSlider
              id="lab-polar-k"
              label={params.kind === "rose" ? "Frequency (k)" : "Loop coeff (b)"}
              valueText={formatLabNum(params.k)}
              min={params.kind === "rose" ? 1 : 0}
              max={params.kind === "rose" ? 5 : 4}
              step={params.kind === "rose" ? 1 : 0.5}
              value={params.k}
              onChange={(k) => setParams((p) => ({ ...p, k }))}
            />
          ) : null}
          <LabSlider
            id="lab-polar-theta"
            label="Probe Angle (θ)"
            valueText={`${params.thetaDeg}°`}
            min={0}
            max={360}
            step={5}
            value={params.thetaDeg}
            onChange={(thetaDeg) => setParams((p) => ({ ...p, thetaDeg }))}
          />
        </>
      }
    />
  );
}

// ============================================================================
// 3. OBLIQUE TRIANGLE SOLVER — LAW OF SINES & COSINES LAB (Tier 8)
// ============================================================================

const OBLIQUE_DEFAULT: ObliqueTriangleParams = { a: 5, b: 4, angleCDeg: 60 };

export function LawSinesCosinesLab({ nodeId }: { nodeId?: string }) {
  const [params, setParams] = useState<ObliqueTriangleParams>(OBLIQUE_DEFAULT);
  const info = useMemo(() => analyzeObliqueTriangle(params), [params]);

  const [vC, vB, vA] = info.vertices;
  const xs = [vC.x, vB.x, vA.x];
  const ys = [vC.y, vB.y, vA.y];
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const scale = Math.min((PLOT_W - 76) / spanX, (PLOT_H - 68) / spanY);
  const offX = (PLOT_W - spanX * scale) / 2 - minX * scale;
  const offY = PLOT_H - 34 + minY * scale;
  const sx = (x: number) => offX + x * scale;
  const sy = (y: number) => offY - y * scale;

  const pC = { x: sx(vC.x), y: sy(vC.y) };
  const pB = { x: sx(vB.x), y: sy(vB.y) };
  const pA = { x: sx(vA.x), y: sy(vA.y) };

  return (
    <ConceptLabShell
      title="Law of Sines & Cosines"
      statusText={`${info.triangleKind[0]!.toUpperCase() + info.triangleKind.slice(1)} triangle · c = ${formatLabNum(info.c, 2)}`}
      statusTone={info.triangleKind === "right" ? "ok" : info.triangleKind === "obtuse" ? "warn" : "accent"}
      onReset={() => setParams(OBLIQUE_DEFAULT)}
      missions={LAW_SINES_COSINES_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Oblique triangle with sides a=${info.a}, b=${info.b}, angle C=${info.angleCDeg} degrees`}
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <polygon
            points={`${pC.x.toFixed(1)},${pC.y.toFixed(1)} ${pB.x.toFixed(1)},${pB.y.toFixed(1)} ${pA.x.toFixed(1)},${pA.y.toFixed(1)}`}
            fill="var(--accent)"
            fillOpacity={0.1}
            stroke="var(--ink)"
            strokeWidth={1.6}
          />
          <line
            x1={pA.x}
            y1={pA.y}
            x2={pB.x}
            y2={pB.y}
            stroke="var(--accent)"
            strokeWidth={2.4}
          />
          {[
            { pt: pC, label: `C (${formatLabNum(info.angleCDeg, 0)}°)`, dy: 14 },
            { pt: pB, label: `B (${formatLabNum(info.angleBDeg, 1)}°)`, dy: 14 },
            { pt: pA, label: `A (${formatLabNum(info.angleADeg, 1)}°)`, dy: -10 },
          ].map((item) => (
            <g key={item.label}>
              <circle cx={item.pt.x} cy={item.pt.y} r={3.5} fill="var(--accent)" />
              <text
                x={item.pt.x}
                y={item.pt.y + item.dy}
                textAnchor="middle"
                className="fill-[var(--ink)] font-mono text-[9.5px]"
              >
                {item.label}
              </text>
            </g>
          ))}
          <text
            x={(pA.x + pB.x) / 2 + 8}
            y={(pA.y + pB.y) / 2 - 4}
            className="fill-[var(--accent)] font-mono text-[10px] font-semibold"
          >
            c = {formatLabNum(info.c, 2)}
          </text>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${info.lawOfCosinesLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: "Opposite c", value: formatLabNum(info.c, 2), tone: "accent" },
              { label: "Area", value: formatLabNum(info.area, 2), tone: "ok" },
              { label: "Circumradius R", value: formatLabNum(info.circumradius, 2) },
              { label: "Angle Sum", value: `${formatLabNum(info.angleADeg + info.angleBDeg + info.angleCDeg, 0)}°` },
            ]}
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-loc-a"
            label="Side a"
            valueText={formatLabNum(params.a)}
            min={2}
            max={10}
            step={0.5}
            value={params.a}
            onChange={(a) => setParams((p) => ({ ...p, a }))}
          />
          <LabSlider
            id="lab-loc-b"
            label="Side b"
            valueText={formatLabNum(params.b)}
            min={2}
            max={10}
            step={0.5}
            value={params.b}
            onChange={(b) => setParams((p) => ({ ...p, b }))}
          />
          <LabSlider
            id="lab-loc-c"
            label="Included Angle C"
            valueText={`${params.angleCDeg}°`}
            min={20}
            max={150}
            step={5}
            value={params.angleCDeg}
            onChange={(angleCDeg) => setParams((p) => ({ ...p, angleCDeg }))}
          />
        </>
      }
    />
  );
}

// ============================================================================
// 4. BINOMIAL DISTRIBUTION & EXPECTED VALUE LAB (Tier 7–8)
// ============================================================================

const BINOM_DEFAULT: BinomialDistParams = { n: 8, p: 0.5, k: 4 };

export function BinomialDistLab({ nodeId }: { nodeId?: string }) {
  const [params, setParams] = useState<BinomialDistParams>(BINOM_DEFAULT);
  const info = useMemo(() => analyzeBinomialDist(params), [params]);

  const maxProb = Math.max(0.05, ...info.bars.map((b) => b.prob));
  const chartLeft = 28;
  const chartRight = PLOT_W - 18;
  const chartBottom = PLOT_H - 28;
  const chartTop = 22;
  const chartW = chartRight - chartLeft;
  const chartH = chartBottom - chartTop;
  const slotW = chartW / info.bars.length;
  const barW = Math.max(8, Math.min(24, slotW - 4));
  const meanX = chartLeft + ((info.mean + 0.5) / info.bars.length) * chartW;

  return (
    <ConceptLabShell
      title="Binomial Distribution & Expected Value"
      statusText={`μ = ${formatLabNum(info.mean, 2)} · σ = ${formatLabNum(info.stdDev, 2)} · mode k = ${info.mode}`}
      statusTone="accent"
      onReset={() => setParams(BINOM_DEFAULT)}
      missions={BINOMIAL_DIST_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Binomial probability distribution for n=${info.n}, p=${info.p}`}
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <line x1={chartLeft} y1={chartBottom} x2={chartRight} y2={chartBottom} stroke="var(--rule)" strokeWidth={1.2} />
          <line x1={meanX} y1={chartTop} x2={meanX} y2={chartBottom} stroke="var(--ok)" strokeWidth={1.4} strokeDasharray="3 3" />
          {info.bars.map((bar, idx) => {
            const h = (bar.prob / maxProb) * chartH;
            const x = chartLeft + idx * slotW + (slotW - barW) / 2;
            const y = chartBottom - h;
            const active = bar.k === info.k;
            return (
              <g key={bar.k}>
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={Math.max(1, h)}
                  rx={2}
                  fill={active ? "var(--accent)" : "var(--accent)"}
                  fillOpacity={active ? 0.85 : 0.25}
                  stroke={active ? "var(--accent)" : "var(--hairline)"}
                  strokeWidth={active ? 1.4 : 0.8}
                />
                <text
                  x={x + barW / 2}
                  y={chartBottom + 13}
                  textAnchor="middle"
                  className={active ? "fill-[var(--accent)] font-mono text-[9.5px] font-semibold" : "fill-[var(--muted)] font-mono text-[9px]"}
                >
                  {bar.k}
                </text>
              </g>
            );
          })}
          <text x={meanX} y={chartTop - 6} textAnchor="middle" className="fill-[var(--ok)] font-mono text-[9px]">
            μ = {formatLabNum(info.mean, 2)}
          </text>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${info.formulaLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: `P(X = ${info.k})`, value: `${formatLabNum(info.exactProb * 100, 1)}%`, tone: "accent" },
              { label: `P(X ≤ ${info.k})`, value: `${formatLabNum(info.cumulativeAtMost * 100, 1)}%`, tone: "ok" },
              { label: "Variance σ²", value: formatLabNum(info.variance, 2) },
              { label: "Mode", value: `k = ${info.mode}` },
            ]}
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-binom-n"
            label="Trials (n)"
            valueText={String(params.n)}
            min={1}
            max={12}
            step={1}
            value={params.n}
            onChange={(n) => setParams((prev) => ({ ...prev, n, k: Math.min(prev.k, n) }))}
          />
          <LabSlider
            id="lab-binom-p"
            label="Success prob (p)"
            valueText={formatLabNum(params.p, 2)}
            min={0.1}
            max={0.9}
            step={0.05}
            value={params.p}
            onChange={(p) => setParams((prev) => ({ ...prev, p }))}
          />
          <LabSlider
            id="lab-binom-k"
            label="Target count (k)"
            valueText={String(Math.min(params.k, params.n))}
            min={0}
            max={params.n}
            step={1}
            value={Math.min(params.k, params.n)}
            onChange={(k) => setParams((prev) => ({ ...prev, k }))}
          />
        </>
      }
    />
  );
}

// ============================================================================
// 5. AREA BETWEEN CURVES & SOLIDS OF REVOLUTION LAB (Tier 9)
// ============================================================================

const AREA_VOL_DEFAULT: AreaVolumeParams = { preset: "parabola-line", upperBound: 2, axisShift: 0 };
const AREA_VOL_PRESETS: readonly { id: RegionPresetId; label: string }[] = [
  { id: "parabola-line", label: "x & ¼x²" },
  { id: "sqrt-line", label: "√x & ½x" },
  { id: "sine-flat", label: "sin x + ½" },
];

export function AreaVolumeIntegralLab({ nodeId }: { nodeId?: string }) {
  const clipId = `areavol-${useId().replace(/:/g, "")}`;
  const [params, setParams] = useState<AreaVolumeParams>(AREA_VOL_DEFAULT);
  const info = useMemo(() => analyzeAreaVolume(params), [params]);

  const xMin = -0.3;
  const xMax = 3.3;
  const yMin = -2.4;
  const yMax = 3.4;
  const xToSvg = (x: number) => PAD + ((x - xMin) / (xMax - xMin)) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y - yMin) / (yMax - yMin)) * (PLOT_H - 2 * PAD);

  const topPts = info.samples.map((s) => ({ x: s.x, y: s.topY }));
  const botPts = info.samples.map((s) => ({ x: s.x, y: s.bottomY }));
  const ribbonPoints = [...topPts, ...[...botPts].reverse()]
    .map((pt) => `${xToSvg(pt.x).toFixed(1)},${yToSvg(pt.y).toFixed(1)}`)
    .join(" ");

  return (
    <ConceptLabShell
      title="Area Between Curves & Revolution"
      statusText={`Area = ${formatLabNum(info.area, 3)} · Washer Vol = ${formatLabNum(info.diskVolume, 2)}`}
      statusTone="accent"
      onReset={() => setParams(AREA_VOL_DEFAULT)}
      missions={AREA_VOLUME_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Enclosed region and revolution axis y=${info.axisShift}`}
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
              xStep={1}
              yStep={1}
              xToSvg={xToSvg}
              yToSvg={yToSvg}
            />
            <polygon points={ribbonPoints} fill="var(--accent)" fillOpacity={0.22} />
            <path d={toSvgPath(topPts, xToSvg, yToSvg)} stroke="var(--accent)" strokeWidth={2} />
            <path d={toSvgPath(botPts, xToSvg, yToSvg)} stroke="var(--ok)" strokeWidth={1.8} />
            <line
              x1={PAD}
              y1={yToSvg(info.axisShift)}
              x2={PLOT_W - PAD}
              y2={yToSvg(info.axisShift)}
              stroke="var(--ochre)"
              strokeWidth={1.6}
              strokeDasharray="4 3"
            />
          </g>
          <text
            x={PLOT_W - PAD - 4}
            y={yToSvg(info.axisShift) - 4}
            textAnchor="end"
            className="fill-[var(--ochre)] font-mono text-[9.5px]"
          >
            axis y = {formatLabNum(info.axisShift)}
          </text>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${info.integralLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: "Enclosed Area", value: formatLabNum(info.area, 3), tone: "accent" },
              { label: "Washer Volume", value: formatLabNum(info.diskVolume, 2), tone: "warn" },
              { label: "Bounds", value: `[0, ${formatLabNum(info.upperBound)}]` },
              { label: "Axis", value: `y = ${formatLabNum(info.axisShift)}` },
            ]}
          />
        </div>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Region preset">
            {AREA_VOL_PRESETS.map((item) => (
              <LabPresetButton
                key={item.id}
                active={params.preset === item.id}
                onClick={() => setParams((p) => ({ ...p, preset: item.id }))}
              >
                {item.label}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id="lab-av-b"
            label="Upper bound (b)"
            valueText={formatLabNum(params.upperBound, 2)}
            min={0.5}
            max={3}
            step={0.25}
            value={params.upperBound}
            onChange={(upperBound) => setParams((p) => ({ ...p, upperBound }))}
          />
          <LabSlider
            id="lab-av-axis"
            label="Revolution axis (y)"
            valueText={formatLabNum(params.axisShift)}
            min={-2}
            max={0}
            step={0.5}
            value={params.axisShift}
            onChange={(axisShift) => setParams((p) => ({ ...p, axisShift }))}
          />
        </>
      }
    />
  );
}

// ============================================================================
// 6. SEPARABLE ODE SLOPE FIELD & SOLUTION CURVE LAB (Tier 9)
// ============================================================================

const ODE_DEFAULT: OdeSlopeFieldParams = { preset: "exponential", k: 0.5, y0: 1 };
const ODE_PRESETS: readonly { id: OdePresetId; label: string }[] = [
  { id: "exponential", label: "dy/dx = ky" },
  { id: "logistic", label: "Logistic" },
  { id: "linear-x", label: "dy/dx = kx" },
];

export function OdeSlopeFieldLab({ nodeId }: { nodeId?: string }) {
  const clipId = `ode-${useId().replace(/:/g, "")}`;
  const [params, setParams] = useState<OdeSlopeFieldParams>(ODE_DEFAULT);
  const info = useMemo(() => analyzeOdeSlopeField(params), [params]);

  const xMin = -3.5;
  const xMax = 3.5;
  const yMin = -3.5;
  const yMax = 4.5;
  const xToSvg = (x: number) => PAD + ((x - xMin) / (xMax - xMin)) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y - yMin) / (yMax - yMin)) * (PLOT_H - 2 * PAD);

  return (
    <ConceptLabShell
      title="ODE Slope Field & Trajectories"
      statusText={
        info.isEquilibrium
          ? `Equilibrium solution · y(x) = ${formatLabNum(info.y0)}`
          : `y'(0) = ${formatLabNum(info.slopeAtOrigin, 2)} · y(1) = ${formatLabNum(info.yAtOne, 2)}`
      }
      statusTone={info.isEquilibrium ? "ok" : "accent"}
      onReset={() => setParams(ODE_DEFAULT)}
      missions={ODE_SLOPE_FIELD_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Slope field and solution curve for ${info.preset} ODE`}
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
              xStep={1}
              yStep={1}
              xToSvg={xToSvg}
              yToSvg={yToSvg}
            />
            {info.field.map((seg, idx) => {
              const len = 0.28;
              const angle = Math.atan(seg.slope);
              const dx = Math.cos(angle) * len;
              const dy = Math.sin(angle) * len;
              return (
                <line
                  key={idx}
                  x1={xToSvg(seg.x - dx)}
                  y1={yToSvg(seg.y - dy)}
                  x2={xToSvg(seg.x + dx)}
                  y2={yToSvg(seg.y + dy)}
                  stroke="var(--muted)"
                  strokeWidth={1.15}
                  strokeOpacity={0.75}
                />
              );
            })}
            <path
              d={toSvgPath(info.curve, xToSvg, yToSvg)}
              stroke="var(--accent)"
              strokeWidth={2.3}
            />
            <circle cx={xToSvg(0)} cy={yToSvg(info.y0)} r={4.2} fill="var(--ok)" />
          </g>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${info.odeLatex}, \\quad ${info.solutionLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: "Initial y(0)", value: formatLabNum(info.y0), tone: "ok" },
              { label: "Slope y'(0)", value: formatLabNum(info.slopeAtOrigin, 2), tone: "accent" },
              { label: "y(1)", value: formatLabNum(info.yAtOne, 2) },
              { label: "State", value: info.isEquilibrium ? "Equilibrium" : "Evolving", tone: info.isEquilibrium ? "ok" : "ink" },
            ]}
          />
        </div>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="ODE model">
            {ODE_PRESETS.map((item) => (
              <LabPresetButton
                key={item.id}
                active={params.preset === item.id}
                onClick={() => setParams((p) => ({ ...p, preset: item.id }))}
              >
                {item.label}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id="lab-ode-k"
            label="Rate parameter (k)"
            valueText={formatLabNum(params.k, 2)}
            min={-2}
            max={2}
            step={0.25}
            value={params.k}
            onChange={(k) => setParams((p) => ({ ...p, k }))}
          />
          <LabSlider
            id="lab-ode-y0"
            label="Initial value y(0)"
            valueText={formatLabNum(params.y0)}
            min={-2}
            max={4}
            step={0.5}
            value={params.y0}
            onChange={(y0) => setParams((p) => ({ ...p, y0 }))}
          />
        </>
      }
    />
  );
}

// ============================================================================
// 7. INFINITE SERIES PARTIAL SUMS & CONVERGENCE LAB (Tier 9)
// ============================================================================

const SERIES_DEFAULT: InfiniteSeriesParams = { kind: "geometric", param: 0.5, terms: 8 };
const SERIES_KINDS: readonly { id: SeriesKind; label: string }[] = [
  { id: "geometric", label: "Geometric" },
  { id: "p-series", label: "p-Series" },
  { id: "alternating-p", label: "Alternating p" },
];

export function InfiniteSeriesLab({ nodeId }: { nodeId?: string }) {
  const [params, setParams] = useState<InfiniteSeriesParams>(SERIES_DEFAULT);
  const info = useMemo(() => analyzeInfiniteSeries(params), [params]);

  const vals = [
    0,
    ...info.steps.map((s) => s.partialSum),
    ...(info.exactLimit !== null ? [info.exactLimit] : []),
  ];
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals, minVal + 1);
  const padVal = (maxVal - minVal) * 0.14;
  const yMin = minVal - padVal;
  const yMax = maxVal + padVal;
  const left = 30;
  const right = PLOT_W - 18;
  const top = 20;
  const bottom = PLOT_H - 26;
  const xAt = (idx: number) =>
    info.steps.length <= 1 ? (left + right) / 2 : left + (idx / (info.steps.length - 1)) * (right - left);
  const yAt = (v: number) => bottom - ((v - yMin) / Math.max(1e-6, yMax - yMin)) * (bottom - top);
  const polyline = info.steps
    .map((s, idx) => `${idx === 0 ? "M" : "L"} ${xAt(idx).toFixed(1)} ${yAt(s.partialSum).toFixed(1)}`)
    .join(" ");

  return (
    <ConceptLabShell
      title="Infinite Series & Convergence"
      statusText={
        info.converges
          ? `Converges · S_${info.terms} = ${formatLabNum(info.partialSum, 3)}`
          : `Diverges · S_${info.terms} = ${formatLabNum(info.partialSum, 2)}`
      }
      statusTone={info.converges ? "ok" : "warn"}
      onReset={() => setParams(SERIES_DEFAULT)}
      missions={INFINITE_SERIES_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Partial sum sequence for ${info.kind} series`}
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <line x1={left} y1={yAt(0)} x2={right} y2={yAt(0)} stroke="var(--hairline)" strokeWidth={1} />
          <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--rule)" strokeWidth={1.1} />
          <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--rule)" strokeWidth={1.1} />
          {info.exactLimit !== null ? (
            <>
              <line
                x1={left}
                y1={yAt(info.exactLimit)}
                x2={right}
                y2={yAt(info.exactLimit)}
                stroke="var(--ok)"
                strokeWidth={1.4}
                strokeDasharray="4 3"
              />
              <text
                x={right}
                y={Math.max(top + 10, yAt(info.exactLimit) - 4)}
                textAnchor="end"
                className="fill-[var(--ok)] font-mono text-[9.5px]"
              >
                L = {formatLabNum(info.exactLimit, 3)}
              </text>
            </>
          ) : null}
          <path d={polyline} stroke="var(--accent)" strokeWidth={1.8} />
          {info.steps.map((s, idx) => (
            <circle
              key={s.n}
              cx={xAt(idx)}
              cy={yAt(s.partialSum)}
              r={idx === info.steps.length - 1 ? 4 : 2.6}
              fill={info.converges ? "var(--accent)" : "var(--warn)"}
            />
          ))}
          <text x={right} y={PLOT_H - 8} textAnchor="end" className="fill-[var(--muted)] font-mono text-[9px]">
            N = {info.terms}
          </text>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${info.seriesLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: `Partial Sum S_${info.terms}`, value: formatLabNum(info.partialSum, 3), tone: "accent" },
              {
                label: "Exact Limit",
                value: info.exactLimit === null ? (info.converges ? "Finite" : "Diverges") : formatLabNum(info.exactLimit, 3),
                tone: info.converges ? "ok" : "warn",
              },
              { label: "Last Term", value: formatLabNum(info.nthTerm, 3) },
            ]}
          />
        </div>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Series family">
            {SERIES_KINDS.map((item) => (
              <LabPresetButton
                key={item.id}
                active={params.kind === item.id}
                onClick={() =>
                  setParams((p) => ({
                    ...p,
                    kind: item.id,
                    param: item.id === "geometric" ? 0.5 : 1,
                  }))
                }
              >
                {item.label}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id="lab-series-param"
            label={params.kind === "geometric" ? "Ratio (r)" : "Exponent (p)"}
            valueText={formatLabNum(params.param, 2)}
            min={params.kind === "geometric" ? -0.9 : 0.5}
            max={params.kind === "geometric" ? 1.2 : 3}
            step={params.kind === "geometric" ? 0.1 : 0.25}
            value={params.param}
            onChange={(param) => setParams((p) => ({ ...p, param }))}
          />
          <LabSlider
            id="lab-series-n"
            label="Terms (N)"
            valueText={String(params.terms)}
            min={1}
            max={20}
            step={1}
            value={params.terms}
            onChange={(terms) => setParams((p) => ({ ...p, terms }))}
          />
        </>
      }
    />
  );
}

// ============================================================================
// 8. VECTOR PROJECTION & ORTHOGONAL DECOMPOSITION LAB (Tier 10)
// ============================================================================

const ORTHO_DEFAULT: OrthogonalityProjParams = { ux: 3, uy: 4, vx: 3, vy: 1 };

export function OrthogonalityProjLab({ nodeId }: { nodeId?: string }) {
  const clipId = `ortho-${useId().replace(/:/g, "")}`;
  const [params, setParams] = useState<OrthogonalityProjParams>(ORTHO_DEFAULT);
  const info = useMemo(() => analyzeOrthogonalProjection(params), [params]);

  const bound = 6;
  const xToSvg = (x: number) => PAD + ((x + bound) / (2 * bound)) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y + bound) / (2 * bound)) * (PLOT_H - 2 * PAD);
  const ox = xToSvg(0);
  const oy = yToSvg(0);

  return (
    <ConceptLabShell
      title="Orthogonal Projection & Decomposition"
      statusText={
        info.isOrthogonal
          ? "Orthogonal (u · v = 0)"
          : info.isParallel
            ? "Parallel (u⊥ = 0)"
            : `λ = ${formatLabNum(info.scalarProj, 2)} · θ = ${formatLabNum(info.angleDeg, 1)}°`
      }
      statusTone={info.isOrthogonal ? "ok" : info.isParallel ? "warn" : "accent"}
      onReset={() => setParams(ORTHO_DEFAULT)}
      missions={ORTHOGONALITY_PROJ_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label="2D vector projection and orthogonal decomposition"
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
            {/* Vector v */}
            <line
              x1={ox}
              y1={oy}
              x2={xToSvg(info.v.x)}
              y2={yToSvg(info.v.y)}
              stroke="var(--muted)"
              strokeWidth={2}
            />
            <circle cx={xToSvg(info.v.x)} cy={yToSvg(info.v.y)} r={3.5} fill="var(--muted)" />
            {/* Projection vector */}
            <line
              x1={ox}
              y1={oy}
              x2={xToSvg(info.proj.x)}
              y2={yToSvg(info.proj.y)}
              stroke="var(--accent)"
              strokeWidth={2.5}
            />
            <circle cx={xToSvg(info.proj.x)} cy={yToSvg(info.proj.y)} r={3.8} fill="var(--accent)" />
            {/* Orthogonal component u - proj */}
            <line
              x1={xToSvg(info.proj.x)}
              y1={yToSvg(info.proj.y)}
              x2={xToSvg(info.u.x)}
              y2={yToSvg(info.u.y)}
              stroke="var(--ok)"
              strokeWidth={1.8}
              strokeDasharray="4 2"
            />
            {/* Vector u */}
            <line
              x1={ox}
              y1={oy}
              x2={xToSvg(info.u.x)}
              y2={yToSvg(info.u.y)}
              stroke="var(--ink)"
              strokeWidth={2}
            />
            <circle cx={xToSvg(info.u.x)} cy={yToSvg(info.u.y)} r={4} fill="var(--ink)" />
          </g>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${info.formulaLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: "u · v", value: formatLabNum(info.dotUV, 2), tone: info.isOrthogonal ? "ok" : "accent" },
              { label: "Scalar λ", value: formatLabNum(info.scalarProj, 2), tone: "accent" },
              { label: "Angle θ", value: `${formatLabNum(info.angleDeg, 1)}°` },
              { label: "u⊥ · v", value: formatLabNum(info.perpDotV, 2), tone: "ok" },
            ]}
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-ortho-ux"
            label="uₓ"
            valueText={formatLabNum(params.ux)}
            min={-5}
            max={5}
            step={0.5}
            value={params.ux}
            onChange={(ux) => setParams((p) => ({ ...p, ux }))}
          />
          <LabSlider
            id="lab-ortho-uy"
            label="uᵧ"
            valueText={formatLabNum(params.uy)}
            min={-5}
            max={5}
            step={0.5}
            value={params.uy}
            onChange={(uy) => setParams((p) => ({ ...p, uy }))}
          />
          <LabSlider
            id="lab-ortho-vx"
            label="vₓ"
            valueText={formatLabNum(params.vx)}
            min={-5}
            max={5}
            step={0.5}
            value={params.vx}
            onChange={(vx) => setParams((p) => ({ ...p, vx }))}
          />
          <LabSlider
            id="lab-ortho-vy"
            label="vᵧ"
            valueText={formatLabNum(params.vy)}
            min={-5}
            max={5}
            step={0.5}
            value={params.vy}
            onChange={(vy) => setParams((p) => ({ ...p, vy }))}
          />
        </>
      }
    />
  );
}

export function Wave6ConceptLabGroup({
  kind,
  nodeId,
}: {
  kind: ConceptLabKind;
  nodeId: string;
}) {
  switch (kind) {
    case "complex-plane":
      return <ComplexPlaneLab nodeId={nodeId} />;
    case "parametric-polar":
      return <ParametricPolarLab nodeId={nodeId} />;
    case "law-sines-cosines":
      return <LawSinesCosinesLab nodeId={nodeId} />;
    case "binomial-dist":
      return <BinomialDistLab nodeId={nodeId} />;
    case "area-volume-integral":
      return <AreaVolumeIntegralLab nodeId={nodeId} />;
    case "ode-slope-field":
      return <OdeSlopeFieldLab nodeId={nodeId} />;
    case "infinite-series":
      return <InfiniteSeriesLab nodeId={nodeId} />;
    case "orthogonality-proj":
      return <OrthogonalityProjLab nodeId={nodeId} />;
    default:
      return null;
  }
}
