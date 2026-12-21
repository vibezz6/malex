#!/usr/bin/env node
/**
 * Wave 9 Local Results Verifier & Extractor
 *
 * Reads scripts/colab-factory/out/wave9_results.jsonl, summarizes Track 9A
 * (14 Foundations -> Precalculus Reverse-Transfer Hubs, Tiers 1..8) and
 * Track 9B (6 Tier IX Calculus 1 Conceptual & Reverse-Transfer Hubs),
 * writes scripts/colab-factory/out/wave9_verification_report.md, and when
 * passed `--extract` (or `--extract-foundations` / `--extract-calc1`) writes
 * generated `.ts` modules into `src/features/deltamu/wave9Transfer/`.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const outDir = join(here, "out");
const resultsPath = join(outDir, "wave9_results.jsonl");
const reportPath = join(outDir, "wave9_verification_report.md");
const extractDir = join(root, "src/features/deltamu/wave9Transfer");

const extractAll = process.argv.includes("--extract");
const extractFoundations = extractAll || process.argv.includes("--extract-foundations");
const extractCalc1 = extractAll || process.argv.includes("--extract-calc1");

function main() {
  if (!existsSync(resultsPath)) {
    console.error(`Missing ${resultsPath}. Download wave9_results.jsonl from Drive first.`);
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
  const track9A = records.filter((r) => r.type === "wave9-transfer-generator");
  const track9B = records.filter((r) => r.type === "wave9-calc1-transfer-generator");
  const verified9A = track9A.filter((r) => r.ok && r.ts_verified);
  const verified9B = track9B.filter((r) => r.ok && r.ts_verified);

  const report = [
    "# Wave 9 Colab Subagent Verification Report (14 Tiers I–VIII + 6 Tier IX Calculus 1 Reverse-Transfer Hubs)",
    "",
    `- **Source:** \`${resultsPath}\``,
    `- **Total Jobs Recorded:** ${records.length} / 20 (9A Tiers I–VIII: ${track9A.length}/14 | 9B Tier IX Calc 1: ${track9B.length}/6)`,
    `- **Track 9A Live Verified (\`tsc + eslint + vitest + checkMathAnswer + katex\`):** ${verified9A.length} / ${track9A.length}`,
    `- **Track 9B Live Verified (\`tsc + eslint + vitest + checkMathAnswer + katex\`):** ${verified9B.length} / ${track9B.length}`,
    "",
    "## Track 9A — 14 Foundations -> Precalculus Reverse-Transfer Hubs (Tiers 1–8)",
    "",
    "| Job ID | File | Status | TSC | ESLint | Vitest | Attempts | Seconds |",
    "|---|---|---|---:|---:|---:|---:|---:|",
  ];

  for (const r of track9A) {
    const file = r.result?.fileName ?? "-";
    const st = r.ok && r.ts_verified ? "VERIFIED" : r.ok ? "POLISH" : "FAIL";
    report.push(
      `| \`${r.job_id}\` | \`${file}\` | ${st} | ${r.tsc_ok ? "OK" : "NO"} | ${r.eslint_ok ? "OK" : "NO"} | ${r.vitest_ok ? "OK" : "NO"} | ${r.attempts ?? "-"} | ${r.seconds ?? 0}s |`,
    );
  }

  report.push(
    "",
    "## Track 9B — 6 Tier IX Calculus 1 Conceptual & Reverse-Transfer Hubs",
    "",
    "| Job ID | File | Status | TSC | ESLint | Vitest | Attempts | Seconds |",
    "|---|---|---|---:|---:|---:|---:|---:|",
  );

  for (const r of track9B) {
    const file = r.result?.fileName ?? "-";
    const st = r.ok && r.ts_verified ? "VERIFIED" : r.ok ? "POLISH" : "FAIL";
    report.push(
      `| \`${r.job_id}\` | \`${file}\` | ${st} | ${r.tsc_ok ? "OK" : "NO"} | ${r.eslint_ok ? "OK" : "NO"} | ${r.vitest_ok ? "OK" : "NO"} | ${r.attempts ?? "-"} | ${r.seconds ?? 0}s |`,
    );
  }

  mkdirSync(outDir, { recursive: true });
  writeFileSync(reportPath, report.join("\n") + "\n", "utf8");
  console.log(
    `Wave 9 Summary: ${verified9A.length}/${track9A.length} Track 9A verified | ${verified9B.length}/${track9B.length} Track 9B Calc 1 verified (${records.length}/20 total).`,
  );
  console.log(`Report saved to ${reportPath}`);

  if (extractFoundations || extractCalc1) {
    mkdirSync(extractDir, { recursive: true });
    let count = 0;
    const toExtract = [
      ...(extractFoundations ? track9A : []),
      ...(extractCalc1 ? track9B : []),
    ];
    for (const r of toExtract) {
      const code = r.result?.moduleTs ?? r.result?.generatorTs;
      const fileName = r.result?.fileName;
      if (!code || !fileName) continue;
      writeFileSync(join(extractDir, fileName), code.trim() + "\n", "utf8");
      count += 1;
    }
    console.log(`Extracted ${count} Wave 9 transfer generators into ${extractDir}`);
  }
}

main();
