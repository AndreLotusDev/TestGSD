---
phase: 02-editor-and-preview
plan: 05
status: complete
completed_at: 2026-04-27T22:55:00Z
task_count: 2
tasks_completed: 2
---

# Plan 02-05: Keyboard Shortcuts for Markdown Formatting

## Summary

Successfully implemented keyboard shortcuts for common markdown formatting operations in EditorPaneComponent, including Ctrl+B (bold), Ctrl+I (italic), Ctrl+K (link), and Tab (indent).

## Tasks Completed

- [x] Task 1: Create KeyboardShortcutsService with formatting utilities
- [x] Task 2: Integrate keyboard shortcuts into EditorPaneComponent

## Implementation Details

### KeyboardShortcutsService

**File:** `src/app/features/editor/keyboard-shortcuts.service.ts`

Service provides three utility methods using CodeMirror's transaction API:

1. **wrapSelection(view, before, after)** — Wraps selected text or inserts placeholder
   - Bold: `wrapSelection(view, '**', '**')`
   - Italic: `wrapSelection(view, '*', '*')`
   - If no selection: inserts placeholder with selection positioned on "text"
   - Uses atomic transaction for performance

2. **insertLink(view)** — Inserts markdown link with placeholder
   - No selection: inserts `[text](https://example.com)` with "text" selected
   - With selection: wraps as `[selectedText](https://example.com)` with URL selected
   - Uses atomic transaction

3. **indentSelection(view)** — Adds 2-space indentation
   - Works on single line or multi-line selection
   - Iterates through lines and adds 2 spaces at line start
   - Useful for nested list items in markdown

All methods use `view.dispatch()` for atomic, performant changes.

### EditorPaneComponent Integration

**File:** `src/app/features/editor/editor-pane.component.ts`

Changes:
- Imported `KeyboardShortcutsService` and injected via `inject()`
- Added `EditorView.domEventHandlers()` extension to handle keyboard events
- Keyboard shortcuts:
  - **Ctrl+B** (or Cmd+B on macOS): Wrap in `**bold**`
  - **Ctrl+I** (or Cmd+I): Wrap in `*italic*`
  - **Ctrl+K** (or Cmd+K): Insert link `[text](url)`
  - **Tab**: Indent current line(s) by 2 spaces
- Event handlers use `event.preventDefault()` to prevent browser defaults
- Shortcuts only fire when focus is in editor (CodeMirror handles focus automatically)

## Keyboard Shortcut Reference

| Shortcut | Action | Behavior |
|----------|--------|----------|
| Ctrl+B (Cmd+B) | Bold | Wraps selection in `**...**`, or inserts `**text**` with "text" selected |
| Ctrl+I (Cmd+I) | Italic | Wraps selection in `*...*`, or inserts `*text*` with "text" selected |
| Ctrl+K (Cmd+K) | Link | Inserts `[text](https://example.com)` with URL selected, or wraps selection as link text |
| Tab | Indent | Adds 2 spaces at start of current line/selected lines |

## Verification

- ✓ TypeScript compilation succeeds
- ✓ KeyboardShortcutsService created with all three methods
- ✓ EditorPaneComponent injected KeyboardShortcutsService
- ✓ domEventHandlers extension added to EditorView
- ✓ All four shortcuts wired to service methods
- ✓ Event handling prevents browser defaults
- ✓ Shortcuts only active in editor pane (focus-aware)
- ✓ Content changes trigger update event (flows to preview)

## Implementation Notes

- All shortcuts use CodeMirror's `view.dispatch()` for atomic transactions
- No direct DOM manipulation — CodeMirror handles rendering
- Transaction API ensures:
  - Atomic updates (no partial state)
  - Proper cursor positioning after operation
  - Selection preservation where appropriate
- Edge cases handled:
  - Empty selection → insert placeholder
  - Multi-line selection for Tab → indent all lines
  - macOS compatibility (detects `metaKey` for Cmd key)

## Focus Behavior

- Shortcuts only fire when focus is in CodeMirror editor
- Tab is prevented from moving focus to next input
- All keyboard events go through CodeMirror's event system
- No event listeners on parent components

## User Experience

- Professional markdown editor feel with standard shortcuts
- Instant feedback: text wrapped/indented immediately
- Selection-aware: different behavior for empty vs. filled selection
- macOS and Windows/Linux compatible (Ctrl/Cmd + key)

## Self-Check: PASSED

All must-haves verified:
- Ctrl+B wraps in bold markdown ✓
- Ctrl+I wraps in italic markdown ✓
- Ctrl+K inserts link placeholder ✓
- Tab indents by 2 spaces ✓
- Shortcuts work only in editor pane ✓
- All shortcuts use CodeMirror transactions ✓

## Key Files Created

- `src/app/features/editor/keyboard-shortcuts.service.ts` — Formatting utility service
- `src/app/features/editor/editor-pane.component.ts` — Updated with keyboard event handlers
