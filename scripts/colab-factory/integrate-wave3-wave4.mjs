#!/usr/bin/env node
/**
 * Malex 63 -> 90 Curriculum & Generator Compiler/Validator
 *
 * Ingests:
 *   - scripts/colab-factory/out/wave1_results.jsonl
 *   - scripts/colab-factory/out/wave3_results.jsonl (27 new nodes + definite-integrals fill + 90-node audit)
 *   - scripts/colab-factory/out/wave4_results.jsonl (27 live-verified TS generator modules)
 *
 * Applies all Wave 3 SymPy / KaTeX surgical fixes deterministically:
 *   1. absolute-value-equations: KP3 integer count for |x - 1| < 4 is 7 (2c - 1), not 8.
 *   2. law-of-sines-cosines: KP3 worked example & quickCheck sine ratio fixed
 *      (5*sin(30°)/sin(60°) = 5*sqrt(3)/3, 6*sin(30°)/sin(45°) = 3*sqrt(2)).
 *   3. trig-integrals-substitution: mastery parameter a >= 2 so pi*a^2/4 != pi*a/4.
 *   4. taylor-maclaurin-series: mastery parameter a >= 3 so a^2/2 != a.
 *   5. modular-arithmetic-number-theory: fix unbalanced $ delimiters in warmup/core/mastery templates.
 *   6. Deduplicate duplicate FIRe `encompassing` targets by keeping the maximum weight per targetNodeId.
 *   7. Normalize formulas into pure KaTeX display LaTeX & ensure Tier 1-8 nodes carry inline-$ calculusBridge
 *      (while Tier 9-10 omit calculusBridge).
 *
 * Usage:
 *   node scripts/colab-factory/integrate-wave3-wave4.mjs --validate-only
 *   node scripts/colab-factory/integrate-wave3-wave4.mjs --apply
 */

import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkKatexString, loadGraph, normalizeNodeResult } from "./verify-wave1-results.mjs";

const require = createRequire(import.meta.url);
const katex = require("katex");

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const outDir = join(here, "out");
const wave1Path = join(outDir, "wave1_results.jsonl");
const wave3Path = join(outDir, "wave3_results.jsonl");
const wave4Path = join(outDir, "wave4_results.jsonl");

const wave4NodesTsPath = join(root, "src", "features", "deltamu", "wave4Nodes.generated.ts");
const wave4GenDir = join(root, "src", "features", "deltamu", "wave4Generators");
const enrichmentTsPath = join(root, "src", "features", "deltamu", "curriculumEnrichment.generated.ts");

/** Pure display-mode KaTeX formulas (no outer `$`) for Wave 3 nodes that contained prose or multi-span `$`. */
const FORMULA_LATEX_OVERRIDES = {
  "counting-permutations-combinations":
    "P(n, k) = \\frac{n!}{(n-k)!}, \\quad \\binom{n}{k} = \\frac{n!}{k!(n-k)!}",
  "absolute-value-equations": "|x - a| = c \\iff x = a \\pm c",
  "law-of-sines-cosines":
    "A = \\frac{1}{2}ab\\sin C, \\quad \\frac{a}{\\sin A} = \\frac{b}{\\sin B}, \\quad c^2 = a^2 + b^2 - 2ab\\cos C",
  "parametric-polar-curves": "x = r\\cos\\theta, \\quad y = r\\sin\\theta, \\quad \\frac{dy}{dx} = \\frac{dy/dt}{dx/dt}",
  "modular-arithmetic-number-theory": "a \\equiv r \\pmod{m}, \\quad 0 \\le r < m",
  "mean-value-theorem-curve-sketching": "f'(c) = \\frac{f(b) - f(a)}{b - a}",
  "linear-approximation-differentials": "L(x) = f(a) + f'(a)(x - a)",
  "trig-integrals-substitution":
    "\\sin^2 x = \\frac{1 - \\cos(2x)}{2}, \\quad x = a\\sin\\theta \\implies \\sqrt{a^2 - x^2} = a\\cos\\theta",
  "improper-integrals":
    "\\int_1^{\\infty} \\frac{c}{x^p}\\,dx = \\frac{c}{p-1}\\;(p>1), \\quad \\int_0^{\\infty} \\frac{a}{x^2+b^2}\\,dx = \\frac{a\\pi}{2b}",
  "area-between-curves-volumes":
    "A = \\int_a^b (f(x) - g(x))\\,dx, \\quad V = \\pi \\int_a^b \\left(R(x)^2 - r(x)^2\\right)dx",
  "separable-first-order-odes": "\\frac{dy}{dx} = ky, \\quad \\mu(x) = e^{\\int p(x)\\,dx}",
  "diagonalization-matrix-powers": "A^k = P D^k P^{-1}, \\quad D = \\mathrm{diag}(\\lambda_1, \\lambda_2)",
  "partial-derivatives-gradients": "\\nabla f = (f_x, f_y), \\quad D_{\\mathbf{u}} f = \\nabla f \\cdot \\mathbf{u}",
};

/** Inline `$...$` Calculus I bridges for Tier 5-8 Wave 3 nodes (no `$$`, no `\\dfrac`). */
const CALCULUS_BRIDGE_OVERRIDES = {
  "absolute-value-equations":
    "Limits formalize closeness with distance inequalities $|x - a| < \\delta$ and $|f(x) - L| < \\varepsilon$.",
  "counting-permutations-combinations":
    "Binomial coefficients $\\binom{n}{k}$ appear directly in the Leibniz rule for higher derivatives and Taylor expansions.",
  "completing-the-square":
    "Writing $y = a(x - h)^2 + k$ locates the vertex where the derivative $y' = 2a(x - h)$ crosses zero.",
  "polynomial-division-roots":
    "Factoring a polynomial via $P(x) = (x - r)Q(x)$ cancels $0/0$ limits and splits rational integrands into partial fractions.",
  "binomial-probability-theorem":
    "Expanding $(x + h)^n = \\sum_{k=0}^n \\binom{n}{k} x^{n-k} h^k$ proves the power rule $\\frac{d}{dx}x^n = nx^{n-1}$.",
  "conditional-probability-bayes":
    "Conditional ratio $P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)}$ becomes a ratio of integrals over restricted regions in continuous probability.",
  "conic-sections":
    "Implicit differentiation on curves like $\\frac{x^2}{a^2} + \\frac{y^2}{b^2} = 1$ yields tangent slopes and curvature without solving for $y$.",
  "law-of-sines-cosines":
    "Trigonometric ratios $\\sin\\theta$ and $\\cos\\theta$ feed directly into vector decompositions, polar curves, and calculus integrals.",
  "parametric-polar-curves":
    "Parametric slope uses the chain-rule quotient $\\frac{dy}{dx} = \\frac{dy/dt}{dx/dt}$, and polar area integrates $\\frac{1}{2}r^2\\,d\\theta$.",
  "expected-value-variance":
    "Discrete expectation $\\sum x_i p_i$ generalizes directly to the continuous integral $\\int x f(x)\\,dx$.",
  "logic-sets-proofs":
    "Induction and quantifiers underpin rigorous $\\varepsilon$-$\\delta$ limit proofs and infinite series convergence arguments.",
  "modular-arithmetic-number-theory":
    "Residue wrap-around $a \\bmod m$ mirrors periodic angle reduction $\\theta \\bmod 2\\pi$ in trigonometry and Fourier analysis.",
};

/** High-severity Wave 3 cross-tier prerequisite bridges among new/existing nodes. */
const HIGH_SIGNAL_WAVE3_EDGES = [
  { fromPrereq: "similar-triangles", toNode: "law-of-sines-cosines" },
  { fromPrereq: "sequences-series", toNode: "diagonalization-matrix-powers" },
];

const FORBIDDEN_EXAM_ACRONYM = /\b(?:GED|SAT|ACT|AP\s+Calc)\b/;
const FORBIDDEN_TEST_PREP = /\btest[- ]prep\b/i;

function readJsonl(filePath) {
  if (!existsSync(filePath)) return [];
  return readFileSync(filePath, "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function normalizeFormulaLatex(nodeId, rawFormula) {
  if (FORMULA_LATEX_OVERRIDES[nodeId]) return FORMULA_LATEX_OVERRIDES[nodeId];
  if (typeof rawFormula !== "string") return undefined;
  let cleaned = rawFormula.trim();
  if (cleaned.startsWith("$") && cleaned.endsWith("$")) {
    cleaned = cleaned.replace(/^\$+|\$+$/g, "").trim();
  }
  return cleaned || undefined;
}

function fixUnbalancedTemplateVars(text) {
  if (typeof text !== "string") return text;
  // Convert unbalanced `${var}` (from modular-arithmetic templates) into `$${var}$` -> `${var}$`
  return text.replace(/\$\{([a-zA-Z]+)\}(?!\$)/g, "${$1}$");
}

/**
 * Apply the 5 surgical SymPy & KaTeX fixes + encompassing deduplication to a Wave 3 node result.
 */
export function sanitizeWave3NodeRecord(rawResult) {
  const result = structuredClone(rawResult);
  const id = result.nodeId;

  // Fix 1: absolute-value-equations KP3 integer solution count for |x - 1| < 4 is 7 (2c - 1), NOT 8
  if (id === "absolute-value-equations" && Array.isArray(result.knowledgePoints) && result.knowledgePoints[2]) {
    const kp3 = result.knowledgePoints[2];
    if (kp3.workedExample) {
      kp3.workedExample.steps = [
        "Rewrite as $-4 < x - 1 < 4$.",
        "Add $1$ throughout to get $-3 < x < 5$.",
        "The integer solutions are $-2, -1, 0, 1, 2, 3,$ and $4$, for a total of $7$ (since $|x - a| < c$ has $2c - 1$ integer solutions).",
      ];
      kp3.workedExample.answer = "7";
    }
  }

  // Fix 2: law-of-sines-cosines KP3 worked example & quickCheck inverted sin(30°)/sin(60°)
  if (id === "law-of-sines-cosines" && Array.isArray(result.knowledgePoints) && result.knowledgePoints[2]) {
    const kp3 = result.knowledgePoints[2];
    if (kp3.workedExample) {
      kp3.workedExample.steps = [
        "Use $\\frac{a}{\\sin A} = \\frac{b}{\\sin B}$, so $a = b \\cdot \\frac{\\sin A}{\\sin B}$.",
        "Substitute the special angles: $a = 5 \\cdot \\frac{\\sin 30^\\circ}{\\sin 60^\\circ} = 5 \\cdot \\frac{1/2}{\\sqrt{3}/2} = \\frac{5}{\\sqrt{3}}$.",
        "Rationalize the denominator to get $a = \\frac{5\\sqrt{3}}{3}$.",
      ];
      kp3.workedExample.answer = "5*sqrt(3)/3";
    }
    if (kp3.quickCheck) {
      kp3.quickCheck.answer = "3*sqrt(2)";
      kp3.quickCheck.hint =
        "Use $a = 6 \\cdot \\frac{\\sin 30^\\circ}{\\sin 45^\\circ}$ with $\\sin 30^\\circ = \\frac{1}{2}$ and $\\sin 45^\\circ = \\frac{\\sqrt{2}}{2}$.";
    }
  }

  // Fix 3: trig-integrals-substitution mastery a >= 2 so pi*a^2/4 never collides with pi*a/4
  if (id === "trig-integrals-substitution" && Array.isArray(result.generatorSpecs)) {
    for (const spec of result.generatorSpecs) {
      if (spec.difficulty === "mastery") {
        spec.parameterSpec = "a is an integer in {2, 3, 4} (a >= 2 so pi*a^2/4 never collides with pi*a/4)";
      }
    }
  }

  // Fix 4: taylor-maclaurin-series mastery a >= 3 so a^2/2 never collides with a
  if (id === "taylor-maclaurin-series" && Array.isArray(result.generatorSpecs)) {
    for (const spec of result.generatorSpecs) {
      if (spec.difficulty === "mastery") {
        spec.parameterSpec = "a in {3, 4, 5, 6} (a >= 3 so a^2/2 never collides with a)";
      }
    }
  }

  // Fix 5: modular-arithmetic-number-theory unbalanced $ in generator templates
  if (id === "modular-arithmetic-number-theory" && Array.isArray(result.generatorSpecs)) {
    for (const spec of result.generatorSpecs) {
      spec.promptTemplate = fixUnbalancedTemplateVars(spec.promptTemplate);
      spec.hintTemplate = fixUnbalancedTemplateVars(spec.hintTemplate);
      if (Array.isArray(spec.stepsTemplate)) {
        spec.stepsTemplate = spec.stepsTemplate.map(fixUnbalancedTemplateVars);
      }
    }
  }

  // Fix 6: Deduplicate encompassing links by keeping max weight per targetNodeId
  if (Array.isArray(result.encompassing)) {
    const best = new Map();
    for (const link of result.encompassing) {
      if (!link || typeof link.targetNodeId !== "string") continue;
      const w = Number(link.weight);
      if (!Number.isFinite(w) || w < 0.08 || w > 1.0) continue;
      const rounded = Number(w.toFixed(2));
      const prev = best.get(link.targetNodeId);
      if (!prev || rounded > prev.weight) {
        best.set(link.targetNodeId, { targetNodeId: link.targetNodeId, weight: rounded });
      }
    }
    result.encompassing = Array.from(best.values());
  }

  // Fix 7: Formula pure display KaTeX + Tier 1-8 inline calculusBridge / Tier 9-10 omit calculusBridge
  result.formula = normalizeFormulaLatex(id, result.formula);
  if (result.tier <= 8) {
    result.calculusBridge = CALCULUS_BRIDGE_OVERRIDES[id] ?? result.calculusBridge;
  } else {
    delete result.calculusBridge;
  }

  // Apply high-signal cross-tier prerequisite bridges
  result.prerequisites = Array.isArray(result.prerequisites) ? [...result.prerequisites] : [];
  for (const edge of HIGH_SIGNAL_WAVE3_EDGES) {
    if (edge.toNode === id && !result.prerequisites.includes(edge.fromPrereq)) {
      result.prerequisites.push(edge.fromPrereq);
    }
  }

  return result;
}

function validate90NodeDag(allNodes) {
  const errors = [];
  const byId = new Map();
  for (const n of allNodes) {
    if (byId.has(n.id)) errors.push(`Duplicate nodeId: ${n.id}`);
    byId.set(n.id, n);
  }
  for (const n of allNodes) {
    for (const pid of n.prerequisites) {
      const p = byId.get(pid);
      if (!p) {
        errors.push(`Unknown prerequisite "${pid}" on "${n.id}"`);
      } else if (p.tier > n.tier) {
        errors.push(`Upward tier edge "${pid}" (T${p.tier}) -> "${n.id}" (T${n.tier})`);
      }
    }
  }
  // DFS cycle detection
  const color = new Map();
  const hasCycle = (id) => {
    const c = color.get(id) ?? 0;
    if (c === 1) return true;
    if (c === 2) return false;
    color.set(id, 1);
    const node = byId.get(id);
    if (node) {
      for (const pid of node.prerequisites) {
        if (hasCycle(pid)) return true;
      }
    }
    color.set(id, 2);
    return false;
  };
  for (const n of allNodes) {
    if (hasCycle(n.id)) {
      errors.push(`DAG cycle detected involving "${n.id}"`);
      break;
    }
  }
  return errors;
}

function toCamelCase(kebab) {
  return kebab
    .split("-")
    .map((p, i) => (i === 0 ? p : p ? p[0].toUpperCase() + p.slice(1) : ""))
    .join("");
}

function checkPureDisplayFormula(formula, nodeId, errors) {
  if (!formula) return;
  if (formula.includes("$")) {
    errors.push(`${nodeId}.formula: contains raw $ delimiter ("${formula}")`);
    return;
  }
  try {
    katex.renderToString(formula, { displayMode: true, throwOnError: true, strict: "ignore" });
  } catch (err) {
    errors.push(`${nodeId}.formula: KaTeX display error -> ${err.message}`);
  }
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const apply = args.has("--apply");
  const validateOnly = args.has("--validate-only") || !apply;

  if (!existsSync(wave3Path)) {
    console.error(`❌ Missing Wave 3 results: ${wave3Path}`);
    process.exit(1);
  }

  const wave3Raw = readJsonl(wave3Path);
  const newNodeRecs = wave3Raw.filter((r) => r.type === "wave3-new-node" && r.ok && r.result);
  const wave3IdSet = new Set(newNodeRecs.map((r) => r.result.nodeId));
  // Idempotent: if wave4Nodes.generated.ts is already integrated into graph.ts, strip Wave 3 IDs to get the 63 base nodes.
  const loadedGraph = await loadGraph();
  const existingGraph = loadedGraph.length === 90
    ? loadedGraph.filter((n) => !wave3IdSet.has(n.id))
    : loadedGraph;
  const existingIds = new Set(existingGraph.map((n) => n.id));

  if (newNodeRecs.length !== 27) {
    console.error(`❌ Expected 27 Wave 3 new nodes, found ${newNodeRecs.length}`);
    process.exit(1);
  }

  const errors = [];
  const sanitizedWave3 = new Map();
  const newGraphNodes = [];

  for (const rec of newNodeRecs) {
    const clean = sanitizeWave3NodeRecord(rec.result);
    const id = clean.nodeId;
    if (existingIds.has(id)) {
      errors.push(`Wave 3 node "${id}" collides with existing graph node`);
      continue;
    }
    sanitizedWave3.set(id, clean);

    // Validate math + non-test-prep across idea, formula, calculusBridge, KPs, generator templates
    const cleanJson = JSON.stringify(clean);
    if (FORBIDDEN_EXAM_ACRONYM.test(cleanJson) || FORBIDDEN_TEST_PREP.test(cleanJson)) {
      errors.push(`${id}: forbidden exam/test-prep framing detected`);
    }
    checkKatexString(clean.idea, `${id}.idea`, errors);
    checkPureDisplayFormula(clean.formula, id, errors);
    if (clean.tier <= 8) {
      if (!clean.calculusBridge || !/\$[^$]+\$/.test(clean.calculusBridge)) {
        errors.push(`${id}: Tier ${clean.tier} node missing inline-$ calculusBridge`);
      } else {
        checkKatexString(clean.calculusBridge, `${id}.calculusBridge`, errors);
        if (clean.calculusBridge.includes("\\dfrac")) {
          errors.push(`${id}.calculusBridge: must not contain \\dfrac`);
        }
      }
    }

    const kps = clean.knowledgePoints ?? [];
    if (kps.length !== 3) {
      errors.push(`${id}: expected 3 knowledgePoints, got ${kps.length}`);
      continue;
    }
    for (let i = 0; i < 3; i += 1) {
      const kp = kps[i];
      checkKatexString(kp.intuition, `${id}.kp${i + 1}.intuition`, errors);
      if (!kp.workedExample || !kp.workedExample.prompt || !kp.workedExample.answer) {
        errors.push(`${id}.kp${i + 1}: incomplete workedExample`);
      } else {
        checkKatexString(kp.workedExample.title, `${id}.kp${i + 1}.ex.title`, errors);
        checkKatexString(kp.workedExample.prompt, `${id}.kp${i + 1}.ex.prompt`, errors);
        (kp.workedExample.steps ?? []).forEach((s, si) =>
          checkKatexString(s, `${id}.kp${i + 1}.ex.steps[${si}]`, errors),
        );
        if (kp.workedExample.revealPrompt) {
          checkKatexString(kp.workedExample.revealPrompt, `${id}.kp${i + 1}.ex.revealPrompt`, errors);
        }
      }
      if (kp.commonTrap) {
        checkKatexString(kp.commonTrap.wrongMove, `${id}.kp${i + 1}.trap.wrongMove`, errors);
        checkKatexString(kp.commonTrap.whyItFails, `${id}.kp${i + 1}.trap.whyItFails`, errors);
        checkKatexString(kp.commonTrap.fix, `${id}.kp${i + 1}.trap.fix`, errors);
      }
      if (kp.quickCheck) {
        checkKatexString(kp.quickCheck.prompt, `${id}.kp${i + 1}.qc.prompt`, errors);
        if (kp.quickCheck.hint) {
          checkKatexString(kp.quickCheck.hint, `${id}.kp${i + 1}.qc.hint`, errors);
        }
      }
    }

    for (const spec of clean.generatorSpecs ?? []) {
      checkKatexString(spec.promptTemplate, `${id}.gen[${spec.difficulty}].promptTemplate`, errors);
      checkKatexString(spec.hintTemplate, `${id}.gen[${spec.difficulty}].hintTemplate`, errors);
      (spec.stepsTemplate ?? []).forEach((s, si) =>
        checkKatexString(s, `${id}.gen[${spec.difficulty}].steps[${si}]`, errors),
      );
      for (const mp of spec.mistakePatterns ?? []) {
        if (/\d/.test(mp.diagnosis ?? "")) {
          errors.push(`${id}.gen[${spec.difficulty}].mistake[${mp.id}]: digit found in diagnosis`);
        }
        checkKatexString(mp.diagnosis, `${id}.gen[${spec.difficulty}].mistake[${mp.id}]`, errors);
      }
    }

    const kp1Ex = kps[0].workedExample;
    const kp2Ex = kps[1].workedExample;
    newGraphNodes.push({
      id,
      title: clean.title,
      shortTitle: clean.shortTitle,
      tier: clean.tier,
      domain: clean.domain,
      targetSeconds: clean.targetSeconds ?? 36,
      xpValue: clean.xpValue ?? 32,
      prerequisites: clean.prerequisites,
      idea: clean.idea,
      ...(clean.tier <= 8 && clean.calculusBridge ? { calculusBridge: clean.calculusBridge } : {}),
      ...(clean.formula ? { formula: clean.formula } : {}),
      workedExamples: [
        {
          title: kp1Ex.title,
          prompt: kp1Ex.prompt,
          steps: kp1Ex.steps,
          answer: kp1Ex.answer,
          ...(kp1Ex.revealPrompt ? { revealPrompt: kp1Ex.revealPrompt } : {}),
        },
        {
          title: kp2Ex.title,
          prompt: kp2Ex.prompt,
          steps: kp2Ex.steps,
          answer: kp2Ex.answer,
          ...(kp2Ex.revealPrompt ? { revealPrompt: kp2Ex.revealPrompt } : {}),
        },
      ],
    });
  }

  // Sort new nodes by tier then original order
  newGraphNodes.sort((a, b) => a.tier - b.tier);
  const combinedGraph = [...existingGraph, ...newGraphNodes];
  const dagErrors = validate90NodeDag(combinedGraph);
  errors.push(...dagErrors);

  // Check Wave 4 availability
  const wave4Raw = readJsonl(wave4Path);
  const wave4ByNode = new Map();
  for (const rec of wave4Raw) {
    if (!rec.node_id) continue;
    if (!wave4ByNode.has(rec.node_id) || rec.ts_verified || rec.ok) {
      wave4ByNode.set(rec.node_id, rec);
    }
  }

  const wave4Present = newGraphNodes.filter((n) => wave4ByNode.get(n.id)?.result?.generatorTs).length;
  const wave4Verified = newGraphNodes.filter((n) => wave4ByNode.get(n.id)?.ts_verified === true).length;

  console.log("=".repeat(68));
  console.log(`Malex 63 -> 90 Compiler (${validateOnly ? "VALIDATE-ONLY" : "APPLY"})`);
  console.log(`  Existing nodes      : ${existingGraph.length}`);
  console.log(`  Wave 3 new nodes    : ${newGraphNodes.length} (total: ${combinedGraph.length})`);
  console.log(`  90-node DAG errors  : ${dagErrors.length}`);
  console.log(`  Total validation err: ${errors.length}`);
  console.log(`  Wave 4 TS modules   : ${wave4Present}/27 present (${wave4Verified}/27 Colab ts_verified)`);
  console.log("=".repeat(68));

  if (errors.length > 0) {
    for (const err of errors.slice(0, 30)) {
      console.error(`  ❌ ${err}`);
    }
    process.exit(1);
  }

  if (validateOnly) {
    console.log("✅ Wave 3 blueprint & all surgical fixes verified cleanly (0 errors, 0 cycles, 0 KaTeX errors).");
    return;
  }

  if (wave4Present < 27) {
    console.error(`❌ Cannot --apply yet: only ${wave4Present}/27 Wave 4 TS generator modules in ${wave4Path}`);
    process.exit(1);
  }

  // 1. Write src/features/deltamu/wave4Nodes.generated.ts
  const nodesTs = `import type { KnowledgeNode } from "./types";

/**
 * 27 Math Academy Wave 3 curriculum nodes (nodes #64..#90) compiled and validated by
 * \`node scripts/colab-factory/integrate-wave3-wave4.mjs --apply\`.
 */
export const WAVE4_KNOWLEDGE_NODES: readonly KnowledgeNode[] = ${JSON.stringify(newGraphNodes, null, 2)};
`;
  writeFileSync(wave4NodesTsPath, nodesTs, "utf8");

  // 2. Write src/features/deltamu/wave4Generators/<nodeId>.ts + index.ts
  mkdirSync(wave4GenDir, { recursive: true });
  const imports = [];
  const entries = [];
  const targetSecs = [];

  for (const node of newGraphNodes) {
    const rec = wave4ByNode.get(node.id);
    const code = rec.result.generatorTs.trimEnd() + "\n";
    const exportMatch = code.match(/export\s+function\s+(create[A-Za-z0-9_]+Generator)\b/);
    const exportName = exportMatch?.[1] ?? rec.result.exportName ?? `create${toCamelCase(node.id).replace(/^./, (c) => c.toUpperCase())}Generator`;
    // Rewrite sibling relative imports (./calcExpansionGenerators -> ../calcExpansionGenerators)
    const adjustedCode = code
      .replace(/from\s+"\.\/(calcExpansionGenerators|difficulty|types|answerCheck|generators)"/g, 'from "../$1"')
      .replace(/from\s+'\.\/(calcExpansionGenerators|difficulty|types|answerCheck|generators)'/g, "from '../$1'");

    writeFileSync(join(wave4GenDir, `${node.id}.ts`), adjustedCode, "utf8");
    imports.push(`import { ${exportName} } from "./${node.id}";`);
    entries.push(`    "${node.id}": coreDefault(${exportName}(tools)),`);
    targetSecs.push(`  "${node.id}": ${node.targetSeconds},`);
  }

  const indexTs = `import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem } from "../types";
${imports.join("\n")}

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;
type Wave4GeneratorFn = (rng: Rng, difficulty?: DifficultyLevel, patternId?: string) => ProblemDraft;

export const WAVE4_TARGET_SECONDS: Readonly<Record<string, number>> = {
${targetSecs.join("\n")}
};

function coreDefault(fn: Wave4GeneratorFn): Wave4GeneratorFn {
  return (rng, difficulty, patternId) => fn(rng, difficulty ?? 2, patternId);
}

export function createWave4Generators(tools: CalcExpansionTools): Record<string, Wave4GeneratorFn> {
  return {
${entries.join("\n")}
  };
}
`;
  writeFileSync(join(wave4GenDir, "index.ts"), indexTs, "utf8");

  // 3. Regenerate curriculumEnrichment.generated.ts for ALL 90 nodes
  const allNodeById = new Map(combinedGraph.map((n) => [n.id, n]));
  const wave1Records = new Map();
  for (const rec of readJsonl(wave1Path)) {
    if (!wave1Records.has(rec.job_id) || rec.ok) wave1Records.set(rec.job_id, rec);
  }
  for (const rec of wave3Raw) {
    if (!rec.ok || !rec.result) continue;
    if (rec.type === "node-upgrade" || String(rec.job_id ?? "").startsWith("wave3-fill:")) {
      const nid = rec.node_id ?? rec.result.nodeId;
      if (nid && !wave1Records.get(`node:${nid}`)?.ok) {
        wave1Records.set(`node:${nid}`, rec);
      }
    }
  }

  const enrichmentOut = {};
  for (const node of combinedGraph) {
    let norm = null;
    if (sanitizedWave3.has(node.id)) {
      norm = normalizeNodeResult(sanitizedWave3.get(node.id), node.id);
    } else {
      const rec = wave1Records.get(`node:${node.id}`);
      if (rec?.ok && rec.result) norm = normalizeNodeResult(rec.result, node.id);
    }
    if (!norm || norm.knowledgePoints.length !== 3) continue;

    const bestEnc = new Map();
    for (const link of norm.encompassing) {
      if (!allNodeById.has(link.targetNodeId) || link.targetNodeId === node.id) continue;
      const target = allNodeById.get(link.targetNodeId);
      if (target && target.tier > node.tier) continue;
      if (link.weight < 0.08 || link.weight > 1.0) continue;
      const w = Number(link.weight.toFixed(2));
      const prev = bestEnc.get(link.targetNodeId);
      if (prev === undefined || w > prev) bestEnc.set(link.targetNodeId, w);
    }
    const encompassing = Array.from(bestEnc.entries()).map(([targetNodeId, weight]) => ({
      targetNodeId,
      weight,
    }));

    enrichmentOut[node.id] = {
      ...(encompassing.length > 0 ? { encompassing } : {}),
      knowledgePoints: norm.knowledgePoints.map((kp, idx) => ({
        kp: idx + 1,
        label: idx === 0 ? "Warm-up" : idx === 1 ? "Core" : "Mastery",
        title: kp.title,
        intuition: kp.intuition,
        workedExample: kp.workedExample,
        ...(kp.commonTrap ? { commonTrap: kp.commonTrap } : {}),
        ...(kp.quickCheck ? { quickCheck: kp.quickCheck } : {}),
      })),
    };
  }

  const enrichmentTs = `import type { EncompassingLink, KnowledgePointSpec } from "./types";

export interface NodeCurriculumEnrichment {
  encompassing?: EncompassingLink[];
  knowledgePoints?: [KnowledgePointSpec, KnowledgePointSpec, KnowledgePointSpec];
}

/**
 * Generated by \`node scripts/colab-factory/integrate-wave3-wave4.mjs --apply\`
 * (${Object.keys(enrichmentOut).length}/${combinedGraph.length} nodes integrated).
 */
export const CURRICULUM_ENRICHMENT: Readonly<Record<string, NodeCurriculumEnrichment>> = ${JSON.stringify(enrichmentOut, null, 2)};
`;
  writeFileSync(enrichmentTsPath, enrichmentTs, "utf8");

  console.log(`✅ Generated:`);
  console.log(`   - ${wave4NodesTsPath} (${newGraphNodes.length} nodes)`);
  console.log(`   - ${wave4GenDir}/ (27 TS generator modules + index.ts)`);
  console.log(`   - ${enrichmentTsPath} (${Object.keys(enrichmentOut).length}/${combinedGraph.length} nodes)`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error("❌ Failed:", err);
    process.exit(1);
  });
}
