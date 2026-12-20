import katex from "katex";
import { describe, expect, it } from "vitest";
import { generateProblem } from "./generators";
import { createModularArithmeticNumberTheoryGenerator } from "./wave4Generators/modular-arithmetic-number-theory";
import type { CalcExpansionTools } from "./calcExpansionGenerators";

function assertCleanLatex(text: string, context: string) {
  const cleaned = text.replace(/\\\$/g, "");
  const dollars = cleaned.match(/\$/g) ?? [];
  expect(dollars.length % 2, `Balanced $ delimiters in ${context}: ${text}`).toBe(0);
  const segments = cleaned.match(/\$([^$]+)\$/g) ?? [];
  for (const seg of segments) {
    const expr = seg.slice(1, -1);
    expect(() => katex.renderToString(expr, { throwOnError: true }), `KaTeX in ${context}: ${expr}`).not.toThrow();
    expect(expr, `No raw *sqrt( in LaTeX ${context}: ${expr}`).not.toMatch(/\*sqrt\(|(?<!\\)sqrt\(/);
  }
}

describe("Wave 6 Track 6A Forensic P0/P1 Regression Suite", () => {
  it("vector-spaces-span-basis: warmup target matches c1*(1,2)+c2*(2,1), core LaTeX clean, mastery mistakes distinct", () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const w = generateProblem("vector-spaces-span-basis", seed, 1);
      const bMatch = w.prompt.match(/\\mathbf\{b\} = \((-?\d+),\s*(-?\d+)\)/);
      const ansMatch = w.answer.match(/\((-?\d+),\s*(-?\d+)\)/);
      expect(bMatch, `warmup prompt match seed ${seed}`).not.toBeNull();
      expect(ansMatch, `warmup answer match seed ${seed}`).not.toBeNull();
      const bx = Number(bMatch![1]);
      const by = Number(bMatch![2]);
      const c1 = Number(ansMatch![1]);
      const c2 = Number(ansMatch![2]);
      expect(c1 + 2 * c2, `x-component seed ${seed}`).toBe(bx);
      expect(2 * c1 + c2, `y-component seed ${seed}`).toBe(by);
      assertCleanLatex(w.prompt, `vs-warmup-prompt-${seed}`);
      for (const s of w.steps) assertCleanLatex(s, `vs-warmup-step-${seed}`);

      const c = generateProblem("vector-spaces-span-basis", seed, 2);
      assertCleanLatex(c.prompt, `vs-core-prompt-${seed}`);
      for (const s of c.steps) assertCleanLatex(s, `vs-core-step-${seed}`);

      const m = generateProblem("vector-spaces-span-basis", seed, 3);
      const mistakeAnswers = (m.mistakePatterns ?? []).map((p) => p.answer);
      expect(new Set(mistakeAnswers).size, `distinct mastery mistakes seed ${seed}`).toBe(
        mistakeAnswers.length,
      );
      expect(mistakeAnswers).not.toContain(m.answer);
    }
  });

  it("law-of-sines-cosines: core uses valid LaTeX radical, accurate wrong-sign & missing-cosine slips", () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const p = generateProblem("law-of-sines-cosines", seed, 2);
      const match = p.prompt.match(/\$a = (\d+)\$.*\$b = (\d+)\$/);
      expect(match).not.toBeNull();
      const a = Number(match![1]);
      const b = Number(match![2]);

      assertCleanLatex(p.prompt, `los-core-prompt-${seed}`);
      for (const s of p.steps) assertCleanLatex(s, `los-core-step-${seed}`);

      const missing = p.mistakePatterns?.find((m) => m.id === "core-missing-cosine-term");
      const wrongSign = p.mistakePatterns?.find((m) => m.id === "core-wrong-sign");
      expect(missing).toBeDefined();
      expect(wrongSign).toBeDefined();
      expect(missing!.answer).not.toBe(String(a * a + b * b));
      expect(p.choices).toContain(missing!.answer);
      expect(p.choices).toContain(wrongSign!.answer);
      expect(missing!.answer).not.toBe(p.answer);
      expect(wrongSign!.answer).not.toBe(p.answer);
      expect(missing!.answer).not.toBe(wrongSign!.answer);
    }
  });

  it("logic-sets-proofs: core Venn regions are strictly nonnegative and added-pairwise matches choices", () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const p = generateProblem("logic-sets-proofs", seed, 2);
      const nums = p.prompt.match(/\d+/g)?.map(Number) ?? [];
      expect(nums.length).toBeGreaterThanOrEqual(7);
      const [a, b, c, d, e, f, g] = nums as [
        number,
        number,
        number,
        number,
        number,
        number,
        number,
      ];
      // Verify all 7 disjoint Venn regions >= 0
      const abOnly = d - g;
      const acOnly = e - g;
      const bcOnly = f - g;
      const onlyA = a - abOnly - acOnly - g;
      const onlyB = b - abOnly - bcOnly - g;
      const onlyC = c - acOnly - bcOnly - g;
      expect(g).toBeGreaterThanOrEqual(0);
      expect(abOnly).toBeGreaterThanOrEqual(0);
      expect(acOnly).toBeGreaterThanOrEqual(0);
      expect(bcOnly).toBeGreaterThanOrEqual(0);
      expect(onlyA).toBeGreaterThanOrEqual(0);
      expect(onlyB).toBeGreaterThanOrEqual(0);
      expect(onlyC).toBeGreaterThanOrEqual(0);
      expect(Number(p.answer)).toBe(a + b + c - d - e - f + g);

      const addedPairwise = p.mistakePatterns?.find((m) => m.id === "added-pairwise");
      expect(addedPairwise).toBeDefined();
      expect(addedPairwise!.answer).toBe(String(a + b + c + d + e + f + g));
      expect(p.choices).toContain(addedPairwise!.answer);
    }

    const m = generateProblem("logic-sets-proofs", 7, 3);
    expect(m.prompt.toLowerCase()).toContain("induction");
    assertCleanLatex(m.prompt, "lsp-mastery-prompt");
  });

  it("integration-by-parts: warmup and mastery mistake patterns match real boundary/sign slips and choices", () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const w = generateProblem("integration-by-parts", seed, 1);
      const a = Number(w.answer);
      expect(Number.isInteger(a)).toBe(true);
      const zeroSlip = w.mistakePatterns?.find((m) => m.id === "dropped-lower-boundary-zero");
      const negSlip = w.mistakePatterns?.find((m) => m.id === "lower-limit-sign-flip");
      expect(zeroSlip?.answer).toBe("0");
      expect(negSlip?.answer).toBe(String(-a));
      expect(w.choices).toContain("0");
      expect(w.choices).toContain(String(-a));
      assertCleanLatex(w.prompt, `ibp-warmup-prompt-${seed}`);
      for (const s of w.steps) assertCleanLatex(s, `ibp-warmup-step-${seed}`);
      for (const mp of w.mistakePatterns ?? []) assertCleanLatex(mp.diagnosis, `ibp-w-diag-${seed}`);

      const m = generateProblem("integration-by-parts", seed, 3);
      for (const mp of m.mistakePatterns ?? []) {
        expect(mp.answer).not.toBe(m.answer);
        assertCleanLatex(mp.diagnosis, `ibp-m-diag-${seed}`);
      }
      expect(m.mistakePatterns?.some((mp) => mp.id === "lower-boundary-sign-flip")).toBe(true);
      expect(m.mistakePatterns?.some((mp) => mp.id === "dropped-subtracted-integral")).toBe(true);
    }
  });

  it("modular-arithmetic-number-theory: mastery quotient uses modular inverse product and degenerate RNG fallbacks stay distinct", () => {
    const tools: CalcExpansionTools = {
      randInt: (_rng, lo) => lo,
      pick: (_rng, arr) => arr[0]!,
      makeChoices: (_rng, ans, dist) => [ans, ...dist.slice(0, 3)],
      attachMentor: (patternId, draft, mistakePatterns) => ({ ...draft, patternId, mistakePatterns }),
      formatFrac: (n, d) => `${n}/${d}`,
      formatLinear: (c, k) => `${c}x + ${k}`,
    };
    const gen = createModularArithmeticNumberTheoryGenerator(tools);

    for (const badRng of [() => 0, () => 0.999999]) {
      for (const diff of [1, 2, 3] as const) {
        const draft = gen(badRng, diff);
        const allVals = [draft.answer, ...(draft.mistakePatterns ?? []).map((m) => m.answer)];
        expect(new Set(allVals).size, `distinct answers diff=${diff}`).toBe(allVals.length);
      }
    }

    for (let seed = 1; seed <= 35; seed += 1) {
      const m = generateProblem("modular-arithmetic-number-theory", seed, 3);
      const match = m.prompt.match(/\$(\d+)x \\equiv (\d+) \\pmod\{(\d+)\}\$/);
      expect(match).not.toBeNull();
      const a = Number(match![1]);
      const b = Number(match![2]);
      const modM = Number(match![3]);
      // Find inverse of a mod modM
      let invA = 1;
      while ((a * invA) % modM !== 1) invA += 1;
      const expectedQuotient = Math.floor((invA * b) / modM);
      const qSlip = m.mistakePatterns?.find((p) => p.id === "mastery-reported-quotient");
      expect(qSlip?.answer).toBe(String(expectedQuotient));
    }
  });

  it("separable-first-order-odes: core has exact integer radicands and zero duplicate distractors", () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const p = generateProblem("separable-first-order-odes", seed, 2);
      expect(new Set(p.choices).size, `unique choices seed ${seed}`).toBe(p.choices.length);
      expect(p.choices).toHaveLength(4);
      const match = p.prompt.match(/\\frac\{(\d+) x\^\{(\d+)\}\}\{y\}.*y\(0\) = (\d+).*y\((\d+)\)/);
      expect(match).not.toBeNull();
      const a = Number(match![1]);
      const m = Number(match![2]);
      const b = Number(match![4]);
      expect(b).not.toBe(2);
      expect((a * Math.pow(b, m + 1)) % (m + 1)).toBe(0);
    }
  });

  it("gaussian-elimination-rref: warmup has no undefined $d$, core varies rank between 2 and 3, mastery sign fixed", () => {
    const coreAnswers = new Set<string>();
    for (let seed = 1; seed <= 40; seed += 1) {
      const w = generateProblem("gaussian-elimination-rref", seed, 1);
      expect(w.hint).not.toContain("$d$");
      assertCleanLatex(w.hint, `rref-w-hint-${seed}`);

      const c = generateProblem("gaussian-elimination-rref", seed, 2);
      coreAnswers.add(c.answer);
      assertCleanLatex(c.prompt, `rref-c-prompt-${seed}`);
      for (const s of c.steps) assertCleanLatex(s, `rref-c-step-${seed}`);

      const m = generateProblem("gaussian-elimination-rref", seed, 3);
      const ans = Number(m.answer);
      const third = 5 - ans;
      const forgotConst = m.mistakePatterns?.find(
        (mp) => mp.id === "gaussian-elimination-rref-mastery-forgot-constant-term",
      );
      expect(forgotConst?.answer).toBe(String(-third));
      expect(m.choices).toContain(String(-third));
      for (const s of m.steps) assertCleanLatex(s, `rref-m-step-${seed}`);
    }
    expect(coreAnswers.has("2")).toBe(true);
    expect(coreAnswers.has("3")).toBe(true);
  });
});
