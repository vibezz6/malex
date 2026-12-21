#!/usr/bin/env node
/**
 * Wave 12 Local Results Verifier & Extractor
 *
 * Reads scripts/colab-factory/out/wave_12_results.jsonl, summarizes Track 12A
 * (4 Remaining Tier VIII Transfer Hubs -> 100% Tiers I–VIII), Track 12B
 * (6 Foundations -> Calculus 1 Cross-Tier Bridges -> 15 total / 100% Core Calc 1),
 * and Track 12C (7 Remaining Tier IX Transfer Hubs -> 100% Tiers I–IX Spine),
 * writes scripts/colab-factory/out/wave_12_verification_report.md, and when passed
 * `--extract` writes modules into `wave12Transfer/` and `wave12Bridges/`.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const outDir = join(here, "out");
const resultsPath = join(outDir, "wave_12_results.jsonl");
const reportPath = join(outDir, "wave_12_verification_report.md");
const transferDir = join(root, "src/features/deltamu/wave12Transfer");
const bridgesDir = join(root, "src/features/deltamu/wave12Bridges");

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
    console.error(`Missing ${resultsPath}. Download wave_12_results.jsonl from Drive first.`);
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
  const trackA = records.filter((r) => r.type === "wave12-tier8-transfer-generator");
  const trackB = records.filter((r) => r.type === "wave12-calc1-bridge-generator");
  const trackC = records.filter((r) => r.type === "wave12-tier9-transfer-generator");
  const vA = trackA.filter((r) => r.ok && r.ts_verified).length;
  const vB = trackB.filter((r) => r.ok && r.ts_verified).length;
  const vC = trackC.filter((r) => r.ok && r.ts_verified).length;

  const report = [
    "# Wave 12 Colab Subagent Verification Report (100% Tiers I–IX Spine + 6 Calc 1 Bridges)",
    "",
    `- **Source:** \`${resultsPath}\``,
    `- **Total Jobs Recorded:** ${records.length} / 17 (12A Tier VIII: ${trackA.length}/4 | 12B Calc 1 Bridges: ${trackB.length}/6 | 12C Tier IX: ${trackC.length}/7)`,
    `- **Live Verified (\`tsc + eslint + vitest + checkMathAnswer + katex\`):** ${vA + vB + vC} / ${records.length} (12A: ${vA}/${trackA.length} | 12B: ${vB}/${trackB.length} | 12C: ${vC}/${trackC.length})`,
    "",
    ...section("Track 12A — 4 Remaining Tier VIII Hubs (100% Tiers I–VIII)", trackA),
    ...section("Track 12B — 6 Cross-Tier Foundations → Calculus 1 Bridges (15 Total)", trackB),
    ...section("Track 12C — 7 Remaining Tier IX Hubs (100% Tiers I–IX Spine)", trackC),
  ];

  mkdirSync(outDir, { recursive: true });
  writeFileSync(reportPath, report.join("\n"), "utf8");
  console.log(
    `Wave 12 Summary: ${vA}/${trackA.length} T8 | ${vB}/${trackB.length} Bridges | ${vC}/${trackC.length} T9 (${records.length}/17 total).`,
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
    console.log(`Extracted ${count} Wave 12 transfer generators into ${transferDir}`);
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
    console.log(`Extracted ${count} Wave 12B Calculus 1 bridges into ${bridgesDir}`);
  }
}

main();
