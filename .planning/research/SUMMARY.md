# Project Research Summary

**Project:** MarkNotes -- Angular Markdown Editor with Live Preview
**Domain:** Personal browser-based markdown notepad (split-pane editor + live preview, localStorage persistence)
**Researched:** 2026-04-24
**Confidence:** HIGH

---

## Executive Summary

MarkNotes is a personal, single-user, browser-only markdown notepad. The domain is well-understood: split-pane editor on the left, live rendered preview on the right, notes stored in localStorage, organized by folders and tags. Reference apps (Obsidian, Joplin, StackEdit, Notable) converge on the same architecture. The Angular ecosystem has first-class answers for every layer: `ngx-markdown` v21 for rendering, `@fsegurai/ngx-codemirror` for the editor, `angular-split` for resizable panes, and Angular Material for UI. Angular Signals with a single `NotesService` is the idiomatic, appropriately-scoped state solution -- NgRx is confirmed overkill for a single-user app with no server sync.

The recommended build order is strict dependency order: data models and persistence first, then routing and shell layout, then editor input, then preview rendering, then metadata editing, then organizational features, then search. The critical path is: `AppState` models -> `NotesService` + `StorageService` -> Router -> `EditorPaneComponent` -> `PreviewPaneComponent`. Nothing should bypass this sequence.

The top risks are: (1) XSS if markdown-to-HTML output is bound without DOMPurify sanitization -- must be addressed in Phase 1; (2) silent data loss if `localStorage.setItem` is not wrapped in try-catch with user-visible error handling; (3) performance degradation if preview re-renders on every keystroke without a 250ms debounce and OnPush change detection; (4) CodeMirror 6 Zone.js pollution requiring `NgZone.runOutsideAngular()` from setup. Scroll sync is explicitly deferred because its feedback-loop bug is non-trivial to solve correctly.

---

## Key Findings

### Recommended Stack

The Angular ecosystem has a complete, maintained answer for every layer of this app. All core dependencies track Angular release cadence. `ngx-markdown` v21.2.0 was released April 2026 and is verified against Angular 21. Angular Material v21 is the official component library -- zero risk. The two MEDIUM-confidence dependencies are `@fsegurai/ngx-codemirror` (v20, Angular 21 compatibility unconfirmed) and `angular-split` (v20, targeting Angular 19). Both have documented fallbacks.

**Core technologies:**

- **Angular 21** -- framework; esbuild+Vite is the CLI default since Angular 17, no custom config needed
- **`ngx-markdown` v21** -- markdown rendering; wraps `marked` v17, built-in Prism.js integration, `MarkdownComponent`/`MarkdownPipe`/`MarkdownService`, handles `DomSanitizer` internally
- **`@fsegurai/ngx-codemirror` + CodeMirror 6** -- editor pane; proper Angular component wrapping CM6 with `[(ngModel)]`/`formControl` binding; markdown syntax highlighting in the editor itself
- **Prism.js** -- syntax highlighting in preview; via `ngx-markdown` built-in integration; import only needed language modules (not all 297)
- **Angular Material v21** -- UI components; `MatSidenav`, `MatList`, `MatChips`, `MatToolbar`, `MatDialog`, `MatInput` cover the entire surface
- **`angular-split` v20** -- resizable split pane; CSS Grid-based, drag handle included
- **Angular Signals + `NotesService`** -- state; `signal()`, `computed()`, `effect()` in a single `providedIn: root` service; no NgRx
- **Custom `StorageService`** -- localStorage wrapper; typed, try-catch wrapped, single key `marknotes_v1` storing full `AppState` as JSON
- **`DOMPurify`** -- HTML sanitization before any direct `[innerHTML]` binding

**Fallbacks:**

- If `@fsegurai/ngx-codemirror` is incompatible with Angular 21: use `@ks89/ngx-codemirror6` v3.0.0 (Dec 2025) or direct CM6 wiring via `new EditorView({ parent: element })` in `ngAfterViewInit`
- If `angular-split` fails peer dep check: Angular CDK drag-drop directive (~30 lines)

**Install commands:**

```bash
ng add @angular/material
npm install @fsegurai/ngx-codemirror codemirror @codemirror/state @codemirror/view @codemirror/lang-markdown @codemirror/language-data
npm install ngx-markdown marked prismjs dompurify @types/dompurify
npm install angular-split
```

### Expected Features

**Must have (table stakes) -- v1 ships with all of these:**

- Live preview with debounced render (~250ms)
- Autosave to localStorage (debounced 1.5s, flushed on navigation)
- Note CRUD: create, rename, delete (with confirmation dialog)
- Persistent storage across page reloads
- Sidebar note list sorted by last-modified, showing title + content snippet
- Rendered preview: headings, bold/italic, links, code blocks with syntax highlighting, tables, lists
- Keyboard shortcuts: Ctrl+B, Ctrl+I, Ctrl+K, Tab for list indent, Enter to continue list
- Resizable split pane (drag divider)
- Dark/light theme toggle
- Search by title and content

**Should have (differentiators) -- after core is stable:**

- Folder organization (hierarchical, collapsible tree)
- Tag system (flat, many-to-many, color-coded, cross-folder filtering)
- Word count / character count in status bar
- Multiple view modes: editor-only / preview-only / split
- Note metadata display (created/modified timestamps)
- Keyboard shortcut help modal (Ctrl+?)
- Note pinning / sort options

**Defer to v2+:**

- Scroll synchronization -- high complexity, feedback-loop risk
- Export to .md file download
- Focus/distraction-free mode
- Export to HTML/PDF
- Import from other apps

**Anti-features (never build in v1):**

- WYSIWYG/inline rendering -- completely different architecture
- Plugin/extension system -- premature
- Cloud sync / real-time collaboration -- requires backend
- Mermaid diagrams, LaTeX/KaTeX -- large bundle, out of scope
- Bidirectional linking / graph view -- PKM paradigm, not a notepad

### Architecture Approach

Feature-based standalone-component tree with a single `NotesService` as the sole source of truth. All state is held in private writable signals exposed as readonly; components call service mutation methods and never write signals directly. A single `effect()` in the service constructor syncs all state to localStorage. Angular Router with `withHashLocation()` provides deep-linking. `angular-split` hosts the editor+preview split. Outer shell (sidebar + content area) is CSS Grid -- no library needed.

**Component tree:**

```
AppComponent (shell, CSS grid: 260px sidebar + 1fr content)
+-- SidebarComponent
|   +-- FolderTreeComponent     -- folder tree, calls setActiveFolder()
|   +-- TagPanelComponent       -- tag list with filter highlight, calls setActiveTag()
|   +-- SearchBarComponent      -- title+content search, calls setSearchQuery()
|   +-- NoteListComponent       -- filtered note cards, sorted by updatedAt desc
+-- EditorPageComponent (routed: /note/:id, /note/new)
    +-- NoteToolbarComponent    -- title, folder picker, tag chips, delete
    +-- as-split (angular-split)
        +-- EditorPaneComponent    -- CodeMirror 6 editor
        +-- PreviewPaneComponent   -- ngx-markdown renderer (OnPush)
```

**Data model:**

```typescript
interface AppState {
  schemaVersion: number;  // start at 1; migrate on version bump
  notes: Note[];
  folders: Folder[];
  tags: Tag[];
}
interface Note {
  id: string;            // crypto.randomUUID()
  title: string;
  content: string;       // raw markdown
  folderId: string | null;
  tagIds: string[];
  createdAt: number;     // Date.now()
  updatedAt: number;
}
interface Folder { id: string; name: string; parentId: string | null; createdAt: number; }
interface Tag    { id: string; name: string; color: string; }  // color = hex
```

**Key design decisions:**

- Storage key `marknotes_v1`, full `AppState` JSON, single atomic write. No per-note keys.
- `withHashLocation()` on router avoids 404 on page refresh (no server to handle `/note/:id`).
- `toSignal(activatedRoute.paramMap)` reads route params reactively inside the signals graph.
- `filteredNotes` is a single `computed()` chaining folder filter -> tag filter -> search query -> sort by `updatedAt` desc. All filter state is in `NotesService`, not in components.

### Critical Pitfalls

1. **XSS via `bypassSecurityTrustHtml`** -- Apply `DOMPurify.sanitize(html)` before any `[innerHTML]` binding. Never call `bypassSecurityTrustHtml`. Phase 1 requirement; cannot be retrofitted. (`ngx-markdown` handles sanitization internally -- risk only arises if raw `marked.parse()` output is bound directly.)

2. **Silent data loss on localStorage quota exceeded** -- Every `localStorage.setItem` must be inside try-catch. Check `err.code === 22`, `err.code === 1014`, or `err.name === 'QuotaExceededError'` (browsers disagree). Show a visible toast. Never swallow this error.

3. **Preview re-renders on every keystroke** -- Debounce editor changes at 250ms before `PreviewPaneComponent`. Mark preview with `ChangeDetectionStrategy.OnPush`. Both defenses are required; either alone is insufficient on slower devices.

4. **CodeMirror 6 Zone.js pollution + memory leak** -- Initialize `EditorView` inside `NgZone.runOutsideAngular()`. Call `editorView.destroy()` in `ngOnDestroy` (confirmed memory leak if omitted). Re-enter Angular zone only on `update.docChanged`.

5. **localStorage schema with no version field** -- Store `schemaVersion: 1` in root `AppState` from day one. Write migration functions before any schema change. Use null-coalescing (`note.tagIds ?? []`) as secondary defense.

6. **Autosave race on navigation** -- Flush the pending debounce in `ngOnDestroy` of `EditorPageComponent`. Navigating before the 1.5s debounce fires loses the last edit.

---

## Implications for Roadmap

### Phase 1: Foundation -- Models, Services, Persistence

**Rationale:** Everything depends on `AppState`, `NotesService`, and `StorageService`. Schema version must be established before any real data is written. No component can be built correctly without the service layer.

**Delivers:** Typed data model, signal-based state store, localStorage persistence with error handling, schema versioning

**Implements:** `core/models/note.model.ts` (Note, Folder, Tag, AppState interfaces), `StorageService` (try-catch, QuotaExceededError detection, schemaVersion), `NotesService` (all signals, `filteredNotes` computed, `effect()` persistence, CRUD methods)

**Pitfalls to avoid:** Silent data loss (Pitfall 3), schema versioning gap (Pitfall 7), signal mutation anti-patterns (Pitfall 6)

**Research flag:** Standard patterns -- no additional research needed.

---

### Phase 2: Shell Layout and Navigation

**Rationale:** Users need to navigate between notes before the editor is worth building. Router and sidebar are the skeleton all subsequent phases slot into.

**Delivers:** App shell with sidebar, note list, router deep-linking, create/delete notes from UI

**Implements:** `AppComponent` (CSS grid), `SidebarComponent` skeleton, `NoteListComponent` (reads `filteredNotes`), Angular Router with `withHashLocation()`, Angular Material `MatSidenav`/`MatList`/`MatToolbar`, note creation + delete confirmation dialog

**Pitfalls to avoid:** Component-local state for shared data -- sidebar and note list must read from `NotesService` signals

**Research flag:** Standard patterns. Verify `angular-split` peer dep compatibility at this phase start.

---

### Phase 3: Editor Pane

**Rationale:** Core write path. Get text input working before preview is added.

**Delivers:** Working markdown editor with syntax highlighting, keyboard shortcuts, autosave

**Implements:** `EditorPageComponent` (route param via `toSignal`), `EditorPaneComponent` (CodeMirror 6 in `runOutsideAngular`, `destroy()` in `ngOnDestroy`), `NoteToolbarComponent` (title editing), `angular-split` layout, autosave debounce 1.5s + flush on `ngOnDestroy`, Ctrl+B/I/K shortcuts

**Pitfalls to avoid:** Zone.js pollution (Pitfall 5), autosave race (Pitfall 10), two-way binding feedback loop

**Research flag:** Needs peer dep verification -- confirm `@fsegurai/ngx-codemirror` compatibility with Angular 21. Fall back to direct CM6 wiring if incompatible.

---

### Phase 4: Preview Pane

**Rationale:** The live preview is the other half of the core value proposition. Depends on the editor being functional.

**Delivers:** Live markdown preview with syntax highlighting, debounced rendering, GFM tables, dark/light theme

**Implements:** `PreviewPaneComponent` (`ngx-markdown` `<markdown [data]>` with `ChangeDetectionStrategy.OnPush`), debounced content signal (250ms via `toSignal` + `debounceTime`), Prism.js selective language imports in `angular.json`, `provideMarkdown()` in `app.config.ts`, CSS variable-based theming

**Pitfalls to avoid:** Keystroke re-renders (Pitfall 2) -- both debounce AND OnPush required; Prism loading all 297 languages (Pitfall 8) -- explicit imports only

**Research flag:** Standard patterns -- `ngx-markdown` v21 docs are explicit.

---

### Phase 5: Folder and Tag Organization

**Rationale:** Organizational features depend on `folderId`/`tagIds` in the model (from Phase 1). Build after editor/preview baseline is stable.

**Delivers:** Folder tree in sidebar, tag panel, tag/folder picker in toolbar, filter by folder/tag

**Implements:** `FolderTreeComponent` (collapsible), `TagPanelComponent` (filter highlight), pickers in `NoteToolbarComponent`, cascade-delete (`folderId` nulled; tag removed from all `tagIds`), startup referential integrity check

**Pitfalls to avoid:** Orphaned references after deletion (Pitfall 11)

**Research flag:** Standard patterns.

---

### Phase 6: Search

**Rationale:** `filteredNotes` computed already chains search -- this phase is purely UI wiring.

**Delivers:** Title+content search, simultaneous search+folder/tag filter, empty-state handling

**Implements:** `SearchBarComponent` (calls `setSearchQuery()`), search result snippets in `NoteListComponent`, empty-state message, Ctrl+F shortcut

**Research flag:** Standard patterns.

---

### Phase 7: Polish and UX Completeness

**Rationale:** Non-blocking improvements. Defer to keep earlier phases focused on functional correctness.

**Delivers:** Word count, multiple view modes, keyboard shortcut help modal, sort options, note pinning, metadata display, storage quota warning toast

**Implements:** Status bar (word/char count), view mode toggle (editor-only / preview-only / split), Ctrl+? shortcut modal, sort dropdown, pin flag, created/modified date display, `QuotaExceededError` toast notification

**Research flag:** Standard patterns -- all low-complexity UI features.

---

### Phase 8: Scroll Synchronization (Deferred)

**Rationale:** Explicitly deferred due to implementation complexity and feedback-loop risk. Implement only after editor and preview are fully stable.

**Delivers:** Editor and preview scroll positions stay approximately synchronized

**Implements:** Custom `marked` renderer emitting `data-source-line` attributes on rendered elements, line-index-based scroll mapping (not percentage), mutual exclusion flag to break infinite scroll feedback loop

**Pitfalls to avoid:** Infinite scroll feedback loop (Pitfall 4) -- mutual exclusion flag mandatory; percentage-based sync produces incorrect positions

**Research flag:** Needs deeper research -- scroll sync has known open bugs in VS Code and Joplin.

---

### Phase Ordering Rationale

- Phases 1-2 establish the data-service-navigation foundation. No component can be built correctly without the service layer.
- Phase 3 (editor) precedes Phase 4 (preview) because the editor is the write path and must be stable before the read path is added.
- Phase 5 (folders/tags) follows core editor/preview: model support exists from Phase 1 but the UI is non-critical for basic usability.
- Phase 6 (search) is last among functional features because `filteredNotes` computed is already in `NotesService` -- purely UI wiring.
- Phase 7 (polish) is last to prevent scope creep.
- Phase 8 (scroll sync) is isolated because its feedback-loop bug is the highest-complexity risk in the app.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | MEDIUM-HIGH | Core stack is HIGH (ngx-markdown, Angular Material, Signals, StorageService -- verified against official docs). Editor and split pane are MEDIUM -- Angular 21 peer dep unconfirmed. |
| Features | HIGH | Feature set established across reference apps. Table stakes unambiguous. Complexity estimates corroborated by multiple sources. |
| Architecture | HIGH | Angular Signals patterns verified against angular.dev. `NotesService` pattern verified against Telerik, AppSignal, Angular team docs. |
| Pitfalls | HIGH | All critical pitfalls verified against official Angular docs. Scroll sync feedback loop corroborated by VS Code and Joplin bug trackers. |

**Overall confidence:** HIGH for architectural decisions; MEDIUM for two library choices needing peer dep verification at project setup.

### Gaps to Address

- **`@fsegurai/ngx-codemirror` Angular 21 compatibility:** Verify at project setup. Fall back to `@ks89/ngx-codemirror6` v3.0.0 or direct CM6 wiring. Must resolve before Phase 3.

- **`angular-split` Angular 21 compatibility:** v20 targets Angular 19; check peer deps at setup. Fallback: Angular CDK drag-drop. Must resolve before Phase 2.

- **IndexedDB migration threshold:** `StorageService` abstraction (Phase 1) makes a future swap to `localforage`/IndexedDB transparent. Not needed at personal-use scale but the abstraction must exist from the start.

- **Scroll sync `marked` renderer:** `ngx-markdown` uses `marked`. `data-source-line` attributes require a custom marked renderer. Research this specifically in Phase 8.

---

## Sources

### Primary (HIGH confidence)

- angular.dev/guide/signals -- Angular Signals patterns, `effect()`, `computed()`, `toSignal()`
- angular.dev/best-practices/security -- DomSanitizer, XSS prevention, `bypassSecurityTrustHtml` risks
- angular.dev/best-practices/zone-pollution -- NgZone, `runOutsideAngular` patterns
- github.com/jfcere/ngx-markdown -- v21.2.0 release confirmed April 2026
- npmjs.com/package/ngx-markdown -- version history confirms Angular release cadence tracking
- angular.dev/tools/cli/build-system-migration -- esbuild+Vite CLI default confirmed

### Secondary (MEDIUM confidence)

- github.com/fsegurai/ngx-codemirror -- v20.0.0 Jun 2025; Angular 21 unconfirmed
- github.com/angular-split/angular-split -- v20.0.0 Jul 2025; Angular 19 confirmed
- medium.com/@MichaelVD -- localStorage + Angular 19 Signals patterns
- telerik.com/blogs -- Signals + services state management guide
- dev.to/woai3c -- scroll sync dual-pane implementation

### Tertiary (supporting)

- Joplin scroll sync spec -- line-index approach corroboration
- VS Code open issues #303765, #250707 -- scroll sync feedback loop validation
- discuss.codemirror.net -- CodeMirror 6 memory leak on missing `destroy()` call

---

*Research completed: 2026-04-24*
*Ready for roadmap: yes*