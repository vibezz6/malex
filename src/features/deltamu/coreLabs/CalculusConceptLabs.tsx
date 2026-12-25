"use client";

import type { ConceptLabKind } from "../conceptLabRegistry";
import { useId, useMemo, useState } from "react";
import { MathText } from "@/features/stem/desk/StemMath";
import {
  analyzeExtremaParabola,
  analyzeRemovableLimit,
  analyzeRiemannSum,
  analyzeSecantTangent,
  formatLabNum,
  type RiemannCurveId,
  type RiemannRule,
} from "../conceptLabMath";
import {
  ConceptLabShell,
  LabMetricRow,
  LabPresetButton,
  LabSlider,
  SvgPlotGrid,
} from "../ConceptLabShell";
import { LIMITS_MISSIONS } from "../wave5Labs/limitsMissions";
import { SECANT_TANGENT_MISSIONS } from "../wave5Labs/secantTangentMissions";
import { EXTREMA_MISSIONS } from "../wave5Labs/extremaMissions";
import { RIEMANN_MISSIONS } from "../wave5Labs/riemannMissions";
import { PAD, PLOT_H, PLOT_W, toPath } from "./plotHelpers";

// ============================================================================
// 4. LIMITS & REMOVABLE HOLE LAB
// ============================================================================

export function LimitsLab({ nodeId }: { nodeId?: string }) {
  const clipId = `lim-${useId().replace(/:/g, "")}`;
  const [a, setA] = useState(3);
  const [offset, setOffset] = useState(-0.5);

  const probeX = a + offset;
  const info = useMemo(() => analyzeRemovableLimit(a, probeX), [a, probeX]);

  const xMin = a - 2.2;
  const xMax = a + 2.2;
  const yCenter = 2 * a;
  const yMin = yCenter - 3.2;
  const yMax = yCenter + 3.2;
  const xToSvg = (x: number) => PAD + ((x - xMin) / (xMax - xMin)) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y - yMin) / (yMax - yMin)) * (PLOT_H - 2 * PAD);

  const holeX = xToSvg(info.a);
  const holeY = yToSvg(info.limit);

  return (
    <ConceptLabShell
      title="Limit & Removable Hole"
      statusText={info.sideLabel}
      statusTone={info.isAtHole ? "warn" : info.distance <= 0.1 ? "ok" : "accent"}
      onReset={() => {
        setA(3);
        setOffset(-0.5);
      }}
      missions={LIMITS_MISSIONS}
      params={{ a, x: probeX }}
      onApplyParams={(next) => {
        setA(next.a);
        setOffset(next.x - next.a);
      }}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Interactive limit graph approaching hole at x = ${info.a} with limit ${info.limit}`}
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
            {/* Target limit horizontal guide */}
            <line
              x1={PAD}
              y1={holeY}
              x2={PLOT_W - PAD}
              y2={holeY}
              stroke="var(--ok)"
              strokeWidth={1.1}
              strokeDasharray="4 3"
              strokeOpacity={0.75}
            />
            {/* Line y = x + a */}
            <line
              x1={xToSvg(xMin)}
              y1={yToSvg(xMin + a)}
              x2={xToSvg(xMax)}
              y2={yToSvg(xMax + a)}
              stroke="var(--accent)"
              strokeWidth={2.2}
            />
            {/* Probe crosshairs & dot */}
            {!info.isAtHole && info.fx !== null ? (
              <g>
                <line
                  x1={xToSvg(info.x)}
                  y1={PLOT_H - PAD}
                  x2={xToSvg(info.x)}
                  y2={yToSvg(info.fx)}
                  stroke="var(--muted)"
                  strokeWidth={1}
                  strokeDasharray="3 2"
                />
                <circle
                  cx={xToSvg(info.x)}
                  cy={yToSvg(info.fx)}
                  r={4.2}
                  fill="var(--accent)"
                />
              </g>
            ) : null}
            {/* Open removable hole at (a, 2a) */}
            <circle
              cx={holeX}
              cy={holeY}
              r={5.2}
              fill="var(--surface)"
              stroke="var(--warn)"
              strokeWidth={2.2}
            />
          </g>
          <text x={PAD + 6} y={holeY - 6} className="fill-[var(--ok)] font-mono text-[10px]">
            L = {info.limit}
          </text>
          <text x={holeX + 8} y={holeY + 14} className="fill-[var(--warn)] font-mono text-[10px]">
            hole ({info.a}, {info.limit})
          </text>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm text-[var(--ink)]">
            <MathText text={`$${info.formulaLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: "Probe x", value: formatLabNum(info.x, 3), tone: "accent" },
              {
                label: "f(x)",
                value: info.fx === null ? "0/0 undefined" : formatLabNum(info.fx, 3),
                tone: info.fx === null ? "warn" : "ink",
              },
              { label: "Target limit L", value: String(info.limit), tone: "ok" },
              { label: "Gap |x − a|", value: formatLabNum(info.distance, 3), tone: "ink" },
            ]}
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-limit-x"
            label={`Approach x around a = ${a}`}
            valueText={formatLabNum(info.x, 2)}
            min={-1.5}
            max={1.5}
            step={0.05}
            value={offset}
            onChange={setOffset}
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Approach presets">
            {[
              { label: "a − 0.1", delta: -0.1 },
              { label: "a − 0.01", delta: -0.01 },
              { label: "x = a", delta: 0 },
              { label: "a + 0.01", delta: 0.01 },
              { label: "a + 0.1", delta: 0.1 },
            ].map((item) => (
              <LabPresetButton
                key={item.label}
                active={Math.abs(offset - item.delta) < 1e-4}
                onClick={() => setOffset(item.delta)}
              >
                {item.label}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id="lab-limit-a"
            label="Hole center (a)"
            valueText={String(a)}
            min={-3}
            max={3}
            step={1}
            value={a}
            onChange={setA}
          />
        </>
      }
    />
  );
}

// ============================================================================
// 5A. SECANT → TANGENT DERIVATIVE LAB
// ============================================================================

export function SecantTangentLab({ nodeId }: { nodeId?: string }) {
  const clipId = `sec-${useId().replace(/:/g, "")}`;
  const [x0, setX0] = useState(1);
  const [h, setH] = useState(1.5);

  const info = useMemo(() => analyzeSecantTangent(x0, h), [x0, h]);

  const xMin = -3.5;
  const xMax = 3.5;
  const yMin = -1;
  const yMax = 6;
  const xToSvg = (x: number) => PAD + ((x - xMin) / (xMax - xMin)) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y - yMin) / (yMax - yMin)) * (PLOT_H - 2 * PAD);

  const tanY = (x: number) => info.y0 + info.exactSlope * (x - info.x0);
  const secY = (x: number) => info.y0 + info.secantSlope * (x - info.x0);

  return (
    <ConceptLabShell
      title="Secant → Tangent"
      statusText={info.statusLabel}
      statusTone={info.isTangent ? "ok" : "accent"}
      onReset={() => {
        setX0(1);
        setH(1.5);
      }}
      missions={SECANT_TANGENT_MISSIONS}
      params={{ x0, h }}
      onApplyParams={(next) => {
        setX0(next.x0);
        setH(next.h);
      }}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Interactive derivative graph comparing secant slope ${formatLabNum(info.secantSlope)} to tangent slope ${formatLabNum(info.exactSlope)}`}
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
            <path
              d={toPath(info.points, xToSvg, yToSvg)}
              stroke="var(--ink)"
              strokeWidth={1.85}
            />
            {/* Exact tangent line */}
            <line
              x1={xToSvg(xMin)}
              y1={yToSvg(tanY(xMin))}
              x2={xToSvg(xMax)}
              y2={yToSvg(tanY(xMax))}
              stroke="var(--ok)"
              strokeWidth={info.isTangent ? 2.4 : 1.4}
              strokeDasharray={info.isTangent ? undefined : "5 3"}
            />
            {/* Active secant line + Δx/Δy triangle when h ≠ 0 */}
            {!info.isTangent ? (
              <g>
                <line
                  x1={xToSvg(info.x0)}
                  y1={yToSvg(info.y0)}
                  x2={xToSvg(info.x1)}
                  y2={yToSvg(info.y0)}
                  stroke="var(--muted)"
                  strokeWidth={1.2}
                  strokeDasharray="3 2"
                />
                <line
                  x1={xToSvg(info.x1)}
                  y1={yToSvg(info.y0)}
                  x2={xToSvg(info.x1)}
                  y2={yToSvg(info.y1)}
                  stroke="var(--muted)"
                  strokeWidth={1.2}
                  strokeDasharray="3 2"
                />
                <line
                  x1={xToSvg(xMin)}
                  y1={yToSvg(secY(xMin))}
                  x2={xToSvg(xMax)}
                  y2={yToSvg(secY(xMax))}
                  stroke="var(--accent)"
                  strokeWidth={2}
                />
                <circle
                  cx={xToSvg(info.x1)}
                  cy={yToSvg(info.y1)}
                  r={3.8}
                  fill="var(--accent)"
                />
              </g>
            ) : null}
            <circle cx={xToSvg(info.x0)} cy={yToSvg(info.y0)} r={4.4} fill="var(--ok)" />
          </g>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm text-[var(--ink)]">
            <MathText text={"$f(x) = \\frac{1}{2}x^2,\\quad f'(x) = x$"} />
          </div>
          <LabMetricRow
            items={[
              {
                label: "Secant Δy/Δx",
                value: formatLabNum(info.secantSlope, 3),
                tone: info.isTangent ? "ok" : "accent",
              },
              {
                label: "Exact f'(x₀)",
                value: formatLabNum(info.exactSlope, 3),
                tone: "ok",
              },
              { label: "Step h", value: formatLabNum(info.h, 2) },
              { label: "Slope gap", value: formatLabNum(info.slopeError, 3) },
            ]}
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-secant-h"
            label="Step width (h → 0)"
            valueText={formatLabNum(h, 2)}
            min={-2}
            max={2}
            step={0.05}
            value={h}
            onChange={setH}
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Step presets">
            {[
              { label: "h = 1", value: 1 },
              { label: "h = 0.2", value: 0.2 },
              { label: "h = 0.05", value: 0.05 },
              { label: "Tangent (h = 0)", value: 0 },
            ].map((item) => (
              <LabPresetButton
                key={item.label}
                active={Math.abs(h - item.value) < 1e-4}
                onClick={() => setH(item.value)}
              >
                {item.label}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id="lab-secant-x0"
            label="Anchor point (x₀)"
            valueText={formatLabNum(x0, 1)}
            min={-2}
            max={2}
            step={0.5}
            value={x0}
            onChange={setX0}
          />
        </>
      }
    />
  );
}

// ============================================================================
// 5B. GLIDING TANGENT & EXTREMA LAB (derivative-applications)
// ============================================================================

export function ExtremaLab({ nodeId }: { nodeId?: string }) {
  const clipId = `ext-${useId().replace(/:/g, "")}`;
  const [x, setX] = useState(1.5);
  const info = useMemo(() => analyzeExtremaParabola(x), [x]);

  const xMin = -0.5;
  const xMax = 6.5;
  const yMin = -6;
  const yMax = 7;
  const xToSvg = (v: number) => PAD + ((v - xMin) / (xMax - xMin)) * (PLOT_W - 2 * PAD);
  const yToSvg = (v: number) => PLOT_H - PAD - ((v - yMin) / (yMax - yMin)) * (PLOT_H - 2 * PAD);

  const tanY = (v: number) => info.y + info.slope * (v - info.x);
  const segHalf = 1.6;

  return (
    <ConceptLabShell
      title="Tangent & Critical Point"
      statusText={info.statusLabel}
      statusTone={info.state === "minimum" ? "ok" : "accent"}
      onReset={() => setX(1.5)}
      missions={EXTREMA_MISSIONS}
      params={{ x }}
      onApplyParams={(next) => setX(next.x)}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Parabola tangent and minimum explorer at x = ${formatLabNum(info.x)}, slope = ${formatLabNum(info.slope)}`}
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
              yStep={2}
              xToSvg={xToSvg}
              yToSvg={yToSvg}
            />
            <path
              d={toPath(info.points, xToSvg, yToSvg)}
              stroke="var(--ink)"
              strokeWidth={1.85}
            />
            {info.roots.map((root) => (
              <circle key={root} cx={xToSvg(root)} cy={yToSvg(0)} r={3} fill="var(--muted)" />
            ))}
            {/* Vertex reference */}
            <circle
              cx={xToSvg(info.vertex.x)}
              cy={yToSvg(info.vertex.y)}
              r={3.5}
              fill="var(--ok)"
              fillOpacity={0.5}
            />
            {/* Gliding tangent segment */}
            <line
              x1={xToSvg(info.x - segHalf)}
              y1={yToSvg(tanY(info.x - segHalf))}
              x2={xToSvg(info.x + segHalf)}
              y2={yToSvg(tanY(info.x + segHalf))}
              stroke={info.state === "minimum" ? "var(--ok)" : "var(--accent)"}
              strokeWidth={2.4}
            />
            <circle
              cx={xToSvg(info.x)}
              cy={yToSvg(info.y)}
              r={4.4}
              fill={info.state === "minimum" ? "var(--ok)" : "var(--accent)"}
            />
          </g>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm text-[var(--ink)]">
            <MathText text={"$f(x) = x^2 - 6x + 5,\\quad f'(x) = 2x - 6$"} />
          </div>
          <LabMetricRow
            items={[
              { label: "Position x", value: formatLabNum(info.x, 2) },
              { label: "Height f(x)", value: formatLabNum(info.y, 2) },
              {
                label: "Slope f'(x)",
                value: formatLabNum(info.slope, 2),
                tone: info.state === "minimum" ? "ok" : "accent",
              },
              { label: "Minimum", value: "(3, -4)", tone: "ok" },
            ]}
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-extrema-x"
            label="Slide tangent along x"
            valueText={formatLabNum(x, 2)}
            min={0.5}
            max={5.5}
            step={0.25}
            value={x}
            onChange={setX}
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Critical point presets">
            {[
              { label: "Falling (x = 1)", value: 1 },
              { label: "Minimum (x = 3)", value: 3 },
              { label: "Rising (x = 5)", value: 5 },
            ].map((item) => (
              <LabPresetButton
                key={item.label}
                active={Math.abs(x - item.value) < 1e-4}
                onClick={() => setX(item.value)}
              >
                {item.label}
              </LabPresetButton>
            ))}
          </div>
        </>
      }
    />
  );
}

// ============================================================================
// 6. RIEMANN SUMS → DEFINITE INTEGRAL LAB
// ============================================================================

export function RiemannLab({ nodeId }: { nodeId?: string }) {
  const clipId = `rie-${useId().replace(/:/g, "")}`;
  const [curveId, setCurveId] = useState<RiemannCurveId>("x2");
  const [rule, setRule] = useState<RiemannRule>("midpoint");
  const [a, setA] = useState(0);
  const [b, setB] = useState(3);
  const [n, setN] = useState(6);

  const info = useMemo(() => analyzeRiemannSum(curveId, a, b, n, rule), [curveId, a, b, n, rule]);

  const xMin = -0.3;
  const xMax = 4.3;
  const yMin = -0.5;
  const yMax = curveId === "x2" ? 17 : 9;
  const xToSvg = (x: number) => PAD + ((x - xMin) / (xMax - xMin)) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y - yMin) / (yMax - yMin)) * (PLOT_H - 2 * PAD);

  const exactPolygon = (() => {
    const samples = 40;
    const pts = Array.from({ length: samples + 1 }, (_, i) => {
      const px = info.a + ((info.b - info.a) * i) / samples;
      const py = curveId === "2x" ? 2 * px : px * px;
      return `${xToSvg(px).toFixed(1)},${yToSvg(py).toFixed(1)}`;
    });
    return `${xToSvg(info.a).toFixed(1)},${yToSvg(0).toFixed(1)} ${pts.join(" ")} ${xToSvg(info.b).toFixed(1)},${yToSvg(0).toFixed(1)}`;
  })();

  return (
    <ConceptLabShell
      title="Riemann Sums → Integral"
      statusText={`${info.n} rectangles · ${rule} rule`}
      statusTone={info.absError < 0.05 ? "ok" : "accent"}
      onReset={() => {
        setCurveId("x2");
        setRule("midpoint");
        setA(0);
        setB(3);
        setN(6);
      }}
      missions={RIEMANN_MISSIONS}
      params={{ curveId, a, b, n, rule }}
      onApplyParams={(next) => {
        setCurveId(next.curveId);
        setA(next.a);
        setB(next.b);
        setN(next.n);
        setRule(next.rule);
      }}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Interactive Riemann sum with ${info.n} ${rule} rectangles under ${curveId === "x2" ? "x squared" : "2x"} from 0 to ${formatLabNum(info.b)}`}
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
              xMin={0}
              xMax={4}
              yMin={0}
              yMax={yMax}
              xStep={1}
              yStep={curveId === "x2" ? 4 : 2}
              xToSvg={xToSvg}
              yToSvg={yToSvg}
            />
            {/* Exact shaded area */}
            <polygon points={exactPolygon} fill="var(--ok)" fillOpacity={0.14} />
            {/* Riemann rectangles */}
            {info.rects.map((rect, idx) => {
              const rx = xToSvg(rect.x);
              const rw = Math.max(0.5, xToSvg(rect.x + rect.width) - rx);
              const ry = yToSvg(rect.height);
              const rh = Math.max(0, yToSvg(0) - ry);
              return (
                <rect
                  key={idx}
                  x={rx.toFixed(1)}
                  y={ry.toFixed(1)}
                  width={rw.toFixed(1)}
                  height={rh.toFixed(1)}
                  fill="var(--accent)"
                  fillOpacity={0.18}
                  stroke="var(--accent)"
                  strokeWidth={1}
                />
              );
            })}
            {/* Curve */}
            <path
              d={toPath(info.curvePoints, xToSvg, yToSvg)}
              stroke="var(--ink)"
              strokeWidth={2}
            />
          </g>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm text-[var(--ink)]">
            <MathText text={`$${info.integralLatex} = ${formatLabNum(info.exactIntegral, 2)}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: `Riemann (n=${info.n})`, value: formatLabNum(info.riemannSum, 3), tone: "accent" },
              { label: "Exact area", value: formatLabNum(info.exactIntegral, 3), tone: "ok" },
              {
                label: "|Sₙ − Exact|",
                value: formatLabNum(info.absError, 3),
                tone: info.absError < 0.05 ? "ok" : "ink",
              },
              { label: "Width Δx", value: formatLabNum((info.b - info.a) / info.n, 3) },
            ]}
          />
        </div>
      }
      controls={
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Riemann rule">
              {(["left", "midpoint", "right"] as const).map((r) => (
                <LabPresetButton key={r} active={rule === r} onClick={() => setRule(r)}>
                  {r[0]!.toUpperCase() + r.slice(1)}
                </LabPresetButton>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Integrand curve">
              <LabPresetButton active={curveId === "2x"} onClick={() => setCurveId("2x")}>
                2x
              </LabPresetButton>
              <LabPresetButton active={curveId === "x2"} onClick={() => setCurveId("x2")}>
                x²
              </LabPresetButton>
            </div>
          </div>
          <LabSlider
            id="lab-riemann-n"
            label="Rectangles (n)"
            valueText={String(n)}
            min={2}
            max={32}
            step={2}
            value={n}
            onChange={setN}
          />
          <LabSlider
            id="lab-riemann-a"
            label="Lower limit (a)"
            valueText={formatLabNum(a, 1)}
            min={0}
            max={Math.max(0, b - 0.5)}
            step={0.5}
            value={Math.min(a, Math.max(0, b - 0.5))}
            onChange={setA}
          />
          <LabSlider
            id="lab-riemann-b"
            label="Upper limit (b)"
            valueText={formatLabNum(b, 1)}
            min={Math.max(0.5, a + 0.5)}
            max={4}
            step={0.5}
            value={b}
            onChange={setB}
          />
        </>
      }
    />
  );
}

export function CalculusConceptLabGroup({
  kind,
  nodeId,
}: {
  kind: ConceptLabKind;
  nodeId: string;
}) {
  switch (kind) {
    case "limits":
      return <LimitsLab nodeId={nodeId} />;
    case "secant-tangent":
      return <SecantTangentLab nodeId={nodeId} />;
    case "extrema":
      return <ExtremaLab nodeId={nodeId} />;
    case "riemann":
      return <RiemannLab nodeId={nodeId} />;
    default:
      return null;
  }
}
