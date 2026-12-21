#!/usr/bin/env node
/**
 * Wave 11 Local Results Verifier & Extractor
 *
 * Reads scripts/colab-factory/out/wave_11_results.jsonl, summarizes Track 11A
 * (10 Tiers II-VI Foundations/Alg1/Geom Hubs), Track 11B (4 Tier VII Alg II Hubs),
 * and Track 11C (3 Core Precalc + 3 Core Calc 1 Hubs), writes
 * scripts/colab-factory/out/wave_11_verification_report.md, and when passed
 * `--extract` writes all modules into `src/features/deltamu/wave11Transfer/`.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const outDir = join(here, "out");
const resultsPath = join(outDir, "wave_11_results.jsonl");
const reportPath = join(outDir, "wave_11_verification_report.md");
const transferDir = join(root, "src/features/deltamu/wave11Transfer");

const extractAll = process.argv.includes("--extract");

function section(title, rows) {
  const out = [
    `## ${title}`,
    "",
    "| Job ID | File | Status | TSC | ESLint | Vitest | Attempts | Seconds |",
    "|---|---|---|---:|---:|---:|---:|---:|",
  ];
  for (const r of rows) {
    const file = r.result?.fileName ?? "-";
    const st = r.ok && r.ts_verified ? "VERIFIED" : r.ok ? "POLISH" : "FAIL";
    out.push(
      `| \`${r.job_id}\` | \`${file}\` | ${st} | ${r.tsc_ok ? "OK" : "NO"} | ${r.eslint_ok ? "OK" : "NO"} | ${r.vitest_ok ? "OK" : "NO"} | ${r.attempts ?? "-"} | ${r.seconds ?? 0}s |`,
    );
  }
  out.push("");
  return out;
}

function main() {
  if (!existsSync(resultsPath)) {
    console.error(`Missing ${resultsPath}. Download wave_11_results.jsonl from Drive first.`);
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
  const trackA = records.filter((r) => r.type === "wave11-foundations-transfer-generator");
  const trackB = records.filter((r) => r.type === "wave11-alg2-transfer-generator");
  const trackC = records.filter((r) => r.type === "wave11-precalc-calc1-transfer-generator");
  const vA = trackA.filter((r) => r.ok && r.ts_verified).length;
  const vB = trackB.filter((r) => r.ok && r.ts_verified).length;
  const vC = trackC.filter((r) => r.ok && r.ts_verified).length;

  const report = [
    "# Wave 11 Colab Subagent Verification Report (100% Tiers I-VII + Core Precalc & Calc 1)",
    "",
    `- **Source:** \`${resultsPath}\``,
    `- **Total Jobs Recorded:** ${records.length} / 20 (11A Tiers II-VI: ${trackA.length}/10 | 11B Tier VII: ${trackB.length}/4 | 11C Precalc/Calc1: ${trackC.length}/6)`,
    `- **Live Verified (\`tsc + eslint + vitest + checkMathAnswer + katex\`):** ${vA + vB + vC} / ${records.length} (11A: ${vA}/${trackA.length} | 11B: ${vB}/${trackB.length} | 11C: ${vC}/${trackC.length})`,
    "",
    ...section("Track 11A — 10 Remaining Tiers II–VI Foundations, Algebra I & Geometry Hubs", trackA),
    ...section("Track 11B — 4 Remaining Tier VII Algebra II Hubs", trackB),
    ...section("Track 11C — 3 Core Precalculus/Trig Tier VIII + 3 Core Calculus 1 Tier IX Hubs", trackC),
  ];

  mkdirSync(outDir, { recursive: true });
  writeFileSync(reportPath, report.join("\n"), "utf8");
  console.log(
    `Wave 11 Summary: ${vA}/${trackA.length} T2-T6 | ${vB}/${trackB.length} T7 | ${vC}/${trackC.length} Precalc/Calc1 (${records.length}/20 total).`,
  );
  console.log(`Report saved to ${reportPath}`);

  if (extractAll) {
    mkdirSync(transferDir, { recursive: true });
    let count = 0;
    for (const r of [...trackA, ...trackB, ...trackC]) {
      const code = r.result?.moduleTs ?? r.result?.generatorTs;
      const fileName = r.result?.fileName;
      if (!code || !fileName) continue;
      writeFileSync(join(transferDir, fileName), code.trim() + "\n", "utf8");
      count += 1;
    }
    console.log(`Extracted ${count} Wave 11 transfer generators into ${transferDir}`);
  }
}

main();
