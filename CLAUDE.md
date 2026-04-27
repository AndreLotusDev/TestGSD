# CLAUDE.md — MarkNotes

<!-- GSD:project-start source:PROJECT.md -->
## Project

MarkNotes é um editor de texto markdown pessoal baseado em browser, com preview rico em tempo real. O usuário escreve markdown no painel esquerdo e vê instantaneamente a renderização formatada no painel direito. Notas são organizadas em pastas e tags, com tudo persistido no localStorage — sem backend, sem login.

**Core value:** O editor e o preview lado a lado: escrever markdown e ver imediatamente o resultado formatado, sem sair da tela.

**Constraints:**
- Angular (latest) + TypeScript — preferência explícita
- Browser localStorage apenas — sem banco de dados, sem backend
- Uso pessoal — sem autenticação, sem multi-tenancy
- Web app — sem desktop packaging

**Out of scope:** Import/export, autenticação, cloud sync, app mobile nativo, LaTeX/KaTeX, fórmulas.
<!-- GSD:project-end -->

<!-- GSD:stack-start source:STACK.md -->
## Technology Stack

- **Framework:** Angular 21 + TypeScript (esbuild + Vite default — no custom build config needed)
- **Markdown editor:** `@fsegurai/ngx-codemirror` + CodeMirror 6 (MEDIUM confidence — verify Angular 21 peer deps; fallback: `@ks89/ngx-codemirror6` or direct CM6 wiring)
- **Markdown renderer:** `ngx-markdown` v21 (HIGH confidence — tracks Angular release cadence, wraps `marked` v17)
- **Syntax highlighting:** Prism.js via `ngx-markdown` built-in (import only needed language modules — NOT all 297)
- **UI components:** Angular Material v21 (`MatSidenav`, `MatList`, `MatChips`, `MatDialog`, `MatToolbar`, `MatInput`)
- **Split pane:** `angular-split` v20 (MEDIUM confidence — verify Angular 21 peer deps; fallback: Angular CDK drag-drop ~30 lines)
- **State:** Angular Signals + `NotesService` (no NgRx — deliberate, this is a single-user personal app)
- **Storage:** Custom `StorageService` wrapping `localStorage` (single key `marknotes_v1`, full `AppState` JSON)
- **Sanitization:** `DOMPurify` — required if binding raw HTML; `ngx-markdown` handles it internally

**Install commands:**
```bash
ng add @angular/material
npm install @fsegurai/ngx-codemirror codemirror @codemirror/state @codemirror/view @codemirror/lang-markdown @codemirror/language-data
npm install ngx-markdown marked prismjs dompurify @types/dompurify
npm install angular-split
```
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Conventions not yet established. Will populate as patterns emerge during development.

**Patterns from research to follow from day one:**
- All components are standalone (Angular 17+ default — no NgModule)
- Use `input()` / `output()` signal APIs, not `@Input()` / `@Output()` decorators
- Use `toSignal(activatedRoute.paramMap)` for router params — stay in the signals graph
- Components read from `NotesService` signals (readonly); call service methods to mutate — never write signals directly from components
- Single `effect()` in `NotesService` constructor syncs all state to localStorage
- Debounce `updateNote` content changes by 300–500 ms — do NOT write to localStorage on every keystroke
- Use `(input)` event for editor writes; set value imperatively on note switch only — avoid `[(ngModel)]` on content (creates feedback loop)

**Anti-patterns to avoid:**
- Component-local state for shared data (active note, search query belong in `NotesService`)
- `localStorage.setItem` calls scattered across components — all storage via `StorageService`
- NgRx — overkill for this scope
- `bypassSecurityTrustHtml` — never call this; use `DOMPurify.sanitize()` if binding raw HTML
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

Feature-based standalone component tree. Single `NotesService` as sole source of truth (Angular Signals). Angular Router with `withHashLocation()`. `angular-split` hosts the editor+preview split.

**Component tree:**
```
AppComponent (shell — CSS grid: 260px sidebar + 1fr content)
├── SidebarComponent
│   ├── FolderTreeComponent     → calls NotesService.setActiveFolder()
│   ├── TagPanelComponent       → calls NotesService.setActiveTag()
│   ├── SearchBarComponent      → calls NotesService.setSearchQuery()
│   └── NoteListComponent       → reads filteredNotes computed signal
└── EditorPageComponent (routed: /note/:id, /note/new)
    ├── NoteToolbarComponent    → title, folder picker, tag chips, delete
    └── as-split (angular-split)
        ├── EditorPaneComponent    → CodeMirror 6, runOutsideAngular, destroy() in ngOnDestroy
        └── PreviewPaneComponent   → ngx-markdown, ChangeDetectionStrategy.OnPush
```

**Data model:** `AppState { schemaVersion: 1, notes: Note[], folders: Folder[], tags: Tag[] }`. Single localStorage key `marknotes_v1`. IDs via `crypto.randomUUID()`.

**Data flow:** User → component call → `NotesService.method()` → `_signal.update()` → `effect()` → `StorageService.save()` → computed signals update → templates re-render.

**Folder structure:**
```
src/app/
  core/
    models/note.model.ts          # Note, Folder, Tag, AppState interfaces
    services/notes.service.ts     # Signal store — all business logic
    services/storage.service.ts   # localStorage read/write
  features/editor/               # EditorPageComponent + panes + toolbar
  layout/sidebar/                 # SidebarComponent + children
```

**Critical pitfalls:**
1. CodeMirror 6 must be initialized inside `NgZone.runOutsideAngular()` — call `editorView.destroy()` in `ngOnDestroy`
2. Preview must use `ChangeDetectionStrategy.OnPush` AND debounce (250 ms) — both required
3. Every `localStorage.setItem` must be in try-catch — catch `QuotaExceededError`, surface a visible toast
4. Autosave: flush pending debounce in `ngOnDestroy` of `EditorPageComponent` — navigating away loses the last edit otherwise
5. `schemaVersion: 1` on `AppState` from day one — write migration functions before any schema change
<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->
## Project Skills

No project skills found. Add skills to `.claude/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` — do not edit manually.
<!-- GSD:profile-end -->
