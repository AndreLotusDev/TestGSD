# Feature Landscape: Markdown Notepad/Editor

**Domain:** Personal browser-based markdown notepad with split-pane editor + live preview
**Researched:** 2026-04-24
**Reference apps:** Obsidian, Typora, StackEdit, Notable, Joplin, Bear, iA Writer, Inkdrop, Ghostwriter

---

## Table Stakes

Features users EXPECT. Missing = product feels broken or incomplete. Users will leave.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Live preview (real-time) | Every split-pane editor does this; it IS the core value | Low | Debounce render on keystroke ~300ms |
| Autosave | No manual Ctrl+S ceremony; data loss kills trust instantly | Low | Debounce 1-3s after last keystroke. Industry standard is ~1-3s for live apps, 10s for EasyMDE |
| Create / rename / delete notes | CRUD baseline | Low | Delete needs confirmation dialog to prevent accidents |
| Persistent storage across page reloads | Without this it's a toy, not a tool | Low | localStorage is sufficient for personal use |
| Search by title and content | Users accumulate 20+ notes quickly; memory fails | Medium | Full-text search over note bodies + titles |
| Syntax highlighting in code blocks | Explicitly stated in requirements; expected by any technical user | Medium | Use highlight.js or Prism via marked.js |
| Table rendering | Explicitly required; GFM tables are standard | Low | marked.js handles natively with GFM flag |
| Heading, bold, italic, links rendering | Absolute markdown baseline | Low | Every markdown renderer handles this |
| Note list / sidebar navigation | Users need to navigate between notes | Low | List with note titles, sorted by modified date |
| Keyboard shortcuts for formatting | Ctrl+B (bold), Ctrl+I (italic), Ctrl+K (link) — users expect these everywhere | Low | Must feel like a real editor |
| Tab = indent inside lists | Standard list editing behavior; not having it feels broken | Low | Must trap Tab key inside list context |
| Pressing Enter on list item continues the list | Standard behavior in every editor; not having it is jarring | Low | Auto-prefix `- ` or `1. ` on Enter |
| Dark / light theme | Now expected as a hygiene baseline in 2025+ | Low | CSS variables make this straightforward |
| Drag divider to resize panes | Standard in every split-pane tool (VS Code, StackEdit, etc.) | Low | CSS resize or simple drag handler |
| Note title display in list | Users need to identify notes by name | Low | First H1 or explicit title field |

---

## Differentiators

Features that set a product apart. Not baseline-expected but add meaningful value.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Folder organization | Hierarchical grouping for users with many notes | Medium | Tree sidebar with collapsible folders |
| Tag system | Cross-cutting organization; more flexible than pure folders | Medium | Tags stored as metadata on each note; filter panel |
| Scroll synchronization (editor + preview) | Premium UX — editor and preview scroll together | High | Non-trivial: requires `data-source-line` on rendered elements + line-percent mapping. See Joplin's implementation. |
| Word count / character count display | Writers and students use this constantly | Low | Simple computed value in status bar |
| Focus mode / distraction-free | Hides sidebar, expands editor; valued by long-form writers | Low | Toggle with keyboard shortcut |
| Multiple view modes | Editor only / Preview only / Split — toggle with keyboard | Low | Ctrl+Shift+P or similar |
| Export to markdown file (.md download) | Portability and backup; out of scope for v1 but high-value | Medium | Deferred; PROJECT.md calls it out |
| Export to HTML / PDF | Power user export; out of scope v1 | High | Deferred |
| Bracket / quote auto-pairing | `(`, `[`, `"`, `` ` `` auto-close | Low | CodeMirror handles this natively |
| Heading toolbar (H1-H6 buttons) | Toolbar lowers barrier for markdown beginners | Low | Optional; keyboard shortcuts cover power users |
| Note pinning / favorites | Quick access to frequently used notes | Low | Boolean flag on note metadata |
| Sort notes by created / modified / name | Organization preference varies by user | Low | Dropdown sort control in sidebar |
| Code block language badge in preview | Shows language label on rendered code blocks | Low | Cosmetic but polished |
| Note metadata display (created/modified dates) | Adds context when reviewing old notes | Low | Timestamps stored with each note |
| Keyboard shortcut help modal | Ctrl+? overlay listing all shortcuts | Low | Good polish; reduces friction for new users |

---

## Anti-Features

Things to deliberately NOT build in v1. These are complexity traps or scope creep.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| WYSIWYG / inline rendering (Typora-style) | Completely different architecture from split-pane; mixing them creates a monster. Also adds ~3x implementation complexity | Commit to raw markdown in left pane + rendered preview in right pane. That IS the product. |
| Plugin / extension system | Obsidian took years to stabilize its plugin API. For a personal tool, zero users need this v1. | Hard-code the features that matter. Add extensibility only when you hit a concrete wall. |
| Bidirectional linking / graph view / backlinks | This is a PKM (personal knowledge management) paradigm, not a notepad. Major architectural shift. | Not the product. Folders + tags cover navigation needs. |
| Conflict resolution / version history | No collaboration, no sync, single user — version history is overkill complexity | Autosave + a confirm-before-delete dialog is the safety net |
| Real-time collaboration | No backend, no auth — this is architecturally impossible without a major pivot | Out of scope by design |
| Cloud sync | No backend. localStorage is the explicit constraint. | Users wanting sync can use a different tool or export. Defer indefinitely. |
| Mobile-native gestures / PWA offline mode | Out of scope per PROJECT.md | Responsive layout is enough; full PWA adds service worker complexity |
| Math / LaTeX (KaTeX/MathJax) | Out of scope per PROJECT.md; adds large bundle dependency | If requested later, KaTeX is the lighter option |
| Mermaid / diagram rendering | High complexity, large bundle (Mermaid is ~700KB gzipped), rarely needed for personal notes | Don't add unless explicitly requested |
| OCR / search inside images | Joplin built this after years; wildly out of scope | Text search is sufficient |
| Note templates | Premature feature. No real users have asked for it yet. | Add only after real usage demonstrates the need |
| Trash / recycle bin | Adds state management complexity for a single-user app | A simple confirmation dialog before delete is sufficient |
| Per-note passwords / encryption | localStorage is not secure storage regardless; encryption theatre | Single-user personal app, no sensitive data assumption |
| Import from other apps (Obsidian, Notion, Evernote) | Requires format parsers; high edge-case complexity | Defer. Paste markdown manually or add .md file import later. |
| AI writing assistant | Trendy but out of scope; adds API key management + cost concerns | Not the product |
| Multiple windows / tabs of the same app | localStorage as shared state across tabs creates race conditions and write conflicts | Single-tab app. Don't address multi-tab until switching to IndexedDB |

---

## UX Patterns

Observed patterns from Obsidian, Joplin, Bear, Notable, and StackEdit.

### Sidebar Organization

- Three-panel layout is standard: **[Sidebar: folders/tags/search] [Note list] [Editor + Preview]**
- Joplin and Obsidian both use collapsible folder trees. Bear uses flat tags instead.
- Sidebar should have three sections: Folders tree, Tags list, All Notes / Recent.
- Clicking a folder filters the note list to notes in that folder.
- Clicking a tag filters the note list to notes with that tag.
- "All Notes" view is always accessible — users need a global escape hatch.

### Note List

- Notes sorted by last-modified descending by default (most recently edited first).
- Note list items show: title (truncated), first ~1 line of content preview, modified date.
- Active note is highlighted. Keyboard navigation (up/down arrow) should work.
- New note button is prominent — must be one click/shortcut away.

### Search Behavior

- Search bar always visible or triggered with Ctrl+F or a dedicated search icon.
- Search should search both title and content simultaneously.
- Results show note title + snippet of matched content with match highlighted.
- Filtering by tag and searching simultaneously should both work (AND logic).
- Empty-state message when no results found.

### Editor Behaviors

- Tab key inside a list item indents the list (creates nested list).
- Shift+Tab unindents.
- Enter at end of list item creates next list item with same prefix (`- `, `* `, `1. `).
- Enter on an empty list item removes the list prefix (exit list continuation).
- Bracket/quote auto-pairing: `(`, `[`, `{`, `"`, `'`, `` ` `` — type open, close appears.
- Selecting text then pressing `*` or `_` wraps selected text in bold/italic.
- Ctrl+Z / Ctrl+Y are undo/redo — these must work reliably (CodeMirror handles this).
- Standard text editing: Home/End, Ctrl+Arrow word jump, Shift+selection.

### Preview Behaviors

- Preview renders as the user types (debounced ~300ms to avoid thrashing the DOM).
- Preview pane is read-only — clicking in the preview does NOT focus the editor (confusing).
- Rendered links should open in a new tab (`target="_blank"` with `rel="noopener"`).
- Code blocks: syntax-highlighted, monospace font, optional copy-to-clipboard button.
- Tables: proper `<table>` with header row styling.
- Scroll sync is a differentiator (not table stakes) — see complexity note below.

### Scroll Synchronization (Implementation Note)

Scroll sync requires:
1. markdown-it (or equivalent) to embed `data-source-line` attributes on rendered HTML elements.
2. A mapping from markdown line number -> preview DOM element pixel offset.
3. A scroll event handler that computes line-percent of the visible top element and scrolls the other pane to the equivalent position.
4. Protection against infinite scroll loops (listen on the pane currently receiving mouse/touch, not both).
5. Edge case: tables and lists need `data-source-line` on inner rows (`<tr>`, `<li>`), not on the parent container.

This is a ~2-3 day implementation. High value but skip it in the first phase; add it once the core editor works.

---

## localStorage Limits

| Constraint | Detail |
|------------|--------|
| Hard limit per origin | ~5MB in Chrome/Firefox/Safari. Some browsers allow up to 10MB. Never rely on >5MB. |
| Encoding overhead | localStorage stores UTF-16 strings: 2 bytes per character. A 1MB limit = ~500K characters. |
| JSON overhead | Storing notes as a JSON array adds ~15-20% overhead for structure, keys, escaping. |
| Practical capacity | At 5MB net: ~400,000-500,000 characters of note content. Roughly 60,000-80,000 words. That's ~150-200 standard-length blog posts, or 400-600 average personal notes. Sufficient for personal use for months to years. |
| Main thread blocking | localStorage reads/writes are synchronous. Calling them on keystroke will degrade performance. Strategy: write to localStorage via a debounced function (1-3s after last change), never on every keystroke. |
| QuotaExceededError | Must be caught with try/catch. Show user a clear error: "Storage full. Delete old notes or export to free space." |
| Multi-tab writes | Two open tabs writing to localStorage can overwrite each other. For a personal single-tab app this is a low-risk edge case. Add a `storage` event listener to detect external changes if desired. |
| IndexedDB threshold | If total notes JSON exceeds ~2MB consistently, plan migration to IndexedDB. Libraries like localforage make this transparent to the rest of the app. |

**Recommendation:** Start with localStorage behind a storage service abstraction. Use a `StorageService` interface so the underlying implementation can be swapped to IndexedDB later without touching components. Serialize all notes as one JSON blob on save. Debounce saves at 1500ms.

---

## Feature Dependencies

```
Autosave
  depends on: StorageService, Note model

Search
  depends on: Note list, StorageService (to query all notes)

Folder tree
  depends on: Folder model, Note model (notes have folderId)
  enables: Filter note list by folder

Tag system
  depends on: Tag model, Note model (notes have tags[])
  enables: Filter note list by tag

Tag filter + Search combined
  depends on: Tag system AND Search both implemented

Scroll sync
  depends on: markdown-it with source-line plugin, stable editor/preview layout
  do NOT attempt before editor and preview are stable

Resizable pane divider
  independent — CSS + drag handler
  recommended: implement in Phase 1

Dark/light theme
  independent — CSS variables
  recommended: implement in Phase 1

Word count
  depends on: editor content being accessible (trivially available)
  low complexity, can add at any time
```

---

## MVP Recommendation

Build in this priority order:

**Must have for any useful v1:**
1. Note CRUD (create, rename, delete with confirmation)
2. Split-pane: raw markdown editor (left) + live preview (right)
3. Rendered preview: headings, bold/italic, lists, links, code blocks with syntax highlight, tables
4. Autosave to localStorage (debounced 1.5s)
5. Sidebar note list (sorted by modified, shows title + snippet)
6. Keyboard shortcuts: Ctrl+B, Ctrl+I, Ctrl+K, Tab-indent lists, Enter list continuation

**Add in early phases (before the app feels complete):**
7. Search (title + content)
8. Folder organization
9. Tag system
10. Dark/light theme toggle
11. Resizable split pane
12. Word count in status bar

**Defer:**
- Scroll sync (significant complexity; add after Phase 1-2 stabilize)
- Export (.md download) — out of scope per PROJECT.md but easy to add later
- Focus / distraction-free mode — low complexity, add when polish phase arrives
- Multiple view modes (editor-only / preview-only) — add alongside scroll sync work

---

## Sources

- Swimm: Markdown Editors Key Features (https://swimm.io/learn/code-documentation/markdown-editors-key-features-and-8-tools-to-know-in-2025)
- RxDB: Using localStorage in Modern Applications (https://rxdb.info/articles/localstorage.html)
- DEV Community: Implementing Synchronous Scrolling in Dual-Pane Markdown Editor (https://dev.to/woai3c/implementing-synchronous-scrolling-in-a-dual-pane-markdown-editor-5d75)
- Joplin Sync Scroll Spec (https://joplinapp.org/help/dev/spec/sync_scroll/)
- MarkdownTools Blog: Keyboard Shortcuts Guide (https://blog.markdowntools.com/posts/markdown-keyboard-shortcuts-and-hotkeys-guide)
- MDN: Storage Quotas and Eviction Criteria (https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- LocalStorage vs IndexedDB — DEV Community (https://dev.to/tene/localstorage-vs-indexeddb-javascript-guide-storage-limits-best-practices-fl5)
- Garima Mour: Digital Note-Taking UX Research Case Study (https://medium.com/@garimamour10/digital-note-taking-a-ux-research-case-study-c5cee728dc8d)
- GitHub: JubinSaniei/MarkdownEditor — Angular + Electron with resizable split panes (https://github.com/JubinSaniei/MarkdownEditor)
- Nimbalyst: Complete Guide to Markdown Editors (https://nimbalyst.com/blog/the-complete-guide-to-markdown-editors/)
- SelectHub: Bear vs Joplin comparison (https://www.selecthub.com/note-taking-software/bear-app-vs-joplin-notes/)
