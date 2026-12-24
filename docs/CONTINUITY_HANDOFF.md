# Malex — Continuity & Architecture Audit Handoff

> **Purpose:** Drop-in state snapshot & execution handoff so any new agent session or usage pool can resume Malex development immediately with zero lost context.
> **Last Updated:** 2026-12-24 (Malex 2.0 Steps 1–5 + Waves 13 & 14 complete — 49 Multistep Tasks across 100% of Units I–IX + 12 Algebraic Flaw Clinics)

---

## 1. Product North Star & Hard Invariants

- **Mission:** Perfect **Foundations → Calculus 1 (Tiers I–IX)** so a learner builds unbreakable mathematical foundations from scratch properly. **Do NOT expand into Tier 10–12 topics.**
- **Repo:** `/Users/clawbot/projects/malex` (`https://github.com/vibezz6/malex`, `main` is production)
- **Live URL:** `https://malex-app.vercel.app`
- **Stack:** Next.js 15 App Router (`src/`), React 19, TypeScript, Tailwind v4, KaTeX, AI SDK v7, Supabase (`@supabase/ssr`), Vitest (`maxWorkers: 4`), Playwright.
- **Hard Invariants (NEVER VIOLATE):**
  1. **Workflow:** GitHub Issue → Branch (`feat/issue-<N>-<slug>` or `fix/issue-<N>-<slug>`) → small commits → `npx tsc --noEmit` → `npm run doctor` → offline-safe Playwright E2E (`NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_ANON_KEY= npx playwright test --reporter=line --workers=1`) → real desktop/mobile screenshot verification → PR (`Closes #<N>`) → wait for all CI checks (`Vercel`, `CI/secrets`, `CI/doctor`, `CI/e2e`) green → squash-merge → pull `main`.
  2. **Never rename or delete existing `nodeId` values** (all 90 intact; user mastery is keyed by `nodeId`).
  3. **Keep `vercel.json` (`{"framework":"nextjs"}`) untouched** — removing it causes Vercel 404s. Keep Sakura Light default theme intact.
  4. **Zero GED/SAT/ACT/AP/test-prep framing** anywhere in copy, prompts, tests, or metadata.
  5. **Zero `.katex-error` nodes** and zero stray raw `$` signs; inline `$...$` via `"..." + tex("...") + "..."` string concatenation only, zero `+ -`.
  6. **Offline & anonymous-safe:** App must never crash when Supabase env vars are missing or signed out. Spend `$0`.
  7. **Never touch Dependabot PR #25 (Next 16)**; never run destructive Supabase migrations without explicit owner approval.
  8. **Build collision rule:** Never run `npm run doctor` or `next build` while `next dev` is running on `:8080`. Always re-run `npm run build` before `next start` if Playwright ran `next dev`.
  9. **Bundle isolation rule:** NEVER import `./generators`, `./transferExam`, `./sentinelExam`, `./multistepExam`, or `./multistepSeeds` from `./transferRegistry.ts`, `./multistepRegistry.ts`, `./wave13Multistep/catalog.ts`, or any `/today`, `/map`, `/review`, or `/character` UI module. Pure metadata registries keep nav/dashboard routes tiny while heavy generators live strictly on `/session/*`.

---

## 2. Current Curriculum & Architecture Inventory (Post–Malex 2.0 Step 4)

| Pillar | Status | Coverage / Details | Key Files |
|---|---|---|---|
| **Knowledge Graph** | Complete | **90 nodes** (82 Tiers I–IX Spine + 8 Tier X bonus), FIRe weights, worked examples | `src/features/deltamu/graph.ts`, `wave4Nodes.generated.ts`, `masterySpine.ts` |
| **Malex 2.0 Core Study Engine** | **Shipped (Steps 1–2, PRs #338, #339, #341, #342)** | Always-on FIRe compression, auto-scheduled cumulative quizzes with whole-quiz timer, Calc I ETA, calm de-gamified Study Desk & Progress, live WYSIWYG structured math input (`MathInputBox`), human answer guidance, true adaptive per-KP mastery gate (2 consecutive clean solves/KP), auto-woven Transfer, clean single-CTA recovery loop | `taskFeed.ts`, `TodayFeedClient.tsx`, `MathInputBox.tsx`, `mathInputModel.ts`, `kpGate.ts`, `answerFormat.ts`, `SessionPlayer.tsx` |
| **Sequential Multistep Synthesis** | **100% Units I–IX (Steps 3–4 + Waves 13 & 14, PRs #344, #346, #348, #350, #351)** | **49 verified Part (a) → (b) → (c) tasks across 100% of Units I–IX** (6 seeds + 28 Wave 13 Units IV–IX + 15 Wave 14 Units I–III); Shared Setup + Verified So Far carry-forward ribbon + single-CTA recovery + transitive FIRe credit; persisted `completedMultisteps` in localStorage & `/api/deltamu/sync`; scheduled on `/today`; full visibility & `?filter=has-multistep` across `/character`, `/map`, and `/review` | `multistepTypes.ts`, `multistepRegistry.ts`, `multistepExam.ts`, `multistepSeeds/`, `wave13Multistep/`, `wave14Multistep/`, `MultistepPlayer.tsx`, `CharacterClient.tsx`, `KnowledgeMapClient.tsx`, `ReviewQueueClient.tsx` |
| **Algebraic Flaw Clinic** | **Shipped (Step 5, Issue #353)** | **12 parameterized "Spot & Repair" clinics** across 12 distinct Units I–IX nodes (PEMDAS, Fraction Sum, Negative Distribution, Exponent Laws, Inequality Flip, Binomial Square, Radical Sum, Cancel Across Sum, Log of Sum, Trig Double-Angle, Chain Rule, Quotient Rule); 3-line flawed student work + counterexamples + Calc I impact + FIRe credit + `completedClinics` sync; strictly isolated to `/session/clinic/*` | `clinicTypes.ts`, `clinicRegistry.ts`, `clinicGenerators.ts`, `ClinicPlayer.tsx`, `src/app/(app)/session/clinic/` |
| **Interactive Concept Labs** | 100% | **42 Labs**, **90/90 nodes (100%)**, **126 Playable 30s Missions** | `ConceptLab.tsx`, `coreLabs/`, `wave5Labs/`, `wave6Labs/`, `wave7Labs/`, `labMissionRegistry.ts` |
| **Tier Sentinel Bosses** | 100% I–IX | **9 Tier Sentinels** (Tiers I–IX closed-book synthesis exams) | `sentinels.ts`, `sentinelExam.ts`, `wave7Sentinels/` |
| **Reverse-Transfer Mastery Hubs** | **100% I–IX Spine** | **82 / 82 Tiers I–IX Spine nodes** across Waves 8A–12 | `transferRegistry.ts`, `transferExam.ts`, `wave8Transfer/`–`wave12Transfer/` |
| **Foundations → Calc 1 Bridges** | **100% Core Calc 1** | **15 Cross-Tier Bridges** covering **12/12 Core Calculus 1 nodes** across Waves 8B, 10B, 12B | `wave8Bridges/`, `wave10Bridges/`, `wave12Bridges/` |
| **AI Co-Pilot & Mentor API** | Shipped | AI SDK v7 structured tools (`copilotTools.ts`), `/api/mentor` + `/api/mentor/stream`, rate limiting, Vercel Custom Metrics | `src/app/api/mentor/`, `copilotTools.ts`, `CopilotPad.tsx` |
| **Live Production Polish & A11y** | **Shipped (Sprint 9D + Step 4)** | Mobile `0–9` Thumb Pad digits, WCAG AA Sakura Light & Dark contrast, `min-h-9`/`min-h-11` touch targets across `/character`, `/review`, `FireHorizon`, `/map`, and `/session/*`, focus rings, zero horizontal overflow, zero `.katex-error` | `MathKeypad.tsx`, `FireHorizon.tsx`, `CharacterClient.tsx`, `ReviewQueueClient.tsx`, `globals.css` |

### Postgres Schema Note
- `dm_study_events.kind` enforces `CHECK (kind in ('lesson', 'review', 'diagnostic', 'quiz'))` (`supabase/migrations/0041_deltamu_mastery.sql`). Multistep synthesis records `kind: "review"` events and persists completions inside `DeltaMuState.completedMultisteps` (matching `completedTransfers` and `completedBridges`, requiring zero DB migrations).

### Google Drive Colab Factory State
- **Folder:** `My Drive/malex-colab/` (ID: `1KPM4zj9O4WNUZT1Cq0pKVoFXJctUeyAp`)
- **Completed Waves:** `wave1`..`wave12` + **`wave_13`** (28/28 Units IV–IX Multistep, 2,100 live parts) + **`wave_14`** (`wave_14_jobs.jsonl` → `wave_14_results.jsonl`: **15/15 = 100% live-verified** Units I–III Multistep into `src/features/deltamu/wave14Multistep/`, 1,125 live stress-tested parts).
- **Naming Rule:** `malex_colab_subagent.ipynb` (`JOBS_FILENAME = "AUTO"`) picks `sorted(glob("*_jobs.jsonl"), reverse=True)` with `pending > 0`. Name the next wave `wave_15_jobs.jsonl`.
- **Prompt Hardening Tip:** Always enforce Wave 12 `"..." + tex("...") + "..."` string concatenation (never `${varA} text ${varB}` template literals) and forbid extra keys on draft return objects so Colab's static validator + `tsc` pass on Attempt 1.

---

## 3. Recommended Optional Next Waves (Strictly Foundations → Calculus I)

All Malex 2.0 core milestones (Steps 1–4 + Wave 13) are live and integrated end-to-end:

1. **Wave 15 Option A — Misconception Clinic Packs (15–20 tasks):** Dedicated "Spot & repair the algebraic flaw that breaks Calculus I" clinics targeting high-frequency errors (`(a+b)^2`, canceling across sums, negative distribution, log-of-sum, inequality sign-flip, quotient/chain rule omissions).
2. **Wave 15 Option B — Worked-Example SVG Diagrams:** Enrich text-only Tiers IV–IX worked examples with crisp `TeachVisualSpec` SVG figures.

---

## 4. Quick Resume Prompt (Copy-Paste Into a New Session / Account)

```text
Continue autonomously on Malex (/Users/clawbot/projects/malex).
First read `AGENTS.md` and `docs/CONTINUITY_HANDOFF.md` for full current state, invariants, and roadmap.
Verify `git status`, `git log -n 5`, and `gh issue list --state open`, then execute the next highest-leverage Foundations → Calculus I milestone (e.g., Wave 14 Tiers I–III Multistep Pack, Misconception Clinic Packs, or Worked-Example SVG Diagrams), strictly enforcing all AGENTS.md invariants and full verification gates on every PR.
```
