import {
  registerCalculusBridge,
  type RegisteredCalculusBridge,
} from "../transferRegistry";
import { createBridgeDomainAsymptotesToLimitsGenerator } from "./bridgeDomainAsymptotesToLimits";
import { createBridgeGeometryQuadraticsToAreaVolumesGenerator } from "./bridgeGeometryQuadraticsToAreaVolumes";
import { createBridgeInequalitiesAbsvalToSignChartsGenerator } from "./bridgeInequalitiesAbsvalToSignCharts";
import { createBridgeProportionsLinearToDifferentialsGenerator } from "./bridgeProportionsLinearToDifferentials";
import { createBridgeQuadraticsSlopeToMvtGenerator } from "./bridgeQuadraticsSlopeToMvt";
import { createBridgeRationalsExpToLhopitalGenerator } from "./bridgeRationalsExpToLhopital";

export const WAVE12_BRIDGE_ENTRIES: readonly RegisteredCalculusBridge[] = [
  {
    slug: "bridge-rationals-exp-to-lhopital",
    title: "Rationals & Exponentials → L'Hôpital's Rule",
    prereqNodeIds: [
      "rational-radical-expressions",
      "exponentials-logarithms",
      "derivatives-power-chain",
    ],
    calcNodeId: "lhopital-indeterminate-limits",
    targetSeconds: 44,
    createGenerator: createBridgeRationalsExpToLhopitalGenerator,
  },
  {
    slug: "bridge-quadratics-slope-to-mvt",
    title: "Slope & Quadratics → MVT & Curve Sketching",
    prereqNodeIds: ["slope-intercept", "completing-the-square", "quadratic-formula"],
    calcNodeId: "mean-value-theorem-curve-sketching",
    targetSeconds: 44,
    createGenerator: createBridgeQuadraticsSlopeToMvtGenerator,
  },
  {
    slug: "bridge-proportions-linear-to-differentials",
    title: "Proportions & Roots → Differentials & Linearization",
    prereqNodeIds: ["proportions", "slope-intercept", "exponents-roots"],
    calcNodeId: "linear-approximation-differentials",
    targetSeconds: 44,
    createGenerator: createBridgeProportionsLinearToDifferentialsGenerator,
  },
  {
    slug: "bridge-geometry-quadratics-to-area-volumes",
    title: "Geometry & Quadratics → Area Between Curves & Volumes",
    prereqNodeIds: [
      "perimeter-area",
      "circles",
      "surface-area-volume",
      "factoring-quadratics",
    ],
    calcNodeId: "area-between-curves-volumes",
    targetSeconds: 46,
    createGenerator: createBridgeGeometryQuadraticsToAreaVolumesGenerator,
  },
  {
    slug: "bridge-inequalities-absval-to-sign-charts",
    title: "Inequalities & Factoring → Derivative Sign Charts",
    prereqNodeIds: [
      "linear-inequalities",
      "absolute-value-equations",
      "factoring-quadratics",
    ],
    calcNodeId: "derivative-applications",
    targetSeconds: 42,
    createGenerator: createBridgeInequalitiesAbsvalToSignChartsGenerator,
  },
  {
    slug: "bridge-domain-asymptotes-to-limits",
    title: "Domain & Asymptotes → Limits & Continuity",
    prereqNodeIds: [
      "domain-range-asymptotes",
      "fractions-decimals-conv",
      "polynomial-operations",
    ],
    calcNodeId: "limits-continuity",
    targetSeconds: 42,
    createGenerator: createBridgeDomainAsymptotesToLimitsGenerator,
  },
] as const;

/** Registers all 6 Wave 12B Foundations → Calculus 1 Cross-Tier Bridges (idempotent). */
export function registerWave12Bridges(): void {
  for (const entry of WAVE12_BRIDGE_ENTRIES) {
    registerCalculusBridge(entry);
  }
}
