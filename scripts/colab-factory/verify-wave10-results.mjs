#!/usr/bin/env node
/**
 * Wave 10 Local Results Verifier & Extractor
 *
 * Reads scripts/colab-factory/out/wave_10_results.jsonl, summarizes Track 10A
 * (3 Tier IX Calculus 1 Reverse-Transfer Hubs), Track 10B (3 Foundations -> Calc 1
 * Bridges), and Track 10C (14 Tiers I..VII Spine Reverse-Transfer Hubs), writes
 * scripts/colab-factory/out/wave_10_verification_report.md, and when passed
 * `--extract` writes modules into `wave10Transfer/` and `wave10Bridges/`.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const outDir = join(here, "out");
const resultsPath = join(outDir, "wave_10_results.jsonl");
const reportPath = join(outDir, "wave_10_verification_report.md");
const transferDir = join(root, "src/features/deltamu/wave10Transfer");
const bridgesDir = join(root, "src/features/deltamu/wave10Bridges");

const extractAll = process.argv.includes("--extract");
const extractTransfer = extractAll || process.argv.includes("--extract-transfer");
const extractBridges = extractAll || process.argv.includes("--extract-bridges");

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
    console.error(`Missing ${resultsPath}. Download wave_10_results.jsonl from Drive first.`);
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
  const trackA = records.filter((r) => r.type === "wave10-calc1-transfer-generator");
  const trackB = records.filter((r) => r.type === "wave10-bridge-generator");
  const trackC = records.filter((r) => r.type === "wave10-transfer-generator");
  const vA = trackA.filter((r) => r.ok && r.ts_verified).length;
  const vB = trackB.filter((r) => r.ok && r.ts_verified).length;
  const vC = trackC.filter((r) => r.ok && r.ts_verified).length;

  const report = [
    "# Wave 10 Colab Subagent Verification Report (100% Calc 1 + 3 Calc Bridges + 14 Spine Hubs)",
    "",
    `- **Source:** \`${resultsPath}\``,
    `- **Total Jobs Recorded:** ${records.length} / 20 (10A Calc 1: ${trackA.length}/3 | 10B Bridges: ${trackB.length}/3 | 10C Spine: ${trackC.length}/14)`,
    `- **Live Verified (\`tsc + eslint + vitest + checkMathAnswer + katex\`):** ${vA + vB + vC} / ${records.length} (10A: ${vA}/${trackA.length} | 10B: ${vB}/${trackB.length} | 10C: ${vC}/${trackC.length})`,
    "",
    ...section("Track 10A — 3 Remaining Tier IX Calculus 1 Reverse-Transfer Hubs", trackA),
    ...section("Track 10B — 3 Cross-Tier Foundations -> Calculus 1 Bridges", trackB),
    ...section("Track 10C — 14 Tiers I–VII Foundations -> Algebra II Reverse-Transfer Hubs", trackC),
  ];

  mkdirSync(outDir, { recursive: true });
  writeFileSync(reportPath, report.join("\n"), "utf8");
  console.log(
    `Wave 10 Summary: ${vA}/${trackA.length} Calc1 | ${vB}/${trackB.length} Bridges | ${vC}/${trackC.length} Spine (${records.length}/20 total).`,
  );
  console.log(`Report saved to ${reportPath}`);

  if (extractTransfer) {
    mkdirSync(transferDir, { recursive: true });
    let count = 0;
    for (const r of [...trackA, ...trackC]) {
      const code = r.result?.moduleTs ?? r.result?.generatorTs;
      const fileName = r.result?.fileName;
      if (!code || !fileName) continue;
      writeFileSync(join(transferDir, fileName), code.trim() + "\n", "utf8");
      count += 1;
    }
    console.log(`Extracted ${count} Wave 10 transfer generators into ${transferDir}`);
  }

  if (extractBridges) {
    mkdirSync(bridgesDir, { recursive: true });
    let count = 0;
    for (const r of trackB) {
      const code = r.result?.moduleTs ?? r.result?.generatorTs;
      const fileName = r.result?.fileName;
      if (!code || !fileName) continue;
      writeFileSync(join(bridgesDir, fileName), code.trim() + "\n", "utf8");
      count += 1;
    }
    console.log(`Extracted ${count} Wave 10B Calculus 1 bridges into ${bridgesDir}`);
  }
}

main();
