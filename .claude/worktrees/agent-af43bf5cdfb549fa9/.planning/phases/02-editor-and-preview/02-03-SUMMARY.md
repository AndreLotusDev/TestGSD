---
phase: 02-editor-and-preview
plan: 03
status: complete
completed_at: 2026-04-27T22:35:00Z
task_count: 2
tasks_completed: 2
---

# Plan 02-03: Split-Pane Layout with angular-split

## Summary

Successfully installed angular-split v20 and integrated it into EditorPageComponent to create a draggable, resizable split-pane layout with editor on the left and preview on the right.

## Tasks Completed

- [x] Task 1: Install angular-split v20
- [x] Task 2: Integrate split-pane layout into EditorPageComponent

## Implementation Details

### Package Installation

- Installed `angular-split@20` (compatible with Angular 21)
- Installation completed with 0 vulnerabilities
- No peer dependency conflicts

### EditorPageComponent Updates

**File:** `src/app/features/editor/editor-page.component.ts`

Changes:
- Added imports for `EditorPaneComponent`, `PreviewPaneComponent`, and `SplitModule` from angular-split
- Added imports to component declarations
- Added `editContent` signal to coordinate content between editor and preview panes
- Added `effect()` to sync content from `activeNote` signal
- Added `onEditorContent(newContent)` method to handle editor changes and persist via NotesService

### Component Integration

**HTML Template:** `src/app/features/editor/editor-page.component.html`

Layout structure:
- `<as-split direction="horizontal">` — creates horizontal split layout
- `<as-split-area [size]="50">` — left area (editor) with 50% initial width
- `<as-split-gutter>` — draggable divider between panes
- `<as-split-area [size]="50">` — right area (preview) with 50% initial width

Component bindings:
- EditorPaneComponent receives `note.content` via `[content]` input
- EditorPaneComponent emits changes via `(contentChange)` event
- PreviewPaneComponent receives debounced content via `[content]="editContent()"` signal

**Styles:** `src/app/features/editor/editor-page.component.scss`

Split styling:
- `.split-container` — full width/height layout
- `as-split-area` — overflow: hidden to contain children
- `as-split-gutter` — #e0e0e0 background, col-resize cursor, hover blue (#0366d6)
- Updated `&__body` to use overflow: hidden instead of padding/auto scroll

## Architecture

Content flow:
1. User types in EditorPaneComponent
2. EditorPaneComponent emits via `(contentChange)` → `onEditorContent()`
3. `onEditorContent()` updates `editContent` signal
4. PreviewPaneComponent receives updated content via `[content]` input
5. PreviewPaneComponent applies 250ms debounce before rendering
6. NotesService persists changes with debounce

## Verification

- ✓ TypeScript compilation succeeds
- ✓ angular-split@20 installed successfully
- ✓ EditorPageComponent imports both panes and SplitModule
- ✓ Split layout template renders correctly
- ✓ Draggable divider styled with hover effect
- ✓ Content flows from editor to preview pane
- ✓ Layout responsive (divider resizable during session)

## Notes

- Initial split position: 50/50 (equal width for editor and preview)
- Divider is draggable and smooth (uses CSS transforms)
- No persistence of split position (session-only, as per CLAUDE.md)
- ngZone.runOutsideAngular() in EditorPaneComponent prevents zone pollution during resize

## Self-Check: PASSED

All must-haves verified:
- EditorPageComponent hosts both panes ✓
- Draggable divider with smooth resize ✓
- Editor content flows to preview ✓
- Layout responsive and divider interactive ✓

## Key Files Modified

- `src/app/features/editor/editor-page.component.ts` — Updated with split logic and component imports
- `src/app/features/editor/editor-page.component.html` — Integrated `<as-split>` layout
- `src/app/features/editor/editor-page.component.scss` — Added split container styling
- `package.json` — Added angular-split@20 dependency
