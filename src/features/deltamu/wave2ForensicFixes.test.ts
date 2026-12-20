import { describe, expect, it } from "vitest";
import katex from "katex";
import { splitMath } from "../stem/desk/mathText";
import { checkMathAnswer, classifyMathResiduals } from "./answerCheck";
import { fromPlaces, fromTenths } from "./foundationsRamps";
import { formatLinear, formatQuotient, generateProblem, makeChoices } from "./generators";
import { KNOWLEDGE_GRAPH } from "./graph";
import { diagnoseMistake } from "./mentor";

function assertCleanKatex(text: string, label: string) {
  for (const part of splitMath(text)) {
    if (part.kind === "text") {
      expect(part.value, `${label}: stray $ in "${text}"`).not.toContain("$");
      continue;
    }
    const html = katex.renderToString(part.latex, {
      throwOnError: false,
      displayMode: part.display,
      strict: "ignore",
    });
    expect(html, `${label}: katex-error in "${text}" :: ${part.latex}`).not.toContain("katex-error");
  }
}

describe("Wave 2 forensic fixes — answerCheck.ts", () => {
  it("rejects mismatched leading variable labels while preserving valid x = 3 vs 3", () => {
    expect(checkMathAnswer("y = 3", "x = 3")).toBe(false);
    expect(checkMathAnswer("y = 0.5", "x = 1/2")).toBe(false);
    expect(checkMathAnswer("y = 2x + 3", "x = 2x + 3")).toBe(false);
    expect(checkMathAnswer("y = ± 1/2", "x = ± 0.5")).toBe(false);

    // Preserved valid behaviors
    expect(checkMathAnswer("x = 3", "3")).toBe(true);
    expect(checkMathAnswer("3", "x = 3")).toBe(true);
    expect(checkMathAnswer("X = 3", "x = 3")).toBe(true);
    expect(checkMathAnswer("x = 0.5", "x = 1/2")).toBe(true);
    expect(checkMathAnswer("3 = x", "x = 3")).toBe(true);
    expect(checkMathAnswer("y = 2x + 3", "2x + 3")).toBe(true);
  });

  it("normalizes multi-digit Unicode superscripts and caret+superscript cleanly", () => {
    expect(checkMathAnswer("x²³", "x^23")).toBe(true);
    expect(checkMathAnswer("x²³", "x^8")).toBe(false);
    expect(checkMathAnswer("x^²", "x^2")).toBe(true);
    expect(checkMathAnswer("x^²³", "x^23")).toBe(true);
    expect(checkMathAnswer("x^{²}", "x^2")).toBe(true);
    expect(checkMathAnswer("2⁻³", "1/8")).toBe(true);
    expect(checkMathAnswer("x² - 9", "(x-3)(x+3)")).toBe(true);
  });

  it("parses absolute values inside sqrt, trig functions, and implicit multiplication", () => {
    expect(checkMathAnswer("\\sqrt{|x|}", "sqrt(abs(x))")).toBe(true);
    expect(checkMathAnswer("√|x|", "sqrt(abs(x))")).toBe(true);
    expect(checkMathAnswer("sqrt|x|", "sqrt(abs(x))")).toBe(true);
    expect(checkMathAnswer("sin|x|", "sin(abs(x))")).toBe(true);
    expect(checkMathAnswer("sin(|x|)", "sin(abs(x))")).toBe(true);
    expect(checkMathAnswer("|sin|x||", "abs(sin(abs(x)))")).toBe(true);
    expect(checkMathAnswer("2|x|", "2*abs(x)")).toBe(true);
    expect(checkMathAnswer("|x||y|", "abs(x)*abs(y)")).toBe(true);
    expect(checkMathAnswer("(x)|y|", "x*abs(y)")).toBe(true);
    expect(checkMathAnswer("|2(|x|)|", "2*abs(x)")).toBe(true);
    expect(checkMathAnswer("2|x|^2", "2*x^2")).toBe(true);

    // Still rejects empty bars and keeps nested bars intact
    expect(checkMathAnswer("||x||", "abs(x)")).toBe(true);
    expect(checkMathAnswer("||", "0")).toBe(false);
    expect(checkMathAnswer("| |", "0")).toBe(false);
  });

  it("grades numeric and symbolic equivalence across ± and \\pm forms", () => {
    expect(checkMathAnswer("± 1/2", "± 0.5")).toBe(true);
    expect(checkMathAnswer("\\pm \\frac{1}{2}", "\\pm 0.5")).toBe(true);
    expect(checkMathAnswer("3 ± 1/2", "3 ± 0.5")).toBe(true);
    expect(checkMathAnswer("(4 ± 2)/2", "2 ± 1")).toBe(true);
    expect(checkMathAnswer("± sqrt(2)", "± √2")).toBe(true);
    expect(checkMathAnswer("x = ± 1/2", "± 0.5")).toBe(true);

    // Rejects mismatched values or missing ±
    expect(checkMathAnswer("3 ± 2", "5")).toBe(false);
    expect(checkMathAnswer("3 ± 2", "1")).toBe(false);
    expect(checkMathAnswer("3 ± 2", "3 ± 3")).toBe(false);
    expect(checkMathAnswer("3 ± 2", "4 ± 1")).toBe(false);
  });

  it("preserves intentional false-alarm contracts (factored order, place-sum, solved vs unsolved equations)", () => {
    expect(checkMathAnswer("(x-2)(x-1)", "(x-1)(x-2)")).toBe(true);
    expect(checkMathAnswer("100 + 20 + 3", "100 + 20 + 3", [], "place-sum")).toBe(true);
    expect(checkMathAnswer("100 + 20 + 4", "100 + 20 + 3", [], "place-sum")).toBe(false);
    expect(checkMathAnswer("100 + 20 + 3", "123", [], "place-sum")).toBe(false);
    // Final grading rejects unsolved scaled equation; step checker accepts it
    expect(checkMathAnswer("2x = 4", "x = 2")).toBe(false);
    expect(classifyMathResiduals(["2x", "4"], ["x", "2"])).toBe("equivalent");
  });
});

describe("Wave 2 forensic fixes — helper math correctness", () => {
  it("formats negative decimals accurately in fromTenths and fromPlaces", () => {
    expect(fromTenths(-5)).toBe("-0.5");
    expect(fromTenths(-25)).toBe("-2.5");
    expect(fromTenths(0)).toBe("0.0");
    expect(fromTenths(5)).toBe("0.5");
    expect(fromPlaces(-15, 2)).toBe("-0.15");
    expect(fromPlaces(-5, 2)).toBe("-0.05");
    expect(fromPlaces(-100, 2)).toBe("-1");
    expect(fromPlaces(150, 2)).toBe("1.5");
    expect(fromPlaces(0, 2)).toBe("0");
  });

  it("omits zero linear coefficients in formatLinear and makeChoices linear padding", () => {
    expect(formatLinear(0, 5)).toBe("5");
    expect(formatLinear(0, -5)).toBe("-5");
    expect(formatLinear(0, 0)).toBe("0");
    expect(formatLinear(1, 0)).toBe("x");
    expect(formatLinear(-1, 2)).toBe("-x + 2");

    const rng = () => 0.5;
    const padded = makeChoices(rng, "-x + 2", []);
    expect(padded).toHaveLength(4);
    expect(new Set(padded).size).toBe(4);
    for (const choice of padded) {
      expect(choice).not.toContain("0x");
      expect(choice).toContain("x");
    }
  });

  it("throws on division by zero in formatQuotient instead of returning 0", () => {
    expect(() => formatQuotient(5, 0)).toThrow(RangeError);
    expect(formatQuotient(0, 5)).toBe("0");
    expect(formatQuotient(6, 3)).toBe("2");
    expect(formatQuotient(4, 6)).toBe("2/3");
  });
});

describe("Wave 2 forensic fixes — ramps, generators, and mistake patterns", () => {
  it("determinantMastery wraps negative determinants in parentheses, keeps b,c >= 1, and diagnoses dropped off-diagonal", () => {
    let sawNegativeDet = false;
    for (let seed = 1; seed <= 120; seed += 1) {
      const p = generateProblem("determinants-inverses", seed, 3, "determinant-squared");
      expect(new Set(p.choices).size).toBe(4);
      expect(p.choices).toContain(p.answer);
      // Verify b >= 1 and c >= 1 in the matrix prompt
      const mat = p.prompt.match(/\\begin\{pmatrix\}\s*(-?\d+)\s*&\s*(-?\d+)\s*\\\\\s*(-?\d+)\s*&\s*(-?\d+)\s*\\end\{pmatrix\}/);
      expect(mat, p.prompt).toBeTruthy();
      const [a, b, c, d] = [Number(mat![1]), Number(mat![2]), Number(mat![3]), Number(mat![4])];
      expect(b).toBeGreaterThanOrEqual(1);
      expect(c).toBeGreaterThanOrEqual(1);
      const det = a * d - b * c;
      if (det < 0) {
        sawNegativeDet = true;
        expect(p.steps[1]).toContain(`(${det})^2`);
        expect(p.steps[1]).not.toMatch(/=\s*-\d+\^2\s*=/);
      }
      expect(diagnoseMistake(p, String(a * d))?.patternId).toBe("determinant-dropped-off-diagonal");
      p.steps.forEach((s) => assertCleanKatex(s, `det-m-${seed}`));
    }
    expect(sawNegativeDet).toBe(true);
  });

  it("complexWarmup, compositionWarmup, and compositionMastery include spaced canonical form in acceptableAnswers", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const c = generateProblem("complex-numbers", seed, 1, "complex-scale");
      expect(c.acceptableAnswers).toContain(c.answer);
      expect(c.acceptableAnswers).toContain(c.answer.replace(/\s+/g, ""));

      const w = generateProblem("function-composition-inverses", seed, 1, "compose-shifts");
      expect(w.acceptableAnswers).toContain(w.answer);
      expect(w.acceptableAnswers).toContain(w.answer.replace(/\s+/g, ""));

      const m = generateProblem("function-composition-inverses", seed, 3, "compose-twice");
      expect(m.acceptableAnswers).toContain(m.answer);
      expect(m.acceptableAnswers).toContain(m.answer.replace(/\s+/g, ""));
    }
  });

  it("multiDigitMastery uses true tens-only partial for dropped-ones-partial and avoids b % 10 === 0", () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const p = generateProblem("multi-digit-ops", seed, 3, "multi-digit-multiply-large");
      const m = p.prompt.match(/\$(\d+)\s*\\times\s*(\d+)\$/);
      expect(m, p.prompt).toBeTruthy();
      const a = Number(m![1]);
      const b = Number(m![2]);
      expect(b % 10).not.toBe(0);
      const tensPartial = a * (b - (b % 10));
      expect(diagnoseMistake(p, String(tensPartial))?.patternId).toBe("dropped-ones-partial");
      expect(new Set(p.choices).size).toBe(4);
      expect(p.choices).toContain(String(tensPartial));
      assertCleanKatex(p.prompt, `mdm-${seed}`);
    }
  });

  it("eliminates distractor & slip collisions in targeted builders and adds Wave 2 mentor patterns", () => {
    // place-value farther-place-column
    const pv = generateProblem("place-value", 1, 1);
    expect(pv.mistakePatterns?.some((m) => m.id === "farther-place-column")).toBe(true);

    // scientificWarmup shifted-one-fewer-place + no collision at exp = 1
    for (let seed = 1; seed <= 40; seed += 1) {
      const sci = generateProblem("scientific-notation", seed, 1, "sci-notation-whole-power");
      expect(new Set(sci.choices).size).toBe(4);
      expect(sci.mistakePatterns?.some((m) => m.id === "shifted-one-fewer-place")).toBe(true);
    }

    // circlesWarmup no collision at r=2 or r=3 + squared-the-radius when r >= 3
    let sawR2 = false;
    let sawR3 = false;
    for (let seed = 1; seed <= 80; seed += 1) {
      const cir = generateProblem("circles", seed, 1, "circle-diameter");
      expect(new Set(cir.choices).size).toBe(4);
      expect(cir.choices).toContain(cir.answer);
      const r = Number(cir.prompt.match(/radius \$(\d+)\$/)![1]);
      if (r === 2) sawR2 = true;
      if (r === 3) {
        sawR3 = true;
        expect(diagnoseMistake(cir, String(r * r))?.patternId).toBe("squared-the-radius");
      }
    }
    expect(sawR2).toBe(true);
    expect(sawR3).toBe(true);

    // anglesWarmup copied-the-given-angle
    const ang = generateProblem("angles-triangles", 1, 1, "angle-complement");
    expect(ang.mistakePatterns?.some((m) => m.id === "copied-the-given-angle")).toBe(true);

    // determinantWarmup a !== d + determinant-single-entry
    for (let seed = 1; seed <= 60; seed += 1) {
      const detW = generateProblem("determinants-inverses", seed, 1, "determinant-diagonal");
      const mat = detW.prompt.match(/\\begin\{pmatrix\}\s*(\d+)\s*&\s*0\s*\\\\\s*0\s*&\s*(\d+)\s*\\end\{pmatrix\}/);
      expect(mat).toBeTruthy();
      expect(Number(mat![1])).not.toBe(Number(mat![2]));
      expect(detW.mistakePatterns?.some((m) => m.id === "determinant-single-entry")).toBe(true);
    }

    // eigenMastery off-diagonal slip never bumps off into product+1
    for (let seed = 1; seed <= 60; seed += 1) {
      const eigM = generateProblem("eigenvalues-transformations", seed, 3, "eigenvalue-product");
      const mat = eigM.prompt.match(/\\begin\{pmatrix\}\s*(\d+)\s*&\s*(\d+)\s*\\\\\s*0\s*&\s*(\d+)\s*\\end\{pmatrix\}/);
      expect(mat).toBeTruthy();
      const [left, off, right] = [Number(mat![1]), Number(mat![2]), Number(mat![3])];
      expect(off).not.toBe(left);
      expect(off).not.toBe(right);
      expect(off).not.toBe(left + right);
      expect(diagnoseMistake(eigM, String(off))?.patternId).toBe("eigenvalue-off-diagonal");
    }

    // eigenvalue-trace never generates p = q = 2 and diagonal-transform never generates kx = ky
    for (let seed = 1; seed <= 60; seed += 1) {
      const tr = generateProblem("eigenvalues-transformations", seed, 2, "eigenvalue-trace");
      expect(tr.mistakePatterns?.some((m) => m.id === "trace-used-product")).toBe(true);

      const dt = generateProblem("eigenvalues-transformations", seed, 2, "diagonal-transform");
      expect(dt.mistakePatterns?.some((m) => m.id === "transform-swapped-scales")).toBe(true);
      expect(dt.mistakePatterns?.some((m) => m.id === "transform-unscaled-input")).toBe(true);
    }

    // polynomialMastery never produces "· alt" fallback even at p = q = 2
    for (let seed = 1; seed <= 80; seed += 1) {
      const poly = generateProblem("polynomial-operations", seed, 3, "poly-expand-nonmonic");
      expect(new Set(poly.choices).size).toBe(4);
      expect(poly.choices.every((c) => !c.includes("· alt"))).toBe(true);
    }

    // surface-area-volume prism-surface-area diagnoses surface-forgot-to-double
    for (let seed = 1; seed <= 40; seed += 1) {
      const sa = generateProblem("surface-area-volume", seed, 2, "prism-surface-area");
      expect(sa.mistakePatterns?.some((m) => m.id === "surface-forgot-to-double")).toBe(true);
      expect(new Set(sa.choices).size).toBe(4);
    }

    // foundationsRamps currency \\$ renders cleanly with zero KaTeX errors
    for (const [nodeId, diff] of [
      ["ratios-rates", 3],
      ["percent-change", 1],
      ["percent-change", 3],
      ["word-problem-modeling", 3],
    ] as const) {
      const p = generateProblem(nodeId, 1, diff);
      assertCleanKatex(p.prompt, `${nodeId}-d${diff}`);
    }
  });

  it("fuzz-verifies zero alt fallbacks, zero 0x terms, zero unparenthesized negative squares, and clean KaTeX across all 62 nodes", () => {
    for (const node of KNOWLEDGE_GRAPH) {
      for (const diff of [1, 2, 3] as const) {
        for (let seed = 1; seed <= 40; seed += 1) {
          const p = generateProblem(node.id, seed, diff);
          const label = `${node.id}:d${diff}:seed${seed}:${p.patternId}`;
          expect(p.choices, label).toHaveLength(4);
          expect(new Set(p.choices).size, label).toBe(4);
          expect(p.choices, label).toContain(p.answer);
          for (const choice of p.choices) {
            expect(choice, label).not.toContain("· alt");
            expect(choice, label).not.toMatch(/\b0x\b/);
          }
          assertCleanKatex(p.prompt, `${label}:prompt`);
          for (const step of p.steps) {
            expect(step, `${label}:step`).not.toMatch(/=\s*-\d+\^2\s*=/);
            assertCleanKatex(step, `${label}:step`);
          }
          for (const m of p.mistakePatterns ?? []) {
            assertCleanKatex(m.diagnosis, `${label}:mistake:${m.id}`);
          }
        }
      }
    }
  }, 30_000);
});
