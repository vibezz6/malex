#!/usr/bin/env node
/**
 * Wave 8 Local Results Verifier & Extractor
 *
 * Reads scripts/colab-factory/out/wave8_results.jsonl, summarizes Track 8A
 * (14 Reverse-Transfer & Conceptual Mastery Hub Generators, Tiers 1..8) and
 * Track 8B (6 Cross-Tier Foundations -> Calculus 1 Bridge Generators, Tier 9),
 * writes scripts/colab-factory/out/wave8_verification_report.md, and when
 * passed `--extract` (or `--extract-transfer` / `--extract-bridges`) writes
 * generated `.ts` modules into:
 *   - `src/features/deltamu/wave8Transfer/`
 *   - `src/features/deltamu/wave8Bridges/`
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const outDir = join(here, "out");
const resultsPath = join(outDir, "wave8_results.jsonl");
const reportPath = join(outDir, "wave8_verification_report.md");
const transferExtractDir = join(root, "src/features/deltamu/wave8Transfer");
const bridgesExtractDir = join(root, "src/features/deltamu/wave8Bridges");

const extractAll = process.argv.includes("--extract");
const extractTransfer = extractAll || process.argv.includes("--extract-transfer");
const extractBridges = extractAll || process.argv.includes("--extract-bridges");

function main() {
  if (!existsSync(resultsPath)) {
    console.error(`Missing ${resultsPath}. Download wave8_results.jsonl from Drive first.`);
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
  const transfer = records.filter((r) => r.type === "wave8-transfer-generator");
  const bridges = records.filter((r) => r.type === "wave8-bridge-generator");
  const verifiedTransfer = transfer.filter((r) => r.ok && r.ts_verified);
  const verifiedBridges = bridges.filter((r) => r.ok && r.ts_verified);

  const report = [
    "# Wave 8 Colab Subagent Verification Report (14 Reverse-Transfer Hubs + 6 Calculus 1 Bridges)",
    "",
    `- **Source:** \`${resultsPath}\``,
    `- **Total Jobs Recorded:** ${records.length} / 20 (8A Transfer: ${transfer.length}/14 | 8B Bridges: ${bridges.length}/6)`,
    `- **Track 8A Live Verified (\`tsc + eslint + vitest + checkMathAnswer + katex\`):** ${verifiedTransfer.length} / ${transfer.length}`,
    `- **Track 8B Live Verified (\`tsc + eslint + vitest + checkMathAnswer + katex\`):** ${verifiedBridges.length} / ${bridges.length}`,
    "",
    "## Track 8A — 14 Reverse-Transfer & Conceptual Mastery Generators (Tiers 1–8)",
    "",
    "| Job ID | File | Status | TSC | ESLint | Vitest | Attempts | Seconds |",
    "|---|---|---|---:|---:|---:|---:|---:|",
  ];

  for (const r of transfer) {
    const file = r.result?.fileName ?? "-";
    const st = r.ok && r.ts_verified ? "VERIFIED" : r.ok ? "POLISH" : "FAIL";
    report.push(
      `| \`${r.job_id}\` | \`${file}\` | ${st} | ${r.tsc_ok ? "OK" : "NO"} | ${r.eslint_ok ? "OK" : "NO"} | ${r.vitest_ok ? "OK" : "NO"} | ${r.attempts ?? "-"} | ${r.seconds ?? 0}s |`,
    );
  }

  report.push(
    "",
    "## Track 8B — 6 Cross-Tier Foundations -> Calculus 1 Bridge Generators (Tier 9)",
    "",
    "| Job ID | File | Status | TSC | ESLint | Vitest | Attempts | Seconds |",
    "|---|---|---|---:|---:|---:|---:|---:|",
  );

  for (const r of bridges) {
    const file = r.result?.fileName ?? "-";
    const st = r.ok && r.ts_verified ? "VERIFIED" : r.ok ? "POLISH" : "FAIL";
    report.push(
      `| \`${r.job_id}\` | \`${file}\` | ${st} | ${r.tsc_ok ? "OK" : "NO"} | ${r.eslint_ok ? "OK" : "NO"} | ${r.vitest_ok ? "OK" : "NO"} | ${r.attempts ?? "-"} | ${r.seconds ?? 0}s |`,
    );
  }

  mkdirSync(outDir, { recursive: true });
  writeFileSync(reportPath, report.join("\n") + "\n", "utf8");
  console.log(
    `Wave 8 Summary: ${verifiedTransfer.length}/${transfer.length} transfer verified | ${verifiedBridges.length}/${bridges.length} bridges verified (${records.length}/20 total).`,
  );
  console.log(`Report saved to ${reportPath}`);

  if (extractTransfer) {
    mkdirSync(transferExtractDir, { recursive: true });
    let count = 0;
    for (const r of transfer) {
      const code = r.result?.moduleTs ?? r.result?.generatorTs;
      const fileName = r.result?.fileName;
      if (!code || !fileName) continue;
      writeFileSync(join(transferExtractDir, fileName), code.trim() + "\n", "utf8");
      count += 1;
    }
    console.log(`Extracted ${count} Track 8A transfer generators into ${transferExtractDir}`);
  }

  if (extractBridges) {
    mkdirSync(bridgesExtractDir, { recursive: true });
    let count = 0;
    for (const r of bridges) {
      const code = r.result?.moduleTs ?? r.result?.generatorTs;
      const fileName = r.result?.fileName;
      if (!code || !fileName) continue;
      writeFileSync(join(bridgesExtractDir, fileName), code.trim() + "\n", "utf8");
      count += 1;
    }
    console.log(`Extracted ${count} Track 8B Calculus 1 bridges into ${bridgesExtractDir}`);
  }
}

main();
