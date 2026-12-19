import { describe, expect, it } from "vitest";
import katex from "katex";
import { generateProblem } from "./generators";

function assertCleanKatex(text: string, label: string) {
  let i = 0;
  while (i < text.length) {
    if (text[i] === "$") {
      const end = text.indexOf("$", i + 1);
      expect(end, `${label}: balanced $ in "${text}"`).toBeGreaterThan(i);
      const expr = text.slice(i + 1, end);
      expect(() =>
        katex.renderToString(expr, { throwOnError: true, strict: "ignore" }),
      ).not.toThrow();
      i = end + 1;
    } else {
      i += 1;
    }
  }
}

describe("Wave 1 Colab audit generator fixes", () => {
  it("integers-negatives warmup never produces grammar bug 'move $1$ units'", () => {
    for (let seed = 1; seed <= 120; seed += 1) {
      const p = generateProblem("integers-negatives", seed, 1);
      expect(p.prompt).not.toContain("move $1$ units");
      const m = p.prompt.match(/move \$(\d+)\$ units/);
      expect(m, p.prompt).toBeTruthy();
      expect(Number(m?.[1])).toBeGreaterThanOrEqual(2);
      assertCleanKatex(p.prompt, `int-w-${seed}`);
    }
  });

  it("integers-negatives mastery diagnoses dropped negative sign when crossing zero", () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const p = generateProblem("integers-negatives", seed, 3);
      const expectedAbs = String(Math.abs(Number(p.answer)));
      const slip = p.mistakePatterns?.find((m) => m.id === "dropped-negative-sign");
      expect(slip, `seed ${seed}`).toBeDefined();
      expect(slip?.answer).toBe(expectedAbs);
      assertCleanKatex(slip?.diagnosis ?? "", `int-m-${seed}`);
    }
  });

  it("multi-digit-ops warmup uses explicit tens+ones partial products and mastery shows regrouping steps", () => {
    let sawMulWarmup = false;
    let sawSubMastery = false;
    let sawAcrossZero = false;

    for (let seed = 1; seed <= 250; seed += 1) {
      const warm = generateProblem("multi-digit-ops", seed, 1);
      if (warm.patternId === "multi-digit-multiply-small") {
        sawMulWarmup = true;
        expect(warm.steps[0]).toContain("Split");
        expect(warm.steps[1]).toContain("Add partial products");
        warm.steps.forEach((s) => assertCleanKatex(s, `mul-w-${seed}`));
      }

      const hard = generateProblem("multi-digit-ops", seed, 3);
      if (hard.patternId === "multi-digit-subtract-regroup") {
        sawSubMastery = true;
        expect(hard.steps.length).toBeGreaterThanOrEqual(3);
        expect(hard.steps[0]).toContain("Borrow");
        if (hard.steps[0]?.includes("across zero")) sawAcrossZero = true;
        hard.steps.forEach((s) => assertCleanKatex(s, `sub-m-${seed}`));
      }
    }

    expect(sawMulWarmup).toBe(true);
    expect(sawSubMastery).toBe(true);
    expect(sawAcrossZero).toBe(true);
  });

  it("order-of-ops mastery diagnoses squared-second-term-only and subtracted-before-squaring", () => {
    let sawSecondTerm = false;
    let sawSubBeforeSq = false;
    for (let seed = 1; seed <= 80; seed += 1) {
      const p = generateProblem("order-of-ops", seed, 3);
      if (p.mistakePatterns?.some((m) => m.id === "squared-second-term-only")) {
        sawSecondTerm = true;
      }
      if (p.mistakePatterns?.some((m) => m.id === "subtracted-before-squaring")) {
        sawSubBeforeSq = true;
      }
      p.mistakePatterns?.forEach((m) => assertCleanKatex(m.diagnosis, `ooo-${seed}-${m.id}`));
    }
    expect(sawSecondTerm).toBe(true);
    expect(sawSubBeforeSq).toBe(true);
  });
});
