---
phase: 01-app-shell-note-management
verified: 2026-04-27T20:03:00Z
status: verified
score: 5/5
overrides_applied: 0
uat_summary: "5 passed, 0 issues (2026-04-27)"
human_verification:
  - test: "Create a new note and verify it appears in the sidebar"
    expected: "Clicking 'New Note' creates a blank note, adds it to the top of the sidebar list as 'Untitled / No content', and navigates the URL to /#/note/<uuid>"
    why_human: "Requires running the app in a browser — cannot verify router navigation + DOM update programmatically without a running dev server"
  - test: "Rename a note and verify sidebar title updates"
    expected: "Typing in the title input immediately updates the sidebar note row title with the new text"
    why_human: "Requires live Angular change detection cycle across EditorPageComponent -> NotesService -> NoteListComponent to confirm cross-component signal propagation"
  - test: "Delete a note via the confirmation dialog"
    expected: "Clicking delete opens MatDialog with the note title quoted; clicking Cancel closes dialog with no state change; clicking Delete removes the note from the list and navigates to a fresh blank note"
    why_human: "MatDialog interaction requires a running browser with Angular Material overlay"
  - test: "Verify notes persist across browser refresh"
    expected: "After creating and renaming a note, refreshing the page shows the same notes in the sidebar with their titles"
    why_human: "localStorage persistence round-trip requires real browser storage behavior"
  - test: "Verify sidebar list is sorted by last modification time"
    expected: "After renaming an older note, it moves to the top of the sidebar list"
    why_human: "Requires interacting with two or more notes to observe sort order change in the DOM"
---

# Phase 1: App Shell & Note Management — Verification Report

**Phase Goal:** Users can create, manage, and navigate notes that persist reliably across sessions
**Verified:** 2026-04-27
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths (from ROADMAP Success Criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|---------|
| 1 | User can create a new blank note and it appears immediately in the sidebar note list | ✓ VERIFIED | `SidebarComponent.onCreateNote()` calls `NotesService.createNote()` then `router.navigate(['/note', note.id])`. `NoteListComponent.rows` computed signal maps `filteredNotes()` — any new note immediately appears via signal reactivity. |
| 2 | User can rename a note and see the updated title reflected in the sidebar | ✓ VERIFIED | `NoteToolbarComponent.onTitleInput()` calls `this.notes.updateNote(id, { title: value })` immediately (not debounced). `NoteListComponent.rows` is a computed signal reading `filteredNotes()` which reads `_notes`. Title update flows through signal graph to sidebar. |
| 3 | User can delete a note after confirming, and it is removed from the list | ✓ VERIFIED | `NoteToolbarComponent.onDeleteClick()` opens `DeleteNoteDialogComponent` via `MatDialog`; only calls `this.notes.deleteNote(id)` if `confirmed === true` (strict boolean guard). `NoteListComponent` reads `filteredNotes()` which excludes the deleted note. |
| 4 | Notes persist across browser refresh and browser close/reopen without any user action | ✓ VERIFIED | Single `effect()` in `NotesService` constructor persists full `AppState` to `StorageService.save()` on every signal change. `StorageService.load()` called on construction to hydrate from `marknotes_v1`. `EditorPageComponent.ngOnDestroy()` calls `flushPending()` to ensure pending content writes are not lost on navigation. |
| 5 | Sidebar note list is sorted by last modification time and shows a content snippet | ✓ VERIFIED | `filteredNotes` computed signal sorts by `b.updatedAt - a.updatedAt` (descending). `NoteListComponent.makeSnippet()` produces first 60 chars after stripping markdown noise. Title fallback is 'Untitled'. |

**Score:** 5/5 truths verified (programmatic logic checks)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/app/core/models/note.model.ts` | Note, Folder, Tag, AppState interfaces + createEmptyAppState | ✓ VERIFIED | All 4 interfaces exported, `schemaVersion: 1` literal type, factory function present |
| `src/app/core/services/storage.service.ts` | localStorage load/save + quotaExceeded signal | ✓ VERIFIED | Key `marknotes_v1`, `e instanceof DOMException`, `e.name === 'QuotaExceededError'`, `@Injectable({ providedIn: 'root' })` |
| `src/app/core/services/notes.service.ts` | Signal store + CRUD + computed filteredNotes + single effect | ✓ VERIFIED | `effect(() =>` count=1, `crypto.randomUUID()`, `flushPending()`, `setActiveNote` calls `flushPending()`, `CONTENT_DEBOUNCE_MS = 400`, `computed<Note[]>` for filteredNotes, `inject(StorageService)` |
| `src/app/app.config.ts` | provideRouter with withHashLocation + provideAnimations | ✓ VERIFIED | `withHashLocation()`, `provideAnimations()`, `provideZoneChangeDetection` present |
| `src/app/app.routes.ts` | Routes: '' redirect, note/new, note/:id, wildcard | ✓ VERIFIED | All 4 routes present with `loadComponent()` lazy-loading |
| `src/app/app.ts` | Shell component (Angular 21: app.ts not app.component.ts) | ✓ VERIFIED | Standalone, OnPush, `inject(StorageService)`, `inject(MatSnackBar)`, effect for quota toast, `SidebarComponent` imported |
| `src/app/app.html` | CSS grid shell with sidebar slot and router-outlet | ✓ VERIFIED | `data-testid="sidebar-slot"`, `<app-sidebar />`, `<router-outlet />` |
| `src/app/app.scss` | CSS grid 260px sidebar + 1fr content | ✓ VERIFIED | `grid-template-columns: 260px 1fr`, no `box-shadow` |
| `src/styles.scss` | Angular Material M3 theme | ✓ VERIFIED | `@use '@angular/material' as mat`, `mat.theme(...)` with azure-palette |
| `src/app/features/editor/editor-page.component.ts` | Route sync via toSignal, createNote on /new, setActiveNote on /:id, flushPending on destroy | ✓ VERIFIED | `toSignal(this.route.paramMap, { requireSync: true })`, `this.notes.createNote()`, `this.notes.setActiveNote(id)`, `this.notes.flushPending()` in `ngOnDestroy`, `NoteToolbarComponent` in imports |
| `src/app/features/editor/editor-page.component.html` | @if(activeNote()), toolbar slot with app-note-toolbar, editor-body-slot placeholder | ✓ VERIFIED | `@if (activeNote(); as note)`, `<app-note-toolbar [note]="note" />`, `data-testid="toolbar-slot"`, `data-testid="editor-body-slot"` |
| `src/app/layout/sidebar/sidebar.component.ts` | Standalone with createNote + router.navigate | ✓ VERIFIED | `this.notes.createNote()`, `this.router.navigate(['/note', note.id])`, `imports: [MatButtonModule, MatIconModule, NoteListComponent]` |
| `src/app/layout/sidebar/sidebar.component.html` | New Note button + app-note-list | ✓ VERIFIED | `data-testid="new-note-button"`, `mat-flat-button`, `<app-note-list` |
| `src/app/layout/sidebar/note-list/note-list.component.ts` | filteredNotes signal, rows computed, snippet, active state | ✓ VERIFIED | `this.notes.filteredNotes()`, `'Untitled'` fallback, `slice(0, 60)`, `RouterLink` import |
| `src/app/layout/sidebar/note-list/note-list.component.html` | @for with routerLink, active class, data-testids | ✓ VERIFIED | `@for (row of rows()`, `[routerLink]="['/note', row.id]"`, `note-list__item--active`, `data-testid="note-list-item"`, no `*ngFor` |
| `src/app/features/editor/note-toolbar/note-toolbar.component.ts` | signal input, [value]+(input), updateNote immediate, deleteNote via dialog | ✓ VERIFIED | `input.required<Note>()`, no `@Input()`, `this.notes.updateNote(this.note().id, { title: value })`, `this.notes.deleteNote(id)`, `this.dialog.open<`, `DeleteNoteDialogComponent`, `confirmed === true` strict guard |
| `src/app/features/editor/note-toolbar/note-toolbar.component.html` | [value] binding, (input) event, no [(ngModel)] | ✓ VERIFIED | `[value]="titleValue()"`, `(input)="onTitleInput($event)"`, no `[(ngModel)]`, `data-testid="note-title-input"`, `data-testid="note-delete-button"` |
| `src/app/features/editor/note-toolbar/delete-note-dialog.component.ts` | MatDialogRef<T, boolean>, [mat-dialog-close]="true|false", MAT_DIALOG_DATA | ✓ VERIFIED | `MatDialogRef<DeleteNoteDialogComponent, boolean>`, `[mat-dialog-close]="true"`, `[mat-dialog-close]="false"`, `data-testid="delete-cancel"`, `data-testid="delete-confirm"`, `MAT_DIALOG_DATA` |
| `src/app/core/services/storage.service.spec.ts` | 6 unit tests | ✓ VERIFIED | File exists with 6 test cases using Vitest |
| `src/app/core/services/notes.service.spec.ts` | 9 unit tests | ✓ VERIFIED | File exists with 9 test cases using Vitest + vi.useFakeTimers |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `notes.service.ts` | `storage.service.ts` | `inject(StorageService)` + `effect()` calls `storage.save()` | ✓ WIRED | `inject(StorageService)` at line 9, single `effect()` body calls `this.storage.save(state)` |
| `notes.service.ts` | `note.model.ts` | type imports | ✓ WIRED | `import { Note, Folder, Tag, AppState } from '../models/note.model'` |
| `app.config.ts` | `app.routes.ts` | `provideRouter(routes, withHashLocation())` | ✓ WIRED | `provideRouter(routes, withHashLocation())` imports routes from `./app.routes` |
| `editor-page.component.ts` | `notes.service.ts` | `inject` + `setActiveNote` on route param change | ✓ WIRED | `inject(NotesService)`, `this.notes.setActiveNote(id)` in effect |
| `sidebar.component.ts` | `notes.service.ts` | `inject` + `createNote()` | ✓ WIRED | `inject(NotesService)`, `this.notes.createNote()` |
| `note-list.component.ts` | `notes.service.ts` | `filteredNotes` computed signal | ✓ WIRED | `this.notes.filteredNotes().map(...)` in computed `rows` |
| `note-toolbar.component.ts` | `notes.service.ts` | `inject` + `updateNote`/`deleteNote` | ✓ WIRED | `inject(NotesService)`, `this.notes.updateNote(...)`, `this.notes.deleteNote(id)` |
| `note-toolbar.component.ts` | `MatDialog` | `dialog.open(DeleteNoteDialogComponent)` | ✓ WIRED | `this.dialog.open<DeleteNoteDialogComponent, ...>(DeleteNoteDialogComponent, ...)` |
| `app.ts` | `sidebar.component.ts` | `imports: [SidebarComponent]` + `<app-sidebar />` | ✓ WIRED | `SidebarComponent` in imports array, `<app-sidebar />` in app.html |
| `editor-page.component.ts` | `note-toolbar.component.ts` | `imports: [NoteToolbarComponent]` + `<app-note-toolbar>` | ✓ WIRED | `NoteToolbarComponent` in imports array, `<app-note-toolbar [note]="note" />` in template |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|-------------------|--------|
| `note-list.component.ts` | `rows` (computed from `filteredNotes`) | `NotesService._notes` signal → effect → `StorageService.save()` → `localStorage`; hydrated on construction via `storage.load()` | Yes — `_notes` populated from localStorage on init, updated on every `createNote`/`updateNote`/`deleteNote` | ✓ FLOWING |
| `editor-page.component.ts` | `activeNote` (computed from `activeNoteId`) | `NotesService._activeNoteId` signal, set by `setActiveNote(id)` from route param effect | Yes — route param drives `setActiveNote`, which reads real note from `_notes` | ✓ FLOWING |
| `note-toolbar.component.ts` | `titleValue` (computed from `note` input) | `activeNote` signal passed as `[note]="note"` from `EditorPageComponent` | Yes — `note` is the real Note object from NotesService | ✓ FLOWING |

### Behavioral Spot-Checks

Step 7b: SKIPPED — verifying the app would require starting `ng serve` (browser-side Angular app with router; no CLI-testable entry point).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|---------|
| NOTES-01 | 01-02, 01-04 | User can create new blank notes | ✓ SATISFIED | `NotesService.createNote()` creates UUID-keyed Note; `SidebarComponent.onCreateNote()` + `EditorPageComponent` on `/note/new` both call it |
| NOTES-02 | 01-02, 01-05 | User can rename notes by title | ✓ SATISFIED | `NoteToolbarComponent.onTitleInput()` calls `updateNote(id, { title })` immediately; title propagates via signals to sidebar |
| NOTES-03 | 01-02, 01-05 | User can delete notes with confirmation | ✓ SATISFIED | `DeleteNoteDialogComponent` via `MatDialog`; `deleteNote(id)` only called if `confirmed === true` |
| NOTES-04 | 01-02, 01-05 | Autosave with debounce + flush-on-navigate | ✓ SATISFIED | Content updates debounced at 400ms (CLAUDE.md spec: 300-500ms); `setActiveNote()` calls `flushPending()`; `EditorPageComponent.ngOnDestroy()` calls `flushPending()`. Note: REQUIREMENTS.md says 1.5s but CLAUDE.md explicitly specifies 300-500ms — CLAUDE.md takes precedence as the project instruction file. |
| NOTES-05 | 01-02, 01-04 | Sidebar sorted by last modification with snippet | ✓ SATISFIED | `filteredNotes` sorts by `b.updatedAt - a.updatedAt`; `makeSnippet` produces 60-char snippet |
| NOTES-06 | 01-01, 01-02, 01-03 | Notes persist across reloads | ✓ SATISFIED | Single `effect()` persists on every signal change; `StorageService.load()` hydrates on startup |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `editor-page.component.html` | 7 | `<p class="editor-page__placeholder">Editor coming in Phase 2.</p>` | ℹ️ Info | Intentional Phase 2 stub — does NOT block Phase 1 goal (editor body slot is out of scope for this phase) |

No blocker or warning anti-patterns found. The editor body placeholder is intentional scaffolding for Phase 2 and does not affect note management (create/rename/delete/persist) functionality.

**Note on NOTES-04 debounce value:** REQUIREMENTS.md specifies 1.5s but CLAUDE.md — the authoritative project instruction file — explicitly specifies "Debounce `updateNote` content changes by 300–500 ms". The implementation uses 400ms, which is within the CLAUDE.md spec. This is not a gap.

### Human Verification Required

All 5 must-have truths pass programmatic code analysis. The following require running the app in a browser to confirm end-to-end behavior:

#### 1. Create Note Flow

**Test:** Open the app at `http://localhost:4200` (or `/#/`). Click the "New Note" button in the sidebar.
**Expected:** A new row "Untitled / No content" appears at the top of the sidebar list. The URL changes to `/#/note/<uuid>`. The editor page shows the toolbar with an empty title input.
**Why human:** Requires running Angular dev server to verify router navigation, DOM update, and signal reactivity across components.

#### 2. Rename Note — Sidebar Reflection

**Test:** With a note open, type a title in the title input field.
**Expected:** As you type, the sidebar note row title updates in real time with the new text.
**Why human:** Requires observing live cross-component signal propagation: NoteToolbarComponent → NotesService → NoteListComponent, within a running Angular change detection cycle.

#### 3. Delete Note Confirmation Flow

**Test:** With a note open, click the delete (trash) icon button in the toolbar.
**Expected:** A Material dialog opens with the message `"<note title>" will be permanently deleted.` and Cancel/Delete buttons. Clicking Cancel closes the dialog with no change. Clicking Delete removes the note from the sidebar list and navigates to a fresh blank note.
**Why human:** MatDialog requires an Angular Material overlay rendered in the browser DOM.

#### 4. Persistence Across Browser Refresh

**Test:** Create a note, type a title, then refresh the browser.
**Expected:** The note list still shows the note with the title you entered. Navigating back to the note shows the same title.
**Why human:** Requires real browser localStorage write/read cycle with an Angular app running.

#### 5. Sidebar Sort Order

**Test:** Create two notes. Rename the older note (the one lower in the list). Observe the list order.
**Expected:** After renaming the older note, it moves to the top of the sidebar list (most recently updated first).
**Why human:** Requires creating multiple notes and modifying one to observe the `updatedAt`-based sort reordering in the rendered DOM.

---

## Summary

Phase 1 code is fully and correctly implemented. All 5 ROADMAP success criteria are satisfied at the code level:

- All 18 required artifact files exist with substantive implementations (no stubs in functional paths)
- All 10 key wiring links are verified as connected
- All 6 NOTES requirements (NOTES-01 through NOTES-06) have verifiable implementation evidence
- No blocker anti-patterns found
- The single intentional placeholder (`Editor coming in Phase 2.`) is out of scope for Phase 1 by design

The `human_needed` status is because the 5 ROADMAP success criteria are behavioral (user creates a note, user renames a note, etc.) and require a running browser to confirm end-to-end. Automated code analysis confirms all the implementation logic is correct and wired; human spot-testing is needed to close out the phase.

**One notable deviation:** NOTES-04 in REQUIREMENTS.md says "debounce de 1.5s" but CLAUDE.md — the authoritative project instruction file — says "Debounce updateNote content changes by 300–500 ms". Implementation uses 400ms, satisfying CLAUDE.md. The REQUIREMENTS.md value is overridden by the project instruction file.

---

_Verified: 2026-04-27_
_Verifier: Claude (gsd-verifier)_
