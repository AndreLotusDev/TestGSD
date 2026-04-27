---
phase: quick-260427-q2e
plan: 01
subsystem: build-config
tags: [zone.js, polyfills, angular, ng0908, fix]
dependency_graph:
  requires: []
  provides: [zone.js runtime polyfill for Angular Zone-based change detection]
  affects: [src/app/app.config.ts (provideZoneChangeDetection works at runtime)]
tech_stack:
  added: [zone.js@0.16.1]
  patterns: [angular.json polyfills array]
key_files:
  modified:
    - package.json
    - package-lock.json
    - angular.json
decisions:
  - zone.js pinned at ^0.16.1 (npm resolved; within Angular 21 peer range ~0.15.0 || ~0.16.0)
  - polyfills array placed on shared options object (not per-configuration) so both dev and production builds inherit it
  - app.config.ts not modified — fix restores Zone-based CD without switching to zoneless
metrics:
  duration: "~5 minutes"
  completed: "2026-04-27T21:51:31Z"
  tasks_completed: 1
  tasks_total: 2
  files_modified: 3
---

# Quick Fix 260427-q2e: Fix NG0908 — zone.js missing

**One-liner:** Install `zone.js@0.16.1` as a runtime dependency and register it as a build polyfill in `angular.json` to resolve `RuntimeError: NG0908` blocking app boot.

## What Was Fixed

The project used `provideZoneChangeDetection({ eventCoalescing: true })` in `app.config.ts`, which requires Zone.js to be present at runtime. However:
1. `zone.js` was absent from `package.json` dependencies
2. `angular.json` had no `polyfills` array in `projects.marknotes.architect.build.options`

Without the polyfill registered, Angular's build bundler never included zone.js in the output, causing the `NG0908` error on app boot.

## Changes Made

### package.json
- Added `"zone.js": "^0.16.1"` to `dependencies` (not devDependencies — zone.js is a runtime polyfill)
- Angular 21 peer range is `~0.15.0 || ~0.16.0`; npm resolved `0.16.1`

### angular.json
- Added `"polyfills": ["zone.js"]` to `projects.marknotes.architect.build.options`, immediately after `"browser"`, matching the canonical Angular CLI 21 schema ordering
- Placed on the shared `options` object (not inside `configurations.production` or `configurations.development`) so both build configurations inherit it without duplication

### package-lock.json
- Updated by `npm install zone.js` to include the resolved `zone.js@0.16.1` entry with integrity hashes

## Verification (Task 1 — Automated)

```
$ npm ls zone.js
marknotes@0.0.0 ...
├─┬ @angular/core@21.2.10
│ └── zone.js@0.16.1 deduped
└── zone.js@0.16.1

$ npx ng build --configuration development
✔ Building...
Initial chunk files  | Names     | Raw size
polyfills.js         | polyfills | 92.50 kB   ← zone.js bundled
main.js              | main      | 202.82 kB
...
Application bundle generation complete. [7.529 seconds]
```

Build exited 0. `polyfills.js` (92.50 kB) confirms zone.js was included in the bundle.

## Verification (Task 2 — Human, Pending)

Task 2 is a `checkpoint:human-verify` — the user must complete the following steps manually:

1. From the repo root, run:
   ```bash
   npm run start
   ```
   Wait for `Local:   http://localhost:4200/`.

2. Open `http://localhost:4200/` in a browser.

3. Open DevTools (F12) → Console tab. Confirm:
   - NO `RuntimeError: NG0908` message
   - NO `Zone is not defined` or similar zone-related errors
   - App shell renders (260px sidebar + content area)

4. Confirm URL redirects to `/#/note/new` (hash routing via `withHashLocation()`).

5. Type in the title input or sidebar search field — UI must update live (proves Zone-driven change detection is active).

6. Stop the dev server (Ctrl+C).

**Expected result:** Clean boot, no console errors, reactive UI.

## Commits

| Task | Commit | Description |
|------|--------|-------------|
| Task 1 | `ad83f12` | fix(quick-260427-q2e): install zone.js and register as build polyfill |

## Deviations from Plan

None — plan executed exactly as written.

## Threat Model Compliance

| Threat ID | Mitigation Applied |
|-----------|--------------------|
| T-q2e-01 | Used `npm install zone.js` from default registry; `package-lock.json` integrity hashes enforced by npm |
| T-q2e-02 | `polyfills` array restricted to the single string `"zone.js"` — no ad-hoc local files added |
| T-q2e-03 | `sourceMap: false` already set in production config (existing T-01-02 mitigation) — no new exposure |
| T-q2e-04 | zone.js@0.16.1 is within Angular 21 peer range; verified via `npm ls zone.js` + successful build |

## Self-Check: PASSED

| Check | Result |
|-------|--------|
| package.json exists | FOUND |
| angular.json exists | FOUND |
| package-lock.json exists | FOUND |
| commit ad83f12 exists | FOUND |
| "polyfills" in angular.json | FOUND |
| "zone.js" in package.json | FOUND |
