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
import { PAD, PLOT_H, PLOT_W, toPath } from "./coreLabs/plotHelpers";
import {
  analyzePlaceValueZoom,
  PLACE_VALUE_ZOOM_MISSIONS,
  type PlaceValueZoomParams,
} from "./wave7Labs/placeValueZoomLabMath";
import {
  analyzeNumberTheoryMod,
  NUMBER_THEORY_MOD_MISSIONS,
  type NumberTheoryModParams,
} from "./wave7Labs/numberTheoryModLabMath";
import {
  analyzeExpressionTree,
  EXPRESSION_TREE_MISSIONS,
  type ExpressionTreeMode,
  type ExpressionTreeParams,
} from "./wave7Labs/expressionTreeLabMath";
import {
  analyzeInequalityInterval,
  INEQUALITY_INTERVAL_MISSIONS,
  type InequalityIntervalMode,
  type InequalityIntervalParams,
} from "./wave7Labs/inequalityIntervalLabMath";
import {
  analyzePolygonCircleGeo,
  POLYGON_CIRCLE_GEO_MISSIONS,
  type GeoShapeMode,
  type PolygonCircleGeoParams,
} from "./wave7Labs/polygonCircleGeoLabMath";
import {
  analyzeCoordinateGeoAngle,
  COORDINATE_GEO_ANGLE_MISSIONS,
  type CoordinateGeoAngleParams,
} from "./wave7Labs/coordinateGeoAngleLabMath";
import {
  analyzePolynomialRoots,
  POLYNOMIAL_ROOTS_MISSIONS,
  type PolynomialRootsMode,
  type PolynomialRootsParams,
} from "./wave7Labs/polynomialRootsLabMath";
import {
  analyzeVennInclusion,
  VENN_INCLUSION_MISSIONS,
  type VennInclusionParams,
} from "./wave7Labs/vennInclusionLabMath";
import {
  analyzeLinearizationLhopital,
  LINEARIZATION_LHOPITAL_MISSIONS,
  type LinearizationLhopitalParams,
  type LinearizationMode,
} from "./wave7Labs/linearizationLhopitalLabMath";
import {
  analyzeImplicitRates,
  IMPLICIT_RATES_MISSIONS,
  type ImplicitRatesMode,
  type ImplicitRatesParams,
} from "./wave7Labs/implicitRatesLabMath";
import {
  analyzeIntegrationTech,
  INTEGRATION_TECH_MISSIONS,
  type IntegrationTechMode,
  type IntegrationTechParams,
} from "./wave7Labs/integrationTechLabMath";

// ============================================================================
// 1. PLACE VALUE ZOOM & DECIMAL-FRACTION BRIDGE LAB (Tiers 1–2)
// ============================================================================

const PLACE_VALUE_DEFAULT: PlaceValueZoomParams = PLACE_VALUE_ZOOM_MISSIONS[0]!.initialParams;

function formatPow10(exp: number): string {
  const SUPERSCRIPTS: Record<string, string> = {
    "-": "⁻",
    "0": "⁰",
    "1": "¹",
    "2": "²",
    "3": "³",
  };
  const sup = String(exp)
    .split("")
    .map((ch) => SUPERSCRIPTS[ch] ?? ch)
    .join("");
  return `10${sup}`;
}

export function PlaceValueZoomLab({ nodeId }: { nodeId?: string }) {
  const idPrefix = useId().replace(/:/g, "");
  const [params, setParams] = useState<PlaceValueZoomParams>(PLACE_VALUE_DEFAULT);
  const info = useMemo(() => analyzePlaceValueZoom(params), [params]);

  const slotWidth = 50;
  const startX = 24;
  const barBaseY = 148;
  const barMaxH = 74;

  return (
    <ConceptLabShell
      title="Place Value & Powers of 10"
      statusText={`${formatLabNum(info.baseValue, 2)} × ${formatPow10(info.shiftPow10)} = ${formatLabNum(info.shiftedValue, 4)}`}
      statusTone="accent"
      onReset={() => setParams(PLACE_VALUE_DEFAULT)}
      missions={PLACE_VALUE_ZOOM_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label="Base-10 place value columns with decimal-to-fraction bridge and power-of-10 shift"
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <text
            x={PLOT_W / 2}
            y="22"
            textAnchor="middle"
            className="fill-[var(--ink)] font-mono text-[11px] font-semibold"
          >
            {formatLabNum(info.baseValue, 2)} = {info.fractionNum}/{info.fractionDen} · ×{formatPow10(info.shiftPow10)} → {formatLabNum(info.shiftedValue, 4)}
          </text>
          <line x1="18" y1={barBaseY} x2={PLOT_W - 18} y2={barBaseY} stroke="var(--hairline)" strokeWidth="1.2" />
          {info.contributions.map((slot, idx) => {
            const x = startX + idx * (slotWidth + 6);
            const h = Math.max(4, (slot.digit / 9) * barMaxH);
            const isDecimal = slot.placeValue < 1;
            const fill = isDecimal ? "var(--ok)" : "var(--accent)";
            return (
              <g key={slot.placeName}>
                <rect
                  x={x}
                  y={barBaseY - h}
                  width={slotWidth - 8}
                  height={h}
                  rx="3"
                  fill={fill}
                  fillOpacity={slot.digit > 0 ? 0.28 : 0.08}
                  stroke={slot.digit > 0 ? fill : "var(--hairline)"}
                  strokeWidth="1.25"
                />
                <text
                  x={x + (slotWidth - 8) / 2}
                  y={barBaseY - h - 6}
                  textAnchor="middle"
                  className="fill-[var(--ink)] font-mono text-[11px] font-semibold"
                >
                  {slot.digit}
                </text>
                <text
                  x={x + (slotWidth - 8) / 2}
                  y={barBaseY + 15}
                  textAnchor="middle"
                  className="fill-[var(--muted)] font-mono text-[7.5px]"
                >
                  {slot.placeName}
                </text>
                <text
                  x={x + (slotWidth - 8) / 2}
                  y={barBaseY + 28}
                  textAnchor="middle"
                  className="fill-[var(--muted)] font-mono text-[8px]"
                >
                  ×{slot.placeValue}
                </text>
              </g>
            );
          })}
          <circle cx={startX + 3 * (slotWidth + 6) - 7} cy={barBaseY - 4} r="3.5" fill="var(--ochre)" />
          <rect
            x="24"
            y="186"
            width={PLOT_W - 48}
            height="22"
            rx="4"
            fill="var(--surface-2)"
            stroke="var(--hairline)"
            strokeWidth="1"
          />
          <text
            x={PLOT_W / 2}
            y="200"
            textAnchor="middle"
            className="fill-[var(--accent-text)] font-mono text-[10px]"
          >
            {info.shiftPow10 === 0
              ? "Decimal point stationary (×1)"
              : info.shiftPow10 > 0
                ? `Digits shift left ${info.shiftPow10} place${info.shiftPow10 === 1 ? "" : "s"} (×${10 ** info.shiftPow10})`
                : `Digits shift right ${Math.abs(info.shiftPow10)} place${Math.abs(info.shiftPow10) === 1 ? "" : "s"} (÷${10 ** Math.abs(info.shiftPow10)})`}
          </text>
        </svg>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5">
            {([-2, -1, 0, 1, 2] as const).map((p) => (
              <LabPresetButton
                key={p}
                active={info.shiftPow10 === p}
                onClick={() => setParams((cur) => ({ ...cur, shiftPow10: p }))}
              >
                {`×${formatPow10(p)}`}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id={`${idPrefix}-whole`}
            label="Whole part"
            value={info.whole}
            min={0}
            max={99}
            step={1}
            valueText={String(info.whole)}
            onChange={(whole) => setParams((cur) => ({ ...cur, whole }))}
          />
          <LabSlider
            id={`${idPrefix}-tenths`}
            label="Tenths (0.1)"
            value={info.tenths}
            min={0}
            max={9}
            step={1}
            valueText={String(info.tenths)}
            onChange={(tenths) => setParams((cur) => ({ ...cur, tenths }))}
          />
          <LabSlider
            id={`${idPrefix}-hundredths`}
            label="Hundredths (0.01)"
            value={info.hundredths}
            min={0}
            max={9}
            step={1}
            valueText={String(info.hundredths)}
            onChange={(hundredths) => setParams((cur) => ({ ...cur, hundredths }))}
          />
        </>
      }
      readout={
        <>
          <LabMetricRow
            items={[
              { label: "Expanded form", value: <MathText text={`$${info.expandedLatex}$`} /> },
              { label: "Exact fraction", value: <MathText text={`$${info.fractionLatex}$`} />, tone: "accent" },
              { label: "Shifted value", value: formatLabNum(info.shiftedValue, 4), tone: "ok" },
            ]}
          />
          <p className="pt-1.5 text-[11px] leading-relaxed text-[var(--muted)]">
            <MathText text={info.summaryText} />
          </p>
        </>
      }
    />
  );
}

// ============================================================================
// 2. EUCLIDEAN GCD & MODULAR CLOCK LAB (Tiers 1, 8)
// ============================================================================

const NUMBER_THEORY_DEFAULT: NumberTheoryModParams = NUMBER_THEORY_MOD_MISSIONS[0]!.initialParams;

export function NumberTheoryModLab({ nodeId }: { nodeId?: string }) {
  const idPrefix = useId().replace(/:/g, "");
  const [params, setParams] = useState<NumberTheoryModParams>(NUMBER_THEORY_DEFAULT);
  const info = useMemo(() => analyzeNumberTheoryMod(params), [params]);

  const clockCx = 236;
  const clockCy = 112;
  const clockR = 62;
  const maxStepVal = Math.max(info.a, info.b, 1);
  const angA = -Math.PI / 2 + (info.aModM * 2 * Math.PI) / info.modulus;
  const angS = -Math.PI / 2 + (info.sumModM * 2 * Math.PI) / info.modulus;

  return (
    <ConceptLabShell
      title="Euclidean GCD & Modular Clock"
      statusText={`gcd = ${info.gcd} · lcm = ${info.lcm} · mod ${info.modulus}`}
      statusTone={info.isCoprime ? "ok" : "accent"}
      onReset={() => setParams(NUMBER_THEORY_DEFAULT)}
      missions={NUMBER_THEORY_MOD_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label="Euclidean division step bars alongside a modular arithmetic clock"
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <text x="16" y="22" className="fill-[var(--muted)] font-mono text-[9.5px] uppercase">
            Euclid Steps
          </text>
          {info.euclidSteps.slice(0, 5).map((step, idx) => {
            const y = 34 + idx * 32;
            const barW = Math.max(12, (step.dividend / maxStepVal) * 124);
            const remW = Math.max(0, (step.remainder / maxStepVal) * 124);
            return (
              <g key={`${step.dividend}-${step.divisor}-${idx}`}>
                <rect
                  x="16"
                  y={y}
                  width={barW}
                  height="12"
                  rx="2"
                  fill="var(--accent)"
                  fillOpacity="0.2"
                  stroke="var(--accent)"
                  strokeWidth="1"
                />
                {remW > 0 ? (
                  <rect
                    x={16 + barW - remW}
                    y={y}
                    width={remW}
                    height="12"
                    rx="2"
                    fill="var(--ochre)"
                    fillOpacity="0.45"
                  />
                ) : null}
                <text x="16" y={y + 23} className="fill-[var(--muted)] font-mono text-[8.5px]">
                  {step.dividend} = {step.quotient}·{step.divisor} + {step.remainder}
                </text>
              </g>
            );
          })}
          <text x={clockCx} y="22" textAnchor="middle" className="fill-[var(--muted)] font-mono text-[9.5px] uppercase">
            Clock mod {info.modulus}
          </text>
          <circle cx={clockCx} cy={clockCy} r={clockR} stroke="var(--hairline)" strokeWidth="1.25" />
          {Array.from({ length: info.modulus }, (_, r) => {
            const angle = -Math.PI / 2 + (r * 2 * Math.PI) / info.modulus;
            const px = clockCx + clockR * Math.cos(angle);
            const py = clockCy + clockR * Math.sin(angle);
            const lx = clockCx + (clockR + 14) * Math.cos(angle);
            const ly = clockCy + (clockR + 14) * Math.sin(angle);
            const isA = r === info.aModM;
            const isSum = r === info.sumModM;
            return (
              <g key={r}>
                <circle
                  cx={px}
                  cy={py}
                  r={isSum ? 4.5 : isA ? 3.8 : 2.2}
                  fill={isSum ? "var(--ok)" : isA ? "var(--accent)" : "var(--muted)"}
                />
                {info.modulus <= 12 || r % 2 === 0 ? (
                  <text
                    x={lx}
                    y={ly + 3}
                    textAnchor="middle"
                    className="fill-[var(--muted)] font-mono text-[8.5px]"
                  >
                    {r}
                  </text>
                ) : null}
              </g>
            );
          })}
          <line
            x1={clockCx}
            y1={clockCy}
            x2={clockCx + (clockR - 8) * Math.cos(angA)}
            y2={clockCy + (clockR - 8) * Math.sin(angA)}
            stroke="var(--accent)"
            strokeWidth="1.75"
          />
          <line
            x1={clockCx}
            y1={clockCy}
            x2={clockCx + (clockR - 6) * Math.cos(angS)}
            y2={clockCy + (clockR - 6) * Math.sin(angS)}
            stroke="var(--ok)"
            strokeWidth="1.75"
            strokeDasharray="3 2"
          />
          <circle cx={clockCx} cy={clockCy} r="3" fill="var(--ink)" />
          <text x={clockCx} y="202" textAnchor="middle" className="fill-[var(--ink)] font-mono text-[9.5px]">
            a≡{info.aModM} · a+b≡{info.sumModM} · inv={info.modInverse ?? "none"}
          </text>
        </svg>
      }
      controls={
        <>
          <LabSlider
            id={`${idPrefix}-a`}
            label="Integer a"
            value={info.a}
            min={1}
            max={48}
            step={1}
            valueText={String(info.a)}
            onChange={(a) => setParams((cur) => ({ ...cur, a }))}
          />
          <LabSlider
            id={`${idPrefix}-b`}
            label="Integer b"
            value={info.b}
            min={1}
            max={48}
            step={1}
            valueText={String(info.b)}
            onChange={(b) => setParams((cur) => ({ ...cur, b }))}
          />
          <LabSlider
            id={`${idPrefix}-m`}
            label="Modulus m"
            value={info.modulus}
            min={2}
            max={16}
            step={1}
            valueText={String(info.modulus)}
            onChange={(modulus) => setParams((cur) => ({ ...cur, modulus }))}
          />
        </>
      }
      readout={
        <>
          <LabMetricRow
            items={[
              { label: "Identity", value: <MathText text={`$${info.formulaLatex}$`} /> },
              { label: "GCD / LCM", value: `${info.gcd} / ${info.lcm}`, tone: "accent" },
              {
                label: "Inverse a⁻¹ mod m",
                value: info.modInverse !== null ? String(info.modInverse) : "None (not coprime)",
                tone: info.modInverse !== null ? "ok" : "ink",
              },
            ]}
          />
          <p className="pt-1.5 text-[11px] leading-relaxed text-[var(--muted)]">
            <MathText text={info.summaryText} />
          </p>
        </>
      }
    />
  );
}

// ============================================================================
// 3. PEMDAS EXPRESSION TREE & RATE MACHINE LAB (Tiers 1, 3, 4)
// ============================================================================

const EXPRESSION_TREE_DEFAULT: ExpressionTreeParams = EXPRESSION_TREE_MISSIONS[0]!.initialParams;

const EXPRESSION_MODE_LABELS: Array<{ id: ExpressionTreeMode; label: string }> = [
  { id: "pemdas", label: "PEMDAS" },
  { id: "nested-parens", label: "Nested ( )" },
  { id: "linear-rate", label: "Rate Model" },
];

export function ExpressionTreeLab({ nodeId }: { nodeId?: string }) {
  const idPrefix = useId().replace(/:/g, "");
  const [params, setParams] = useState<ExpressionTreeParams>(EXPRESSION_TREE_DEFAULT);
  const info = useMemo(() => analyzeExpressionTree(params), [params]);

  const maxMag = Math.max(Math.abs(info.correctValue), Math.abs(info.naiveTrapValue), 10);
  const correctW = Math.min(140, Math.max(14, (Math.abs(info.correctValue) / maxMag) * 140));
  const naiveW = Math.min(140, Math.max(14, (Math.abs(info.naiveTrapValue) / maxMag) * 140));

  return (
    <ConceptLabShell
      title="Expression Tree & Rate Machine"
      statusText={`True = ${info.correctValue} vs Trap = ${info.naiveTrapValue}`}
      statusTone={info.orderMatters ? "accent" : "ok"}
      onReset={() => setParams(EXPRESSION_TREE_DEFAULT)}
      missions={EXPRESSION_TREE_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label="Operator precedence evaluation tree compared against naive left-to-right trap"
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          {info.steps.map((step, idx) => {
            const y = 24 + idx * 36;
            const isFinal = idx === info.steps.length - 1;
            return (
              <g key={`${step.label}-${idx}`}>
                {idx > 0 ? (
                  <line x1="34" y1={y - 12} x2="34" y2={y} stroke="var(--hairline)" strokeWidth="1.5" />
                ) : null}
                <circle
                  cx="34"
                  cy={y + 11}
                  r="10"
                  fill={isFinal ? "var(--ok)" : "var(--accent)"}
                  fillOpacity="0.18"
                  stroke={isFinal ? "var(--ok)" : "var(--accent)"}
                  strokeWidth="1.25"
                />
                <text x="34" y={y + 14} textAnchor="middle" className="fill-[var(--ink)] font-mono text-[9.5px] font-semibold">
                  {idx + 1}
                </text>
                <rect
                  x="54"
                  y={y}
                  width="244"
                  height="22"
                  rx="4"
                  fill="var(--surface-2)"
                  stroke={isFinal ? "var(--ok)" : "var(--hairline)"}
                  strokeWidth="1"
                />
                <text x="64" y={y + 14} className="fill-[var(--muted)] font-mono text-[9.5px]">
                  {step.label}
                </text>
                <text x="288" y={y + 14} textAnchor="end" className="fill-[var(--ink)] font-mono text-[10px] font-semibold">
                  = {step.value}
                </text>
              </g>
            );
          })}
          <line x1="20" y1="142" x2={PLOT_W - 20} y2="142" stroke="var(--hairline)" strokeWidth="1" />
          <text x="24" y="160" className="fill-[var(--ok)] font-mono text-[9.5px] font-semibold">
            TRUE ORDER
          </text>
          <rect x="108" y="149" width={correctW} height="14" rx="3" fill="var(--ok)" fillOpacity="0.3" stroke="var(--ok)" strokeWidth="1.2" />
          <text x={114 + correctW} y="160" className="fill-[var(--ink)] font-mono text-[10px] font-semibold">
            {info.correctValue}
          </text>
          <text x="24" y="186" className="fill-[var(--ochre)] font-mono text-[9.5px] font-semibold">
            NAIVE TRAP
          </text>
          <rect x="108" y="175" width={naiveW} height="14" rx="3" fill="var(--ochre)" fillOpacity="0.25" stroke="var(--ochre)" strokeWidth="1.2" />
          <text x={114 + naiveW} y="186" className="fill-[var(--ink)] font-mono text-[10px]">
            {info.naiveTrapValue}
          </text>
          <text x={PLOT_W / 2} y="209" textAnchor="middle" className="fill-[var(--muted)] font-mono text-[9px]">
            {info.orderMatters ? "Precedence changes the result" : "Both orders happen to match here"}
          </text>
        </svg>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5">
            {EXPRESSION_MODE_LABELS.map((item) => (
              <LabPresetButton
                key={item.id}
                active={info.mode === item.id}
                onClick={() => setParams((cur) => ({ ...cur, mode: item.id }))}
              >
                {item.label}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id={`${idPrefix}-a`}
            label="Coefficient a"
            value={info.a}
            min={-6}
            max={6}
            step={1}
            valueText={String(info.a)}
            onChange={(a) => setParams((cur) => ({ ...cur, a }))}
          />
          <LabSlider
            id={`${idPrefix}-b`}
            label="Term b"
            value={info.b}
            min={-6}
            max={6}
            step={1}
            valueText={String(info.b)}
            onChange={(b) => setParams((cur) => ({ ...cur, b }))}
          />
          {info.mode !== "linear-rate" ? (
            <LabSlider
              id={`${idPrefix}-c`}
              label="Constant c"
              value={info.c}
              min={-6}
              max={6}
              step={1}
              valueText={String(info.c)}
              onChange={(c) => setParams((cur) => ({ ...cur, c }))}
            />
          ) : null}
          <LabSlider
            id={`${idPrefix}-x`}
            label="Input x"
            value={info.x}
            min={-5}
            max={5}
            step={1}
            valueText={String(info.x)}
            onChange={(x) => setParams((cur) => ({ ...cur, x }))}
          />
        </>
      }
      readout={
        <>
          <LabMetricRow
            items={[
              { label: "Expression", value: <MathText text={`$${info.expressionLatex}$`} /> },
              { label: "True vs Naive", value: `${info.correctValue} vs ${info.naiveTrapValue}`, tone: "ok" },
            ]}
          />
          <p className="pt-1.5 text-[11px] leading-relaxed text-[var(--muted)]">
            <MathText text={info.summaryText} />
          </p>
        </>
      }
    />
  );
}

// ============================================================================
// 4. INEQUALITY RAY & ABSOLUTE-VALUE DISTANCE BAR LAB (Tier 5)
// ============================================================================

const INEQUALITY_DEFAULT: InequalityIntervalParams = INEQUALITY_INTERVAL_MISSIONS[0]!.initialParams;

const INEQ_MODES: Array<{ id: InequalityIntervalMode; label: string }> = [
  { id: "linear-ineq", label: "Linear ax+c" },
  { id: "abs-less", label: "|x − c| ≤ r" },
  { id: "abs-greater", label: "|x − c| ≥ r" },
];

const NONZERO_COEFFS = [-4, -3, -2, -1, 1, 2, 3, 4] as const;

export function InequalityIntervalLab({ nodeId }: { nodeId?: string }) {
  const idPrefix = useId().replace(/:/g, "");
  const [params, setParams] = useState<InequalityIntervalParams>(INEQUALITY_DEFAULT);
  const info = useMemo(() => analyzeInequalityInterval(params), [params]);

  const axisY = 122;
  const xMin = -6;
  const xMax = 6;
  const xToSvg = (x: number) => PAD + ((Math.max(xMin, Math.min(xMax, x)) - xMin) / (xMax - xMin)) * (PLOT_W - 2 * PAD);

  const renderEndpoint = (val: number | null, key: string) => {
    if (val === null || val < xMin - 0.5 || val > xMax + 0.5) return null;
    const cx = xToSvg(val);
    return (
      <g key={key}>
        <circle
          cx={cx}
          cy={axisY}
          r="5"
          fill={info.inclusive ? "var(--accent)" : "var(--surface)"}
          stroke="var(--accent)"
          strokeWidth="2"
        />
        <text x={cx} y={axisY - 12} textAnchor="middle" className="fill-[var(--accent-text)] font-mono text-[9.5px] font-semibold">
          {formatLabNum(val, 1)}
        </text>
      </g>
    );
  };

  return (
    <ConceptLabShell
      title="Inequality Rays & |x − c| Distance"
      statusText={
        info.mode === "linear-ineq"
          ? info.didSignFlip
            ? "Sign flipped (a < 0)"
            : "Direction kept (a > 0)"
          : `Width 2r = ${formatLabNum(info.intervalWidth ?? 0, 1)}`
      }
      statusTone={info.didSignFlip ? "warn" : "accent"}
      onReset={() => setParams(INEQUALITY_DEFAULT)}
      missions={INEQUALITY_INTERVAL_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label="Number line showing inequality solution interval, open or closed endpoints, and integer test points"
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <line x1={PAD - 6} y1={axisY} x2={PLOT_W - PAD + 6} y2={axisY} stroke="var(--ink)" strokeWidth="1.4" />
          {info.mode === "linear-ineq" && info.rightEndpoint !== null ? (
            <line x1={PAD - 6} y1={axisY} x2={xToSvg(info.rightEndpoint)} y2={axisY} stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" />
          ) : null}
          {info.mode === "linear-ineq" && info.leftEndpoint !== null ? (
            <line x1={xToSvg(info.leftEndpoint)} y1={axisY} x2={PLOT_W - PAD + 6} y2={axisY} stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" />
          ) : null}
          {info.mode === "abs-less" && info.leftEndpoint !== null && info.rightEndpoint !== null ? (
            <line x1={xToSvg(info.leftEndpoint)} y1={axisY} x2={xToSvg(info.rightEndpoint)} y2={axisY} stroke="var(--accent)" strokeWidth="5" />
          ) : null}
          {info.mode === "abs-greater" && info.leftEndpoint !== null && info.rightEndpoint !== null ? (
            <>
              <line x1={PAD - 6} y1={axisY} x2={xToSvg(info.leftEndpoint)} y2={axisY} stroke="var(--accent)" strokeWidth="5" />
              <line x1={xToSvg(info.rightEndpoint)} y1={axisY} x2={PLOT_W - PAD + 6} y2={axisY} stroke="var(--accent)" strokeWidth="5" />
            </>
          ) : null}
          {info.mode !== "linear-ineq" ? (
            <>
              <line x1={xToSvg(info.center)} y1={axisY - 46} x2={xToSvg(info.center)} y2={axisY} stroke="var(--ok)" strokeWidth="1.2" strokeDasharray="3 2" />
              <circle cx={xToSvg(info.center)} cy={axisY - 46} r="3" fill="var(--ok)" />
              <text x={xToSvg(info.center)} y={axisY - 56} textAnchor="middle" className="fill-[var(--ok)] font-mono text-[9.5px]">
                center c = {formatLabNum(info.center, 1)} (±{formatLabNum(info.radius, 1)})
              </text>
            </>
          ) : (
            <text x={PLOT_W / 2} y="48" textAnchor="middle" className="fill-[var(--muted)] font-mono text-[10px]">
              {info.didSignFlip
                ? `Dividing by negative a = ${info.coeff} reverses the inequality sign`
                : `Dividing by positive a = ${info.coeff} preserves the inequality sign`}
            </text>
          )}
          {info.sampleChecks.map((check) => {
            const x = xToSvg(check.x);
            return (
              <g key={check.x}>
                <line x1={x} y1={axisY - 4} x2={x} y2={axisY + 4} stroke="var(--ink)" strokeWidth="1" />
                {check.x % 2 === 0 ? (
                  <text x={x} y={axisY + 18} textAnchor="middle" className="fill-[var(--muted)] font-mono text-[8.5px]">
                    {check.x}
                  </text>
                ) : null}
                <circle cx={x} cy={axisY + 34} r="3" fill={check.satisfies ? "var(--ok)" : "var(--hairline)"} />
              </g>
            );
          })}
          <text x={PLOT_W / 2} y={axisY + 54} textAnchor="middle" className="fill-[var(--muted)] font-mono text-[8.5px]">
            Green dots satisfy the inequality ({info.sampleChecks.filter((c) => c.satisfies).length}/13 integers shown)
          </text>
          {renderEndpoint(info.leftEndpoint, "left")}
          {renderEndpoint(info.rightEndpoint, "right")}
        </svg>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5">
            {INEQ_MODES.map((m) => (
              <LabPresetButton
                key={m.id}
                active={info.mode === m.id}
                onClick={() =>
                  setParams((cur) => ({
                    ...cur,
                    mode: m.id,
                    radius: m.id === "linear-ineq" ? cur.radius : Math.max(0, cur.radius),
                  }))
                }
              >
                {m.label}
              </LabPresetButton>
            ))}
            <LabPresetButton
              active={info.inclusive}
              onClick={() => setParams((cur) => ({ ...cur, inclusive: !cur.inclusive }))}
            >
              {info.inclusive ? "Inclusive (≤/≥)" : "Strict (</>)"}
            </LabPresetButton>
          </div>
          {info.mode === "linear-ineq" ? (
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-1 font-mono text-[10px] uppercase text-[var(--muted)]">a:</span>
              {NONZERO_COEFFS.map((c) => (
                <LabPresetButton
                  key={c}
                  active={info.coeff === c}
                  onClick={() => setParams((cur) => ({ ...cur, coeff: c }))}
                >
                  {String(c)}
                </LabPresetButton>
              ))}
            </div>
          ) : null}
          <LabSlider
            id={`${idPrefix}-center`}
            label={info.mode === "linear-ineq" ? "Constant c" : "Center c"}
            value={info.center}
            min={-5}
            max={5}
            step={0.5}
            valueText={formatLabNum(info.center, 1)}
            onChange={(center) => setParams((cur) => ({ ...cur, center }))}
          />
          <LabSlider
            id={`${idPrefix}-radius`}
            label={info.mode === "linear-ineq" ? "RHS r" : "Radius r"}
            value={info.radius}
            min={info.mode === "linear-ineq" ? -6 : 0}
            max={6}
            step={0.5}
            valueText={formatLabNum(info.radius, 1)}
            onChange={(radius) => setParams((cur) => ({ ...cur, radius }))}
          />
        </>
      }
      readout={
        <>
          <LabMetricRow
            items={[
              { label: "Inequality", value: <MathText text={`$${info.inequalityLatex}$`} /> },
              { label: "Interval", value: <MathText text={`$${info.intervalLatex}$`} />, tone: "accent" },
            ]}
          />
          <p className="pt-1.5 text-[11px] leading-relaxed text-[var(--muted)]">
            <MathText text={info.summaryText} />
          </p>
        </>
      }
    />
  );
}

// ============================================================================
// 5. POLYGON AREA, CIRCLE & CYLINDER NET LAB (Tier 6)
// ============================================================================

const POLYGON_CIRCLE_DEFAULT: PolygonCircleGeoParams = POLYGON_CIRCLE_GEO_MISSIONS[0]!.initialParams;

const GEO_SHAPES: Array<{ id: GeoShapeMode; label: string }> = [
  { id: "polygon", label: "Trapezoid / Rect" },
  { id: "circle", label: "Circle" },
  { id: "cylinder", label: "Cylinder" },
];

export function PolygonCircleGeoLab({ nodeId }: { nodeId?: string }) {
  const idPrefix = useId().replace(/:/g, "");
  const [params, setParams] = useState<PolygonCircleGeoParams>(POLYGON_CIRCLE_DEFAULT);
  const info = useMemo(() => analyzePolygonCircleGeo(params), [params]);

  return (
    <ConceptLabShell
      title="Polygon Area, Circle & Cylinder Net"
      statusText={
        info.shape === "cylinder"
          ? `V = ${formatLabNum(info.volume ?? 0, 2)} · SA = ${formatLabNum(info.surfaceArea ?? 0, 2)}`
          : `A = ${formatLabNum(info.area, 2)} · P = ${formatLabNum(info.perimeter, 2)}`
      }
      statusTone="accent"
      onReset={() => setParams(POLYGON_CIRCLE_DEFAULT)}
      missions={POLYGON_CIRCLE_GEO_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label="Geometric diagram showing scaled trapezoid, circle, or cylinder dimensions"
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          {info.shape === "polygon" ? (
            (() => {
              const wBot = Math.min(220, Math.max(40, info.a * 20));
              const wTop = Math.min(220, Math.max(40, info.b * 20));
              const h = Math.min(110, Math.max(30, info.height * 10));
              const cx = PLOT_W / 2;
              const yBot = 166;
              const yTop = yBot - h;
              return (
                <>
                  <polygon
                    points={`${cx - wBot / 2},${yBot} ${cx + wBot / 2},${yBot} ${cx + wTop / 2},${yTop} ${cx - wTop / 2},${yTop}`}
                    fill="var(--accent)"
                    fillOpacity="0.16"
                    stroke="var(--accent)"
                    strokeWidth="2"
                  />
                  <line x1={cx} y1={yTop} x2={cx} y2={yBot} stroke="var(--ok)" strokeWidth="1.4" strokeDasharray="3 3" />
                  <text x={cx} y={yBot + 18} textAnchor="middle" className="fill-[var(--ink)] font-mono text-[10px]">
                    base a = {formatLabNum(info.a, 1)}
                  </text>
                  <text x={cx} y={yTop - 10} textAnchor="middle" className="fill-[var(--ink)] font-mono text-[10px]">
                    top b = {formatLabNum(info.b, 1)}
                  </text>
                  <text x={cx + 8} y={(yTop + yBot) / 2 + 3} className="fill-[var(--ok)] font-mono text-[10px] font-semibold">
                    h = {formatLabNum(info.height, 1)}
                  </text>
                </>
              );
            })()
          ) : null}
          {info.shape === "circle" ? (
            (() => {
              const rPx = Math.min(72, Math.max(18, info.a * 7));
              const cx = PLOT_W / 2;
              const cy = 108;
              return (
                <>
                  <circle cx={cx} cy={cy} r={rPx} fill="var(--accent)" fillOpacity="0.16" stroke="var(--accent)" strokeWidth="2" />
                  <line x1={cx} y1={cy} x2={cx + rPx} y2={cy} stroke="var(--ok)" strokeWidth="2" />
                  <circle cx={cx} cy={cy} r="3" fill="var(--ink)" />
                  <text x={cx + rPx / 2} y={cy - 8} textAnchor="middle" className="fill-[var(--ok)] font-mono text-[10px] font-semibold">
                    r = {formatLabNum(info.a, 1)}
                  </text>
                  <text x={cx} y="202" textAnchor="middle" className="fill-[var(--muted)] font-mono text-[10px]">
                    C = {formatLabNum(info.circumference ?? 0, 2)} · A = {formatLabNum(info.area, 2)}
                  </text>
                </>
              );
            })()
          ) : null}
          {info.shape === "cylinder" ? (
            (() => {
              const rx = Math.min(62, Math.max(22, info.a * 6));
              const ry = Math.max(10, rx * 0.34);
              const hPx = Math.min(104, Math.max(32, info.height * 12));
              const cx = PLOT_W / 2;
              const topY = 104 - hPx / 2;
              const botY = 104 + hPx / 2;
              return (
                <>
                  <rect x={cx - rx} y={topY} width={rx * 2} height={hPx} fill="var(--accent)" fillOpacity="0.14" />
                  <line x1={cx - rx} y1={topY} x2={cx - rx} y2={botY} stroke="var(--accent)" strokeWidth="1.8" />
                  <line x1={cx + rx} y1={topY} x2={cx + rx} y2={botY} stroke="var(--accent)" strokeWidth="1.8" />
                  <ellipse cx={cx} cy={botY} rx={rx} ry={ry} fill="var(--accent)" fillOpacity="0.18" stroke="var(--accent)" strokeWidth="1.6" />
                  <ellipse cx={cx} cy={topY} rx={rx} ry={ry} fill="var(--surface)" fillOpacity="0.7" stroke="var(--accent)" strokeWidth="1.8" />
                  <line x1={cx} y1={topY} x2={cx + rx} y2={topY} stroke="var(--ok)" strokeWidth="1.8" />
                  <text x={cx + rx / 2} y={topY - 8} textAnchor="middle" className="fill-[var(--ok)] font-mono text-[9.5px] font-semibold">
                    r={formatLabNum(info.a, 1)}
                  </text>
                  <text x={cx + rx + 10} y={(topY + botY) / 2 + 3} className="fill-[var(--ink)] font-mono text-[10px]">
                    h={formatLabNum(info.height, 1)}
                  </text>
                  <text x={cx} y="204" textAnchor="middle" className="fill-[var(--muted)] font-mono text-[9.5px]">
                    V = {formatLabNum(info.volume ?? 0, 2)} · SA = {formatLabNum(info.surfaceArea ?? 0, 2)}
                  </text>
                </>
              );
            })()
          ) : null}
        </svg>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5">
            {GEO_SHAPES.map((s) => (
              <LabPresetButton
                key={s.id}
                active={info.shape === s.id}
                onClick={() => setParams((cur) => ({ ...cur, shape: s.id }))}
              >
                {s.label}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id={`${idPrefix}-a`}
            label={info.shape === "polygon" ? "Bottom base a" : "Radius r"}
            value={info.a}
            min={1}
            max={10}
            step={0.5}
            valueText={formatLabNum(info.a, 1)}
            onChange={(a) => setParams((cur) => ({ ...cur, a }))}
          />
          {info.shape === "polygon" ? (
            <LabSlider
              id={`${idPrefix}-b`}
              label="Top base b"
              value={info.b}
              min={1}
              max={10}
              step={0.5}
              valueText={formatLabNum(info.b, 1)}
              onChange={(b) => setParams((cur) => ({ ...cur, b }))}
            />
          ) : null}
          {info.shape !== "circle" ? (
            <LabSlider
              id={`${idPrefix}-h`}
              label="Height h"
              value={info.height}
              min={1}
              max={10}
              step={0.5}
              valueText={formatLabNum(info.height, 1)}
              onChange={(height) => setParams((cur) => ({ ...cur, height }))}
            />
          ) : null}
        </>
      }
      readout={
        <>
          <LabMetricRow
            items={[
              { label: "Formula", value: <MathText text={`$${info.formulaLatex}$`} /> },
              {
                label: info.shape === "cylinder" ? "Base area" : "Area",
                value: formatLabNum(info.area, 2),
                tone: "accent",
              },
              info.shape === "cylinder"
                ? {
                    label: "Volume / SA",
                    value: `${formatLabNum(info.volume ?? 0, 2)} / ${formatLabNum(info.surfaceArea ?? 0, 2)}`,
                    tone: "ok",
                  }
                : {
                    label: info.shape === "circle" ? "Circumference" : "Perimeter",
                    value: formatLabNum(info.perimeter, 2),
                    tone: "ok",
                  },
            ]}
          />
          <p className="pt-1.5 text-[11px] leading-relaxed text-[var(--muted)]">
            <MathText text={info.summaryText} />
          </p>
        </>
      }
    />
  );
}

// ============================================================================
// 6. COORDINATE DISTANCE, MIDPOINT, PYTHAGORAS & TRANSVERSAL LAB (Tier 6)
// ============================================================================

const COORD_ANGLE_DEFAULT: CoordinateGeoAngleParams = COORDINATE_GEO_ANGLE_MISSIONS[0]!.initialParams;

export function CoordinateGeoAngleLab({ nodeId }: { nodeId?: string }) {
  const idPrefix = useId().replace(/:/g, "");
  const [params, setParams] = useState<CoordinateGeoAngleParams>(COORD_ANGLE_DEFAULT);
  const info = useMemo(() => analyzeCoordinateGeoAngle(params), [params]);

  const leftPad = 18;
  const gridSize = 156;
  const topPad = 26;
  const gx = (v: number) => leftPad + ((v + 5) / 10) * gridSize;
  const gy = (v: number) => topPad + ((5 - v) / 10) * gridSize;

  const p1x = gx(info.x1);
  const p1y = gy(info.y1);
  const p2x = gx(info.x2);
  const p2y = gy(info.y2);
  const mx = gx(info.midpoint.x);
  const my = gy(info.midpoint.y);

  const tCx = 252;
  const tY1 = 76;
  const tY2 = 144;
  const rad = (info.transversalDeg * Math.PI) / 180;
  const dxRay = Math.cos(rad) * 62;
  const dyRay = Math.sin(rad) * 62;

  return (
    <ConceptLabShell
      title="Distance, Midpoint & Transversals"
      statusText={`d = ${formatLabNum(info.distance, 2)}${info.isPythagoreanTriple ? " (Triple ✓)" : ""} · θ = ${info.transversalDeg}°`}
      statusTone={info.isPythagoreanTriple ? "ok" : "accent"}
      onReset={() => setParams(COORD_ANGLE_DEFAULT)}
      missions={COORDINATE_GEO_ANGLE_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label="Coordinate distance right triangle with midpoint alongside parallel lines cut by a transversal"
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <rect x={leftPad} y={topPad} width={gridSize} height={gridSize} stroke="var(--hairline)" strokeWidth="1" />
          <line x1={leftPad} y1={gy(0)} x2={leftPad + gridSize} y2={gy(0)} stroke="var(--hairline)" strokeWidth="1.1" />
          <line x1={gx(0)} y1={topPad} x2={gx(0)} y2={topPad + gridSize} stroke="var(--hairline)" strokeWidth="1.1" />
          <line x1={p1x} y1={p1y} x2={p2x} y2={p1y} stroke="var(--ok)" strokeWidth="1.5" strokeDasharray="3 2" />
          <line x1={p2x} y1={p1y} x2={p2x} y2={p2y} stroke="var(--ochre)" strokeWidth="1.5" strokeDasharray="3 2" />
          <line x1={p1x} y1={p1y} x2={p2x} y2={p2y} stroke="var(--accent)" strokeWidth="2.2" />
          <circle cx={p1x} cy={p1y} r="3.5" fill="var(--ink)" />
          <circle cx={p2x} cy={p2y} r="3.5" fill="var(--accent)" />
          <circle cx={mx} cy={my} r="3.2" fill="var(--surface)" stroke="var(--ok)" strokeWidth="1.8" />
          <text x={leftPad + gridSize / 2} y="200" textAnchor="middle" className="fill-[var(--muted)] font-mono text-[9px]">
            legs ({info.legA}, {info.legB}) · M({formatLabNum(info.midpoint.x, 1)}, {formatLabNum(info.midpoint.y, 1)})
          </text>
          <text x={tCx} y="24" textAnchor="middle" className="fill-[var(--muted)] font-mono text-[9px] uppercase">
            Parallel Lines
          </text>
          <line x1="196" y1={tY1} x2="308" y2={tY1} stroke="var(--ink)" strokeWidth="1.4" />
          <line x1="196" y1={tY2} x2="308" y2={tY2} stroke="var(--ink)" strokeWidth="1.4" />
          <line
            x1={tCx - dxRay}
            y1={(tY1 + tY2) / 2 + dyRay}
            x2={tCx + dxRay}
            y2={(tY1 + tY2) / 2 - dyRay}
            stroke="var(--accent)"
            strokeWidth="2"
          />
          <text x={tCx} y="182" textAnchor="middle" className="fill-[var(--accent-text)] font-mono text-[9.5px] font-semibold">
            alt {info.alternateInteriorDeg}° · co-int {info.coInteriorDeg}°
          </text>
          <text x={tCx} y="200" textAnchor="middle" className="fill-[var(--muted)] font-mono text-[9px]">
            acute {info.acuteAngleDeg}° · obtuse {info.obtuseAngleDeg}°
          </text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            <LabSlider
              id={`${idPrefix}-x1`}
              label="x₁"
              value={info.x1}
              min={-5}
              max={5}
              step={1}
              valueText={String(info.x1)}
              onChange={(x1) => setParams((cur) => ({ ...cur, x1 }))}
            />
            <LabSlider
              id={`${idPrefix}-y1`}
              label="y₁"
              value={info.y1}
              min={-5}
              max={5}
              step={1}
              valueText={String(info.y1)}
              onChange={(y1) => setParams((cur) => ({ ...cur, y1 }))}
            />
            <LabSlider
              id={`${idPrefix}-x2`}
              label="x₂"
              value={info.x2}
              min={-5}
              max={5}
              step={1}
              valueText={String(info.x2)}
              onChange={(x2) => setParams((cur) => ({ ...cur, x2 }))}
            />
            <LabSlider
              id={`${idPrefix}-y2`}
              label="y₂"
              value={info.y2}
              min={-5}
              max={5}
              step={1}
              valueText={String(info.y2)}
              onChange={(y2) => setParams((cur) => ({ ...cur, y2 }))}
            />
          </div>
          <LabSlider
            id={`${idPrefix}-deg`}
            label="Transversal angle θ"
            value={info.transversalDeg}
            min={25}
            max={155}
            step={5}
            valueText={`${info.transversalDeg}°`}
            onChange={(transversalDeg) => setParams((cur) => ({ ...cur, transversalDeg }))}
          />
        </>
      }
      readout={
        <>
          <LabMetricRow
            items={[
              { label: "Identity", value: <MathText text={`$${info.formulaLatex}$`} /> },
              {
                label: "Distance / Midpoint",
                value: `${formatLabNum(info.distance, 2)} · (${formatLabNum(info.midpoint.x, 1)}, ${formatLabNum(info.midpoint.y, 1)})`,
                tone: "accent",
              },
            ]}
          />
          <p className="pt-1.5 text-[11px] leading-relaxed text-[var(--muted)]">
            <MathText text={info.summaryText} />
          </p>
        </>
      }
    />
  );
}

// ============================================================================
// 7. POLYNOMIAL ROOTS, REMAINDER & RATIONAL ASYMPTOTES LAB (Tiers 7–8)
// ============================================================================

const POLY_ROOTS_DEFAULT: PolynomialRootsParams = POLYNOMIAL_ROOTS_MISSIONS[0]!.initialParams;

const POLY_MODES: Array<{ id: PolynomialRootsMode; label: string }> = [
  { id: "cubic-roots", label: "Cubic Roots" },
  { id: "rational-asymptote", label: "Holes & Asymptotes" },
];

export function PolynomialRootsLab({ nodeId }: { nodeId?: string }) {
  const idPrefix = useId().replace(/:/g, "");
  const clipId = `polyroots-${idPrefix}`;
  const [params, setParams] = useState<PolynomialRootsParams>(POLY_ROOTS_DEFAULT);
  const info = useMemo(() => analyzePolynomialRoots(params), [params]);

  const xMin = -5;
  const xMax = 5;
  const yMin = info.mode === "cubic-roots" ? -16 : -6;
  const yMax = info.mode === "cubic-roots" ? 16 : 6;
  const xToSvg = (x: number) => PAD + ((x - xMin) / (xMax - xMin)) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y - yMin) / (yMax - yMin)) * (PLOT_H - 2 * PAD);

  const segments: Array<Array<{ x: number; y: number }>> = [];
  let current: Array<{ x: number; y: number }> = [];
  for (const pt of info.samples) {
    if (pt.y === null || pt.y < yMin - 2 || pt.y > yMax + 2) {
      if (current.length >= 2) segments.push(current);
      current = [];
    } else {
      current.push({ x: pt.x, y: pt.y });
    }
  }
  if (current.length >= 2) segments.push(current);

  const holeY =
    info.mode === "rational-asymptote" &&
    info.removableHoleX !== null &&
    Math.abs(info.removableHoleX - info.r3) > 1e-6
      ? (info.removableHoleX - info.r2) / (info.removableHoleX - info.r3)
      : info.mode === "rational-asymptote" && info.removableHoleX !== null
        ? 1
        : null;

  return (
    <ConceptLabShell
      title="Polynomial Roots & Asymptotes"
      statusText={
        info.valueAtProbe === null
          ? `Undefined at x = ${formatLabNum(info.probeX, 1)}`
          : `f(${formatLabNum(info.probeX, 1)}) = ${formatLabNum(info.valueAtProbe, 2)}${info.isRootAtProbe ? " (Root!)" : ""}`
      }
      statusTone={info.isRootAtProbe ? "ok" : info.valueAtProbe === null ? "warn" : "accent"}
      onReset={() => setParams(POLY_ROOTS_DEFAULT)}
      missions={POLYNOMIAL_ROOTS_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label="Graph of factored cubic polynomial or rational function showing roots, holes, and asymptotes"
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={PAD} y={PAD} width={PLOT_W - 2 * PAD} height={PLOT_H - 2 * PAD} />
            </clipPath>
          </defs>
          <SvgPlotGrid
            width={PLOT_W}
            height={PLOT_H}
            xMin={xMin}
            xMax={xMax}
            yMin={yMin}
            yMax={yMax}
            xStep={1}
            yStep={info.mode === "cubic-roots" ? 4 : 2}
            xToSvg={xToSvg}
            yToSvg={yToSvg}
          />
          <g clipPath={`url(#${clipId})`}>
            {info.verticalAsymptote !== null ? (
              <line
                x1={xToSvg(info.verticalAsymptote)}
                y1={PAD}
                x2={xToSvg(info.verticalAsymptote)}
                y2={PLOT_H - PAD}
                stroke="var(--ochre)"
                strokeWidth="1.4"
                strokeDasharray="4 3"
              />
            ) : null}
            {info.horizontalAsymptote !== null ? (
              <line
                x1={PAD}
                y1={yToSvg(info.horizontalAsymptote)}
                x2={PLOT_W - PAD}
                y2={yToSvg(info.horizontalAsymptote)}
                stroke="var(--ok)"
                strokeWidth="1.2"
                strokeDasharray="4 3"
              />
            ) : null}
            {segments.map((seg, idx) => (
              <path key={idx} d={toPath(seg, xToSvg, yToSvg)} stroke="var(--accent)" strokeWidth="2" />
            ))}
            {info.removableHoleX !== null && holeY !== null ? (
              <circle
                cx={xToSvg(info.removableHoleX)}
                cy={yToSvg(holeY)}
                r="4.5"
                fill="var(--surface)"
                stroke="var(--ochre)"
                strokeWidth="2"
              />
            ) : null}
            {info.valueAtProbe !== null && info.valueAtProbe >= yMin && info.valueAtProbe <= yMax ? (
              <circle
                cx={xToSvg(info.probeX)}
                cy={yToSvg(info.valueAtProbe)}
                r="4.5"
                fill={info.isRootAtProbe ? "var(--ok)" : "var(--ink)"}
                stroke="var(--surface)"
                strokeWidth="1.5"
              />
            ) : null}
          </g>
        </svg>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5">
            {POLY_MODES.map((m) => (
              <LabPresetButton
                key={m.id}
                active={info.mode === m.id}
                onClick={() => setParams((cur) => ({ ...cur, mode: m.id }))}
              >
                {m.label}
              </LabPresetButton>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            <LabSlider
              id={`${idPrefix}-r1`}
              label={info.mode === "cubic-roots" ? "Root r₁" : "Shared factor r₁"}
              value={info.r1}
              min={-4}
              max={4}
              step={0.5}
              valueText={formatLabNum(info.r1, 1)}
              onChange={(r1) => setParams((cur) => ({ ...cur, r1 }))}
            />
            <LabSlider
              id={`${idPrefix}-r2`}
              label={info.mode === "cubic-roots" ? "Root r₂" : "Zero r₂"}
              value={info.r2}
              min={-4}
              max={4}
              step={0.5}
              valueText={formatLabNum(info.r2, 1)}
              onChange={(r2) => setParams((cur) => ({ ...cur, r2 }))}
            />
            <LabSlider
              id={`${idPrefix}-r3`}
              label={info.mode === "cubic-roots" ? "Root r₃" : "Pole r₃"}
              value={info.r3}
              min={-4}
              max={4}
              step={0.5}
              valueText={formatLabNum(info.r3, 1)}
              onChange={(r3) => setParams((cur) => ({ ...cur, r3 }))}
            />
            <LabSlider
              id={`${idPrefix}-probe`}
              label="Probe x"
              value={info.probeX}
              min={-5}
              max={5}
              step={0.5}
              valueText={formatLabNum(info.probeX, 1)}
              onChange={(probeX) => setParams((cur) => ({ ...cur, probeX }))}
            />
          </div>
        </>
      }
      readout={
        <>
          <LabMetricRow
            items={[
              { label: "Function", value: <MathText text={`$${info.equationLatex}$`} /> },
              info.mode === "rational-asymptote"
                ? {
                    label: "Hole / VA / HA",
                    value: `${info.removableHoleX ?? "none"} / ${info.verticalAsymptote ?? "none"} / ${info.horizontalAsymptote ?? "none"}`,
                    tone: "accent",
                  }
                : {
                    label: "Remainder P(x)",
                    value: formatLabNum(info.valueAtProbe ?? 0, 2),
                    tone: info.isRootAtProbe ? "ok" : "accent",
                  },
            ]}
          />
          <p className="pt-1.5 text-[11px] leading-relaxed text-[var(--muted)]">
            <MathText text={info.summaryText} />
          </p>
        </>
      }
    />
  );
}

// ============================================================================
// 8. 3-SET VENN INCLUSION-EXCLUSION LAB (Tier 8)
// ============================================================================

const VENN_DEFAULT: VennInclusionParams = VENN_INCLUSION_MISSIONS[0]!.initialParams;

export function VennInclusionLab({ nodeId }: { nodeId?: string }) {
  const idPrefix = useId().replace(/:/g, "");
  const [params, setParams] = useState<VennInclusionParams>(VENN_DEFAULT);
  const info = useMemo(() => analyzeVennInclusion(params), [params]);

  return (
    <ConceptLabShell
      title="3-Set Venn Inclusion–Exclusion"
      statusText={`|A ∪ B ∪ C| = ${info.unionSize} (Naive = ${info.naiveSum})`}
      statusTone="accent"
      onReset={() => setParams(VENN_DEFAULT)}
      missions={VENN_INCLUSION_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label="Three-set Venn diagram displaying exact counts for all seven atomic regions"
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <circle cx="132" cy="88" r="56" fill="var(--accent)" fillOpacity="0.13" stroke="var(--accent)" strokeWidth="1.6" />
          <circle cx="188" cy="88" r="56" fill="var(--ok)" fillOpacity="0.13" stroke="var(--ok)" strokeWidth="1.6" />
          <circle cx="160" cy="136" r="56" fill="var(--ochre)" fillOpacity="0.13" stroke="var(--ochre)" strokeWidth="1.6" />
          <text x="86" y="42" className="fill-[var(--accent-text)] font-mono text-[10px] font-semibold">
            A ({info.sizeA})
          </text>
          <text x="206" y="42" className="fill-[var(--ok)] font-mono text-[10px] font-semibold">
            B ({info.sizeB})
          </text>
          <text x="160" y="206" textAnchor="middle" className="fill-[var(--ochre)] font-mono text-[10px] font-semibold">
            C ({info.sizeC}) · Union = {info.unionSize}
          </text>
          <text x="108" y="84" textAnchor="middle" className="fill-[var(--ink)] font-mono text-[12px] font-semibold">
            {info.onlyA}
          </text>
          <text x="212" y="84" textAnchor="middle" className="fill-[var(--ink)] font-mono text-[12px] font-semibold">
            {info.onlyB}
          </text>
          <text x="160" y="164" textAnchor="middle" className="fill-[var(--ink)] font-mono text-[12px] font-semibold">
            {info.onlyC}
          </text>
          <text x="160" y="74" textAnchor="middle" className="fill-[var(--ink)] font-mono text-[11px] font-semibold">
            {info.abOnly}
          </text>
          <text x="132" y="124" textAnchor="middle" className="fill-[var(--ink)] font-mono text-[11px] font-semibold">
            {info.acOnly}
          </text>
          <text x="188" y="124" textAnchor="middle" className="fill-[var(--ink)] font-mono text-[11px] font-semibold">
            {info.bcOnly}
          </text>
          <text x="160" y="108" textAnchor="middle" className="fill-[var(--accent-text)] font-mono text-[12px] font-bold">
            {info.abc}
          </text>
        </svg>
      }
      controls={
        <div className="grid grid-cols-2 gap-x-3 gap-y-1">
          <LabSlider id={`${idPrefix}-onlyA`} label="Only A" value={info.onlyA} min={0} max={12} step={1} valueText={String(info.onlyA)} onChange={(onlyA) => setParams((cur) => ({ ...cur, onlyA }))} />
          <LabSlider id={`${idPrefix}-onlyB`} label="Only B" value={info.onlyB} min={0} max={12} step={1} valueText={String(info.onlyB)} onChange={(onlyB) => setParams((cur) => ({ ...cur, onlyB }))} />
          <LabSlider id={`${idPrefix}-onlyC`} label="Only C" value={info.onlyC} min={0} max={12} step={1} valueText={String(info.onlyC)} onChange={(onlyC) => setParams((cur) => ({ ...cur, onlyC }))} />
          <LabSlider id={`${idPrefix}-ab`} label="A∩B only" value={info.abOnly} min={0} max={8} step={1} valueText={String(info.abOnly)} onChange={(abOnly) => setParams((cur) => ({ ...cur, abOnly }))} />
          <LabSlider id={`${idPrefix}-ac`} label="A∩C only" value={info.acOnly} min={0} max={8} step={1} valueText={String(info.acOnly)} onChange={(acOnly) => setParams((cur) => ({ ...cur, acOnly }))} />
          <LabSlider id={`${idPrefix}-bc`} label="B∩C only" value={info.bcOnly} min={0} max={8} step={1} valueText={String(info.bcOnly)} onChange={(bcOnly) => setParams((cur) => ({ ...cur, bcOnly }))} />
          <LabSlider id={`${idPrefix}-abc`} label="Triple A∩B∩C" value={info.abc} min={0} max={6} step={1} valueText={String(info.abc)} onChange={(abc) => setParams((cur) => ({ ...cur, abc }))} />
        </div>
      }
      readout={
        <>
          <LabMetricRow
            items={[
              { label: "Inclusion–Exclusion", value: <MathText text={`$${info.formulaLatex}$`} /> },
              { label: "Sets |A|, |B|, |C|", value: `${info.sizeA}, ${info.sizeB}, ${info.sizeC}`, tone: "accent" },
            ]}
          />
          <p className="pt-1.5 text-[11px] leading-relaxed text-[var(--muted)]">
            <MathText text={info.summaryText} />
          </p>
        </>
      }
    />
  );
}

// ============================================================================
// 9. LINEARIZATION, NEWTON'S METHOD & L'HOPITAL ZOOM LAB (Tier 9)
// ============================================================================

const LIN_LHOP_DEFAULT: LinearizationLhopitalParams = LINEARIZATION_LHOPITAL_MISSIONS[0]!.initialParams;

const LIN_MODES: Array<{ id: LinearizationMode; label: string }> = [
  { id: "linearization", label: "Tangent L(x)" },
  { id: "newton", label: "Newton Root" },
  { id: "lhopital", label: "L'Hôpital 0/0" },
];

export function LinearizationLhopitalLab({ nodeId }: { nodeId?: string }) {
  const idPrefix = useId().replace(/:/g, "");
  const clipId = `linlhop-${idPrefix}`;
  const [params, setParams] = useState<LinearizationLhopitalParams>(LIN_LHOP_DEFAULT);
  const info = useMemo(() => analyzeLinearizationLhopital(params), [params]);

  const xMin = 0.5;
  const xMax = 5;
  const ys = info.curveSamples.map((p) => p.y);
  const yMin = Math.floor(Math.min(0, ...ys) - 0.5);
  const yMax = Math.min(20, Math.ceil(Math.max(4, ...ys) + 0.5));
  const xToSvg = (x: number) => PAD + ((x - xMin) / (xMax - xMin)) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y - yMin) / (yMax - yMin)) * (PLOT_H - 2 * PAD);

  const anchorY = Math.sqrt(info.k * info.baseA);
  const tanPts = [
    { x: xMin, y: anchorY + info.slopeAtAnchor * (xMin - info.baseA) },
    { x: xMax, y: anchorY + info.slopeAtAnchor * (xMax - info.baseA) },
  ];

  return (
    <ConceptLabShell
      title="Linearization, Newton & L'Hôpital"
      statusText={
        info.mode === "lhopital"
          ? `Limit = ${formatLabNum(info.lhopitalLimit ?? 0, 2)} · error = ${formatLabNum(info.approxError, 3)}`
          : `Exact = ${formatLabNum(info.exactValue, 4)} · error = ${formatLabNum(info.approxError, 4)}`
      }
      statusTone={info.approxError < 0.05 ? "ok" : "accent"}
      onReset={() => setParams(LIN_LHOP_DEFAULT)}
      missions={LINEARIZATION_LHOPITAL_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label="Calculus 1 curve plot for tangent linearization, Newton iterations, or L'Hopital slope ratio"
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={PAD} y={PAD} width={PLOT_W - 2 * PAD} height={PLOT_H - 2 * PAD} />
            </clipPath>
          </defs>
          <SvgPlotGrid
            width={PLOT_W}
            height={PLOT_H}
            xMin={xMin}
            xMax={xMax}
            yMin={yMin}
            yMax={yMax}
            xStep={1}
            yStep={Math.max(1, Math.round((yMax - yMin) / 4))}
            xToSvg={xToSvg}
            yToSvg={yToSvg}
          />
          <g clipPath={`url(#${clipId})`}>
            <path d={toPath(info.curveSamples, xToSvg, yToSvg)} stroke="var(--accent)" strokeWidth="2" />
            {info.mode === "linearization" ? (
              <>
                <path d={toPath(tanPts, xToSvg, yToSvg)} stroke="var(--ok)" strokeWidth="1.6" strokeDasharray="4 3" />
                <circle cx={xToSvg(info.baseA)} cy={yToSvg(anchorY)} r="4" fill="var(--ok)" />
                <circle cx={xToSvg(info.probeX)} cy={yToSvg(info.exactValue)} r="3.5" fill="var(--accent)" />
                <circle cx={xToSvg(info.probeX)} cy={yToSvg(info.linearApprox)} r="3.5" fill="var(--ochre)" />
              </>
            ) : null}
            {info.mode === "newton"
              ? info.newtonSteps.slice(0, 4).map((st) => (
                  <g key={st.step}>
                    <line
                      x1={xToSvg(st.x)}
                      y1={yToSvg(0)}
                      x2={xToSvg(st.x)}
                      y2={yToSvg(st.fx)}
                      stroke="var(--ok)"
                      strokeWidth="1.1"
                      strokeDasharray="2 2"
                    />
                    <circle cx={xToSvg(st.x)} cy={yToSvg(0)} r="3.2" fill="var(--ok)" />
                  </g>
                ))
              : null}
            {info.mode === "lhopital" ? (
              <>
                <line
                  x1={PAD}
                  y1={yToSvg(info.lhopitalLimit ?? info.k)}
                  x2={PLOT_W - PAD}
                  y2={yToSvg(info.lhopitalLimit ?? info.k)}
                  stroke="var(--ok)"
                  strokeWidth="1.4"
                  strokeDasharray="4 3"
                />
                <circle
                  cx={xToSvg(info.baseA)}
                  cy={yToSvg(info.lhopitalLimit ?? info.k)}
                  r="4.5"
                  fill="var(--surface)"
                  stroke="var(--ok)"
                  strokeWidth="2"
                />
                <circle cx={xToSvg(info.probeX)} cy={yToSvg(info.exactValue)} r="3.8" fill="var(--accent)" />
              </>
            ) : null}
          </g>
        </svg>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5">
            {LIN_MODES.map((m) => (
              <LabPresetButton
                key={m.id}
                active={info.mode === m.id}
                onClick={() => setParams((cur) => ({ ...cur, mode: m.id }))}
              >
                {m.label}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id={`${idPrefix}-baseA`}
            label="Anchor a"
            value={info.baseA}
            min={1}
            max={4}
            step={0.5}
            valueText={formatLabNum(info.baseA, 1)}
            onChange={(baseA) => setParams((cur) => ({ ...cur, baseA }))}
          />
          <LabSlider
            id={`${idPrefix}-probeX`}
            label="Probe x"
            value={info.probeX}
            min={0.5}
            max={5}
            step={0.25}
            valueText={formatLabNum(info.probeX, 2)}
            onChange={(probeX) => setParams((cur) => ({ ...cur, probeX }))}
          />
          <LabSlider
            id={`${idPrefix}-k`}
            label="Scale k"
            value={info.k}
            min={1}
            max={4}
            step={0.5}
            valueText={formatLabNum(info.k, 1)}
            onChange={(k) => setParams((cur) => ({ ...cur, k }))}
          />
        </>
      }
      readout={
        <>
          <LabMetricRow
            items={[
              { label: "Formula", value: <MathText text={`$${info.formulaLatex}$`} /> },
              {
                label: info.mode === "newton" ? "Step 1 / Exact root" : "Approx / Exact",
                value: `${formatLabNum(info.linearApprox, 4)} / ${formatLabNum(info.exactValue, 4)}`,
                tone: "accent",
              },
            ]}
          />
          <p className="pt-1.5 text-[11px] leading-relaxed text-[var(--muted)]">
            <MathText text={info.summaryText} />
          </p>
        </>
      }
    />
  );
}

// ============================================================================
// 10. PRODUCT RULE, IMPLICIT CIRCLE & SLIDING LADDER RATES LAB (Tier 9)
// ============================================================================

const IMPLICIT_DEFAULT: ImplicitRatesParams = IMPLICIT_RATES_MISSIONS[0]!.initialParams;

const IMPLICIT_MODES: Array<{ id: ImplicitRatesMode; label: string }> = [
  { id: "product-rect", label: "Product Rule" },
  { id: "implicit-circle", label: "Implicit Circle" },
  { id: "ladder-rate", label: "Sliding Ladder" },
];

export function ImplicitRatesLab({ nodeId }: { nodeId?: string }) {
  const idPrefix = useId().replace(/:/g, "");
  const [params, setParams] = useState<ImplicitRatesParams>(IMPLICIT_DEFAULT);
  const info = useMemo(() => analyzeImplicitRates(params), [params]);

  return (
    <ConceptLabShell
      title="Product Rule, Implicit & Related Rates"
      statusText={
        info.mode === "product-rect"
          ? `dA/dt = ${formatLabNum(info.primaryRate, 2)}`
          : info.mode === "implicit-circle"
            ? `dy/dx = ${formatLabNum(info.primaryRate, 3)}`
            : `dy/dt = ${formatLabNum(info.primaryRate, 3)}`
      }
      statusTone="accent"
      onReset={() => setParams(IMPLICIT_DEFAULT)}
      missions={IMPLICIT_RATES_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label="Calculus 1 diagram for product rule strips, implicit circle tangent, or sliding ladder related rates"
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          {info.mode === "product-rect" ? (
            (() => {
              const w = info.a * 24;
              const h = info.b * 20;
              const x0 = 56;
              const y0 = 176 - h;
              const duStrip = Math.min(28, Math.max(8, Math.abs(info.rateA) * 10));
              const dvStrip = 14;
              return (
                <>
                  <rect x={x0} y={y0} width={w} height={h} fill="var(--accent)" fillOpacity="0.16" stroke="var(--accent)" strokeWidth="1.8" />
                  <rect x={x0 + w} y={y0} width={duStrip} height={h} fill="var(--ok)" fillOpacity="0.28" stroke="var(--ok)" strokeWidth="1.3" />
                  <rect x={x0} y={y0 - dvStrip} width={w} height={dvStrip} fill="var(--ochre)" fillOpacity="0.28" stroke="var(--ochre)" strokeWidth="1.3" />
                  <text x={x0 + w / 2} y={y0 + h / 2 + 4} textAnchor="middle" className="fill-[var(--ink)] font-mono text-[10.5px] font-semibold">
                    A = {formatLabNum(info.area, 1)}
                  </text>
                  <text x={x0 + w + duStrip + 6} y={y0 + h / 2 + 3} className="fill-[var(--ok)] font-mono text-[9.5px]">
                    b·da/dt
                  </text>
                  <text x={x0 + w / 2} y={y0 - dvStrip - 6} textAnchor="middle" className="fill-[var(--ochre)] font-mono text-[9.5px]">
                    a·db/dt
                  </text>
                </>
              );
            })()
          ) : null}
          {info.mode === "implicit-circle" ? (
            (() => {
              const cx = 136;
              const cy = 152;
              const scale = Math.min(18, 96 / Math.max(info.radius, 1));
              const rPx = info.radius * scale;
              const px = cx + info.a * scale;
              const py = cy - info.b * scale;
              const tx = 44;
              const ty = info.primaryRate * tx;
              const tLen = Math.hypot(tx, ty) || 1;
              const ux = (tx / tLen) * 44;
              const uy = (-ty / tLen) * 44;
              return (
                <>
                  <line x1="28" y1={cy} x2="292" y2={cy} stroke="var(--hairline)" strokeWidth="1" />
                  <line x1={cx} y1="22" x2={cx} y2="196" stroke="var(--hairline)" strokeWidth="1" />
                  <circle cx={cx} cy={cy} r={rPx} stroke="var(--accent)" strokeWidth="1.6" fill="var(--accent)" fillOpacity="0.08" />
                  <line x1={cx} y1={cy} x2={px} y2={py} stroke="var(--muted)" strokeWidth="1.4" strokeDasharray="3 2" />
                  <line x1={px - ux} y1={py - uy} x2={px + ux} y2={py + uy} stroke="var(--ok)" strokeWidth="2.2" />
                  <circle cx={px} cy={py} r="4.5" fill="var(--accent)" />
                  <text x={px + 10} y={py - 8} className="fill-[var(--ink)] font-mono text-[9.5px] font-semibold">
                    ({formatLabNum(info.a, 1)}, {formatLabNum(info.b, 1)})
                  </text>
                </>
              );
            })()
          ) : null}
          {info.mode === "ladder-rate" ? (
            (() => {
              const ox = 72;
              const oy = 174;
              const scale = 22;
              const bx = ox + info.a * scale;
              const ty = oy - info.b * scale;
              return (
                <>
                  <line x1={ox} y1="24" x2={ox} y2={oy} stroke="var(--ink)" strokeWidth="2" />
                  <line x1={ox} y1={oy} x2="286" y2={oy} stroke="var(--ink)" strokeWidth="2" />
                  <line x1={ox} y1={ty} x2={bx} y2={oy} stroke="var(--accent)" strokeWidth="3.2" strokeLinecap="round" />
                  <circle cx={ox} cy={ty} r="4" fill="var(--ochre)" />
                  <circle cx={bx} cy={oy} r="4" fill="var(--ok)" />
                  <text x={ox + (bx - ox) / 2 + 12} y={(ty + oy) / 2 - 4} className="fill-[var(--accent-text)] font-mono text-[10px] font-semibold">
                    L = {formatLabNum(info.radius, 2)}
                  </text>
                  <text x={bx} y={oy + 18} textAnchor="middle" className="fill-[var(--ok)] font-mono text-[9.5px]">
                    dx/dt = {formatLabNum(info.rateA, 1)}
                  </text>
                  <text x={ox - 8} y={ty + 4} textAnchor="end" className="fill-[var(--ochre)] font-mono text-[9.5px]">
                    dy/dt = {formatLabNum(info.primaryRate, 2)}
                  </text>
                </>
              );
            })()
          ) : null}
        </svg>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5">
            {IMPLICIT_MODES.map((m) => (
              <LabPresetButton
                key={m.id}
                active={info.mode === m.id}
                onClick={() => setParams((cur) => ({ ...cur, mode: m.id }))}
              >
                {m.label}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id={`${idPrefix}-a`}
            label={info.mode === "product-rect" ? "Width a" : "Horizontal x"}
            value={info.a}
            min={1}
            max={6}
            step={0.5}
            valueText={formatLabNum(info.a, 1)}
            onChange={(a) => setParams((cur) => ({ ...cur, a }))}
          />
          <LabSlider
            id={`${idPrefix}-b`}
            label={info.mode === "product-rect" ? "Height b" : "Vertical y"}
            value={info.b}
            min={1}
            max={6}
            step={0.5}
            valueText={formatLabNum(info.b, 1)}
            onChange={(b) => setParams((cur) => ({ ...cur, b }))}
          />
          {info.mode !== "implicit-circle" ? (
            <LabSlider
              id={`${idPrefix}-rateA`}
              label={info.mode === "product-rect" ? "Rate da/dt" : "Base velocity dx/dt"}
              value={info.rateA}
              min={-3}
              max={3}
              step={0.5}
              valueText={formatLabNum(info.rateA, 1)}
              onChange={(rateA) => setParams((cur) => ({ ...cur, rateA }))}
            />
          ) : null}
        </>
      }
      readout={
        <>
          <LabMetricRow
            items={[
              { label: "Identity", value: <MathText text={`$${info.formulaLatex}$`} /> },
              {
                label: info.mode === "product-rect" ? "dA/dt (vs naive)" : "Primary rate",
                value:
                  info.mode === "product-rect"
                    ? `${formatLabNum(info.primaryRate, 2)} (vs ${formatLabNum(info.secondaryMetric, 2)})`
                    : formatLabNum(info.primaryRate, 3),
                tone: "accent",
              },
            ]}
          />
          <p className="pt-1.5 text-[11px] leading-relaxed text-[var(--muted)]">
            <MathText text={info.summaryText} />
          </p>
        </>
      }
    />
  );
}

// ============================================================================
// 11. INTEGRATION TECHNIQUES LAB (u-Sub, IBP, Partial Fractions) (Tier 9)
// ============================================================================

const INTEGRATION_DEFAULT: IntegrationTechParams = INTEGRATION_TECH_MISSIONS[0]!.initialParams;

const INTEGRATION_MODES: Array<{ id: IntegrationTechMode; label: string }> = [
  { id: "u-sub", label: "u-Substitution" },
  { id: "ibp-area", label: "By Parts" },
  { id: "partial-frac", label: "Partial Fractions" },
];

export function IntegrationTechLab({ nodeId }: { nodeId?: string }) {
  const idPrefix = useId().replace(/:/g, "");
  const clipId = `inttech-${idPrefix}`;
  const [params, setParams] = useState<IntegrationTechParams>(INTEGRATION_DEFAULT);
  const info = useMemo(() => analyzeIntegrationTech(params), [params]);

  const xMin = 0;
  const xMax = 4;
  const maxY = Math.max(1, ...info.samples.map((p) => p.y));
  const yMin = 0;
  const yMax = Math.max(1.2, maxY * 1.15);
  const xToSvg = (x: number) => PAD + ((x - xMin) / (xMax - xMin)) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y - yMin) / (yMax - yMin)) * (PLOT_H - 2 * PAD);

  const curvePath = toPath(info.samples, xToSvg, yToSvg);
  const areaPath =
    info.samples.length >= 2
      ? `${curvePath} L ${xToSvg(info.b).toFixed(1)} ${yToSvg(0).toFixed(1)} L ${xToSvg(info.a).toFixed(1)} ${yToSvg(0).toFixed(1)} Z`
      : "";

  return (
    <ConceptLabShell
      title="Integration Techniques Studio"
      statusText={`∫ = ${formatLabNum(info.exactIntegral, 3)} on [${formatLabNum(info.a, 1)}, ${formatLabNum(info.b, 1)}]`}
      statusTone="accent"
      onReset={() => setParams(INTEGRATION_DEFAULT)}
      missions={INTEGRATION_TECH_MISSIONS}
      params={params}
      onApplyParams={setParams}
      missionNodeId={nodeId}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label="Shaded definite integral region under integrand curve for u-substitution, integration by parts, or partial fractions"
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={PAD} y={PAD} width={PLOT_W - 2 * PAD} height={PLOT_H - 2 * PAD} />
            </clipPath>
          </defs>
          <SvgPlotGrid
            width={PLOT_W}
            height={PLOT_H}
            xMin={xMin}
            xMax={xMax}
            yMin={yMin}
            yMax={yMax}
            xStep={1}
            yStep={Math.max(0.5, Number((yMax / 4).toFixed(1)))}
            xToSvg={xToSvg}
            yToSvg={yToSvg}
          />
          <g clipPath={`url(#${clipId})`}>
            {areaPath ? <path d={areaPath} fill="var(--accent)" fillOpacity="0.2" stroke="none" /> : null}
            <path d={curvePath} stroke="var(--accent)" strokeWidth="2.2" />
            <line
              x1={xToSvg(info.a)}
              y1={yToSvg(0)}
              x2={xToSvg(info.a)}
              y2={yToSvg(info.samples[0]?.y ?? 0)}
              stroke="var(--ok)"
              strokeWidth="1.5"
            />
            <line
              x1={xToSvg(info.b)}
              y1={yToSvg(0)}
              x2={xToSvg(info.b)}
              y2={yToSvg(info.samples[info.samples.length - 1]?.y ?? 0)}
              stroke="var(--ok)"
              strokeWidth="1.5"
            />
          </g>
        </svg>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5">
            {INTEGRATION_MODES.map((m) => (
              <LabPresetButton
                key={m.id}
                active={info.mode === m.id}
                onClick={() => setParams((cur) => ({ ...cur, mode: m.id }))}
              >
                {m.label}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id={`${idPrefix}-a`}
            label="Lower bound a"
            value={info.a}
            min={0}
            max={3}
            step={0.5}
            valueText={formatLabNum(info.a, 1)}
            onChange={(a) => setParams((cur) => ({ ...cur, a, b: Math.max(cur.b, a + 0.5) }))}
          />
          <LabSlider
            id={`${idPrefix}-b`}
            label="Upper bound b"
            value={info.b}
            min={0.5}
            max={4}
            step={0.5}
            valueText={formatLabNum(info.b, 1)}
            onChange={(b) => setParams((cur) => ({ ...cur, b: Math.max(b, cur.a + 0.5) }))}
          />
          <LabSlider
            id={`${idPrefix}-k`}
            label="Scale k"
            value={info.k}
            min={1}
            max={3}
            step={0.5}
            valueText={formatLabNum(info.k, 1)}
            onChange={(k) => setParams((cur) => ({ ...cur, k }))}
          />
        </>
      }
      readout={
        <>
          <LabMetricRow
            items={[
              { label: "Method", value: <MathText text={`$${info.formulaLatex}$`} /> },
              {
                label:
                  info.mode === "u-sub"
                    ? "u(a) → u(b)"
                    : info.mode === "ibp-area"
                      ? "[uv] / ∫v du"
                      : "Term 1 / Term 2",
                value: `${formatLabNum(info.componentA, 3)} / ${formatLabNum(info.componentB, 3)}`,
              },
              { label: "Exact integral", value: formatLabNum(info.exactIntegral, 4), tone: "ok" },
            ]}
          />
          <p className="pt-1.5 text-[11px] leading-relaxed text-[var(--muted)]">
            <MathText text={info.summaryText} />
          </p>
        </>
      }
    />
  );
}

export function Wave7ConceptLabGroup({
  kind,
  nodeId,
}: {
  kind: ConceptLabKind;
  nodeId: string;
}) {
  switch (kind) {
    case "place-value-zoom":
      return <PlaceValueZoomLab nodeId={nodeId} />;
    case "number-theory-mod":
      return <NumberTheoryModLab nodeId={nodeId} />;
    case "expression-tree":
      return <ExpressionTreeLab nodeId={nodeId} />;
    case "inequality-interval":
      return <InequalityIntervalLab nodeId={nodeId} />;
    case "polygon-circle-geo":
      return <PolygonCircleGeoLab nodeId={nodeId} />;
    case "coordinate-geo-angle":
      return <CoordinateGeoAngleLab nodeId={nodeId} />;
    case "polynomial-roots":
      return <PolynomialRootsLab nodeId={nodeId} />;
    case "venn-inclusion":
      return <VennInclusionLab nodeId={nodeId} />;
    case "linearization-lhopital":
      return <LinearizationLhopitalLab nodeId={nodeId} />;
    case "implicit-rates":
      return <ImplicitRatesLab nodeId={nodeId} />;
    case "integration-tech":
      return <IntegrationTechLab nodeId={nodeId} />;
    default:
      return null;
  }
}
