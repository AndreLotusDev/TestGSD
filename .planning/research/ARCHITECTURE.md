# Architecture Patterns — MarkNotes

**Domain:** Personal browser-based markdown notepad
**Researched:** 2026-04-24
**Confidence:** HIGH (Angular Signals patterns verified against angular.dev; split-pane library verified on npm; localStorage strategy corroborated by multiple sources)

---

## Recommended Architecture

Feature-based standalone components, a single `NotesService` holding all state via Angular Signals, `RouterModule` for deep-linking, and `angular-split` for the resizable pane. No NgRx — that is deliberate overkill for this scope.

```
AppComponent (shell, router outlet)
├── SidebarComponent (nav panel)
│   ├── FolderTreeComponent
│   ├── TagPanelComponent
│   ├── SearchBarComponent
│   └── NoteListComponent
└── EditorPageComponent (routed: /note/:id, /note/new)
    ├── as-split (angular-split host)
    │   ├── EditorPaneComponent  (left — raw markdown textarea)
    │   └── PreviewPaneComponent (right — rendered HTML)
    └── NoteToolbarComponent (title, tag chips, folder picker, delete)
```

Data flow is strictly top-down for reads and command-up for writes:
- Components read from `NotesService` signals (readonly)
- Components call `NotesService` methods to mutate state
- `NotesService` writes to localStorage via `effect()` after every state change

---

## Component Boundaries

| Component | Responsibility | Receives | Emits / Calls |
|-----------|---------------|----------|---------------|
| `AppComponent` | Shell, router outlet, layout grid | — | Router navigation |
| `SidebarComponent` | Left nav panel container | `notes`, `folders`, `tags` signals | — |
| `FolderTreeComponent` | Folder tree with expand/collapse | `folders` signal | `NotesService.selectFolder()` |
| `TagPanelComponent` | Tag list with active-filter highlight | `tags` signal | `NotesService.setActiveTag()` |
| `SearchBarComponent` | Title+content search input | — | `NotesService.setSearchQuery()` |
| `NoteListComponent` | Filtered list of note cards | `filteredNotes` computed signal | Router navigation to `/note/:id` |
| `EditorPageComponent` | Routed container for the editor | Route param `id` | — |
| `NoteToolbarComponent` | Title, folder, tags, delete for active note | `activeNote` signal | `NotesService.update/deleteNote()` |
| `EditorPaneComponent` | Plain `<textarea>` for raw markdown | `content` input signal | `(contentChange)` output |
| `PreviewPaneComponent` | Renders markdown HTML via ngx-markdown | `content` input signal | — |

---

## Data Model

```typescript
// core/models/note.model.ts

export interface Note {
  id: string;           // crypto.randomUUID()
  title: string;
  content: string;      // raw markdown
  folderId: string | null;
  tagIds: string[];
  createdAt: number;    // Date.now()
  updatedAt: number;
}

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;  // supports nesting in later phases
  createdAt: number;
}

export interface Tag {
  id: string;
  name: string;
  color: string;        // hex, for visual differentiation
}

export interface AppState {
  notes: Note[];
  folders: Folder[];
  tags: Tag[];
  schemaVersion: number;  // for future migrations, start at 1
}
```

**Relationships:**
- Note → Folder: many-to-one (`folderId` FK, nullable)
- Note → Tag: many-to-many (`tagIds` array of FK strings)
- Folder → Folder: self-referential via `parentId` (tree structure)
- Tags are global, not scoped to folders

**Key design decisions:**
- IDs are UUID strings (`crypto.randomUUID()`), not sequential integers — safe for localStorage, no collision risk
- Tags stored flat in their own array; note holds `tagIds` only (avoids denormalization drift)
- `schemaVersion` on `AppState` allows a migration function at boot time if the model evolves

---

## State Management

**Recommendation: Angular Signals service — no NgRx.** This is a single-user personal app with no server sync, no optimistic updates, no complex async action sequences. NgRx adds ceremony (actions, reducers, effects, selectors files) without benefit here.

### `NotesService` — single source of truth

```typescript
// core/services/notes.service.ts
@Injectable({ providedIn: 'root' })
export class NotesService {
  // Private writable state
  private _notes    = signal<Note[]>([]);
  private _folders  = signal<Folder[]>([]);
  private _tags     = signal<Tag[]>([]);
  private _activeNoteId   = signal<string | null>(null);
  private _activeFolderId = signal<string | null>(null);
  private _activeTagId    = signal<string | null>(null);
  private _searchQuery    = signal<string>('');

  // Public readonly signals
  readonly notes   = this._notes.asReadonly();
  readonly folders = this._folders.asReadonly();
  readonly tags    = this._tags.asReadonly();

  // Derived (computed) signals — automatically update
  readonly activeNote = computed(() =>
    this._notes().find(n => n.id === this._activeNoteId()) ?? null
  );

  readonly filteredNotes = computed(() => {
    let result = this._notes();
    const folder = this._activeFolderId();
    const tag    = this._activeTagId();
    const query  = this._searchQuery().toLowerCase();
    if (folder) result = result.filter(n => n.folderId === folder);
    if (tag)    result = result.filter(n => n.tagIds.includes(tag));
    if (query)  result = result.filter(n =>
      n.title.toLowerCase().includes(query) ||
      n.content.toLowerCase().includes(query)
    );
    return result.sort((a, b) => b.updatedAt - a.updatedAt);
  });

  constructor(private storage: StorageService) {
    this.loadFromStorage();
    // Persist on every state change
    effect(() => {
      storage.save({
        notes:   this._notes(),
        folders: this._folders(),
        tags:    this._tags(),
        schemaVersion: 1,
      });
    });
  }

  // Mutation methods (called by components)
  createNote(folderId?: string): Note { ... }
  updateNote(id: string, patch: Partial<Note>): void { ... }
  deleteNote(id: string): void { ... }
  setActiveNote(id: string | null): void { ... }
  setActiveFolder(id: string | null): void { ... }
  setActiveTag(id: string | null): void { ... }
  setSearchQuery(q: string): void { ... }
  createFolder(name: string, parentId?: string): Folder { ... }
  createTag(name: string, color: string): Tag { ... }
  deleteTag(id: string): void { ... }
}
```

**Why this over NgRx:** For this app's scale, `NotesService` with signals is the right match. The tiered approach dictates "use a service store as the default; reach for NgRx only when cross-feature coordination at scale demands it." This app has one feature and one user.

**Why not BehaviorSubjects:** Signals are now the Angular-idiomatic reactive primitive. BehaviorSubjects require `async` pipe boilerplate or manual subscription management. Signals integrate directly into templates and computed derivations with zero ceremony.

---

## localStorage Strategy

**Single key, full serialization.** Do not use per-note keys.

```
localStorage key: "marknotes_v1"
value: JSON.stringify(AppState)  // { notes: [...], folders: [...], tags: [...], schemaVersion: 1 }
```

**Rationale:**
- Notes are always loaded as a set (sidebar list, search); per-note keys would require enumerating all keys on boot
- Batch writes minimize I/O — one write per save cycle regardless of how many notes changed
- A single key makes migration trivial: read the blob, transform, write back
- 5 MB localStorage limit is per origin. At ~10 KB per note (generous), that is ~500 notes — more than sufficient for personal use

**`StorageService` — thin localStorage wrapper:**

```typescript
// core/services/storage.service.ts
@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly KEY = 'marknotes_v1';

  load(): AppState | null {
    try {
      const raw = localStorage.getItem(this.KEY);
      return raw ? JSON.parse(raw) as AppState : null;
    } catch { return null; }
  }

  save(state: AppState): void {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(state));
    } catch (e) {
      // QuotaExceededError — surface a warning signal in a later phase
      console.error('localStorage write failed', e);
    }
  }
}
```

**Debounce writes:** The `effect()` in `NotesService` fires on every signal change. For the `content` field (updated on every keystroke), add a 300 ms debounce inside `updateNote` to prevent flooding localStorage. Use a `setTimeout`-based approach or `rxjs debounceTime` via `toObservable`.

---

## Routing

**Yes, use Angular Router.** Deep-linking to a specific note (`/note/abc-123`) is table stakes for a notepad.

```typescript
// app.routes.ts
export const routes: Routes = [
  { path: '', redirectTo: '/note/new', pathMatch: 'full' },
  {
    path: 'note',
    loadComponent: () => import('./features/editor/editor-page.component')
      .then(m => m.EditorPageComponent),
    children: [
      { path: 'new',  component: EditorPageComponent },
      { path: ':id',  component: EditorPageComponent },
    ]
  },
  { path: '**', redirectTo: '/note/new' }
];
```

`EditorPageComponent` reads `ActivatedRoute.paramMap` signal (`inject(ActivatedRoute).snapshot.paramMap`) and calls `NotesService.setActiveNote(id)` in `ngOnInit` or via a signal effect. Use `withHashLocation()` in the router provider to avoid 404s when refreshing (no server to serve `/note/:id`).

```typescript
// main.ts
provideRouter(routes, withHashLocation())
```

---

## Layout Pattern — Resizable Split Pane

**Use `angular-split` (package: `angular-split`, v20 — tracks Angular major versions).** It is the idiomatic, well-maintained Angular-native choice, uses CSS grid internally, is tree-shakeable, and avoids rolling a custom mouse-drag resize implementation.

Do not use Angular CDK for this. CDK provides drag-and-drop primitives but has no built-in split-pane component. Building one from CDK primitives is weeks of work for no benefit when `angular-split` exists.

**Basic usage:**

```html
<!-- editor-page.component.html -->
<as-split direction="horizontal" [gutterSize]="5">
  <as-split-area [size]="50" [minSize]="20">
    <app-editor-pane [content]="activeNote()?.content ?? ''"
                     (contentChange)="onContentChange($event)" />
  </as-split-area>
  <as-split-area [size]="50" [minSize]="20">
    <app-preview-pane [content]="activeNote()?.content ?? ''" />
  </as-split-area>
</as-split>
```

**Outer layout** (sidebar + editor) can be pure CSS flexbox or CSS grid — no library needed for that part:

```css
/* app.component.scss */
.app-shell {
  display: grid;
  grid-template-columns: 260px 1fr;
  height: 100vh;
  overflow: hidden;
}
```

The `260px` sidebar width can be made resizable in a later phase; for v1, a fixed width is fine.

---

## Project Folder Structure

```
src/
  app/
    core/
      models/
        note.model.ts        # Note, Folder, Tag, AppState interfaces
      services/
        notes.service.ts     # Signal store — all business logic
        storage.service.ts   # localStorage read/write
    features/
      editor/
        editor-page.component.ts       # Routed container
        editor-pane/
          editor-pane.component.ts     # <textarea>
        preview-pane/
          preview-pane.component.ts    # ngx-markdown render
        note-toolbar/
          note-toolbar.component.ts    # Title, folder, tags, delete
    layout/
      sidebar/
        sidebar.component.ts
        folder-tree/
          folder-tree.component.ts
        tag-panel/
          tag-panel.component.ts
        search-bar/
          search-bar.component.ts
        note-list/
          note-list.component.ts
    app.component.ts
    app.routes.ts
  main.ts
```

All components are **standalone** (the Angular 17+ default). No feature modules. Lazy-load `EditorPageComponent` via `loadComponent` in the route definition to keep the initial bundle small.

---

## Data Flow Direction

```
User interaction
       |
       v
  Component method call
       |
       v
  NotesService.mutationMethod()    ← single write path
       |
       v
  _privateSignal.update(...)       ← state mutation
       |
       v
  effect() fires                   ← reactive side effect
       |
       v
  StorageService.save(state)       ← persist to localStorage
       |
       v (automatic, synchronous)
  computed signals update          ← filteredNotes, activeNote, etc.
       |
       v
  Templates re-render (zoneless)   ← Angular change detection via signals
```

Components never write to signals directly. They call service methods. This enforces unidirectional data flow and keeps all mutation logic in one place.

---

## Build Order (Phase Dependencies)

Build in this order — each phase depends on the previous:

| Phase | What to Build | Why This Order |
|-------|--------------|----------------|
| 1 | `AppState` models, `StorageService`, `NotesService` (signals + localStorage) | Everything depends on the data model and service. Build the foundation first. |
| 2 | `AppComponent` shell layout (grid), `SidebarComponent` skeleton, `NoteListComponent`, Router with hash location | Need navigation before anything is useful. Sidebar shows the note list. |
| 3 | `EditorPageComponent` + `angular-split` + `EditorPaneComponent` (textarea only, no preview) | Core value: the editor. Get text input working before markdown rendering. |
| 4 | `PreviewPaneComponent` with `ngx-markdown` + syntax highlighting | Adds the live preview. Depends on editor being functional. |
| 5 | `NoteToolbarComponent` (title editing, folder picker, tag chips) | Metadata editing. Depends on folders and tags existing in the model. |
| 6 | `FolderTreeComponent`, `TagPanelComponent` | Organizational features. Depend on notes+service being complete. |
| 7 | `SearchBarComponent` + `filteredNotes` computed signal | Search depends on the full note list being populated. |

**Critical path:** Models → Service → Router → Editor → Preview. Everything else is additive.

---

## Patterns to Follow

### Pattern 1: Input Signals (Angular 17.1+)
Use `input()` and `output()` signal-based APIs instead of `@Input()` / `@Output()` decorators for component communication. This aligns with the signals-first approach and enables better type inference.

```typescript
// editor-pane.component.ts
export class EditorPaneComponent {
  content = input.required<string>();
  contentChange = output<string>();
}
```

### Pattern 2: `toSignal` for Router Params
Read route params as signals using `toSignal(activatedRoute.paramMap)` to keep everything in the signals reactive graph without manual subscriptions.

### Pattern 3: `effect()` for localStorage sync
Use a single `effect()` in `NotesService` constructor to sync all state to localStorage. This is cleaner than adding a save call inside every mutation method.

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Component-local state for shared data
**What:** Storing the active note or search query in `EditorPageComponent` instead of `NotesService`.
**Why bad:** Sidebar and editor both need the active note. Component-local state forces prop-drilling or event buses.
**Instead:** All shared state lives exclusively in `NotesService`.

### Anti-Pattern 2: NgRx for this scope
**What:** Adding `@ngrx/store`, actions, reducers, effects for this single-feature app.
**Why bad:** 10x the boilerplate for zero benefit. NgRx is designed for multi-team apps with complex async side-effect coordination.
**Instead:** `NotesService` with signals covers this app's entire lifetime.

### Anti-Pattern 3: Direct `localStorage` calls in components
**What:** `localStorage.setItem(...)` scattered across components.
**Why bad:** Untestable, inconsistent serialization, no error handling.
**Instead:** All storage access goes through `StorageService`.

### Anti-Pattern 4: Per-keystroke localStorage writes without debounce
**What:** Calling `StorageService.save()` on every `input` event from the editor.
**Why bad:** localStorage.setItem on a large note JSON blob at 60 WPM is measurable overhead; also risks exceeding quota mid-edit.
**Instead:** Debounce `updateNote` content changes by 300–500 ms.

### Anti-Pattern 5: Two-way binding on the markdown content
**What:** `[(ngModel)]` binding the textarea to the note content signal.
**Why bad:** Creates a feedback loop when the service updates the signal (e.g., on note switch), causing cursor position to reset mid-edit.
**Instead:** Use `(input)` event for writes, set textarea value imperatively on note ID change only.

---

## Scalability Considerations

| Concern | At 50 notes (launch) | At 500 notes | At 5000 notes |
|---------|---------------------|--------------|---------------|
| localStorage size | ~500 KB — fine | ~5 MB — hits limit | Not viable |
| `filteredNotes` computed | Instant | Instant | Consider indexing |
| Search (full-text scan) | Instant | Fast enough | Add a simple inverted index |
| Render performance | Fine | Fine | Virtualize `NoteListComponent` with CDK Virtual Scroll |

For the personal-use scope (50–200 notes is realistic), none of these are concerns in v1. Flag them if the app evolves beyond personal use.

---

## Sources

- Angular Signals guide: https://angular.dev/guide/signals
- Angular Signals with services tutorial: https://angular.dev/tutorials/signals/7-using-signals-with-services
- Telerik practical guide — Signals + Services: https://www.telerik.com/blogs/practical-guide-state-management-using-angular-services-signals
- Angular 2025 project structure (features approach): https://www.ismaelramos.dev/blog/angular-2025-project-structure-with-the-features-approach/
- localStorage + Signals (Angular 19): https://medium.com/@MichaelVD/localstorage-in-angular-19-clean-reactive-and-signal-based-approaches-b0be8adfd1e8
- angular-split library: https://github.com/angular-split/angular-split
- ANGULARarchitects — Signals architecture options: https://www.angulararchitects.io/blog/angular-signals-your-architecture-5-options/
- AppSignal — Signal-based architecture: https://blog.appsignal.com/2025/10/01/angular-signal-based-architecture-building-a-smarter-shopping-cart.html
