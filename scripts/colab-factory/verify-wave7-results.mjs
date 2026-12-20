#!/usr/bin/env node
/**
 * Wave 7 Local Results Verifier & Extractor
 *
 * Reads scripts/colab-factory/out/wave7_results.jsonl, summarizes Track 7A
 * (11 Final Concept Lab *LabMath.ts engines -> 90/90 = 100% coverage) and Track 7B
 * (9 Foundations -> Calculus 1 Tier Sentinel Synthesis Boss Generators),
 * writes scripts/colab-factory/out/wave7_verification_report.md, and when
 * passed `--extract` writes verified/generated `.ts` modules into:
 *   - `src/features/deltamu/wave7Labs/`
 *   - `src/features/deltamu/wave7Sentinels/`
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const outDir = join(here, "out");
const resultsPath = join(outDir, "wave7_results.jsonl");
const reportPath = join(outDir, "wave7_verification_report.md");
const labsExtractDir = join(root, "src/features/deltamu/wave7Labs");
const sentinelsExtractDir = join(root, "src/features/deltamu/wave7Sentinels");

const shouldExtract = process.argv.includes("--extract");

function main() {
  if (!existsSync(resultsPath)) {
    console.error(`Missing ${resultsPath}. Download wave7_results.jsonl from Drive first.`);
    process.exit(1);
  }

  const lines = readFileSync(resultsPath, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const byJob = new Map();
  for (const line of lines) {
    const rec = JSON.parse(line);
    if (rec?.job_id) byJob.set(rec.job_id, rec);
  }

  const records = [...byJob.values()];
  const labs = records.filter((r) => r.type === "wave7-lab-engine");
  const sentinels = records.filter((r) => r.type === "wave7-sentinel-generator");
  const verifiedLabs = labs.filter((r) => r.ok && r.ts_verified);
  const verifiedSentinels = sentinels.filter((r) => r.ok && r.ts_verified);

  const report = [
    "# Wave 7 Colab Subagent Verification Report (Final 11 Labs + 9 Foundations -> Calculus 1 Sentinels)",
    "",
    `- **Source:** \`${resultsPath}\``,
    `- **Total Jobs Recorded:** ${records.length} / 20 (7A Labs: ${labs.length}/11 | 7B Sentinels: ${sentinels.length}/9)`,
    `- **Track 7A Live Verified (\`tsc + eslint + vitest + katex\`):** ${verifiedLabs.length} / ${labs.length}`,
    `- **Track 7B Live Verified (\`tsc + eslint + vitest + checkMathAnswer + katex\`):** ${verifiedSentinels.length} / ${sentinels.length}`,
    "",
    "## Track 7A — Final 11 Concept Lab Engines (90/90 = 100% Coverage)",
    "",
    "| Job ID | File | Status | TSC | ESLint | Vitest | Attempts | Seconds |",
    "|---|---|---|---:|---:|---:|---:|---:|",
  ];

  for (const r of labs) {
    const file = r.result?.fileName ?? "-";
    const st = r.ok && r.ts_verified ? "VERIFIED" : r.ok ? "POLISH" : "FAIL";
    report.push(
      `| \`${r.job_id}\` | \`${file}\` | ${st} | ${r.tsc_ok ? "OK" : "NO"} | ${r.eslint_ok ? "OK" : "NO"} | ${r.vitest_ok ? "OK" : "NO"} | ${r.attempts ?? "-"} | ${r.seconds ?? 0}s |`,
    );
  }

  report.push(
    "",
    "## Track 7B — Tiers 1-9 Foundations -> Calculus 1 Sentinel Synthesis Boss Generators",
    "",
    "| Job ID | File | Status | TSC | ESLint | Vitest | Attempts | Seconds |",
    "|---|---|---|---:|---:|---:|---:|---:|",
  );

  for (const r of sentinels) {
    const file = r.result?.fileName ?? "-";
    const st = r.ok && r.ts_verified ? "VERIFIED" : r.ok ? "POLISH" : "FAIL";
    report.push(
      `| \`${r.job_id}\` | \`${file}\` | ${st} | ${r.tsc_ok ? "OK" : "NO"} | ${r.eslint_ok ? "OK" : "NO"} | ${r.vitest_ok ? "OK" : "NO"} | ${r.attempts ?? "-"} | ${r.seconds ?? 0}s |`,
    );
  }

  mkdirSync(outDir, { recursive: true });
  writeFileSync(reportPath, report.join("\n") + "\n", "utf8");
  console.log(
    `Wave 7 Summary: ${verifiedLabs.length}/${labs.length} labs verified | ${verifiedSentinels.length}/${sentinels.length} sentinels verified (${records.length}/20 total).`,
  );
  console.log(`Report saved to ${reportPath}`);

  if (shouldExtract) {
    mkdirSync(labsExtractDir, { recursive: true });
    mkdirSync(sentinelsExtractDir, { recursive: true });
    let extractedLabs = 0;
    let extractedSentinels = 0;

    for (const r of labs) {
      const code = r.result?.moduleTs ?? r.result?.generatorTs;
      const fileName = r.result?.fileName;
      if (!code || !fileName) continue;
      writeFileSync(join(labsExtractDir, fileName), code.trim() + "\n", "utf8");
      extractedLabs += 1;
    }

    for (const r of sentinels) {
      const code = r.result?.moduleTs ?? r.result?.generatorTs;
      const fileName = r.result?.fileName;
      if (!code || !fileName) continue;
      writeFileSync(join(sentinelsExtractDir, fileName), code.trim() + "\n", "utf8");
      extractedSentinels += 1;
    }

    console.log(`Extracted ${extractedLabs} Track 7A lab engines into ${labsExtractDir}`);
    console.log(`Extracted ${extractedSentinels} Track 7B sentinel generators into ${sentinelsExtractDir}`);
  }
}

main();
