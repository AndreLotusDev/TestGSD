---
phase: 01-app-shell-note-management
plan: 01
subsystem: project-scaffold
tags: [angular, material, typescript, scaffold, data-model]
dependency_graph:
  requires: []
  provides:
    - Angular 21 buildable project shell
    - Angular Material v21 M3 theme
    - Note/Folder/Tag/AppState TypeScript interfaces
    - createEmptyAppState() factory function
  affects:
    - All downstream plans in Phase 01 (depend on note.model.ts interfaces)
tech_stack:
  added:
    - Angular 21.2.x (CLI 21.2.8)
    - "@angular/material ^21.2.8"
    - "@angular/cdk ^21.2.8"
    - "@angular/animations ^21.2.10"
    - "@angular/router ^21.2.0"
  patterns:
    - Standalone components (Angular 17+ default, no NgModule)
    - provideAnimations() via provideRouter in app.config.ts
    - M3 mat.theme() mixin for Material Design 3 tokens
    - schemaVersion: 1 literal type for migration-safe AppState
key_files:
  created:
    - src/app/core/models/note.model.ts
    - src/app/app.config.ts
    - src/app/app.routes.ts
    - src/app/app.ts
    - src/styles.scss
    - src/index.html
    - package.json
    - angular.json
    - tsconfig.json
  modified:
    - src/app/app.config.ts (added provideAnimations())
    - angular.json (added sourceMap: false in production config)
decisions:
  - Angular CLI 21.2.8 generates app.ts / app.html / app.scss (no .component. suffix) — new naming convention in Angular 21
  - "@angular/animations not included in CLI 21 scaffold by default — installed manually as ^21.2.10"
  - "sourceMap: false explicitly set in production angular.json config to mitigate T-01-02"
  - M3 azure-blue theme installed via ng add with mat.theme() mixin (not legacy mat.define-light-theme)
metrics:
  duration: "6 minutes"
  completed_date: "2026-04-27"
  tasks_completed: 3
  files_created: 26
  files_modified: 3
---

# Phase 01 Plan 01: Angular 21 Project Scaffold and Data Model Summary

Angular 21 project bootstrapped with Material v21 M3 azure-blue theme and canonical TypeScript interfaces (Note, Folder, Tag, AppState) that all downstream plans import from `src/app/core/models/note.model.ts`.

## What Was Built

- Angular 21 standalone app shell scaffolded via `npx @angular/cli@21 new` with routing, SCSS, no NgModule
- `provideAnimations()` added to `appConfig` in `src/app/app.config.ts`
- Angular Material v21 installed via `ng add @angular/material@21` with M3 azure-blue theme
- Material M3 `mat.theme()` mixin configured in `src/styles.scss` using `$azure-palette`
- Roboto font and Material Icons linked in `src/index.html`
- Core data model file `src/app/core/models/note.model.ts` with four interfaces and factory function
- `ng build` exits 0 with no errors

## Angular CLI Version

Angular CLI: **21.2.8** — generated Angular **21.2.x** project.

## Angular Material Version Installed

`@angular/material`: **^21.2.8** (resolved: 21.2.8)
`@angular/cdk`: **^21.2.8**

## Material Theme Configuration

`ng add` wrote the M3 `mat.theme()` mixin API (not the legacy `mat.define-light-theme`). The generated `src/styles.scss` uses:

```scss
@use '@angular/material' as mat;

html {
  height: 100%;
  @include mat.theme((
    color: (
      primary: mat.$azure-palette,
      tertiary: mat.$blue-palette,
    ),
    typography: Roboto,
    density: 0,
  ));
}
```

This matches the plan's intent. Minor deviation: `color-scheme: light` is on `body` (not `html`) and `mat.theme()` is inside the `html` block rather than a `:root` block — this is the Angular 21 M3 CLI-generated format and is functionally equivalent.

## Data Model Path

Downstream plans must import from:
```typescript
import { Note, Folder, Tag, AppState, createEmptyAppState } from '../core/models/note.model';
```

Exact path: `src/app/core/models/note.model.ts`

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Missing @angular/animations dependency**
- **Found during:** Task 1 verification (ng build)
- **Issue:** Angular CLI 21 scaffold omits `@angular/animations` from `package.json` by default; adding `provideAnimations()` to `appConfig` caused a build error: `Could not resolve "@angular/animations/browser"`
- **Fix:** Ran `npm install @angular/animations@^21.2.10`
- **Files modified:** `package.json`, `package-lock.json`
- **Commit:** 69cfbed

**2. [Rule 2 - Security] Explicit sourceMap: false in production build config**
- **Found during:** Task 2 (threat model T-01-02 review)
- **Issue:** Threat model T-01-02 mandates verifying `configurations.production.sourceMap` is `false`. Angular CLI default is `false` but was not explicit.
- **Fix:** Added `"sourceMap": false` explicitly to `configurations.production` in `angular.json`
- **Files modified:** `angular.json`
- **Commit:** 5fc15ce

### Naming Convention Change (Angular 21)

Angular CLI 21 generates components without the `.component.` suffix:
- `app.component.ts` → `app.ts`
- `app.component.html` → `app.html`
- `app.component.scss` → `app.scss`

The plan references `app.component.ts` but the actual file is `app.ts`. The component class is named `App` (not `AppComponent`). This is the Angular 21 CLI default and is correct for this version. All downstream plans should reference `src/app/app.ts`.

## Known Stubs

None — this plan delivers interfaces and scaffolding only, no UI rendering.

## Threat Flags

| Flag | File | Description |
|------|------|-------------|
| threat_flag: supply-chain | package.json | All Angular and Material packages pinned with caret `^21.x.x`; `package-lock.json` committed for exact tree lock (T-01-03 mitigated) |

## Self-Check: PASSED

- `src/app/core/models/note.model.ts` — FOUND
- `package.json` with `@angular/core ^21.2.0` — FOUND
- `src/styles.scss` with `@use '@angular/material'` — FOUND
- `src/app/app.config.ts` with `provideRouter` and `provideAnimations` — FOUND
- Commit 69cfbed (Task 1 scaffold) — FOUND
- Commit 5fc15ce (Task 2 Material install) — FOUND
- Commit 4e7ec18 (Task 3 data model) — FOUND
