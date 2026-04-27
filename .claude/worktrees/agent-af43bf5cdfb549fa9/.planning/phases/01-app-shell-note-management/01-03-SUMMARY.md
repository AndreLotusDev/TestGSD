---
phase: 01-app-shell-note-management
plan: 03
subsystem: app-shell-routing
tags: [angular, router, hash-location, shell, signals, lazy-loading]
dependency_graph:
  requires:
    - src/app/core/services/notes.service.ts (NotesService.createNote, setActiveNote, flushPending, activeNote)
    - src/app/core/services/storage.service.ts (StorageService.quotaExceeded)
  provides:
    - Angular Router with withHashLocation() and named routes /note/new, /note/:id
    - App shell CSS grid layout (260px sidebar slot + 1fr content)
    - EditorPageComponent (lazy-loaded, route-param signal sync, flushPending on destroy)
    - Quota-exceeded toast via Material MatSnackBar
  affects:
    - Plan 04 (SidebarComponent slots into app-shell__sidebar via data-testid="sidebar-slot")
    - Plan 05 (NoteToolbarComponent slots into data-testid="toolbar-slot" inside EditorPageComponent)
    - Phase 2 (editor/preview panes insert into data-testid="editor-body-slot")
tech_stack:
  added: []
  patterns:
    - withHashLocation() for hash-based routing (no server rewrite needed)
    - Lazy-loaded routes via loadComponent() for EditorPageComponent
    - toSignal(route.paramMap, { requireSync: true }) to stay in Angular signals graph
    - effect() in AppComponent constructor for quota toast (ChangeDetectionStrategy.OnPush safe)
    - Angular 17+ @if/@else control flow (no CommonModule needed)
    - ngOnDestroy calls flushPending() per NOTES-04 (flush-on-navigate pattern)
key_files:
  created:
    - src/app/features/editor/editor-page.component.ts
    - src/app/features/editor/editor-page.component.html
    - src/app/features/editor/editor-page.component.scss
  modified:
    - src/app/app.routes.ts (added hash routes + wildcard)
    - src/app/app.config.ts (added withHashLocation, provideZoneChangeDetection)
    - src/app/app.ts (replaced scaffold App class with shell + quota toast)
    - src/app/app.html (replaced Angular scaffold with app-shell grid markup)
    - src/app/app.scss (replaced empty file with CSS grid styles)
    - src/app/app.spec.ts (updated tests to match new shell structure)
decisions:
  - Angular 21 app.ts/html/scss naming convention (no .component. suffix) — carried from Plan 01 decision
  - App root class named App (not AppComponent) — Angular 21 CLI convention, consistent with Plan 01
  - Quota toast uses static string only (no exception details) — T-01-13 mitigation
  - Wildcard ** redirects to /note/new which creates a note by design — accepted product behavior per T-01-15
metrics:
  duration: "3 minutes"
  completed_date: "2026-04-27"
  tasks_completed: 3
  files_created: 3
  files_modified: 6
---

# Phase 01 Plan 03: App Shell, Router, and EditorPageComponent Summary

Angular Router configured with hash location and lazy-loaded routes; App shell CSS grid (260px sidebar + 1fr content) with quota-exceeded Material snackbar; EditorPageComponent with toSignal route-param sync that creates notes on /note/new and flushes pending writes on destroy.

## What Was Built

### Router (`src/app/app.routes.ts` + `src/app/app.config.ts`)

- `app.routes.ts`: Four routes — `''` redirects to `note/new`; `note/new` and `note/:id` both lazy-load `EditorPageComponent`; `**` wildcard redirects to `note/new`
- `app.config.ts`: `provideRouter(routes, withHashLocation())` replaces bare `provideRouter(routes)`; `provideZoneChangeDetection({ eventCoalescing: true })` replaces `provideBrowserGlobalErrorListeners()`

### Final Routes Table

| Path | Component | Notes |
|------|-----------|-------|
| `''` | — | Redirect to `note/new` |
| `note/new` | `EditorPageComponent` (lazy) | Creates note, replaces URL with real id |
| `note/:id` | `EditorPageComponent` (lazy) | Sets activeNoteId via setActiveNote(id) |
| `**` | — | Redirect to `note/new` |

### App Shell (`src/app/app.ts`, `app.html`, `app.scss`)

- Selector: `app-root` (class name: `App` — Angular 21 CLI convention)
- CSS grid: `grid-template-columns: 260px 1fr`, `height: 100%` on `.app-shell`
- Sidebar slot: `<aside class="app-shell__sidebar" data-testid="sidebar-slot">`
- Content area: `<main class="app-shell__content">` wrapping `<router-outlet />`
- `effect()` in constructor watches `StorageService.quotaExceeded()` and shows Material `MatSnackBar` with static message
- `ChangeDetectionStrategy.OnPush` — safe because effect re-runs reactively

### Exact CSS Grid Template

```scss
.app-shell {
  display: grid;
  grid-template-columns: 260px 1fr;
  height: 100%;
}
```

Phase 2 note: if the editor split-pane needs to adjust the content column width, modify `grid-template-columns` in `app.scss`. The `260px` sidebar is fixed; `1fr` takes the remaining viewport.

### EditorPageComponent (`src/app/features/editor/`)

- Selector: `app-editor-page`
- `toSignal(this.route.paramMap, { requireSync: true })` — keeps route param in signals graph
- `effect()` detects `route.snapshot.url[1]?.path === 'new'`, calls `createNote()`, navigates `['/note', id]` with `replaceUrl: true`
- On `note/:id` activation: calls `setActiveNote(id)` from paramMap signal
- `ngOnDestroy()` calls `this.notes.flushPending()` — NOTES-04 compliance

### `data-testid` Attributes Available for Downstream Plans

| Attribute | Element | Plan Using It |
|-----------|---------|---------------|
| `sidebar-slot` | `<aside>` in AppComponent | Plan 04 (SidebarComponent) |
| `editor-page` | `<section>` root of EditorPageComponent | Tests |
| `toolbar-slot` | `<header>` inside EditorPageComponent | Plan 05 (NoteToolbarComponent) |
| `editor-body-slot` | `<div>` inside EditorPageComponent | Phase 2 (editor+preview panes) |

## Deviations from Plan

### 1. [Rule 3 - Blocking] Task 1 build verification required Task 3 files to exist first

- **Found during:** Task 1 build verification
- **Issue:** `app.routes.ts` references `./features/editor/editor-page.component` via `loadComponent()`. TypeScript compiler errors on the missing module even though lazy routes are runtime-resolved. Build failed with `TS2307: Cannot find module`.
- **Fix:** Created the `features/editor/` directory and implemented `EditorPageComponent` (Task 3) before running build verification for Task 1. All three tasks verified together in a single build pass.
- **Impact:** No behavior change — all acceptance criteria for all three tasks verified in the final build.

### 2. [Angular 21 Convention] app.ts / app.html / app.scss naming (no .component. suffix)

- **Carried from Plan 01 decision** — Angular 21 CLI generates without `.component.` suffix
- Plan refers to `app.component.ts/html/scss` but actual files are `app.ts/html/scss`
- Root component class is `App` (not `AppComponent`) — consistent with Plan 01
- All downstream plans should reference `src/app/app.ts` and class `App`

### 3. [Rule 1 - Bug] app.spec.ts had stale scaffold test for removed content

- **Found during:** Task 2 (replaced `app.html` scaffold content)
- **Issue:** `app.spec.ts` had a test `should render title` asserting `Hello, marknotes` from the Angular scaffold. After replacing `app.html`, this would fail.
- **Fix:** Updated `app.spec.ts` to test the new shell structure (`data-testid="sidebar-slot"` presence) and added `provideRouter(routes)` to the test bed.
- **Files modified:** `src/app/app.spec.ts`
- **Commit:** `58df85e`

## Threat Surface Scan

All threats from the plan's STRIDE register addressed:

| Threat ID | Mitigation Applied |
|-----------|--------------------|
| T-01-11 | `setActiveNote(id)` safe — `activeNote` returns null if id not found; `@else` shows empty state |
| T-01-12 | `createNote()` returns new id, `replaceUrl: true` ensures second activation hits `note/:id` branch |
| T-01-13 | Snackbar message is static string — no exception details in DOM |
| T-01-14 | Accepted — personal use, hash routing chosen for deployment simplicity |
| T-01-15 | Accepted product behavior — wildcard → `note/new` → `createNote()` by design |

No new network endpoints, auth paths, or external file access introduced. All operations remain in the localStorage trust boundary.

## Known Stubs

| Stub | File | Reason |
|------|------|--------|
| `<!-- SidebarComponent will be inserted here in Plan 04 -->` | `app.html` | Plan 04 fills this slot |
| `<!-- NoteToolbarComponent goes here in Plan 05 -->` | `editor-page.component.html` | Plan 05 fills this slot |
| `<!-- Phase 2 inserts the CodeMirror editor + ngx-markdown preview here -->` | `editor-page.component.html` | Phase 2 fills this slot |
| `<p class="editor-page__placeholder">Editor coming in Phase 2.</p>` | `editor-page.component.html` | Intentional placeholder — does not block Plan 03 goal (routing works) |

These stubs are intentional scaffolding placeholders. The plan's goal (routing contract + signal flow) is fully achieved; stub slots unblock downstream plans.

## Self-Check: PASSED

- `src/app/app.routes.ts` with `path: 'note/:id'` — FOUND
- `src/app/app.config.ts` with `withHashLocation()` — FOUND
- `src/app/app.ts` with `inject(StorageService)`, `inject(MatSnackBar)`, `effect()` — FOUND
- `src/app/app.html` with `data-testid="sidebar-slot"` and `<router-outlet />` — FOUND
- `src/app/app.scss` with `grid-template-columns: 260px 1fr` — FOUND
- `src/app/features/editor/editor-page.component.ts` with `toSignal`, `createNote`, `setActiveNote`, `flushPending` — FOUND
- `src/app/features/editor/editor-page.component.html` with `@if (activeNote()`, `data-testid="toolbar-slot"` — FOUND
- Commit 8144a3a (Task 1 - router config) — FOUND
- Commit 58df85e (Task 2 - App shell) — FOUND
- Commit bd3ac33 (Task 3 - EditorPageComponent) — FOUND
- `ng build --configuration=development` exits 0 — VERIFIED
- Lazy chunk `editor-page-component` in build output — VERIFIED
