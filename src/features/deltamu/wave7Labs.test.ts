import katex from "katex";
import { describe, expect, it } from "vitest";
import { getConceptLabKind, hasConceptLab } from "./conceptLabMath";
import { KNOWLEDGE_GRAPH } from "./graph";
import {
  analyzePlaceValueZoom,
  PLACE_VALUE_ZOOM_MISSIONS,
} from "./wave7Labs/placeValueZoomLabMath";
import {
  analyzeNumberTheoryMod,
  NUMBER_THEORY_MOD_MISSIONS,
} from "./wave7Labs/numberTheoryModLabMath";
import {
  analyzeExpressionTree,
  EXPRESSION_TREE_MISSIONS,
} from "./wave7Labs/expressionTreeLabMath";
import {
  analyzeInequalityInterval,
  INEQUALITY_INTERVAL_MISSIONS,
} from "./wave7Labs/inequalityIntervalLabMath";
import {
  analyzePolygonCircleGeo,
  POLYGON_CIRCLE_GEO_MISSIONS,
} from "./wave7Labs/polygonCircleGeoLabMath";
import {
  analyzeCoordinateGeoAngle,
  COORDINATE_GEO_ANGLE_MISSIONS,
} from "./wave7Labs/coordinateGeoAngleLabMath";
import {
  analyzePolynomialRoots,
  POLYNOMIAL_ROOTS_MISSIONS,
} from "./wave7Labs/polynomialRootsLabMath";
import {
  analyzeVennInclusion,
  VENN_INCLUSION_MISSIONS,
} from "./wave7Labs/vennInclusionLabMath";
import {
  analyzeLinearizationLhopital,
  LINEARIZATION_LHOPITAL_MISSIONS,
} from "./wave7Labs/linearizationLhopitalLabMath";
import {
  analyzeImplicitRates,
  IMPLICIT_RATES_MISSIONS,
} from "./wave7Labs/implicitRatesLabMath";
import {
  analyzeIntegrationTech,
  INTEGRATION_TECH_MISSIONS,
} from "./wave7Labs/integrationTechLabMath";

const FORBIDDEN_FRAMING = /\b(GED|SAT|ACT|AP\s+Calc|AP\s+Calculus)\b/i;

function assertValidMathText(text: string, label: string): void {
  expect(text.trim().length, `${label}: non-empty`).toBeGreaterThan(0);
  expect(FORBIDDEN_FRAMING.test(text), `${label}: no test-prep framing`).toBe(false);
  expect(text.includes("$$"), `${label}: no display $$`).toBe(false);
  const cleaned = text.replace(/\\\$/g, "");
  const parts = cleaned.split("$");
  expect(parts.length % 2, `${label}: balanced $ in "${text}"`).toBe(1);
  for (let i = 1; i < parts.length; i += 2) {
    const math = parts[i] ?? "";
    expect(math.length, `${label}: non-empty math span`).toBeGreaterThan(0);
    const rendered = katex.renderToString(math, { throwOnError: true, strict: false });
    expect(rendered.includes("katex-error"), `${label}: zero katex-error`).toBe(false);
  }
}

function assertValidRawLatex(latex: string, label: string): void {
  expect(latex.trim().length, `${label}: non-empty latex`).toBeGreaterThan(0);
  expect(latex.includes("$"), `${label}: raw latex must not contain $`).toBe(false);
  const rendered = katex.renderToString(latex, { throwOnError: true, strict: false });
  expect(rendered.includes("katex-error"), `${label}: zero katex-error`).toBe(false);
}

function assertAllFinite(value: unknown, path = "root"): void {
  if (typeof value === "number") {
    expect(Number.isFinite(value), `${path} must be finite (got ${value})`).toBe(true);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => assertAllFinite(item, `${path}[${idx}]`));
    return;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      assertAllFinite(v, `${path}.${k}`);
    }
  }
}

describe("Wave 7A Pure Math Engines — 100% Concept Lab Coverage (90/90 nodes)", () => {
  it("achieves 100% Concept Lab coverage across all 90 Knowledge Graph nodes", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(90);
    const uncovered = KNOWLEDGE_GRAPH.filter((node) => !hasConceptLab(node.id)).map((n) => n.id);
    expect(uncovered).toEqual([]);

    const wave7Mappings: Record<string, string> = {
      "place-value": "place-value-zoom",
      "multi-digit-ops": "place-value-zoom",
      "decimal-place-ops": "place-value-zoom",
      "fractions-decimals-conv": "place-value-zoom",
      "factors-multiples": "number-theory-mod",
      "modular-arithmetic-number-theory": "number-theory-mod",
      "order-of-ops": "expression-tree",
      "algebra-expressions": "expression-tree",
      "word-problem-modeling": "expression-tree",
      "linear-inequalities": "inequality-interval",
      "absolute-value-equations": "inequality-interval",
      "perimeter-area": "polygon-circle-geo",
      circles: "polygon-circle-geo",
      "surface-area-volume": "polygon-circle-geo",
      "pythagorean-theorem": "coordinate-geo-angle",
      "distance-midpoint": "coordinate-geo-angle",
      "parallel-transversals": "coordinate-geo-angle",
      "polynomial-operations": "polynomial-roots",
      "polynomial-division-roots": "polynomial-roots",
      "domain-range-asymptotes": "polynomial-roots",
      "logic-sets-proofs": "venn-inclusion",
      "linear-approximation-differentials": "linearization-lhopital",
      "lhopital-indeterminate-limits": "linearization-lhopital",
      "product-quotient-rules": "implicit-rates",
      "implicit-logarithmic-diff": "implicit-rates",
      "related-rates-optimization": "implicit-rates",
      "u-substitution-integrals": "integration-tech",
      "integration-by-parts": "integration-tech",
      "partial-fractions-integration": "integration-tech",
      "trig-integrals-substitution": "integration-tech",
    };
    expect(Object.keys(wave7Mappings)).toHaveLength(30);
    for (const [nodeId, kind] of Object.entries(wave7Mappings)) {
      expect(getConceptLabKind(nodeId), nodeId).toBe(kind);
    }
  });

  it("verifies analytical mathematical truth across all 11 Wave 7A engines", () => {
    // 1. Place value zoom
    const pv = analyzePlaceValueZoom({ whole: 34, tenths: 2, hundredths: 5, shiftPow10: -1 });
    expect(pv.baseValue).toBeCloseTo(34.25, 6);
    expect(pv.shiftedValue).toBeCloseTo(3.425, 6);
    expect(pv.fractionNum).toBe(137);
    expect(pv.fractionDen).toBe(4);
    assertValidRawLatex(pv.fractionLatex, "pv.frac");
    assertValidRawLatex(pv.expandedLatex, "pv.exp");
    assertAllFinite(analyzePlaceValueZoom({ whole: Number.NaN, tenths: 99, hundredths: -5, shiftPow10: Infinity }), "pv.bad");

    // 2. Number theory & modular arithmetic
    const nt = analyzeNumberTheoryMod({ a: 36, b: 24, modulus: 7 });
    expect(nt.gcd).toBe(12);
    expect(nt.lcm).toBe(72);
    expect(nt.modInverse).toBe(1);
    const ntInv = analyzeNumberTheoryMod({ a: 5, b: 12, modulus: 12 });
    expect(ntInv.modInverse).toBe(5);
    expect(analyzeNumberTheoryMod({ a: 6, b: 9, modulus: 12 }).modInverse).toBeNull();
    assertValidRawLatex(nt.formulaLatex, "nt.latex");

    // 3. Expression tree
    const et = analyzeExpressionTree({ mode: "pemdas", a: 3, b: 2, c: 1, x: 4 });
    expect(et.correctValue).toBe(12);
    expect(et.naiveTrapValue).toBe(21);
    expect(et.orderMatters).toBe(true);
    const etParen = analyzeExpressionTree({ mode: "nested-parens", a: 2, b: 3, c: -1, x: 4 });
    expect(etParen.correctValue).toBe(13);
    assertValidRawLatex(et.expressionLatex, "et.latex");

    // 4. Inequality interval (polished engine)
    const ineqFlip = analyzeInequalityInterval({ mode: "linear-ineq", coeff: -2, center: 4, radius: 6, inclusive: true });
    expect(ineqFlip.didSignFlip).toBe(true);
    expect(ineqFlip.leftEndpoint).toBeCloseTo(-1, 6);
    expect(ineqFlip.rightEndpoint).toBeNull();
    expect(ineqFlip.sampleChecks.find((c) => c.x === -1)?.satisfies).toBe(true);
    expect(ineqFlip.sampleChecks.find((c) => c.x === -2)?.satisfies).toBe(false);
    const absLess = analyzeInequalityInterval({ mode: "abs-less", coeff: 1, center: 2, radius: 3, inclusive: true });
    expect(absLess.leftEndpoint).toBeCloseTo(-1, 6);
    expect(absLess.rightEndpoint).toBeCloseTo(5, 6);
    expect(absLess.intervalWidth).toBeCloseTo(6, 6);
    const absGt = analyzeInequalityInterval({ mode: "abs-greater", coeff: 1, center: 1, radius: 2, inclusive: false });
    expect(absGt.sampleChecks.find((c) => c.x === 3)?.satisfies).toBe(false);
    expect(absGt.sampleChecks.find((c) => c.x === 4)?.satisfies).toBe(true);
    assertValidRawLatex(ineqFlip.inequalityLatex, "ineq.ineq");
    assertValidRawLatex(absGt.intervalLatex, "ineq.int");
    assertAllFinite(analyzeInequalityInterval({ mode: "linear-ineq", coeff: 0, center: Number.NaN, radius: Infinity, inclusive: true }), "ineq.bad");

    // 5. Polygon, circle & cylinder
    const trap = analyzePolygonCircleGeo({ shape: "polygon", a: 8, b: 2, height: 4 });
    expect(trap.area).toBeCloseTo(20, 6);
    expect(trap.perimeter).toBeCloseTo(20, 6);
    const cyl = analyzePolygonCircleGeo({ shape: "cylinder", a: 3, b: 1, height: 5 });
    expect(cyl.volume).toBeCloseTo(45 * Math.PI, 6);
    expect(cyl.surfaceArea).toBeCloseTo(48 * Math.PI, 6);
    assertValidRawLatex(cyl.formulaLatex, "cyl.latex");

    // 6. Coordinate geo & transversal
    const cg = analyzeCoordinateGeoAngle({ x1: 0, y1: 0, x2: 3, y2: 4, transversalDeg: 65 });
    expect(cg.distance).toBeCloseTo(5, 6);
    expect(cg.isPythagoreanTriple).toBe(true);
    expect(cg.midpoint.x).toBeCloseTo(1.5, 6);
    expect(cg.coInteriorDeg).toBe(115);
    assertValidRawLatex(cg.formulaLatex, "cg.latex");

    // 7. Polynomial roots & rational asymptotes
    const cub = analyzePolynomialRoots({ mode: "cubic-roots", r1: -1, r2: 2, r3: 3, probeX: 2 });
    expect(cub.valueAtProbe).toBeCloseTo(0, 6);
    expect(cub.isRootAtProbe).toBe(true);
    const rat = analyzePolynomialRoots({ mode: "rational-asymptote", r1: 1, r2: -2, r3: 3, probeX: 5 });
    expect(rat.removableHoleX).toBeCloseTo(1, 6);
    expect(rat.verticalAsymptote).toBeCloseTo(3, 6);
    expect(rat.valueAtProbe).toBeCloseTo(3.5, 6);
    assertValidRawLatex(rat.equationLatex, "rat.latex");

    // 8. 3-set Venn inclusion-exclusion
    const venn = analyzeVennInclusion({ onlyA: 5, onlyB: 4, onlyC: 3, abOnly: 2, acOnly: 1, bcOnly: 2, abc: 1 });
    expect(venn.unionSize).toBe(18);
    expect(venn.naiveSum).toBe(25);
    expect(venn.inclusionIdentityHolds).toBe(true);
    assertValidRawLatex(venn.formulaLatex, "venn.latex");

    // 9. Linearization, Newton & L'Hopital
    const lin = analyzeLinearizationLhopital({ mode: "linearization", baseA: 4, probeX: 4.25, k: 1 });
    expect(lin.linearApprox).toBeCloseTo(2.0625, 6);
    expect(lin.linearApprox).toBeGreaterThanOrEqual(lin.exactValue);
    const nw = analyzeLinearizationLhopital({ mode: "newton", baseA: 4, probeX: 1, k: 1 });
    expect(nw.newtonSteps).toHaveLength(5);
    expect(nw.approxError).toBeLessThan(1e-4);
    const lh = analyzeLinearizationLhopital({ mode: "lhopital", baseA: 2, probeX: 2, k: 3 });
    expect(lh.lhopitalLimit).toBeCloseTo(3, 6);
    assertValidRawLatex(lh.formulaLatex, "lh.latex");

    // 10. Product rule, implicit circle & ladder rates
    const pr = analyzeImplicitRates({ mode: "product-rect", a: 4, b: 3, rateA: 2 });
    expect(pr.primaryRate).toBeCloseTo(10, 6);
    const ic = analyzeImplicitRates({ mode: "implicit-circle", a: 3, b: 4, rateA: 1 });
    expect(ic.primaryRate).toBeCloseTo(-0.75, 6);
    expect(ic.constraintResidual).toBeCloseTo(0, 6);
    const lad = analyzeImplicitRates({ mode: "ladder-rate", a: 3, b: 4, rateA: 2 });
    expect(lad.primaryRate).toBeCloseTo(-1.5, 6);
    expect(lad.constraintResidual).toBeCloseTo(0, 6);
    assertValidRawLatex(lad.formulaLatex, "lad.latex");

    // 11. Integration techniques
    const usub = analyzeIntegrationTech({ mode: "u-sub", a: 0, b: 2, k: 1 });
    expect(usub.exactIntegral).toBeCloseTo(12, 6);
    const ibp = analyzeIntegrationTech({ mode: "ibp-area", a: 0, b: 1, k: 1 });
    expect(ibp.exactIntegral).toBeCloseTo(1, 6);
    const pf = analyzeIntegrationTech({ mode: "partial-frac", a: 0, b: 1, k: 1 });
    expect(pf.exactIntegral).toBeCloseTo(Math.log(4 / 3), 6);
    assertValidRawLatex(pf.formulaLatex, "pf.latex");
  });

  it("verifies all 33 Wave 7A Playable 30s Missions are escalating, solvable, and KaTeX-clean", () => {
    const packs = [
      { name: "place-value-zoom", missions: PLACE_VALUE_ZOOM_MISSIONS, analyze: analyzePlaceValueZoom },
      { name: "number-theory-mod", missions: NUMBER_THEORY_MOD_MISSIONS, analyze: analyzeNumberTheoryMod },
      { name: "expression-tree", missions: EXPRESSION_TREE_MISSIONS, analyze: analyzeExpressionTree },
      { name: "inequality-interval", missions: INEQUALITY_INTERVAL_MISSIONS, analyze: analyzeInequalityInterval },
      { name: "polygon-circle-geo", missions: POLYGON_CIRCLE_GEO_MISSIONS, analyze: analyzePolygonCircleGeo },
      { name: "coordinate-geo-angle", missions: COORDINATE_GEO_ANGLE_MISSIONS, analyze: analyzeCoordinateGeoAngle },
      { name: "polynomial-roots", missions: POLYNOMIAL_ROOTS_MISSIONS, analyze: analyzePolynomialRoots },
      { name: "venn-inclusion", missions: VENN_INCLUSION_MISSIONS, analyze: analyzeVennInclusion },
      { name: "linearization-lhopital", missions: LINEARIZATION_LHOPITAL_MISSIONS, analyze: analyzeLinearizationLhopital },
      { name: "implicit-rates", missions: IMPLICIT_RATES_MISSIONS, analyze: analyzeImplicitRates },
      { name: "integration-tech", missions: INTEGRATION_TECH_MISSIONS, analyze: analyzeIntegrationTech },
    ] as const;

    const seenIds = new Set<string>();
    for (const pack of packs) {
      expect(pack.missions, pack.name).toHaveLength(3);
      expect(pack.missions.map((m) => m.difficulty), pack.name).toEqual([1, 2, 3]);
      for (const m of pack.missions) {
        expect(seenIds.has(m.id), `duplicate mission id ${m.id}`).toBe(false);
        seenIds.add(m.id);
        expect(m.xpBonus).toBe(15);
        assertValidMathText(m.title, `${m.id}.title`);
        assertValidMathText(m.prompt, `${m.id}.prompt`);
        assertValidMathText(m.hint, `${m.id}.hint`);
        assertValidMathText(m.insightBridge, `${m.id}.insightBridge`);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const check = m.checkWin as (p: any) => boolean;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const analyze = pack.analyze as (p: any) => { summaryText: string };
        const initRes = analyze(m.initialParams);
        const solRes = analyze(m.solutionParams);
        assertAllFinite(initRes, `${m.id}.init`);
        assertAllFinite(solRes, `${m.id}.sol`);
        assertValidMathText(initRes.summaryText, `${m.id}.init.summaryText`);
        assertValidMathText(solRes.summaryText, `${m.id}.sol.summaryText`);
        expect(check(m.initialParams), `${m.id}: initialParams must NOT auto-win`).toBe(false);
        expect(check(m.solutionParams), `${m.id}: solutionParams MUST win`).toBe(true);
      }
    }
    expect(seenIds.size).toBe(33);
  });
});
