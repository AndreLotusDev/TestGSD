---
status: partial
phase: 01-app-shell-note-management
source: [01-VERIFICATION.md]
started: 2026-04-27T20:10:00.000Z
updated: 2026-04-27T20:10:00.000Z
---

## Current Test

[awaiting human testing]

## Tests

### 1. Create Note Flow
expected: Click "New Note" → sidebar row appears → URL changes to `/#/note/<uuid>`
result: [pending]

### 2. Rename — Sidebar Reflection
expected: Type in the title input → sidebar note row updates title in real time
result: [pending]

### 3. Delete Confirmation Flow
expected: Click trash icon → MatDialog opens with Cancel/Delete buttons → Cancel keeps note, Delete removes it
result: [pending]

### 4. Persistence Across Refresh
expected: Create and rename a note, refresh page → note survives with correct title
result: [pending]

### 5. Sidebar Sort Order
expected: Rename an older note → it moves to top of the sidebar list (sorted by updatedAt desc)
result: [pending]

## Summary

total: 5
passed: 0
issues: 0
pending: 5
skipped: 0
blocked: 0

## Gaps
