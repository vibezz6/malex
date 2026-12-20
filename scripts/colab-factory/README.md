# Malex Colab GPU Subagent Factory (Meta Muse Glimmer 1.5 30B)

Runs **Meta's `Muse-Glimmer-1.5-30B`** (QAD INT4 + **DFlash-2** speculative drafter) locally inside Google Colab via `llama.cpp`—100% ToS-safe (no external tunnels), crash-resumable, and auto-disconnects when finished so zero compute units are wasted.

## Waves

- **Wave 1 (`export-wave1-jobs.mjs` / `verify-wave1-results.mjs` / `integrate-wave1.mjs`):**
  Upgraded Malex's 63 existing nodes with Math Academy weighted FIRe encompassing links + 3-KP micro-lessons (`curriculumEnrichment.generated.ts`).
- **Wave 2 (`export-wave2-jobs.mjs` / `verify-wave2-results.mjs`):**
  Line-by-line forensic math & generator audit across all 9 core engine files (`13,309` LOC, 35 chunks).
- **Wave 3 (`export-wave3-jobs.mjs` / `verify-wave3-results.mjs`):**
  Expands Malex from **63 → 90 Math Academy nodes** (27 new nodes spanning Algebra II, Precalculus, Probability/Discrete Math, Calculus I/II, ODEs, and University Linear Algebra + Multivariable Foundations, plus `definite-integrals` Wave 1 fill and a 90-node Global DAG + Tier Sentinel Boss Cluster audit). Uses per-node acyclic `enum` JSON schemas, exact JSON skeletons, digit-free Mentor Mode checks, and **live closed-loop Python SymPy verification** inside Colab!

## Quick Run Guide (AUTO Wave Detection)

1. Export the desired wave locally (e.g. `node scripts/colab-factory/export-wave3-jobs.mjs`) and upload `scripts/colab-factory/out/wave3_jobs.jsonl` into **`My Drive/malex-colab/`**.
2. Open **`malex_colab_subagent.ipynb`** in Google Colab.
3. Select **Runtime → Change runtime type → H100 / A100 GPU (or L4 GPU) → Save**, then click **Runtime → Run all**.
   - `JOBS_FILENAME = "AUTO"` automatically picks the newest `wave*_jobs.jsonl` in Drive with unfinished jobs (`wave3_jobs.jsonl` → `wave3_results.jsonl`).
   - Validates every Pass-1 output against `jsonschema`, inline `$...$` KaTeX balance, digit-free Mentor Mode diagnoses, and live SymPy execution—feeding any error traceback back to Muse Glimmer for GBNF-constrained self-correction.
   - Auto-disconnects the Colab runtime 15 seconds after finishing.
4. Download `My Drive/malex-colab/wave3_results.jsonl` to `scripts/colab-factory/out/wave3_results.jsonl` and run:
   ```bash
   node scripts/colab-factory/verify-wave3-results.mjs
   ```
