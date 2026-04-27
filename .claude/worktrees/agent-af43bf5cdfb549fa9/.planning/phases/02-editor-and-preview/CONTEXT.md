# Phase 02 Context: Editor & Preview

## Phase Goal
Users can write markdown and see it rendered live in a split-pane layout with view mode switching and keyboard shortcuts.

## Depends On
- Phase 01 (App Shell & Note Management) — all 5 plans complete ✓

## Requirements & Success Criteria

**EDITOR-01**: Real-time syntax highlighting in CodeMirror 6 with markdown language module  
**EDITOR-02**: Draggable split-pane layout (editor left, preview right)  
**EDITOR-03**: Live preview with 250ms debounce  
**EDITOR-04**: Correct markdown rendering (headings, bold/italic, links, images, code blocks with syntax highlighting, tables, lists)  
**EDITOR-05**: Three view modes (editor-only, preview-only, split view)  
**EDITOR-06**: Keyboard shortcuts in editor: Ctrl+B (bold), Ctrl+I (italic), Ctrl+K (link), Tab (list indent)

## Technology Stack (Phase 02 specifics)

- **CodeMirror 6**: `@fsegurai/ngx-codemirror` v21 (peer dep compatibility **MUST BE VERIFIED**) + `@codemirror/lang-markdown`
  - Fallback if incompatible: `@ks89/ngx-codemirror6` v3.0.0 or manual CM6 wiring
  - Must run in `NgZone.runOutsideAngular()` to prevent excessive change detection
  - Must call `destroy()` in component `ngOnDestroy`

- **Markdown Renderer**: `ngx-markdown` v21 (wraps `marked` v17)
  - Syntax highlighting via Prism.js (language modules only, not all 297)
  - ChangeDetectionStrategy.OnPush required
  - Content debounce 250ms

- **Split Pane**: `angular-split` v20 (peer dep **MUST BE VERIFIED**)
  - Fallback: Angular CDK drag-drop (~30 lines)

- **Keyboard Shortcuts**: Manual event binding (no library needed)

## Current State
- Phase 01: 5/5 plans complete, passed human UAT
- App shell, sidebar, note CRUD, localStorage persistence — ready
- EditorPageComponent route exists, ready for pane components

## Blockers to Resolve
1. **Peer Dep Verification**: @fsegurai/ngx-codemirror + @angular/material v21
2. **angular-split v20 + Angular 21 compatibility** (flagged in STATE.md)

## Sub-phase Decomposition (Estimate)
- 02-01: CodeMirror 6 integration + EditorPaneComponent
- 02-02: ngx-markdown setup + PreviewPaneComponent
- 02-03: Split-pane layout (angular-split or CDK fallback)
- 02-04: View mode switcher + UI controls
- 02-05: Keyboard shortcuts implementation

## Architecture Notes
- EditorPageComponent (route /note/:id) hosts the split container
- EditorPaneComponent: CodeMirror, (input) event → debounced updateNote
- PreviewPaneComponent: ngx-markdown, OnPush, renders computed `currentNote.content`
- View mode stored in a local `EditorPageComponent` signal, not persisted (UX comfort only)

## Risk/Uncertainty
- CodeMirror 6 library ecosystem compatibility with Angular 21 is MEDIUM confidence — may need fallback wiring
- angular-split maturity with Angular 21 is MEDIUM confidence — CDK fallback is simple backup
- Debounce timing (250ms preview, 400ms content save) must coordinate without flashing or loss
