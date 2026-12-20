#!/usr/bin/env node
/**
 * Wave 3 Verifier — Malex 63 -> 90 Math Academy Curriculum & Generator Specs
 *
 * Validates scripts/colab-factory/out/wave3_results.jsonl (supports --partial):
 *   1. Coverage across all 27 new nodes + definite-integrals fill + 90-node global audit
 *   2. 90-node DAG integrity: zero unknown IDs, zero upward edges, zero cycles (Kahn topo sort)
 *   3. FIRe encompassing weights: valid targetNodeId, no self-links, weights in [0.08, 1.0]
 *   4. KaTeX math hygiene: every inline $...$ parses with real katex (zero .katex-error, zero $$,
 *      zero raw $ inside .answer fields)
 *   5. Non-spoiling Mentor Mode: zero digits (0-9) inside mistakePatterns[*].diagnosis
 *   6. answerCheck.ts compatibility: flags forbidden ±, + C, or multi-row matrix answers
 *   7. SymPy verification telemetry (plus optional live local python3 SymPy execution if installed)
 */

import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FORMAT_CONSTRAINTS, WAVE3_NODE_SEEDS } from "./export-wave3-jobs.mjs";

const require = createRequire(import.meta.url);
const esbuild = require("esbuild");
const katex = require("katex");

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const defaultResultsPath = join(here, "out", "wave3_results.jsonl");
const reportPath = join(here, "out", "wave3_verification_report.md");

const VALID_FORMAT_CONSTRAINTS = new Set(FORMAT_CONSTRAINTS);
const FORBIDDEN_ANSWER_PATTERNS = [
  { re: /±|\\pm/, label: "plus-minus (±) not supported by answerCheck.ts" },
  { re: /\+\s*C\b/i, label: "indefinite '+ C' constant not supported by answerCheck.ts" },
  { re: /\$/, label: "raw $ delimiter inside answer field" },
  { re: /\\begin\{/, label: "LaTeX matrix/environment inside plain answer field" },
];
const FORBIDDEN_EXAM_ACRONYM = /\b(?:GED|SAT|ACT|AP\s+Calc)\b/;
const FORBIDDEN_TEST_PREP = /\btest[- ]prep\b/i;

async function loadExistingGraph() {
  const dir = mkdtempSync(join(tmpdir(), "malex-w3-verify-"));
  const outBundle = join(dir, "graph.mjs");
  try {
    await esbuild.build({
      absWorkingDir: root,
      entryPoints: ["src/features/deltamu/graph.ts"],
      bundle: true,
      format: "esm",
      platform: "node",
      outfile: outBundle,
      logLevel: "silent",
      alias: { "@": join(root, "src") },
    });
    const mod = await import(pathToFileURL(outBundle).href);
    return mod.KNOWLEDGE_GRAPH;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function checkKatexString(text, fieldPath, errors) {
  if (typeof text !== "string") return;
  if (FORBIDDEN_EXAM_ACRONYM.test(text) || FORBIDDEN_TEST_PREP.test(text)) {
    errors.push(`${fieldPath}: forbidden test-prep framing detected`);
  }
  if (text.includes("$$")) {
    errors.push(`${fieldPath}: display $$ delimiter not allowed (use inline $...$)`);
    return;
  }
  if (/\\\(|\\\)|\\\[|\\\]/.test(text)) {
    errors.push(`${fieldPath}: \\(...\\) or \\[...\\] delimiter not allowed (use inline $...$)`);
  }
  if (!text.includes("$")) return;
  const cleaned = text.replace(/\\\$/g, "");
  let i = 0;
  while (i < cleaned.length) {
    if (cleaned[i] === "$") {
      const start = i + 1;
      const end = cleaned.indexOf("$", start);
      if (end === -1) {
        errors.push(`${fieldPath}: unbalanced $ delimiter in "${text.slice(0, 80)}"`);
        return;
      }
      const expr = cleaned.slice(start, end).trim();
      if (!expr) {
        errors.push(`${fieldPath}: empty math span`);
      } else {
        try {
          katex.renderToString(expr, { displayMode: false, throwOnError: true, strict: "ignore" });
        } catch (err) {
          errors.push(`${fieldPath}: KaTeX error on "${expr}" -> ${err.message}`);
        }
      }
      i = end + 1;
    } else {
      i += 1;
    }
  }
}

function checkAnswerField(answer, fieldPath, errors) {
  if (typeof answer !== "string" || !answer.trim()) {
    errors.push(`${fieldPath}: missing/empty answer`);
    return;
  }
  for (const rule of FORBIDDEN_ANSWER_PATTERNS) {
    if (rule.re.test(answer)) {
      errors.push(`${fieldPath}: ${rule.label} ("${answer.slice(0, 60)}")`);
    }
  }
}

function hasLocalSympy() {
  const probe = spawnSync("python3", ["-c", "import sympy"], { encoding: "utf8", timeout: 4000 });
  return probe.status === 0;
}

function runLocalSympyCheck(code) {
  const res = spawnSync("python3", ["-c", code], { encoding: "utf8", timeout: 10000 });
  if (res.status === 0 && (res.stdout || "").includes("SYMPY_OK")) {
    return { ok: true, output: (res.stdout || "").trim() };
  }
  return {
    ok: false,
    output: ((res.stderr || "") + "\n" + (res.stdout || "")).trim().slice(-400),
  };
}

function checkCycles90(nodes90) {
  const inDegree = new Map();
  const adj = new Map();
  for (const n of nodes90) {
    inDegree.set(n.id, 0);
    adj.set(n.id, []);
  }
  for (const n of nodes90) {
    for (const p of new Set(n.prerequisites)) {
      if (!adj.has(p)) continue;
      adj.get(p).push(n.id);
      inDegree.set(n.id, inDegree.get(n.id) + 1);
    }
  }
  const q = [];
  for (const [id, deg] of inDegree) if (deg === 0) q.push(id);
  let visited = 0;
  while (q.length > 0) {
    const u = q.shift();
    visited += 1;
    for (const v of adj.get(u)) {
      const next = inDegree.get(v) - 1;
      inDegree.set(v, next);
      if (next === 0) q.push(v);
    }
  }
  if (visited === nodes90.length) return [];
  return [...inDegree.entries()].filter(([, deg]) => deg > 0).map(([id]) => id);
}

async function main() {
  const args = process.argv.slice(2);
  const allowPartial = args.includes("--partial");
  const runSympy = args.includes("--run-sympy");
  const fileArg = args.find((a) => !a.startsWith("--"));
  const targetPath = fileArg ? resolve(fileArg) : defaultResultsPath;

  if (!existsSync(targetPath)) {
    console.error(`❌ Wave 3 results file not found: ${targetPath}`);
    process.exit(1);
  }

  const existingGraph = await loadExistingGraph();
  const nodes90Map = new Map();
  for (const n of existingGraph) {
    nodes90Map.set(n.id, { id: n.id, tier: n.tier, domain: n.domain, prerequisites: [...n.prerequisites] });
  }
  for (const s of WAVE3_NODE_SEEDS) {
    nodes90Map.set(s.id, { id: s.id, tier: s.tier, domain: s.domain, prerequisites: [...s.seedPrerequisites] });
  }

  const lines = readFileSync(targetPath, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const records = new Map();
  for (const line of lines) {
    const rec = JSON.parse(line);
    if (!records.has(rec.job_id) || rec.ok) records.set(rec.job_id, rec);
  }

  const localSympyAvailable = runSympy && hasLocalSympy();
  const errors = [];
  const warnings = [];
  let presentNodes = 0;
  let validNodes = 0;
  let colabSympyPassed = 0;
  let localSympyPassed = 0;
  let totalKps = 0;
  let totalGenSpecs = 0;
  let totalMistakePatterns = 0;
  let totalEncompassing = 0;

  for (const seed of WAVE3_NODE_SEEDS) {
    const jobId = `wave3-node:${seed.id}`;
    const rec = records.get(jobId);
    if (!rec) {
      if (!allowPartial) errors.push(`${jobId}: MISSING from wave3_results.jsonl`);
      continue;
    }
    presentNodes += 1;
    if (!rec.ok || !rec.result) {
      errors.push(`${jobId}: failed in Colab (${rec.error ?? "unknown error"})`);
      continue;
    }

    const r = rec.result;
    const errBefore = errors.length;

    if (r.nodeId !== seed.id) errors.push(`${jobId}: nodeId mismatch ("${r.nodeId}" !== "${seed.id}")`);
    if (r.tier !== seed.tier) errors.push(`${jobId}: tier mismatch (${r.tier} !== ${seed.tier})`);
    if (r.domain !== seed.domain) errors.push(`${jobId}: domain mismatch ("${r.domain}" !== "${seed.domain}")`);

    checkKatexString(r.idea, `${jobId}.idea`, errors);
    checkKatexString(r.formula, `${jobId}.formula`, errors);
    checkKatexString(r.calculusBridge, `${jobId}.calculusBridge`, errors);

    // Prerequisites validation + update nodes90Map for global cycle check
    const prereqs = Array.isArray(r.prerequisites) ? r.prerequisites : [];
    if (prereqs.length < 1) errors.push(`${jobId}: empty prerequisites`);
    const validPrereqs = [];
    for (const p of prereqs) {
      const target = nodes90Map.get(p);
      if (!target) {
        errors.push(`${jobId}: unknown prerequisite "${p}"`);
      } else if (p === seed.id) {
        errors.push(`${jobId}: self-prerequisite not allowed`);
      } else if (target.tier > seed.tier) {
        errors.push(`${jobId}: upward prerequisite ${p} (T${target.tier} > T${seed.tier})`);
      } else {
        validPrereqs.push(p);
      }
    }
    if (validPrereqs.length > 0) {
      nodes90Map.get(seed.id).prerequisites = validPrereqs;
    }

    // FIRe Encompassing links
    const enc = Array.isArray(r.encompassing) ? r.encompassing : [];
    if (enc.length < 3) warnings.push(`${jobId}: only ${enc.length} encompassing links`);
    const seenEnc = new Set();
    for (const link of enc) {
      totalEncompassing += 1;
      const target = nodes90Map.get(link.targetNodeId);
      if (!target) {
        errors.push(`${jobId}: unknown encompassing targetNodeId "${link.targetNodeId}"`);
      } else {
        if (link.targetNodeId === seed.id) errors.push(`${jobId}: self-encompassing link`);
        if (target.tier > seed.tier) {
          errors.push(`${jobId}: upward encompassing link -> ${link.targetNodeId} (T${target.tier})`);
        }
      }
      if (seenEnc.has(link.targetNodeId)) warnings.push(`${jobId}: duplicate encompassing "${link.targetNodeId}"`);
      seenEnc.add(link.targetNodeId);
      if (typeof link.weight !== "number" || link.weight < 0.08 || link.weight > 1.0) {
        errors.push(`${jobId}: weight out of [0.08, 1.0] for "${link.targetNodeId}": ${link.weight}`);
      }
    }

    // 3 Knowledge Points
    const kps = Array.isArray(r.knowledgePoints) ? r.knowledgePoints : [];
    if (kps.length !== 3) {
      errors.push(`${jobId}: expected 3 knowledgePoints, got ${kps.length}`);
    } else {
      kps.forEach((kp, idx) => {
        totalKps += 1;
        const pfx = `${jobId}.kp[${idx + 1}]`;
        if (!kp.intuition) errors.push(`${pfx}: missing intuition`);
        else checkKatexString(kp.intuition, `${pfx}.intuition`, errors);

        const ex = kp.workedExample;
        if (!ex || !ex.prompt || !Array.isArray(ex.steps) || ex.steps.length < 2) {
          errors.push(`${pfx}: incomplete workedExample`);
        } else {
          checkKatexString(ex.title, `${pfx}.workedExample.title`, errors);
          checkKatexString(ex.prompt, `${pfx}.workedExample.prompt`, errors);
          ex.steps.forEach((s, si) => checkKatexString(s, `${pfx}.workedExample.steps[${si}]`, errors));
          checkAnswerField(ex.answer, `${pfx}.workedExample.answer`, errors);
          if (!ex.revealPrompt) warnings.push(`${pfx}: missing revealPrompt`);
          else checkKatexString(ex.revealPrompt, `${pfx}.workedExample.revealPrompt`, errors);
        }

        if (kp.commonTrap) {
          checkKatexString(kp.commonTrap.wrongMove, `${pfx}.commonTrap.wrongMove`, errors);
          checkKatexString(kp.commonTrap.whyItFails, `${pfx}.commonTrap.whyItFails`, errors);
          checkKatexString(kp.commonTrap.fix, `${pfx}.commonTrap.fix`, errors);
        }
        if (kp.quickCheck) {
          checkKatexString(kp.quickCheck.prompt, `${pfx}.quickCheck.prompt`, errors);
          checkAnswerField(kp.quickCheck.answer, `${pfx}.quickCheck.answer`, errors);
          if (kp.quickCheck.hint) checkKatexString(kp.quickCheck.hint, `${pfx}.quickCheck.hint`, errors);
        }
      });
    }

    // 3 Generator Specs (warmup / core / mastery)
    const specs = Array.isArray(r.generatorSpecs) ? r.generatorSpecs : [];
    if (specs.length !== 3) {
      errors.push(`${jobId}: expected 3 generatorSpecs, got ${specs.length}`);
    } else {
      const diffs = new Set(specs.map((s) => s.difficulty));
      for (const reqDiff of ["warmup", "core", "mastery"]) {
        if (!diffs.has(reqDiff)) errors.push(`${jobId}: generatorSpecs missing "${reqDiff}"`);
      }
      specs.forEach((spec, idx) => {
        totalGenSpecs += 1;
        const pfx = `${jobId}.gen[${spec.difficulty ?? idx}]`;
        if (!VALID_FORMAT_CONSTRAINTS.has(spec.formatConstraint)) {
          errors.push(`${pfx}: invalid formatConstraint "${spec.formatConstraint}"`);
        }
        checkKatexString(spec.promptTemplate, `${pfx}.promptTemplate`, errors);
        checkKatexString(spec.hintTemplate, `${pfx}.hintTemplate`, errors);
        if (Array.isArray(spec.stepsTemplate)) {
          spec.stepsTemplate.forEach((st, si) => checkKatexString(st, `${pfx}.stepsTemplate[${si}]`, errors));
        }
        if (!Array.isArray(spec.distractorFormulas) || spec.distractorFormulas.length !== 3) {
          errors.push(`${pfx}: expected 3 distractorFormulas`);
        }
        const mps = Array.isArray(spec.mistakePatterns) ? spec.mistakePatterns : [];
        if (mps.length < 2) warnings.push(`${pfx}: fewer than 2 mistakePatterns`);
        for (const mp of mps) {
          totalMistakePatterns += 1;
          checkKatexString(mp.diagnosis, `${pfx}.mistake[${mp.id}].diagnosis`, errors);
          if (typeof mp.diagnosis === "string" && /\d/.test(mp.diagnosis)) {
            errors.push(`${pfx}.mistake[${mp.id}].diagnosis contains digits (violates mentor.test.ts): "${mp.diagnosis}"`);
          }
        }
      });
    }

    // SymPy check status
    if (rec.sympy_verified === true) {
      colabSympyPassed += 1;
    } else if (rec.sympy_verified === false) {
      warnings.push(`${jobId}: Colab SymPy check reported failure (${rec.sympy_error ?? "unknown"})`);
    }

    if (localSympyAvailable && typeof r.sympyVerificationCode === "string" && r.sympyVerificationCode.trim()) {
      const localCheck = runLocalSympyCheck(r.sympyVerificationCode);
      if (localCheck.ok) localSympyPassed += 1;
      else errors.push(`${jobId}: local SymPy verification failed -> ${localCheck.output}`);
    }

    if (errors.length === errBefore) validNodes += 1;
  }

  // Check bonus Wave 1 fill: definite-integrals
  const defRec = records.get("wave3-fill:definite-integrals");
  const defStatus = defRec ? (defRec.ok ? "✅ OK" : `❌ FAIL (${defRec.error})`) : allowPartial ? "⏳ pending" : "❌ MISSING";
  if (!defRec && !allowPartial) errors.push("wave3-fill:definite-integrals: MISSING");
  if (defRec?.ok && defRec.result?.knowledgePoints) {
    defRec.result.knowledgePoints.forEach((kp, idx) => {
      checkKatexString(kp.intuition, `definite-integrals.kp[${idx + 1}].intuition`, errors);
      if (kp.workedExample) {
        checkKatexString(kp.workedExample.prompt, `definite-integrals.kp[${idx + 1}].prompt`, errors);
        kp.workedExample.steps?.forEach((s, si) =>
          checkKatexString(s, `definite-integrals.kp[${idx + 1}].steps[${si}]`, errors),
        );
        checkAnswerField(kp.workedExample.answer, `definite-integrals.kp[${idx + 1}].answer`, errors);
      }
    });
  }

  // Check capstone 90-node global audit
  const globalRec = records.get("wave3-global:dag-audit-90");
  const globalStatus = globalRec
    ? globalRec.ok
      ? `✅ OK (${globalRec.result?.tierSentinelBossClusters?.length ?? 0} sentinels, ${globalRec.result?.fireHubNodes?.length ?? 0} hubs)`
      : `❌ FAIL (${globalRec.error})`
    : allowPartial
      ? "⏳ pending"
      : "❌ MISSING";
  if (!globalRec && !allowPartial) errors.push("wave3-global:dag-audit-90: MISSING");

  // Full 90-node DAG cycle check
  const cycleNodes = checkCycles90([...nodes90Map.values()]);
  if (cycleNodes.length > 0) {
    errors.push(`90-node DAG CYCLE detected: ${cycleNodes.join(", ")}`);
  }

  const md = [
    "# Wave 3 Colab Subagent Verification Report (63 → 90 Nodes)",
    "",
    `- **Source:** \`${targetPath}\``,
    `- **New Nodes Present:** ${presentNodes} / ${WAVE3_NODE_SEEDS.length}`,
    `- **New Nodes Valid:** ${validNodes} / ${presentNodes}`,
    `- **Colab Live SymPy Verified:** ${colabSympyPassed} / ${presentNodes}`,
    ...(localSympyAvailable ? [`- **Local SymPy Re-Verified:** ${localSympyPassed} / ${presentNodes}`] : []),
    `- **Total Knowledge Points:** ${totalKps}`,
    `- **Total Generator Specs:** ${totalGenSpecs}`,
    `- **Total Digit-Free Mistake Patterns:** ${totalMistakePatterns}`,
    `- **Total FIRe Encompassing Links:** ${totalEncompassing}`,
    `- **Wave 1 Fill (\`definite-integrals\`):** ${defStatus}`,
    `- **90-Node Global Audit & Tier Sentinels:** ${globalStatus}`,
    `- **90-Node DAG Cycles:** ${cycleNodes.length}`,
    `- **Hard Errors:** ${errors.length}`,
    `- **Warnings:** ${warnings.length}`,
    "",
    errors.length > 0
      ? ["## Hard Errors", ...errors.map((e) => `- ❌ ${e}`), ""].join("\n")
      : "## Hard Errors\n- ✅ Zero hard errors!\n",
    warnings.length > 0
      ? ["## Warnings", ...warnings.map((w) => `- ⚠️ ${w}`), ""].join("\n")
      : "## Warnings\n- ✅ Zero warnings!\n",
  ];

  writeFileSync(reportPath, md.join("\n"), "utf8");
  console.log("=".repeat(68));
  console.log(
    `Wave 3 Verification (${allowPartial ? "partial" : "full"}): ${validNodes}/${presentNodes} valid (${colabSympyPassed} SymPy OK) | ${errors.length} errors | ${warnings.length} warnings`,
  );
  console.log(`Report: ${reportPath}`);
  console.log("=".repeat(68));
  if (errors.length > 0) {
    for (const e of errors.slice(0, 20)) console.error("  -", e);
    process.exit(1);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error("❌ Wave 3 verifier crashed:", err);
    process.exit(1);
  });
}
