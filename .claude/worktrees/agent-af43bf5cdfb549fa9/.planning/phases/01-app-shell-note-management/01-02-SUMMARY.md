---
phase: 01-app-shell-note-management
plan: 02
subsystem: data-layer
tags: [angular, signals, localStorage, storage, crud, debounce, tdd, vitest]
dependency_graph:
  requires:
    - src/app/core/models/note.model.ts (Note, Folder, Tag, AppState, createEmptyAppState)
  provides:
    - StorageService (localStorage read/write + quota-error signal)
    - NotesService (signal store, CRUD, computed selectors, single-effect persistence)
  affects:
    - All downstream plans in Phase 01 (plans 03-05 inject NotesService/StorageService)
tech_stack:
  added: []
  patterns:
    - Angular Signals with asReadonly() public surface (T-01-05 mitigated)
    - Single effect() for all persistence (prevents double-write per tick)
    - Debounce via setTimeout at 400ms for content-only patches
    - flushPending() called in setActiveNote() for flush-on-navigate (NOTES-04)
    - Defensive JSON shape validation in StorageService.load() (T-01-06 mitigated)
    - QuotaExceededError caught and surfaced via signal (T-01-07 mitigated)
    - schemaVersion: 1 literal type enforced at load time (T-01-08 mitigated)
key_files:
  created:
    - src/app/core/services/storage.service.ts
    - src/app/core/services/storage.service.spec.ts
    - src/app/core/services/notes.service.ts
    - src/app/core/services/notes.service.spec.ts
  modified: []
decisions:
  - Angular 21 test runner uses Vitest (not Karma/Jasmine) — tests use vi.spyOn/vi.useFakeTimers instead of jasmine.createSpyObj/fakeAsync+tick
  - NotesService.updateNote debounces ONLY when patch contains exactly {content} with no other keys — title/folder/tag changes remain immediate
  - flushPending() cancels the timer and applies patch synchronously — safe to call from ngOnDestroy
metrics:
  duration: "5 minutes"
  completed_date: "2026-04-27"
  tasks_completed: 2
  files_created: 4
  files_modified: 0
---

# Phase 01 Plan 02: StorageService and NotesService Signal Store Summary

StorageService wrapping localStorage under single key `marknotes_v1` with defensive shape validation and QuotaExceededError signal, plus NotesService signal store with full CRUD, 400ms content debounce, flush-on-navigate, and single-effect persistence — 15 unit tests passing via Vitest.

## What Was Built

### StorageService (`src/app/core/services/storage.service.ts`)

- `load()` reads `marknotes_v1` from localStorage, validates `schemaVersion === 1` and `Array.isArray(notes)`, falls back to `createEmptyAppState()` on any parse or shape failure
- `save(state)` serializes AppState to JSON, resets `quotaExceeded` signal on success, catches `QuotaExceededError` (DOMException name + code 22) and sets `quotaExceeded` signal to true without re-throwing
- `clear()` removes the `marknotes_v1` key
- `quotaExceeded: Signal<boolean>` — consumers (Plan 03 shell) can subscribe to show a toast

### NotesService (`src/app/core/services/notes.service.ts`)

- Hydrates from `StorageService.load()` in constructor
- All public signals exposed via `.asReadonly()` — no component can write signals directly
- Single `effect()` persists full AppState to StorageService on every signal change
- `createNote()` creates UUID-keyed Note with `crypto.randomUUID()`, prepends to notes, sets active
- `updateNote(id, patch)`: content-only patches debounced 400ms; all other patches immediate
- `flushPending()` forces synchronous apply of any pending debounced write
- `setActiveNote(id)` calls `flushPending()` before switching (NOTES-04 flush-on-navigate)
- `deleteNote(id)` removes note, clears `activeNoteId` if matched, cancels any pending debounce
- `filteredNotes` computed signal returns notes sorted by `updatedAt` descending

## Public API Signatures

```typescript
// StorageService
load(): AppState
save(state: AppState): void
clear(): void
readonly quotaExceeded: Signal<boolean>

// NotesService
readonly notes: Signal<Note[]>
readonly folders: Signal<Folder[]>
readonly tags: Signal<Tag[]>
readonly activeNoteId: Signal<string | null>
readonly activeNote: Signal<Note | null>
readonly filteredNotes: Signal<Note[]>   // sorted by updatedAt desc

createNote(): Note
updateNote(id: string, patch: Partial<Pick<Note, 'title'|'content'|'folderId'|'tagIds'>>): void
deleteNote(id: string): void
setActiveNote(id: string | null): void
flushPending(): void
```

## Debounce Constant

`CONTENT_DEBOUNCE_MS = 400` (module-level constant in `notes.service.ts`)

## Test Results

| Spec File | Tests | Status |
|-----------|-------|--------|
| storage.service.spec.ts | 6 | All passed |
| notes.service.spec.ts | 9 | All passed |
| **Total** | **15** | **All passed** |

No flaky or skipped tests. Vitest fake timers (`vi.useFakeTimers()` / `vi.advanceTimersByTime(400)`) used for debounce tests — equivalent to Angular Karma `fakeAsync` + `tick()` as specified in the plan.

## TDD Gate Compliance

- RED gate (test commits): `3f598ac` (StorageService), `7b89580` (NotesService)
- GREEN gate (implementation commits): `e233fcc` (StorageService), `596c4b9` (NotesService)
- REFACTOR gate: not required — implementations were clean from the start

## Deviations from Plan

### 1. Test Runner: Vitest instead of Karma/Jasmine

**Found during:** Task 1 test execution
**Issue:** The plan specified `jasmine.createSpyObj` and `fakeAsync` + `tick()` (Karma/Jasmine APIs). Angular 21 uses Vitest as the default test runner (`vitest: ^4.0.8` in package.json), and Jasmine globals (`spyOn`, `jasmine.Spy`) are not available.
**Fix:** Rewrote test specs using Vitest APIs:
- `vi.spyOn(Storage.prototype, 'setItem')` instead of `spyOn(localStorage, 'setItem')`
- `vi.useFakeTimers()` + `vi.advanceTimersByTime(400)` instead of `fakeAsync` + `tick(400)`
- `vi.fn().mockReturnValue(...)` instead of `jasmine.createSpyObj`
- `Signal<boolean>` type annotation for mock's `quotaExceeded` property
**Files modified:** `storage.service.spec.ts`, `notes.service.spec.ts`
**Impact:** Functionally equivalent — all 9 NotesService and 6 StorageService behaviors are tested with the same coverage depth.

## Known Stubs

None — both services implement full production behavior. No placeholder data, no TODOs in critical paths.

## Threat Surface Scan

No new network endpoints, auth paths, or external file access introduced. Both services operate on localStorage (same trust boundary established in plan 01's threat model). All mitigations from the plan's STRIDE register are implemented:

| Threat ID | Mitigation Applied |
|-----------|--------------------|
| T-01-05 | All public signals via `.asReadonly()` |
| T-01-06 | `load()` validates schemaVersion + array shapes, falls back to empty |
| T-01-07 | `save()` catches QuotaExceededError, sets `quotaExceeded` signal |
| T-01-08 | `schemaVersion: 1` check in `load()` rejects non-1 versions |
| T-01-09 | Accepted — personal use, no encryption needed |
| T-01-10 | `setActiveNote()` calls `flushPending()` before switching |

## Self-Check: PASSED

- `src/app/core/services/storage.service.ts` — FOUND
- `src/app/core/services/storage.service.spec.ts` — FOUND
- `src/app/core/services/notes.service.ts` — FOUND
- `src/app/core/services/notes.service.spec.ts` — FOUND
- Commit 3f598ac (StorageService RED tests) — FOUND
- Commit e233fcc (StorageService GREEN implementation) — FOUND
- Commit 7b89580 (NotesService RED tests) — FOUND
- Commit 596c4b9 (NotesService GREEN implementation) — FOUND
- 15/15 unit tests passing — VERIFIED
- `ng build` exits 0 — VERIFIED
