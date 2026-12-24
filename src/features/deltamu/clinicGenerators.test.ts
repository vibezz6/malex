import { describe, expect, it } from "vitest";
import katex from "katex";
import { checkMathAnswer } from "./answerCheck";
import {
  generateClinicProblem,
  generateFreshClinicVariation,
} from "./clinicGenerators";
import { CLINIC_CATALOG } from "./clinicRegistry";
import { getNode } from "./graph";

const FORBIDDEN_FRAMING = /\b(GED|SAT|ACT|AP\s+Calc|AP\s+Calculus)\b/i;

function assertValidMathText(text: string, label: string): void {
  expect(text.trim().length, `${label}: non-empty`).toBeGreaterThan(0);
  expect(FORBIDDEN_FRAMING.test(text), `${label}: no test-prep framing`).toBe(false);
  expect(text.includes("$$"), `${label}: no display $$`).toBe(false);
  expect(/\\\(|\\\)|\\\[|\\\]/.test(text), `${label}: no \\( or \\[`).toBe(false);
  expect(text.includes("+ -"), `${label}: no raw "+ -" sign formatting`).toBe(false);
  const cleaned = text.replace(/\\\$/g, "");
  const parts = cleaned.split("$");
  expect(parts.length % 2, `${label}: balanced $ delimiters in "${text}"`).toBe(1);
  for (let i = 1; i < parts.length; i += 2) {
    const math = parts[i] ?? "";
    expect(math.length, `${label}: non-empty math span`).toBeGreaterThan(0);
    expect(math.startsWith(" "), `${label}: no leading space after opening $`).toBe(false);
    expect(math.endsWith(" "), `${label}: no trailing space before closing $`).toBe(false);
    const rendered = katex.renderToString(math, { throwOnError: true, strict: false });
    expect(rendered.includes("katex-error"), `${label}: zero katex-error`).toBe(false);
  }
}

describe("Algebraic Flaw Clinic Generators (12 Clinics x 25 Seeds = 300 Live Problems)", () => {
  it("covers 12 distinct Units I–IX graph nodes with varied flawed line positions (Lines 1, 2, and 3)", () => {
    expect(CLINIC_CATALOG).toHaveLength(12);
    const nodeIds = new Set<string>();
    const flawedLines = new Set<number>();

    for (const meta of CLINIC_CATALOG) {
      expect(meta.tier).toBeGreaterThanOrEqual(1);
      expect(meta.tier).toBeLessThanOrEqual(9);
      expect(getNode(meta.nodeId), `valid graph node ${meta.nodeId}`).toBeDefined();
      assertValidMathText(meta.calcImpact, `${meta.slug}.calcImpact`);
      nodeIds.add(meta.nodeId);

      const sample = generateClinicProblem(meta.slug, 42);
      expect(sample).not.toBeNull();
      flawedLines.add(sample!.flawedLine);
    }

    expect(nodeIds.size).toBe(12);
    expect(flawedLines).toEqual(new Set([1, 2, 3]));
  });

  it.each(CLINIC_CATALOG)(
    "stress-tests $slug (Unit $tier) across 25 seeds against KaTeX, checkMathAnswer, and Mentor invariants",
    (meta) => {
      const answers = new Set<string>();
      const statements = new Set<string>();

      for (let seed = 1; seed <= 25; seed += 1) {
        const problem = generateClinicProblem(meta.slug, seed * 193 + meta.tier * 47);
        expect(problem, `${meta.slug} resolves`).not.toBeNull();
        const p = problem!;
        const tag = `${meta.slug} seed=${seed}`;

        expect(p.problemStatement.includes("$"), `${tag}: inline LaTeX in statement`).toBe(true);
        assertValidMathText(p.problemStatement, `${tag}.statement`);
        assertValidMathText(p.flawName, `${tag}.flawName`);
        assertValidMathText(p.flawExplanation, `${tag}.flawExplanation`);
        assertValidMathText(p.counterexample, `${tag}.counterexample`);
        assertValidMathText(p.repairPrompt, `${tag}.repairPrompt`);
        assertValidMathText(p.repairHint, `${tag}.repairHint`);

        expect(p.studentLines).toHaveLength(3);
        expect([1, 2, 3]).toContain(p.flawedLine);
        p.studentLines.forEach((line, idx) => {
          expect(line.lineNumber).toBe(idx + 1);
          assertValidMathText(line.math, `${tag}.line${line.lineNumber}`);
        });

        expect(p.repairSteps.length).toBeGreaterThanOrEqual(2);
        p.repairSteps.forEach((step, idx) => assertValidMathText(step, `${tag}.step[${idx}]`));

        expect(p.repairAnswer.includes("$"), `${tag}: no $ in answer`).toBe(false);
        expect(p.acceptableAnswers.includes(p.repairAnswer)).toBe(true);
        expect(
          checkMathAnswer(p.repairAnswer, p.repairAnswer, p.acceptableAnswers, p.formatConstraint),
          `${tag}: canonical "${p.repairAnswer}" self-grades true`,
        ).toBe(true);

        expect(p.mistakePatterns.length).toBeGreaterThanOrEqual(2);
        for (const mp of p.mistakePatterns) {
          expect(mp.id.trim().length).toBeGreaterThan(0);
          expect(/\d/.test(mp.diagnosis), `${tag}: zero digits in diagnosis "${mp.diagnosis}"`).toBe(false);
          expect(mp.answer.includes("$")).toBe(false);
          expect(
            checkMathAnswer(mp.answer, p.repairAnswer, p.acceptableAnswers, p.formatConstraint),
            `${tag}: mistake "${mp.id}" ("${mp.answer}") grades false for "${p.repairAnswer}"`,
          ).toBe(false);
          assertValidMathText(mp.diagnosis, `${tag}.mp.${mp.id}`);
        }

        answers.add(p.repairAnswer);
        statements.add(p.problemStatement);
      }

      expect(statements.size, `${meta.slug}: varied statements`).toBeGreaterThanOrEqual(3);
      expect(answers.size, `${meta.slug}: >= 3 distinct repair answers`).toBeGreaterThanOrEqual(3);

      const base = generateClinicProblem(meta.slug, 101)!;
      const fresh = generateFreshClinicVariation(base, 101);
      expect(
        fresh.problemStatement !== base.problemStatement ||
          fresh.repairAnswer !== base.repairAnswer,
      ).toBe(true);
    },
  );
});
