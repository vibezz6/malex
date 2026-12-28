# Malex

A calm, high-craft **Personal Math Vault** and adaptive mastery studio — from foundational arithmetic through Algebra, Geometry, Trigonometry & Precalculus, Calculus, and Linear Algebra.

**Live app:** [malex-app.vercel.app](https://malex-app.vercel.app)

## What's Inside

- **90-Topic Adaptive Curriculum:** Prerequisite-aware skill map spanning Foundations through Calculus & Linear Algebra, with a quick 3-minute placement diagnostic to unlock what you already know.
- **42 Interactive Concept Visuals (126 Guided Checks):** Hands-on manipulatives and interactive diagrams embedded directly inside lessons and browsable in `/labs`.
- **Mentor-First Lesson Studio:** Warm-up → Core → Mastery problem ramps, step-by-step worked examples, specific mistake diagnosis with fresh variations, multi-step applied problems, and mistake-repair clinics.
- **PC, iPad & Mobile Study Desk:** Dual-pane resizable/swappable workbench on desktop & iPad Landscape, non-modal docked study deck on iPad Portrait, Apple Pencil scratchpad with palm rejection, unified keyboard shortcuts, and full mobile support.
- **Spaced Review & Optional Cloud Sync:** Smart review scheduling keeps mastered skills sharp; guest study works offline on-device with zero account required, and signing in syncs your Personal Math Vault across devices via Supabase.

## Stack

- **Framework:** Next.js 16 (App Router, Turbopack, `src/proxy.ts`), React 19, TypeScript
- **Styling & Math:** Tailwind CSS v4 (4 light palettes + dark themes), KaTeX
- **Data & Auth:** Supabase (`@supabase/ssr`, Postgres + RLS + Storage), optional offline-first local persistence
- **Testing & CI:** Vitest (unit/integration), Playwright (end-to-end), embedded Postgres migration verifier (`npm run db:verify`), GitHub Actions + Vercel

## Local Development

```bash
npm install
npm run dev          # http://127.0.0.1:8080
```

## Quality Gate

```bash
npm run doctor       # eslint . && vitest run && next build
npm run test:e2e     # Playwright end-to-end suite (Chromium)
npm run db:verify    # Embedded Postgres schema, RLS & storage verifier
```

`npm run doctor` must exit `0` before opening a pull request. See [AGENTS.md](./AGENTS.md) for architecture conventions and invariants.
