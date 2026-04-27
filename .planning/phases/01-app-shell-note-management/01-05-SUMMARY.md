---
phase: 01-app-shell-note-management
plan: 05
subsystem: editor-toolbar
tags: [angular, material, dialog, signals, toolbar, note-management]
dependency_graph:
  requires:
    - src/app/core/services/notes.service.ts (NotesService.updateNote, deleteNote, flushPending)
    - src/app/core/models/note.model.ts (Note interface)
    - src/app/features/editor/editor-page.component.ts (toolbar-slot placeholder from Plan 03)
  provides:
    - NoteToolbarComponent (selector: app-note-toolbar) — title input + delete button
    - DeleteNoteDialogComponent (selector: app-delete-note-dialog) — MatDialog confirmation
  affects:
    - Phase 2 (editor/preview panes slot into data-testid="editor-body-slot", which is now underneath the wired toolbar)
tech_stack:
  added: []
  patterns:
    - signal input.required<Note>() — Angular signals API, not @Input() decorator
    - "[value] + (input) event pattern for title — no [(ngModel)] feedback loop"
    - MatDialog with TypeScript generic MatDialogRef<T, boolean> for typed dialog result
    - firstValueFrom(ref.afterClosed()) for async/await dialog result consumption
    - Strict boolean guard (confirmed === true) for delete — T-01-24 mitigation
    - ChangeDetectionStrategy.OnPush on all new components
key_files:
  created:
    - src/app/features/editor/note-toolbar/delete-note-dialog.component.ts
    - src/app/features/editor/note-toolbar/note-toolbar.component.ts
    - src/app/features/editor/note-toolbar/note-toolbar.component.html
    - src/app/features/editor/note-toolbar/note-toolbar.component.scss
  modified:
    - src/app/features/editor/editor-page.component.ts
    - src/app/features/editor/editor-page.component.html
decisions:
  - "Strict boolean guard `if (confirmed === true)` on delete — string 'true' or truthy non-boolean will NOT trigger delete (T-01-24)"
  - "cdkFocusInitial on Delete button in dialog — Material a11y guidance for confirmation dialogs"
  - "Title updateNote is immediate (not debounced) per Plan 02 contract — title reflects in sidebar instantly"
  - "Post-delete navigation to /note/new which triggers EditorPageComponent to create a fresh blank note"
metrics:
  duration: "3 minutes"
  completed_date: "2026-04-27"
  tasks_completed: 3
  files_created: 4
  files_modified: 2
---

# Phase 01 Plan 05: NoteToolbarComponent — Title Rename and Delete with Confirmation Summary

NoteToolbarComponent with signal-input title field (immediate updateNote) and delete button opening a typed MatDialog confirmation that on confirm calls deleteNote then navigates to /note/new — completing Phase 1's full note management surface.

## What Was Built

### DeleteNoteDialogComponent (`src/app/features/editor/note-toolbar/delete-note-dialog.component.ts`)

- Standalone OnPush component with inline template (single-file, small enough)
- Accepts `DeleteNoteDialogData { title: string }` via `MAT_DIALOG_DATA` injection token
- Returns `boolean` via `[mat-dialog-close]="true"` (confirm) and `[mat-dialog-close]="false"` (cancel)
- TypeScript generic: `MatDialogRef<DeleteNoteDialogComponent, boolean>` for typed result
- `cdkFocusInitial` on Delete button — Material a11y guidance for confirmation dialogs
- `data-testid="delete-cancel"` and `data-testid="delete-confirm"` for downstream tests

### NoteToolbarComponent (`src/app/features/editor/note-toolbar/`)

- Selector: `app-note-toolbar`
- `readonly note = input.required<Note>()` — signal input API (not `@Input()` decorator) per CLAUDE.md
- `readonly titleValue = computed(() => this.note().title ?? '')` — computed signal for DOM binding
- Template uses `[value]="titleValue()"` (one-way) + `(input)="onTitleInput($event)"` (event) — no `[(ngModel)]` per CLAUDE.md anti-pattern rule
- `onTitleInput()` calls `this.notes.updateNote(id, { title: value })` immediately (not debounced)
- `onDeleteClick()` opens `DeleteNoteDialogComponent` via `MatDialog` and consumes result with `firstValueFrom(ref.afterClosed())`
- Strict boolean guard: `if (confirmed === true)` — truthy string or other non-boolean does NOT trigger delete
- On confirm: `this.notes.deleteNote(id)` then `this.router.navigate(['/note', 'new'])`
- `ChangeDetectionStrategy.OnPush`

### EditorPageComponent wiring (`src/app/features/editor/editor-page.component.ts/.html`)

- Added `NoteToolbarComponent` to `imports` array
- Replaced `<h2 class="editor-page__title-placeholder">` placeholder with `<app-note-toolbar [note]="note" />`
- All `data-testid` attributes preserved: `toolbar-slot`, `editor-body-slot`, `editor-page`
- `ngOnDestroy()` with `this.notes.flushPending()` preserved (NOTES-04 invariant — unchanged)

## Component Selectors

| Selector | Component | File |
|----------|-----------|------|
| `app-note-toolbar` | NoteToolbarComponent | `note-toolbar/note-toolbar.component.ts` |
| `app-delete-note-dialog` | DeleteNoteDialogComponent | `note-toolbar/delete-note-dialog.component.ts` |

## `data-testid` Attributes Added

| Attribute | Element | Purpose |
|-----------|---------|---------|
| `note-title-input` | `<input>` in NoteToolbarComponent | Title field for downstream tests |
| `note-delete-button` | `<button>` in NoteToolbarComponent | Delete trigger for downstream tests |
| `delete-cancel` | Cancel button in DeleteNoteDialogComponent | Dialog cancel action tests |
| `delete-confirm` | Delete button in DeleteNoteDialogComponent | Dialog confirm action tests |

## Post-Delete Navigation Behavior

1. User clicks delete button (`data-testid="note-delete-button"`)
2. MatDialog opens `DeleteNoteDialogComponent` with note title
3. User clicks Cancel (`[mat-dialog-close]="false"`) → dialog closes, no state change
4. User clicks Delete (`[mat-dialog-close]="true"`) → `confirmed === true` (strict)
5. `NotesService.deleteNote(id)` removes note from signal store, clears activeNoteId
6. `this.router.navigate(['/note', 'new'])` navigates to `/note/new`
7. `EditorPageComponent` effect detects `segment === 'new'`, calls `createNote()`, replaces URL with `/note/<new-uuid>`
8. Result: user lands on a fresh blank note — dead URL never shown

## NOTES-04 flushPending() Preservation

`EditorPageComponent.ngOnDestroy()` was preserved exactly:
```typescript
ngOnDestroy(): void {
  this.notes.flushPending();
}
```
This ensures any pending debounced content write is flushed when navigating away from a note. The Task 3 change only added `NoteToolbarComponent` to `imports[]` and replaced the toolbar placeholder in the template — `ngOnDestroy` was not touched.

## Phase 1 Acceptance — All 6 NOTES Requirements

| Requirement | Evidence |
|-------------|----------|
| NOTES-01: Create notes | `NotesService.createNote()` called in `EditorPageComponent` on `note/new` route — implemented Plan 03 |
| NOTES-02: Rename notes | `NoteToolbarComponent.onTitleInput()` calls `updateNote(id, { title })` immediately; title reflects in sidebar via `filteredNotes` computed signal |
| NOTES-03: Delete with confirmation | `onDeleteClick()` opens `DeleteNoteDialogComponent` via `MatDialog`; `deleteNote()` called only if `confirmed === true` |
| NOTES-04: Flush-on-navigate autosave | `EditorPageComponent.ngOnDestroy()` calls `flushPending()` — preserved across Plan 03 and Plan 05 wiring changes |
| NOTES-05: List notes sorted by update time | `NotesService.filteredNotes` computed signal returns notes sorted by `updatedAt` desc — implemented Plan 02 |
| NOTES-06: Persist to localStorage | Single `effect()` in `NotesService` persists full `AppState` to `StorageService.save()` on every signal change — implemented Plan 02 |

## Deviations from Plan

None — plan executed exactly as written. All three tasks completed in sequence with build verification between each. No bugs found, no architectural changes needed, no missing dependencies.

## Known Stubs

| Stub | File | Reason |
|------|------|--------|
| `<p class="editor-page__placeholder">Editor coming in Phase 2.</p>` | `editor-page.component.html` | Intentional — Phase 2 replaces `editor-body-slot` with CodeMirror + ngx-markdown split pane |

This stub does not block Phase 1's goal. All note management operations (create, rename, delete, persist) are fully functional.

## Threat Surface Scan

No new network endpoints, auth paths, or external file access introduced. All operations remain in the localStorage trust boundary. STRIDE mitigations applied:

| Threat ID | Mitigation Applied |
|-----------|--------------------|
| T-01-21 | Title rendered via `[value]` and `{{ }}` interpolation only — no `[innerHTML]`, Angular escapes both |
| T-01-22 | MatDialog confirmation required; explicit boolean return with `cdkFocusInitial` on destructive action |
| T-01-23 | Accepted for v1 — title writes immediate but signal coalescing + small localStorage state |
| T-01-24 | TypeScript generic `MatDialogRef<DeleteNoteDialogComponent, boolean>` + runtime `if (confirmed === true)` strict guard |
| T-01-25 | Accepted — personal-use single-user app, titles are user's own data |
| T-01-26 | `[(ngModel)]` explicitly absent; acceptance criteria grep-asserted its absence |

## Self-Check: PASSED

- `src/app/features/editor/note-toolbar/delete-note-dialog.component.ts` — FOUND
- `src/app/features/editor/note-toolbar/note-toolbar.component.ts` — FOUND
- `src/app/features/editor/note-toolbar/note-toolbar.component.html` — FOUND
- `src/app/features/editor/note-toolbar/note-toolbar.component.scss` — FOUND
- `src/app/features/editor/editor-page.component.ts` with `NoteToolbarComponent` in imports — FOUND
- `src/app/features/editor/editor-page.component.html` with `<app-note-toolbar [note]="note"` — FOUND
- `editor-page.component.ts` still contains `this.notes.flushPending()` in ngOnDestroy — FOUND
- Commit 287283b (Task 1 — DeleteNoteDialogComponent) — FOUND
- Commit aa37d03 (Task 2 — NoteToolbarComponent) — FOUND
- Commit ee120c1 (Task 3 — EditorPageComponent wiring) — FOUND
- `ng build --configuration=development` exits 0 — VERIFIED
- All Task 1/2/3 acceptance criteria — ALL PASS
