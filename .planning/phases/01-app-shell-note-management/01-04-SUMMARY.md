---
phase: 01-app-shell-note-management
plan: 04
subsystem: sidebar-note-list
tags: [angular, signals, sidebar, note-list, material, router]
dependency_graph:
  requires:
    - src/app/core/services/notes.service.ts (filteredNotes, activeNoteId, createNote)
    - src/app/app.ts (App shell — sidebar slot)
    - src/app/app.html (sidebar-slot aside element)
  provides:
    - SidebarComponent (app-sidebar) — New Note button + note list
    - NoteListComponent (app-note-list) — filteredNotes signal rendered as rows
  affects:
    - Plan 05 (NoteToolbarComponent — shares the same EditorPageComponent shell)
    - Phase 2 (split-pane editor inserts into editor-body-slot)
tech_stack:
  added: []
  patterns:
    - Standalone OnPush components with computed signals (NoteRow[] derived from filteredNotes)
    - RouterLink directive on anchor elements for navigation
    - Angular 17+ @for with track for efficient list rendering
    - mat-flat-button (no elevation) for New Note action
    - createNote() → router.navigate(['/note', id]) pattern (avoids duplicate on /note/new)
key_files:
  created:
    - src/app/layout/sidebar/note-list/note-list.component.ts
    - src/app/layout/sidebar/note-list/note-list.component.html
    - src/app/layout/sidebar/note-list/note-list.component.scss
    - src/app/layout/sidebar/sidebar.component.ts
    - src/app/layout/sidebar/sidebar.component.html
    - src/app/layout/sidebar/sidebar.component.scss
  modified:
    - src/app/app.ts (added SidebarComponent import)
    - src/app/app.html (replaced comment stub with <app-sidebar />)
decisions:
  - createNote() then router.navigate(['/note', note.id]) — do NOT navigate to /note/new after create (would trigger EditorPageComponent to createNote() again, making a duplicate)
  - NoteRow computed interface maps Note to display-only shape — prevents template from accessing full Note
  - Snippet strips markdown noise (regex) and truncates to 60 chars — cosmetic only, Angular interpolation is the actual XSS mitigation
  - RouterLinkActive not imported — active state driven by activeNoteId signal instead of router URL (avoids mismatch on initial load)
metrics:
  duration: "5 minutes"
  completed_date: "2026-04-27"
  tasks_completed: 3
  files_created: 6
  files_modified: 2
---

# Phase 01 Plan 04: SidebarComponent and NoteListComponent Summary

SidebarComponent with flat Material "New Note" button and NoteListComponent reading the `filteredNotes` computed signal — renders each note as a title + 60-char snippet row, marks the active row, and navigates to `/note/:id` on click.

## What Was Built

### NoteListComponent (`src/app/layout/sidebar/note-list/`)

- Selector: `app-note-list`
- Standalone, `ChangeDetectionStrategy.OnPush`
- `rows` computed signal maps `filteredNotes()` → `NoteRow[]` with display-ready title and snippet
- Title fallback: `'Untitled'` when `note.title` is blank
- Snippet algorithm: strip markdown noise (`#`, `>`, `*`, `_`, `` ` ``, `~`, `-`), collapse whitespace, truncate to 60 chars with `…` ellipsis; returns `'No content'` when empty
- Active row: `[class.note-list__item--active]="row.id === activeId()"` — bound to `NotesService.activeNoteId` signal
- Navigation: `[routerLink]="['/note', row.id]"` on each `<a>` element
- Empty state: `<p data-testid="note-list-empty">No notes yet.</p>`

### SidebarComponent (`src/app/layout/sidebar/`)

- Selector: `app-sidebar`
- Standalone, `ChangeDetectionStrategy.OnPush`
- Imports: `MatButtonModule`, `MatIconModule`, `NoteListComponent` (no `CommonModule`)
- "New Note" button: `mat-flat-button` (flat — no `box-shadow`)
- Click handler: `onCreateNote()` — calls `NotesService.createNote()` then `router.navigate(['/note', note.id])`
- Brand label: `MarkNotes` (uppercase, small caps style)

### App Shell Wiring (`src/app/app.ts`, `src/app/app.html`)

- `app.ts`: Added `SidebarComponent` import; `imports: [RouterOutlet, SidebarComponent]`
- `app.html`: Replaced `<!-- SidebarComponent will be inserted here in Plan 04 -->` with `<app-sidebar />`
- `data-testid="sidebar-slot"` on the `<aside>` preserved for downstream tests

## Selectors

| Selector | Component | File |
|----------|-----------|------|
| `app-sidebar` | SidebarComponent | `sidebar.component.ts` |
| `app-note-list` | NoteListComponent | `note-list.component.ts` |

## data-testid Attributes

| Attribute | Element | Purpose |
|-----------|---------|---------|
| `sidebar-slot` | `<aside>` in `app.html` | App shell sidebar container (Plan 03, carried) |
| `new-note-button` | `<button>` in `sidebar.component.html` | Trigger note creation |
| `note-list` | `<ul>` in `note-list.component.html` | List of notes (non-empty state) |
| `note-list-item` | `<li>` in `note-list.component.html` | Individual note row |
| `note-list-empty` | `<p>` in `note-list.component.html` | Empty state message |

## Snippet Algorithm

```typescript
private makeSnippet(content: string): string {
  if (!content) return 'No content';
  const stripped = content
    .replace(/[#>*_`~\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!stripped) return 'No content';
  return stripped.length > 60 ? stripped.slice(0, 60) + '…' : stripped;
}
```

Note: The regex strip is cosmetic (improves readability). Angular's `{{ }}` interpolation is the XSS mitigation — T-01-17 addressed.

## Deviations from Plan

### 1. [Angular 21 Convention] App class name and file naming

- **Found during:** Task 3 implementation
- **Issue:** Plan template uses `AppComponent` as class name and references `app.component.ts`. Actual Angular 21 CLI convention (established in Plan 01) uses class `App` in `app.ts`.
- **Fix:** Applied plan's intent to `app.ts` / `App` class — same logic, correct naming convention.
- **Impact:** None — class name is internal, selector `app-root` unchanged.

### 2. [Design Decision] RouterLinkActive not used for active state

- **Found during:** Task 1 implementation review
- **Issue:** Plan imports `RouterLinkActive` in the component. Active state is driven by `NotesService.activeNoteId` signal instead, which is the canonical source of truth. Using `RouterLinkActive` could mismatch when `activeNoteId` is set programmatically before navigation completes.
- **Fix:** Removed `RouterLinkActive` from imports; active class bound via `[class.note-list__item--active]="row.id === activeId()"`.
- **Files modified:** `note-list.component.ts` — `RouterLinkActive` not in imports array.

## Known Stubs

None — both components are fully wired. The sidebar renders from live `filteredNotes()` signal, and the New Note button creates real notes persisted to localStorage.

## Threat Surface Scan

All threats from the plan's STRIDE register are mitigated:

| Threat ID | Mitigation Applied |
|-----------|--------------------|
| T-01-16 | Title rendered via `{{ row.title }}` interpolation — Angular escapes HTML by default |
| T-01-17 | Snippet rendered via `{{ row.snippet }}` interpolation — escaping is actual mitigation; regex strip is cosmetic |
| T-01-18 | `@for` with `trackById` stable key minimizes DOM thrash; acceptable for personal use (~1k notes) |
| T-01-19 | Accepted — `createNote()` + `router.navigate()` are synchronous in-memory; no race window |
| T-01-20 | Accepted — UUID in `data-note-id` is not a secret; required for E2E tests |

## Self-Check: PASSED

- `src/app/layout/sidebar/note-list/note-list.component.ts` — FOUND
- `src/app/layout/sidebar/note-list/note-list.component.html` — FOUND
- `src/app/layout/sidebar/note-list/note-list.component.scss` — FOUND
- `src/app/layout/sidebar/sidebar.component.ts` — FOUND
- `src/app/layout/sidebar/sidebar.component.html` — FOUND
- `src/app/layout/sidebar/sidebar.component.scss` — FOUND
- `src/app/app.ts` contains `SidebarComponent` — FOUND
- `src/app/app.html` contains `<app-sidebar` — FOUND
- Commit d81adfa (Task 1 - NoteListComponent) — FOUND
- Commit a47ef1c (Task 2 - SidebarComponent) — FOUND
- Commit 4c5f6f0 (Task 3 - App shell wiring) — FOUND
- `ng build --configuration=development` exits 0 — VERIFIED
