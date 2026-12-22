# Malex — Continuity & Architecture Audit Handoff

> **Purpose:** Drop-in state snapshot & execution handoff so any new agent session or usage pool can resume Malex development immediately with zero lost context.
> **Last Updated:** 2026-12-21 (Sprint 9C Transfer/Bridge Persistence + Sprint 9D Live Production Audit & Polish complete)

---

## 1. Product North Star & Hard Invariants

- **Mission:** Perfect **Foundations → Calculus 1 (Tiers I–IX)** so a learner builds unbreakable mathematical foundations from scratch properly. **Do NOT expand into Tier 10–12 topics.**
- **Repo:** `/Users/clawbot/projects/malex` (`https://github.com/vibezz6/malex`, `main` is production)
- **Live URL:** `https://malex-app.vercel.app`
- **Stack:** Next.js 15 App Router (`src/`), React 19, TypeScript, Tailwind v4, KaTeX, AI SDK v7, Supabase (`@supabase/ssr`), Vitest (`maxWorkers: 4`), Playwright.
- **Hard Invariants (NEVER VIOLATE):**
  1. **Workflow:** GitHub Issue → Branch (`feat/issue-<N>-<slug>` or `fix/issue-<N>-<slug>`) → small commits → `npx tsc --noEmit` → `npm run doctor` → offline-safe Playwright E2E (`NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_ANON_KEY= npx playwright test --reporter=line --workers=3`) → PR (`Closes #<N>`) → wait for all CI checks (`Vercel`, `CI/secrets`, `CI/doctor`, `CI/e2e`) green → squash-merge → pull `main`.
  2. **Never rename or delete existing `nodeId` values** (all 90 intact; user mastery is keyed by `nodeId`).
  3. **Keep `vercel.json` (`{"framework":"nextjs"}`) untouched** — removing it causes Vercel 404s.
  4. **Zero GED/SAT/ACT/AP/test-prep framing** anywhere in copy, prompts, tests, or metadata.
  5. **Zero `.katex-error` nodes** and zero stray raw `$` signs; inline `$...$` via `tex(...)` only, zero `+ -`.
  6. **Offline & anonymous-safe:** App must never crash when Supabase env vars are missing or signed out.
  7. **Never touch Dependabot PR #25 (Next 16)**; never run destructive Supabase migrations without explicit owner approval.
  8. **Build collision rule:** Never run `npm run doctor` or `next build` while `next dev` is running on `:8080`.
  9. **Bundle isolation rule:** NEVER import `./generators` or `./transferExam` from `./transferRegistry.ts` or any nav/map/character/today/review UI route. Keep `/map`, `/today`, `/character`, `/review` free of heavy generator bundles (`transferRegistry.ts` holds pure metadata only; `transferExam.ts` registers live factories strictly for `/session/[nodeId]`).

---

## 2. Current Curriculum & Architecture Inventory (Post–Sprint 9D)

| Pillar | Status | Coverage / Details | Key Files |
|---|---|---|---|
| **Knowledge Graph** | Complete | **90 nodes** (82 Tiers I–IX Spine + 8 Tier X bonus), FIRe weights, worked examples | `src/features/deltamu/graph.ts`, `wave4Nodes.generated.ts`, `masterySpine.ts` |
| **Interactive Concept Labs** | 100% | **42 Labs**, **90/90 nodes (100%)**, **126 Playable 30s Missions** | `src/features/deltamu/ConceptLab.tsx`, `coreLabs/`, `wave5Labs/`, `wave6Labs/`, `wave7Labs/`, `labMissionRegistry.ts` |
| **Tier Sentinel Bosses** | 100% I–IX | **9 Tier Sentinels** (Tiers I–IX closed-book synthesis exams) | `src/features/deltamu/sentinels.ts`, `sentinelExam.ts`, `wave7Sentinels/` |
| **Reverse-Transfer Mastery Hubs** | **100% I–IX Spine** | **82 / 82 Tiers I–IX Spine nodes (100%!)** across Waves 8A (14) + 9 (20) + 10 (17) + 11 (20) + 12 (11) | `transferRegistry.ts`, `transferExam.ts`, `wave8Transfer/`, `wave9Transfer/`, `wave10Transfer/`, `wave11Transfer/`, `wave12Transfer/` |
| **Foundations → Calc 1 Bridges** | **100% Core Calc 1** | **15 Cross-Tier Bridges** covering **12/12 Core Calculus 1 nodes** across Waves 8B (6) + 10B (3) + 12B (6) | `wave8Bridges/`, `wave10Bridges/`, `wave12Bridges/` |
| **Transfer & Bridge Persistence + Loop** | **Shipped (Sprint 9A + 9C)** | Persisted `completedTransfers` & `completedBridges` across `localStorage` + `/api/deltamu/sync` (with Vercel Custom Metrics); calm `Transfer Cleared`/`Bridge Cleared` session callout; real `Cleared / 82` & `Cleared / 15` on `/character`, folio checkmarks on `/map`, `Deepen mastery` suggestions on `/review`, uncompleted-first depth chip on `/today` | `types.ts`, `storage.ts`, `transferRegistry.ts`, `SessionPlayer.tsx`, `SessionCompletionCascade.tsx`, `CharacterClient.tsx`, `KnowledgeMapClient.tsx`, `ReviewQueueClient.tsx`, `TodayFeedClient.tsx` |
| **AI Co-Pilot & Mentor API** | Shipped (P2.1) | AI SDK v7 structured tools (`copilotTools.ts`), `/api/mentor` + `/api/mentor/stream`, rate limiting, Vercel Custom Metrics | `src/app/api/mentor/`, `copilotTools.ts`, `CopilotPad.tsx` |
| **SessionPlayer & Live Audit Polish** | **Shipped (Swarm + 9D)** | Decomposed (`SessionChrome`, `SessionLearnStage`, `SessionCompletionCascade`), SSR hydration fixed, 6 micro-choreographies, 14d Orbit Pulse, FireHorizon ghost curve, mobile `0–9` Thumb Pad digits, WCAG AA Sakura Light contrast (`4.90:1`), landing landmarks/skip link, radar focus rings, 32px mobile Atlas star touch targets | `SessionPlayer.tsx`, `MathKeypad.tsx`, `globals.css`, `LandingWarmupCard.tsx`, `UniverseAtlas.tsx` |

### Verification Baseline (Post–Sprint 9D)
- **Vitest:** `120 / 120` test files (`1,086` tests — including 5,100-problem Wave 12 stress suite, Sprint 9C persistence suite, and Sprint 9D audit polish suite)
- **Playwright E2E (offline-safe):** `58 / 58` green
- **Live Production Audit (`https://malex-app.vercel.app`):** 10 routes × desktop (`1280×800`) & mobile (`375×812`) — LCP `332ms–1,192ms`, TTFB `18ms–113ms`, `0` console/page/runtime errors, `0` 4xx/5xx, `0` `.katex-error`, `0px` mobile overflow, WCAG AA contrast pass in light & dark mode
- **Bundle Isolation (`next build`):** `/map` ~350 kB, `/today` ~341 kB, `/character` ~260 kB, `/review` ~340 kB (all 0 kB generator bloat; `/session/[nodeId]` carries live generators)

### Google Drive Colab Factory State
- **Folder:** `My Drive/malex-colab/` (ID: `1KPM4zj9O4WNUZT1Cq0pKVoFXJctUeyAp`)
- **Completed Waves:** `wave1`..`wave9`, `wave_10`, `wave_11`, `wave_12` (17/17 = 100% live verified, 16/17 first-attempt!)
- **Naming Rule:** `malex_colab_subagent.ipynb` (`JOBS_FILENAME = "AUTO"`) picks `sorted(glob("*_jobs.jsonl"), reverse=True)` with `pending > 0`. Always name any future wave `wave_13_jobs.jsonl`, `wave_14_jobs.jsonl`, etc.
- **V5+ Prompt Hardening Tip:** Always instruct generators to use string concatenation (`"..." + tex("...") + "..."`) instead of `${varA} text ${varB}` template literals so Colab's static regex never false-positives on inline math spans. That raised live pass rate from 80% (Wave 11) → **100%** (Wave 12).

---

## 3. Recommended Next Sprints (Prioritized, Strictly Tiers I–IX)

All 82 Tiers I–IX Spine nodes now have Core Generators, Worked Examples, Concept Labs + 30s Missions, Tier Sentinels, Reverse-Transfer Mastery Hubs, 15 Calculus 1 Cross-Tier Bridges, persistent Transfer/Bridge completion tracking (Sprint 9C), and verified WCAG AA + mobile live production polish (Sprint 9D):

### Completed Recently
- **Sprint 9C (PR #334):** Transfer & Bridge Completion Persistence + Review Integration (`completedTransfers` / `completedBridges` in localStorage & `/api/deltamu/sync`, idempotent session completion + `Transfer Cleared`/`Bridge Cleared` callouts, uncompleted-first recommendations across `/character`, `/map`, `/review`, `/today`).
- **Sprint 9D (Issue #335):** Live Production Audit & Polish on `https://malex-app.vercel.app` (mobile `0–9` Thumb Pad digits inside `MathKeypad`, WCAG AA Sakura Light contrast `#c43f6f` at `4.90:1`, landing skip link/landmarks + warm-up focus ring, `/character` radar SVG focus rings, and 32px mobile `UniverseAtlas` tap targets).

### Priority 1 — Sprint 9E / Wave 13 Colab (Optional Curriculum Polish)
- If more Colab generation is desired (strictly Foundations → Calculus 1):
  - **Idea 1 (Misconception Clinic Packs):** 15–20 dedicated "Spot the Algebraic Flaw That Breaks Calculus 1" clinics targeting top recurring errors (e.g., `(a+b)^2`, canceling across sums, negative distribution, log-of-sum, sign-flip on inequalities, quotient/chain rule omissions).
  - **Idea 2 (Worked-Example SVG Diagrams):** Enrich remaining text-only Tiers IV–IX worked examples with crisp `TeachVisualSpec` SVG figures.

---

## 4. Quick Resume Prompt (Copy-Paste Into a New Session / Account)

```text
Continue autonomously on Malex (/Users/clawbot/projects/malex).
First read `AGENTS.md` and `docs/CONTINUITY_HANDOFF.md` for full current state, invariants, and roadmap.
Verify `git status`, `git log -n 5`, and `gh issue list --state open`, then execute the next highest-leverage Foundations → Calculus 1 polish sprint (Sprint 9E: Misconception Clinic Packs or Worked-Example SVG Diagrams), strictly enforcing all AGENTS.md invariants and full verification gates on every PR.
```
