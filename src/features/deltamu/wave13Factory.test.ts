import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildWave13Jobs } from "../../../scripts/colab-factory/export-wave13-jobs.mjs";
import {
  checkModuleHygiene,
  verifyAndIngestWave13,
} from "../../../scripts/colab-factory/verify-wave13-results.mjs";
import { WAVE13_MULTISTEP_SPECS } from "../../../scripts/colab-factory/wave13-specs.mjs";

describe("Wave 13 Colab Factory Exporter & Local Verifier/Ingestor", () => {
  it("builds 28 verified Tiers IV–IX Multistep synthesis jobs using Wave 12 string-concatenation tex() pattern", () => {
    const jobs = buildWave13Jobs();
    expect(jobs).toHaveLength(28);

    const byTier = new Map<number, number>();
    for (const job of jobs) {
      expect(job.tier).toBeGreaterThanOrEqual(4);
      expect(job.tier).toBeLessThanOrEqual(9);
      byTier.set(job.tier, (byTier.get(job.tier) ?? 0) + 1);
      expect(job.target_subdir).toBe("src/features/deltamu/wave13Multistep");
      expect(job.harness_ts).toContain(job.export_name);
      expect(job.messages[0]!.content).toContain('function tex(math: string): string');
      expect(job.messages[1]!.content).toContain('"..." + tex("...") + "..."');
    }

    expect(byTier.get(4)).toBe(4);
    expect(byTier.get(5)).toBe(5);
    expect(byTier.get(6)).toBe(5);
    expect(byTier.get(7)).toBe(5);
    expect(byTier.get(8)).toBe(4);
    expect(byTier.get(9)).toBe(5);
  });

  it("verifies results, rejects unhygienic code, and generates bundle-isolated catalog.ts + index.ts on --extract", () => {
    const work = mkdtempSync(join(tmpdir(), "malex-wave13-test-"));
    try {
      const spec0 = WAVE13_MULTISTEP_SPECS[0]!;
      const spec1 = WAVE13_MULTISTEP_SPECS[1]!;

      const validModuleTs = `import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

export function ${spec0.exportName}(tools: CalcExpansionTools): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const v = tools.randInt(rng, 2, 5);
    return {
      setup: "Setup $" + v + "$",
      parts: [
        { label: "a", title: "A", prompt: "Find $" + v + "$", answer: String(v), acceptableAnswers: [String(v)], hint: "H", steps: ["S"], mistakePatterns: [{ id: "m1", answer: "0", diagnosis: "Zero check." }], carryForwardNote: "A" },
        { label: "b", title: "B", prompt: "Find $" + v + "$", answer: String(v), acceptableAnswers: [String(v)], hint: "H", steps: ["S"], mistakePatterns: [{ id: "m2", answer: "0", diagnosis: "Zero check." }], carryForwardNote: "B" },
        { label: "c", title: "C", prompt: "Find $" + v + "$", answer: String(v), acceptableAnswers: [String(v)], hint: "H", steps: ["S"], mistakePatterns: [{ id: "m3", answer: "0", diagnosis: "Zero check." }], carryForwardNote: "C" },
      ],
    };
  };
}
`;
      const badModuleTs = `export function ${spec1.exportName}() { return Math.random(); }`;

      expect(checkModuleHygiene(validModuleTs, spec0)).toEqual([]);
      expect(checkModuleHygiene(badModuleTs, spec1).length).toBeGreaterThan(0);

      const resultsPath = join(work, "wave_13_results.jsonl");
      const reportPath = join(work, "wave_13_verification_report.md");
      const outDir = join(work, "wave13Multistep");

      writeFileSync(
        resultsPath,
        [
          JSON.stringify({
            job_id: spec0.jobId,
            type: spec0.type,
            tier: spec0.tier,
            ok: true,
            ts_verified: true,
            tsc_ok: true,
            eslint_ok: true,
            vitest_ok: true,
            attempts: 1,
            seconds: 42,
            result: {
              fileName: spec0.fileName,
              exportName: spec0.exportName,
              moduleTs: validModuleTs,
            },
          }),
          JSON.stringify({
            job_id: spec1.jobId,
            type: spec1.type,
            tier: spec1.tier,
            ok: true,
            ts_verified: true,
            tsc_ok: true,
            eslint_ok: true,
            vitest_ok: true,
            attempts: 1,
            seconds: 12,
            result: {
              fileName: spec1.fileName,
              exportName: spec1.exportName,
              moduleTs: badModuleTs,
            },
          }),
        ].join("\n") + "\n",
        "utf8",
      );

      const summary = verifyAndIngestWave13({
        resultsPath,
        reportPath,
        targetDir: outDir,
        extract: true,
      });

      expect(summary.totalRecorded).toBe(2);
      expect(summary.extractedCount).toBe(1);
      expect(summary.rejected).toHaveLength(1);
      expect(summary.rejected[0]!.jobId).toBe(spec1.jobId);

      const catalogTs = readFileSync(join(outDir, "catalog.ts"), "utf8");
      expect(catalogTs).toContain(spec0.slug);
      expect(catalogTs).not.toContain(spec0.exportName);
      expect(catalogTs).not.toContain("./msT4");

      const indexTs = readFileSync(join(outDir, "index.ts"), "utf8");
      expect(indexTs).toContain(`import { ${spec0.exportName} }`);
      expect(indexTs).toContain("export function registerWave13MultistepTasks");

      const reportMd = readFileSync(reportPath, "utf8");
      expect(reportMd).toContain("Wave 13 Colab Subagent Verification Report");
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  });
});
