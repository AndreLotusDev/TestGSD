# Roadmap: MarkNotes

## Overview

MarkNotes is built in four phases that follow strict dependency order. The data layer and note management shell come first — nothing else can exist without typed models, localStorage persistence, and the ability to create and navigate notes. The core value (split-pane markdown editor with live preview) comes second and is self-contained once the shell exists. Organization and search come third, layering folder/tag filtering onto the already-functional note list. UX polish is last, adding cosmetic and ergonomic completions that are non-blocking.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [ ] **Phase 1: App Shell & Note Management** - Data models, localStorage persistence, sidebar navigation, and full note CRUD
- [ ] **Phase 2: Editor & Preview** - Split-pane markdown editor with live preview, view modes, and keyboard shortcuts
- [ ] **Phase 3: Organization & Search** - Folder tree, tag system, combined filtering, and full-text search
- [ ] **Phase 4: UX Polish** - Theme toggle, status bar, and scroll synchronization

## Phase Details

### Phase 1: App Shell & Note Management
**Goal**: Users can create, manage, and navigate notes that persist reliably across sessions
**Depends on**: Nothing (first phase)
**Requirements**: NOTES-01, NOTES-02, NOTES-03, NOTES-04, NOTES-05, NOTES-06
**Success Criteria** (what must be TRUE):
  1. User can create a new blank note and it appears immediately in the sidebar note list
  2. User can rename a note and see the updated title reflected in the sidebar
  3. User can delete a note after confirming, and it is removed from the list
  4. Notes persist across browser refresh and browser close/reopen without any user action
  5. Sidebar note list is sorted by last modification time and shows a content snippet
**Plans**: 5 plans
Plans:
- [x] 01-01-PLAN.md — Angular 21 scaffold + Material v21 + core data interfaces (NOTES-06)
- [x] 01-02-PLAN.md — StorageService + NotesService signal store with debounced persistence (NOTES-01..06)
- [x] 01-03-PLAN.md — App shell CSS grid layout + Router with hash location + EditorPageComponent route sync (NOTES-06)
- [ ] 01-04-PLAN.md — SidebarComponent + NoteListComponent (sorted list with snippet, New Note button) (NOTES-01, NOTES-05)
- [ ] 01-05-PLAN.md — NoteToolbarComponent (rename) + DeleteNoteDialog (confirmed delete) (NOTES-02, NOTES-03, NOTES-04)
**UI hint**: yes

### Phase 2: Editor & Preview
**Goal**: Users can write markdown and see it rendered live in a split-pane layout
**Depends on**: Phase 1
**Requirements**: EDITOR-01, EDITOR-02, EDITOR-03, EDITOR-04, EDITOR-05, EDITOR-06
**Success Criteria** (what must be TRUE):
  1. Typing markdown in the editor pane immediately updates the rendered preview (within 250ms debounce)
  2. Preview correctly renders headings, bold/italic, links, images, code blocks with syntax highlighting, tables, and lists
  3. User can drag the divider between editor and preview to resize the panes
  4. User can switch between editor-only, preview-only, and split view modes
  5. Keyboard shortcuts Ctrl+B, Ctrl+I, Ctrl+K, and Tab (list indent) all work inside the editor
**Plans**: 5 plans
Plans:
- [ ] 02-01-PLAN.md — CodeMirror 6 integration + EditorPaneComponent with syntax highlighting (EDITOR-01)
- [ ] 02-02-PLAN.md — ngx-markdown setup + PreviewPaneComponent with 250ms debounce + Prism syntax highlighting (EDITOR-03, EDITOR-04)
- [ ] 02-03-PLAN.md — Split-pane layout using angular-split + draggable divider (EDITOR-02)
- [ ] 02-04-PLAN.md — View mode switcher + UI controls (editor-only, preview-only, split) (EDITOR-05)
- [ ] 02-05-PLAN.md — Keyboard shortcuts: Ctrl+B, Ctrl+I, Ctrl+K, Tab (EDITOR-06)
**UI hint**: yes

### Phase 3: Organization & Search
**Goal**: Users can organize notes into folders and tags, and find any note instantly by searching
**Depends on**: Phase 2
**Requirements**: ORG-01, ORG-02, ORG-03, ORG-04, SEARCH-01, SEARCH-02
**Success Criteria** (what must be TRUE):
  1. User can create a folder hierarchy and assign a note to a folder; sidebar shows a collapsible folder tree
  2. User can filter the note list by selecting a folder, seeing only notes in that folder
  3. User can create tags with a name and color and assign multiple tags to a single note
  4. User can filter notes by tag; folder and tag filters work simultaneously
  5. User can type a search query and see instantly filtered results matching title or content, combined with any active folder/tag filters
**Plans**: TBD
**UI hint**: yes

### Phase 4: UX Polish
**Goal**: Users enjoy a refined, personalized editing experience with theme control and document metrics
**Depends on**: Phase 3
**Requirements**: UX-01, UX-02, UX-03
**Success Criteria** (what must be TRUE):
  1. User can toggle between dark and light themes; chosen theme is restored on next session
  2. Status bar permanently shows the current note's word count and character count, updating as the user types
  3. Scrolling in either the editor or the preview pane causes the other pane to scroll to the corresponding position
**Plans**: TBD
**UI hint**: yes

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. App Shell & Note Management | 3/5 | Executing | - |
| 2. Editor & Preview | 0/5 | Planned | - |
| 3. Organization & Search | 0/? | Not started | - |
| 4. UX Polish | 0/? | Not started | - |
