import katex from "katex";
import { describe, expect, it } from "vitest";
import { getConceptLabKind, hasConceptLab } from "./conceptLabMath";
import {
  analyzeComplexPlane,
  COMPLEX_PLANE_MISSIONS,
} from "./wave6Labs/complexPlaneLabMath";
import {
  analyzeParametricPolar,
  PARAMETRIC_POLAR_MISSIONS,
} from "./wave6Labs/parametricPolarLabMath";
import {
  analyzeObliqueTriangle,
  LAW_SINES_COSINES_MISSIONS,
} from "./wave6Labs/lawSinesCosinesLabMath";
import {
  analyzeBinomialDist,
  BINOMIAL_DIST_MISSIONS,
} from "./wave6Labs/binomialDistLabMath";
import {
  analyzeAreaVolume,
  AREA_VOLUME_MISSIONS,
} from "./wave6Labs/areaVolumeIntegralLabMath";
import {
  analyzeOdeSlopeField,
  ODE_SLOPE_FIELD_MISSIONS,
} from "./wave6Labs/odeSlopeFieldLabMath";
import {
  analyzeInfiniteSeries,
  INFINITE_SERIES_MISSIONS,
} from "./wave6Labs/infiniteSeriesLabMath";
import {
  analyzeOrthogonalProjection,
  ORTHOGONALITY_PROJ_MISSIONS,
} from "./wave6Labs/orthogonalityProjLabMath";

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

describe("Wave 6B Pure Math Engines (8 Next-Tier Interactive Concept Labs)", () => {
  it("maps all 17 Wave 6B target nodes cleanly to the 8 new ConceptLabKinds", () => {
    const expected: Record<string, string> = {
      "complex-numbers": "complex-plane",
      "parametric-polar-curves": "parametric-polar",
      "vectors-polar-intro": "parametric-polar",
      "law-of-sines-cosines": "law-sines-cosines",
      "angles-triangles": "law-sines-cosines",
      "similar-triangles": "law-sines-cosines",
      "binomial-probability-theorem": "binomial-dist",
      "expected-value-variance": "binomial-dist",
      "area-between-curves-volumes": "area-volume-integral",
      "improper-integrals": "area-volume-integral",
      "separable-first-order-odes": "ode-slope-field",
      "mean-value-theorem-curve-sketching": "ode-slope-field",
      "infinite-series-convergence": "infinite-series",
      "sequences-series": "infinite-series",
      "orthogonality-projections": "orthogonality-proj",
      "vector-spaces-span-basis": "orthogonality-proj",
      "gaussian-elimination-rref": "orthogonality-proj",
    };
    for (const [nodeId, kind] of Object.entries(expected)) {
      expect(hasConceptLab(nodeId), nodeId).toBe(true);
      expect(getConceptLabKind(nodeId), nodeId).toBe(kind);
    }
  });

  it("verifies analytical invariants across all 8 pure engines", () => {
    // 1. Complex plane
    const cp = analyzeComplexPlane({ a: 3, b: 4, c: 0, d: 1 });
    expect(cp.z1.modulus).toBeCloseTo(5, 6);
    expect(cp.product.re).toBeCloseTo(-4, 6);
    expect(cp.product.im).toBeCloseTo(3, 6);
    expect(cp.modulusProductMatches).toBe(true);
    assertValidRawLatex(cp.z1.latex, "cp.z1");
    assertValidRawLatex(cp.product.latex, "cp.product");
    assertAllFinite(analyzeComplexPlane({ a: Number.NaN, b: 0, c: Infinity, d: 0 }), "cp.weird");

    // 2. Parametric & polar
    const rose3 = analyzeParametricPolar({ kind: "rose", a: 3, k: 3, thetaDeg: 0 });
    expect(rose3.petalCount).toBe(3);
    expect(rose3.rAtProbe).toBeCloseTo(3, 6);
    expect(rose3.samples.length).toBeGreaterThanOrEqual(72);
    const lim = analyzeParametricPolar({ kind: "limacon", a: 1, k: 3, thetaDeg: 180 });
    expect(lim.hasInnerLoop).toBe(true);
    expect(lim.rAtProbe).toBeCloseTo(-2, 6);
    assertValidRawLatex(lim.equationLatex, "polar.eq");

    // 3. Law of Sines & Cosines
    const right = analyzeObliqueTriangle({ a: 3, b: 4, angleCDeg: 90 });
    expect(right.c).toBeCloseTo(5, 6);
    expect(right.area).toBeCloseTo(6, 6);
    expect(right.triangleKind).toBe("right");
    expect(right.angleADeg + right.angleBDeg + right.angleCDeg).toBeCloseTo(180, 5);
    assertValidRawLatex(right.lawOfCosinesLatex, "loc.eq");

    // 4. Binomial distribution
    const bin = analyzeBinomialDist({ n: 4, p: 0.5, k: 2 });
    expect(bin.bars).toHaveLength(5);
    expect(bin.bars.reduce((s, b) => s + b.prob, 0)).toBeCloseTo(1, 8);
    expect(bin.exactProb).toBeCloseTo(6 / 16, 8);
    expect(bin.mean).toBeCloseTo(2, 8);
    assertValidRawLatex(bin.formulaLatex, "binom.eq");

    // 5. Area & volume of revolution
    const av = analyzeAreaVolume({ preset: "parabola-line", upperBound: 2, axisShift: 0 });
    expect(av.area).toBeCloseTo(4 / 3, 4);
    expect(av.diskVolume).toBeCloseTo((34 * Math.PI) / 15, 4);
    assertValidRawLatex(av.integralLatex, "av.eq");
    assertValidMathText(av.summaryText, "av.summary");

    // 6. ODE slope field
    const odeExp = analyzeOdeSlopeField({ preset: "exponential", k: 1, y0: 2 });
    expect(odeExp.yAtOne).toBeCloseTo(2 * Math.E, 5);
    expect(odeExp.field).toHaveLength(49);
    const odeLin = analyzeOdeSlopeField({ preset: "linear-x", k: 2, y0: 1 });
    expect(odeLin.yAtOne).toBeCloseTo(2, 6);
    assertValidRawLatex(odeLin.odeLatex, "ode.eq");
    assertValidRawLatex(odeLin.solutionLatex, "ode.sol");

    // 7. Infinite series (including non-alternating p-series check!)
    const geo = analyzeInfiniteSeries({ kind: "geometric", param: 0.5, terms: 5 });
    expect(geo.converges).toBe(true);
    expect(geo.exactLimit).toBeCloseTo(2, 6);
    expect(geo.partialSum).toBeCloseTo(1 + 0.5 + 0.25 + 0.125 + 0.0625, 6);
    const p2 = analyzeInfiniteSeries({ kind: "p-series", param: 2, terms: 3 });
    expect(p2.converges).toBe(true);
    expect(p2.partialSum).toBeCloseTo(1 + 0.25 + 1 / 9, 6);
    const alt1 = analyzeInfiniteSeries({ kind: "alternating-p", param: 1, terms: 4 });
    expect(alt1.converges).toBe(true);
    expect(alt1.partialSum).toBeCloseTo(1 - 0.5 + 1 / 3 - 0.25, 6);
    expect(alt1.exactLimit).toBeCloseTo(Math.LN2, 6);
    assertValidRawLatex(alt1.seriesLatex, "series.eq");

    // 8. Orthogonal projection
    const proj = analyzeOrthogonalProjection({ ux: 3, uy: 4, vx: 1, vy: 0 });
    expect(proj.proj.x).toBeCloseTo(3, 6);
    expect(proj.perp.y).toBeCloseTo(4, 6);
    expect(proj.perpDotV).toBeCloseTo(0, 6);
    const ortho = analyzeOrthogonalProjection({ ux: 2, uy: -3, vx: 3, vy: 2 });
    expect(ortho.isOrthogonal).toBe(true);
    expect(ortho.angleDeg).toBeCloseTo(90, 5);
    assertValidRawLatex(ortho.formulaLatex, "ortho.eq");
  });

  it("verifies all 24 Wave 6B Playable 30s Missions (escalating, solvable, finite, KaTeX-clean)", () => {
    const packs = [
      { name: "complex-plane", missions: COMPLEX_PLANE_MISSIONS, analyze: (p: unknown) => analyzeComplexPlane(p as never) },
      { name: "parametric-polar", missions: PARAMETRIC_POLAR_MISSIONS, analyze: (p: unknown) => analyzeParametricPolar(p as never) },
      { name: "law-sines-cosines", missions: LAW_SINES_COSINES_MISSIONS, analyze: (p: unknown) => analyzeObliqueTriangle(p as never) },
      { name: "binomial-dist", missions: BINOMIAL_DIST_MISSIONS, analyze: (p: unknown) => analyzeBinomialDist(p as never) },
      { name: "area-volume-integral", missions: AREA_VOLUME_MISSIONS, analyze: (p: unknown) => analyzeAreaVolume(p as never) },
      { name: "ode-slope-field", missions: ODE_SLOPE_FIELD_MISSIONS, analyze: (p: unknown) => analyzeOdeSlopeField(p as never) },
      { name: "infinite-series", missions: INFINITE_SERIES_MISSIONS, analyze: (p: unknown) => analyzeInfiniteSeries(p as never) },
      { name: "orthogonality-proj", missions: ORTHOGONALITY_PROJ_MISSIONS, analyze: (p: unknown) => analyzeOrthogonalProjection(p as never) },
    ];

    const seenIds = new Set<string>();
    for (const pack of packs) {
      expect(pack.missions, pack.name).toHaveLength(3);
      expect(pack.missions.map((m) => m.difficulty), pack.name).toEqual([1, 2, 3]);
      for (const m of pack.missions) {
        expect(seenIds.has(m.id), `unique mission id ${m.id}`).toBe(false);
        seenIds.add(m.id);
        expect(m.xpBonus, m.id).toBe(15);
        assertValidMathText(m.title, `${m.id}.title`);
        assertValidMathText(m.prompt, `${m.id}.prompt`);
        assertValidMathText(m.hint, `${m.id}.hint`);
        assertValidMathText(m.insightBridge, `${m.id}.insightBridge`);
        const initA = pack.analyze(m.initialParams) as { summaryText: string };
        const solA = pack.analyze(m.solutionParams) as { summaryText: string };
        assertAllFinite(initA, `${m.id}.init`);
        assertAllFinite(solA, `${m.id}.sol`);
        assertValidMathText(initA.summaryText, `${m.id}.init.summary`);
        assertValidMathText(solA.summaryText, `${m.id}.sol.summary`);
        expect((m.checkWin as (p: unknown) => boolean)(m.initialParams), `${m.id} init not win`).toBe(false);
        expect((m.checkWin as (p: unknown) => boolean)(m.solutionParams), `${m.id} sol wins`).toBe(true);
      }
    }
    expect(seenIds.size).toBe(24);
  });
});
