#!/usr/bin/env node
/**
 * Wave 5 Local Results Verifier & Extractor
 *
 * Reads scripts/colab-factory/out/wave5_results.jsonl, summarizes Wave 5A
 * (16 existing lab Mission Packs) and Wave 5B (7 pure *LabMath.ts engines),
 * writes scripts/colab-factory/out/wave5_verification_report.md, and when
 * passed `--extract` writes verified `.ts` modules into
 * `src/features/deltamu/wave5Labs/`.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const outDir = join(here, "out");
const resultsPath = join(outDir, "wave5_results.jsonl");
const reportPath = join(outDir, "wave5_verification_report.md");
const extractDir = join(root, "src/features/deltamu/wave5Labs");

const shouldExtract = process.argv.includes("--extract");

function main() {
  if (!existsSync(resultsPath)) {
    console.error(`Missing ${resultsPath}. Download wave5_results.jsonl from Drive first.`);
    process.exit(1);
  }

  const lines = readFileSync(resultsPath, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  // Deduplicate by job_id keeping the latest record
  const byJob = new Map();
  for (const line of lines) {
    const rec = JSON.parse(line);
    if (rec?.job_id) byJob.set(rec.job_id, rec);
  }

  const records = [...byJob.values()];
  const missions = records.filter((r) => r.type === "wave5-lab-missions");
  const engines = records.filter((r) => r.type === "wave5-lab-engine");
  const verified = records.filter((r) => r.ok && r.ts_verified);
  const needsPolish = records.filter((r) => r.ok && !r.ts_verified);
  const failed = records.filter((r) => !r.ok);

  const reportLines = [
    "# Wave 5 Colab Subagent Verification Report (Concept Lab Missions + Pure Math Engines)",
    "",
    `- **Source:** \`${resultsPath}\``,
    `- **Total Jobs Recorded:** ${records.length} / 23 (5A Missions: ${missions.length}/16 | 5B Engines: ${engines.length}/7)`,
    `- **Colab Live Verified (\`tsc + eslint + vitest + katex\`):** ${verified.length} / ${records.length}`,
    `- **Needs Local TS Polish:** ${needsPolish.length}`,
    `- **Hard Failed:** ${failed.length}`,
    "",
    "## Per-Job Summary",
    "",
    "| Job ID | File | Status | TSC | ESLint | Vitest | Attempts | Tokens | Seconds |",
    "|---|---|---|---:|---:|---:|---:|---:|---:|",
  ];

  for (const r of records) {
    const file = r.result?.fileName ?? "-";
    const st = r.ok && r.ts_verified ? "VERIFIED" : r.ok ? "POLISH" : "FAIL";
    reportLines.push(
      `| \`${r.job_id}\` | \`${file}\` | ${st} | ${r.tsc_ok ? "OK" : "NO"} | ${r.eslint_ok ? "OK" : "NO"} | ${r.vitest_ok ? "OK" : "NO"} | ${r.attempts ?? "-"} | ${r.tokens ?? 0} | ${r.seconds ?? 0}s |`,
    );
  }

  if (needsPolish.length > 0 || failed.length > 0) {
    reportLines.push("", "## Remaining Issues");
    for (const r of [...needsPolish, ...failed]) {
      const msg = r.error ?? (r.validation_warnings ?? []).join(" ; ") ?? "Unknown";
      reportLines.push(`- \`${r.job_id}\`: ${String(msg).slice(0, 320).replace(/\n/g, " ")}`);
    }
  }

  mkdirSync(outDir, { recursive: true });
  writeFileSync(reportPath, reportLines.join("\n") + "\n", "utf8");

  console.log(`Wave 5 Verification Summary: ${verified.length}/${records.length} fully verified (${needsPolish.length} polish, ${failed.length} failed).`);
  console.log(`Report saved to ${reportPath}`);

  if (shouldExtract) {
    mkdirSync(extractDir, { recursive: true });
    let extracted = 0;
    for (const r of records) {
      const code = r.result?.moduleTs ?? r.result?.generatorTs;
      const fileName = r.result?.fileName;
      if (!code || !fileName) continue;
      writeFileSync(join(extractDir, fileName), code.trim() + "\n", "utf8");
      extracted += 1;
    }
    console.log(`Extracted ${extracted} TypeScript modules into ${extractDir}`);
  }
}

main();
