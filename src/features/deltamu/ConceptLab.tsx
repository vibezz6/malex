"use client";

import { getConceptLabKind } from "./conceptLabMath";
import {
  CompositionLab,
  ExpLogLab,
  ParabolaLab,
  RadicalRationalLab,
  RightTriangleLab,
  SlopeLab,
  UnitCircleLab,
} from "./coreLabs/AlgebraPrecalcConceptLabs";
import {
  ExtremaLab,
  LimitsLab,
  RiemannLab,
  SecantTangentLab,
} from "./coreLabs/CalculusConceptLabs";
import {
  BalanceScaleLab,
  FractionBarsLab,
  NumberLineLab,
  RatioTapeLab,
  SystemsLinesLab,
} from "./FoundationsConceptLabs";
import {
  AreaTileFactorLab,
  ConicsLab,
  ExponentPowerLab,
  GradientFieldLab,
  MatrixTransformLab,
  ProbabilityTreeLab,
  TaylorApproxLab,
} from "./Wave5ConceptLabs";
import {
  AreaVolumeIntegralLab,
  BinomialDistLab,
  ComplexPlaneLab,
  InfiniteSeriesLab,
  LawSinesCosinesLab,
  OdeSlopeFieldLab,
  OrthogonalityProjLab,
  ParametricPolarLab,
} from "./Wave6ConceptLabs";

/**
 * Resolves and renders the interactive Concept Lab for a backbone DeltaMu node.
 * Returns null for nodes that use standard static diagrams.
 */
export function ConceptLab({ nodeId }: { nodeId: string }) {
  const kind = getConceptLabKind(nodeId);
  switch (kind) {
    case "slope":
      return <SlopeLab nodeId={nodeId} />;
    case "parabola":
      return <ParabolaLab nodeId={nodeId} />;
    case "unit-circle":
      return <UnitCircleLab nodeId={nodeId} />;
    case "limits":
      return <LimitsLab nodeId={nodeId} />;
    case "secant-tangent":
      return <SecantTangentLab nodeId={nodeId} />;
    case "extrema":
      return <ExtremaLab nodeId={nodeId} />;
    case "riemann":
      return <RiemannLab nodeId={nodeId} />;
    case "fraction-bars":
      return <FractionBarsLab nodeId={nodeId} />;
    case "number-line":
      return <NumberLineLab nodeId={nodeId} />;
    case "ratio-tape":
      return <RatioTapeLab nodeId={nodeId} />;
    case "balance-scale":
      return <BalanceScaleLab nodeId={nodeId} />;
    case "systems-lines":
      return <SystemsLinesLab nodeId={nodeId} />;
    case "right-triangle":
      return <RightTriangleLab nodeId={nodeId} />;
    case "exp-log":
      return <ExpLogLab nodeId={nodeId} />;
    case "composition":
      return <CompositionLab nodeId={nodeId} />;
    case "radical-rational":
      return <RadicalRationalLab nodeId={nodeId} />;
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
