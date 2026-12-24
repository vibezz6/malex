import { describe, expect, it } from "vitest";
import katex from "katex";
import { checkMathAnswer } from "./answerCheck";
import { getNode } from "./graph";
import { generateFreshMultistepVariation, generateMultistepTask } from "./multistepExam";
import { listMultistepCatalog } from "./multistepRegistry";
import { WAVE13_MULTISTEP_CATALOG } from "./wave13Multistep/catalog";
import { WAVE13_MULTISTEP_ENTRIES } from "./wave13Multistep";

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

describe("Wave 13 Multistep Synthesis Pack (28 Tasks across Tiers IV–IX -> 34 Total)", () => {
  it("registers all 28 Wave 13 Multistep tasks across Tiers IV–IX with valid graph nodeIds (34 total)", () => {
    expect(WAVE13_MULTISTEP_CATALOG).toHaveLength(28);
    expect(WAVE13_MULTISTEP_ENTRIES).toHaveLength(28);
    expect(listMultistepCatalog().length).toBeGreaterThanOrEqual(34);

    const byTier = new Map<number, number>();
    for (const item of WAVE13_MULTISTEP_CATALOG) {
      expect(item.tier).toBeGreaterThanOrEqual(4);
      expect(item.tier).toBeLessThanOrEqual(9);
      byTier.set(item.tier, (byTier.get(item.tier) ?? 0) + 1);
      expect(getNode(item.primaryNodeId), `valid primaryNodeId ${item.primaryNodeId}`).toBeDefined();
      for (const req of item.requiredNodeIds) {
        expect(getNode(req), `valid requiredNodeId ${req}`).toBeDefined();
      }
    }
    expect(byTier.get(4)).toBe(4);
    expect(byTier.get(5)).toBe(5);
    expect(byTier.get(6)).toBe(5);
    expect(byTier.get(7)).toBe(5);
    expect(byTier.get(8)).toBe(4);
    expect(byTier.get(9)).toBe(5);
  });

  it.each(WAVE13_MULTISTEP_CATALOG)(
    "stress-tests $slug (Tier $tier) across 25 seeds x 3 parts (75 live parts)",
    (meta) => {
      const expectedLabels = ["a", "b", "c"] as const;
      const setups = new Set<string>();
      const answersByPart = [new Set<string>(), new Set<string>(), new Set<string>()];

      for (let seed = 1; seed <= 25; seed += 1) {
        const task = generateMultistepTask(meta.slug, seed * 197 + meta.tier * 61);
        expect(task, `${meta.slug} should resolve`).not.toBeNull();
        const t = task!;
        const tag = `${meta.slug} seed=${seed}`;

        expect(t.setup.includes("$"), `${tag}: setup has inline LaTeX`).toBe(true);
        assertValidMathText(t.setup, `${tag}.setup`);
        setups.add(t.setup);
        expect(t.parts).toHaveLength(3);

        t.parts.forEach((part, idx) => {
          const pTag = `${tag}.part(${expectedLabels[idx]})`;
          expect(part.label).toBe(expectedLabels[idx]);
          expect(part.title.trim().length, `${pTag}: non-empty title`).toBeGreaterThan(0);
          expect(part.prompt.includes("$"), `${pTag}: prompt has inline LaTeX`).toBe(true);
          assertValidMathText(part.prompt, `${pTag}.prompt`);
          assertValidMathText(part.hint, `${pTag}.hint`);
          assertValidMathText(part.carryForwardNote, `${pTag}.carryForwardNote`);
          expect(part.steps.length, `${pTag}: non-empty steps`).toBeGreaterThanOrEqual(1);
          part.steps.forEach((s, sIdx) => assertValidMathText(s, `${pTag}.step[${sIdx}]`));

          expect(part.answer.includes("$"), `${pTag}: no $ in answer`).toBe(false);
          expect(
            part.acceptableAnswers.includes(part.answer),
            `${pTag}: acceptableAnswers includes answer`,
          ).toBe(true);
          expect(
            checkMathAnswer(part.answer, part.answer, part.acceptableAnswers, part.formatConstraint),
            `${pTag}: canonical answer "${part.answer}" must self-grade true`,
          ).toBe(true);

          expect(part.mistakePatterns.length, `${pTag}: >= 1 mistakePattern`).toBeGreaterThanOrEqual(
            1,
          );
          for (const mp of part.mistakePatterns) {
            expect(mp.id.trim().length, `${pTag}: mistakePattern id`).toBeGreaterThan(0);
            expect(/\d/.test(mp.diagnosis), `${pTag}: digit leak in "${mp.diagnosis}"`).toBe(false);
            expect(mp.answer.includes("$"), `${pTag}: no $ in mistake answer`).toBe(false);
            expect(
              checkMathAnswer(mp.answer, part.answer, part.acceptableAnswers, part.formatConstraint),
              `${pTag}: mistakePattern "${mp.id}" ("${mp.answer}") must grade false for "${part.answer}"`,
            ).toBe(false);
            assertValidMathText(mp.diagnosis, `${pTag}.mp.${mp.id}`);
          }

          answersByPart[idx]!.add(part.answer);
        });
      }

      expect(setups.size, `${meta.slug}: varied setups`).toBeGreaterThanOrEqual(3);
      for (let idx = 0; idx < 3; idx += 1) {
        expect(
          answersByPart[idx]!.size,
          `${meta.slug} Part (${expectedLabels[idx]}): >= 3 distinct answers`,
        ).toBeGreaterThanOrEqual(3);
      }

      const base = generateMultistepTask(meta.slug, 101)!;
      const fresh = generateFreshMultistepVariation(base, 101);
      expect(fresh.setup !== base.setup || fresh.parts[0].answer !== base.parts[0].answer).toBe(
        true,
      );
    },
  );
});
