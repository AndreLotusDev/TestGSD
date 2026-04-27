---
phase: quick
plan: 260427-rv3
subsystem: editor
tags: [bugfix, codemirror, signals, ux]
dependency_graph:
  requires: []
  provides: [stable-editor-cursor, no-blink-on-mode-switch]
  affects: [editor-page, editor-pane]
tech_stack:
  added: []
  patterns: [equality-guard-before-dispatch, editContent-signal-binding]
key_files:
  modified:
    - src/app/features/editor/editor-page.component.html
    - src/app/features/editor/editor-pane.component.ts
decisions:
  - "Bind [content] on EditorPaneComponent to editContent() (immediately updated) rather than note.content (debounce-delayed) to eliminate stale-content window"
  - "Equality guard (currentContent === newContent) placed inside ignoreNextUpdate check so no-op dispatches are skipped without altering the flag-reset logic"
metrics:
  duration: 83 seconds
  completed: 2026-04-27T23:07:52Z
  tasks: 2
  files_modified: 2
---

# Quick Task 260427-rv3: Fix Split Editor Blinking / Cursor Reset

**One-liner:** Replaced stale `note.content` binding on EditorPane with the live `editContent()` signal, and added an equality guard before CodeMirror dispatch to prevent cursor reset when debounce fires with unchanged content.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Bind editor-pane [content] to editContent() in all view-mode blocks | 0e15b9e | editor-page.component.html |
| 2 | Add equality guard in EditorPaneComponent content-sync effect | 5dec29a | editor-pane.component.ts |

## Root Cause

`EditorPageComponent` was passing `[content]="note.content || ''"` to both `<app-editor-pane>` instances. `note.content` is only updated after the `NotesService` debounce fires (~400 ms after typing). When the user typed, `editContent()` was immediately updated, but the freshly mounted `EditorPaneComponent` (after a view-mode switch) received the stale pre-debounce value. When the debounce later fired and `note.content` was updated, the content-sync `effect()` dispatched a full document replacement — resetting the cursor to position 0 even though the text was identical.

## Fixes Applied

### Task 1 — Template binding (editor-page.component.html)
Both `<app-editor-pane>` elements (split view and editor-only view) now receive `[content]="editContent()"` instead of `[content]="note.content || ''"`. `editContent()` is updated on every keystroke via `onEditorContent()`, so a newly mounted pane always gets the current typed content immediately.

### Task 2 — Equality guard (editor-pane.component.ts)
Inside the first `effect()` in `EditorPaneComponent`, before calling `editorView.dispatch()`, the fix reads `currentContent = editorView.state.doc.toString()` and returns early if `currentContent === newContent`. The `ignoreNextUpdate` flag is reset to `false` on the early-return path so it cannot get stuck. This prevents the cursor-reset dispatch when the two signals converge to the same string value after the debounce fires.

## Verification

- `npx tsc --noEmit` — exits 0, no errors.
- Zero occurrences of `[content]="note.content"` on `<app-editor-pane>` elements remain.
- `currentContent === newContent` guard present in the content-sync effect before `editorView.dispatch`.

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None.

## Threat Flags

None — no new network endpoints, auth paths, or trust boundaries introduced.

## Self-Check: PASSED

- `src/app/features/editor/editor-page.component.html` — modified, confirmed via grep
- `src/app/features/editor/editor-pane.component.ts` — modified, equality guard confirmed at line 42-45
- Commit `0e15b9e` exists in git log
- Commit `5dec29a` exists in git log
