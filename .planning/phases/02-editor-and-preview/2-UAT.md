---
status: testing
phase: 02-editor-and-preview
source: 02-01-SUMMARY.md, 02-02-SUMMARY.md, 02-03-SUMMARY.md, 02-04-SUMMARY.md, 02-05-SUMMARY.md
started: 2026-04-27T20:00:00Z
updated: 2026-04-27T20:00:00Z
---

## Current Test

number: 1
name: Markdown Syntax Highlighting in Editor
expected: |
  Open the editor. Type markdown code block:
  ```javascript
  const hello = "world";
  ```
  Verify that keywords (const) are highlighted in blue, string in green, etc. Syntax highlighting should be visible as you type.
awaiting: user response

## Tests

### 1. Markdown Syntax Highlighting in Editor
expected: Editor pane shows syntax highlighting for code blocks, keywords colored differently from strings and comments
result: pending

### 2. Preview Renders Markdown with Syntax Highlighting
expected: Type markdown in editor (headers, bold, code blocks). Preview pane shows formatted output with syntax highlighting on code blocks
result: pending

### 3. Split Pane Layout Displays Correctly
expected: Editor on left (50%), preview on right (50%), with a visible draggable divider between them
result: pending

### 4. Draggable Divider Resizes Panes
expected: Click and drag the divider between panes. Editor and preview panes resize smoothly as divider moves
result: pending

### 5. Switch to Editor-Only View
expected: Click Editor button in toolbar. Preview pane disappears, editor takes full width
result: pending

### 6. Switch to Preview-Only View
expected: Click Preview button in toolbar. Editor pane disappears, preview takes full width
result: pending

### 7. Switch Back to Split View
expected: Click Split button in toolbar. Both editor and preview return visible side-by-side with divider
result: pending

### 8. Ctrl+B Wraps Text in Bold
expected: Type text in editor, select it, press Ctrl+B. Selected text wraps in `**bold**` markdown syntax and preview shows bold formatting
result: pending

### 9. Ctrl+I Wraps Text in Italic
expected: Type text in editor, select it, press Ctrl+I. Selected text wraps in `*italic*` markdown syntax and preview shows italic formatting
result: pending

### 10. Ctrl+K Inserts Link Markdown
expected: With no text selected, press Ctrl+K. Link placeholder `[text](https://example.com)` appears in editor with "text" selected for editing
result: pending

### 11. Tab Indents Selected Text
expected: Type lines in editor, select multiple lines, press Tab. All selected lines indent by 2 spaces
result: pending

### 12. Content Persists When Switching View Modes
expected: Type content in split view, switch to editor-only, then preview-only, then back to split. Same content visible in all modes
result: pending

## Summary

total: 12
passed: 0
issues: 0
pending: 12
skipped: 0

## Gaps

[none yet]
