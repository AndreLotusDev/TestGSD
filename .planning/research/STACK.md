# Technology Stack: MarkNotes

**Project:** MarkNotes — Angular Markdown Editor with Live Preview
**Researched:** 2026-04-24
**Angular target:** v21 (latest stable as of April 2026; v20 is LTS)

---

## Recommended Stack

### 1. Markdown Editor Component (Input Pane)

**Recommendation: CodeMirror 6 via `@fsegurai/ngx-codemirror`**

| Property | Value |
|----------|-------|
| npm package | `@fsegurai/ngx-codemirror` |
| Latest version | 20.0.0 (Jun 2025) |
| CodeMirror version | 6.x (modern, modular) |
| Angular support | 19/20+ (standalone-ready) |
| Confidence | MEDIUM — well-maintained but versioning relative to Angular is one major behind the latest |

**Install:**
```bash
npm install @fsegurai/ngx-codemirror codemirror @codemirror/state @codemirror/view @codemirror/lang-markdown @codemirror/language-data
```

**Why CodeMirror 6 over alternatives:**
- CodeMirror 6 is the current standard for browser code editors — fully modular, ~tree-shakeable, no jQuery or legacy DOM hacks.
- `@codemirror/lang-markdown` provides live markdown syntax highlighting in the editor pane itself (e.g., bold text appears styled while you type) — a notable DX win.
- The `@fsegurai/ngx-codemirror` wrapper provides a proper Angular component with `[(ngModel)]` / `formControl` binding, standalone component support, and configurable extensions array — no manual DOM bootstrapping required.
- CodeMirror 6 is extensively maintained by the same author as ProseMirror (Marijn Haverbeke) and is used in VSCode's web editor, CodeSandbox, and Replit — production-grade.

**Do NOT use:**
- `@ctrl/ngx-codemirror` — officially deprecated, npm page says "Package no longer supported."
- `scttcper/ngx-codemirror` — wraps CodeMirror 5 (legacy), no updates since 2023.
- Monaco Editor — extreme overkill for a personal markdown notepad. Bundle size ~2–3 MB for the editor alone. Best suited to IDE-like features (IntelliSense, multi-cursor, LSP). Not worth it here.
- `ngx-markdown-editor` (instance-oom) — built on Ace editor, not CodeMirror 6, and maintenance is sparse.
- Plain `<textarea>` — functional but loses markdown-aware syntax coloring, line numbers, and keyboard shortcuts that make the editor feel professional.

**Fallback if `@fsegurai/ngx-codemirror` proves incompatible with Angular 21:** Use `@ks89/ngx-codemirror6` (v3.0.0, released Dec 2025) or wire CodeMirror 6 directly with a thin Angular wrapper component (the API is clean enough — `new EditorView({ parent: element })` in `ngAfterViewInit`).

---

### 2. Markdown Renderer (Preview Pane)

**Recommendation: `ngx-markdown` (wraps `marked` + `Prism.js`)**

| Property | Value |
|----------|-------|
| npm package | `ngx-markdown` |
| Latest version | 21.2.0 (Apr 2026) |
| Matches Angular | Version tracks Angular major — use v21.x for Angular 21 |
| Underlying parser | `marked` v17 |
| Confidence | HIGH — actively maintained, version-locked to Angular releases, Context7 verified |

**Install:**
```bash
npm install ngx-markdown marked prismjs
```

**Why ngx-markdown:**
- It is the de-facto Angular markdown rendering library. It has a v21.2.0 release dated April 2026, meaning it is actively maintained and tracks Angular's release cadence exactly.
- Ships as an Angular `MarkdownComponent`, `MarkdownDirective`, `MarkdownPipe`, and `MarkdownService` — you get multiple integration points depending on the use case.
- Built-in Prism.js integration for syntax highlighting (no extra wiring).
- Supports tables, code blocks, GFM (GitHub Flavored Markdown) via the underlying `marked` parser.
- Standalone component API — works cleanly in Angular 19+ without NgModule declarations.

**Basic setup (standalone):**
```typescript
// app.config.ts
import { provideMarkdown } from 'ngx-markdown';

export const appConfig: ApplicationConfig = {
  providers: [provideMarkdown()]
};
```

```html
<!-- preview.component.html -->
<markdown [data]="markdownContent()"></markdown>
```

**Do NOT use:**
- Raw `marked` or `markdown-it` directly — you would need to manually wire `DomSanitizer`, handle XSS sanitization, and re-implement change detection integration. `ngx-markdown` handles all of this for you.
- `markdown-it` alone — more extensible plugin ecosystem than `marked`, but `ngx-markdown` uses `marked` and you get the full Angular integration layer for free. For this project's scope, the trade-off is not worth pursuing `markdown-it` independently.

---

### 3. Syntax Highlighting

**Recommendation: `Prism.js` (via `ngx-markdown`'s built-in integration)**

| Property | Value |
|----------|-------|
| npm package | `prismjs` |
| Latest stable version | 1.29.0 |
| Integration | `ngx-markdown` configures it automatically |
| Confidence | HIGH — official ngx-markdown docs explicitly show Prism integration |

**Why Prism over highlight.js:**
- Smaller core (~2 KB), load only the language modules you need.
- More accurate syntax highlighting for complex languages.
- `ngx-markdown` has first-class Prism.js support; highlight.js would require manual integration.
- 9% faster than highlight.js in benchmarks.
- Modular: import only `prismjs/components/prism-typescript`, `prismjs/components/prism-bash`, etc.

**Prism setup with ngx-markdown:**
```typescript
// app.config.ts
import { provideMarkdown } from 'ngx-markdown';
import 'prismjs';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-css';

export const appConfig: ApplicationConfig = {
  providers: [provideMarkdown({ loader: HttpClient })]
};
```

**angular.json assets** (add Prism theme CSS):
```json
"styles": [
  "node_modules/prismjs/themes/prism-tomorrow.css"
]
```

---

### 4. State Management

**Recommendation: Angular Signals + Injectable Services (no library)**

| Property | Value |
|----------|-------|
| Approach | `signal()`, `computed()`, `effect()` in Angular services |
| Angular built-in | Yes — no extra npm install |
| Angular version | 16+ for signals; stable and production-ready in 19/20/21 |
| Confidence | HIGH — Angular team's own recommendation for new apps without global-scale complexity |

**Why signals-only (no NgRx):**
- This is a personal single-user app with straightforward, synchronous state: a list of notes, a list of folders, a list of tags, the currently selected note. There is no async server state, no optimistic updates, no complex side-effect orchestration.
- NgRx adds ~50 KB to bundle, requires Actions/Reducers/Effects/Selectors boilerplate, and is designed for enterprise apps with multiple developers and complex cross-feature coordination.
- Angular 19/20/21 signals are production-stable. The Angular team itself recommends signals + services as the default for new projects, graduating to `@ngrx/signals` only when the app grows to warrant it.
- `effect()` directly syncs signals to `localStorage` — no middleware, no extra packages.

**Service structure:**
```typescript
// notes.store.ts
@Injectable({ providedIn: 'root' })
export class NotesStore {
  private readonly storageKey = 'marknotes_data';

  readonly notes = signal<Note[]>(this.loadFromStorage());
  readonly folders = signal<Folder[]>([]);
  readonly tags = signal<Tag[]>([]);
  readonly activeNoteId = signal<string | null>(null);

  readonly activeNote = computed(() =>
    this.notes().find(n => n.id === this.activeNoteId()) ?? null
  );

  constructor() {
    // Auto-persist on any change
    effect(() => {
      localStorage.setItem(this.storageKey, JSON.stringify({
        notes: this.notes(),
        folders: this.folders(),
        tags: this.tags()
      }));
    });
  }
}
```

**Do NOT use:**
- `@ngrx/store` — massive overkill for a single-user personal app.
- `@ngrx/signals` — worthwhile if the app scales, but introduces signal-store abstractions that add cognitive overhead for no gain at this scope.
- `RxJS BehaviorSubject` pattern — the pre-signals Angular pattern. Still functional but signals are now idiomatic Angular 19+; avoid mixing paradigms.

---

### 5. UI Component Library

**Recommendation: Angular Material v21**

| Property | Value |
|----------|-------|
| npm package | `@angular/material` |
| Version | 21.x (matches Angular 21) |
| Confidence | HIGH — official Angular team library, zero compatibility risk |

**Install:**
```bash
ng add @angular/material
```

**Why Angular Material:**
- Official library maintained by the Angular team — guaranteed compatibility with Angular 21, signals, standalone components, and the new control flow syntax (`@if`, `@for`).
- Significantly smaller bundle than PrimeNG. For a personal tool with no enterprise feature requirements (data grids, charts, pivot tables), you do not need PrimeNG's 80+ components.
- Provides exactly what MarkNotes needs: `MatSidenav` (sidebar navigation), `MatList` (note/folder list), `MatToolbar` (header), `MatButton`, `MatIcon`, `MatChips` (tags), `MatDialog` (note actions), `MatInput` (search). That covers 100% of the UI surface area.
- Material Design aesthetics are clean and neutral — appropriate for a note-taking tool.
- Strong accessibility defaults — keyboard navigation, ARIA labels — with zero configuration.

**What to use from Angular Material:**
- `MatSidenav` — collapsible left navigation panel
- `MatList` + `MatListItem` — note list, folder list
- `MatChipsModule` — tag display and filtering
- `MatButtonModule` + `MatIconModule` — all action buttons
- `MatToolbar` — app header
- `MatDialogModule` — confirm-delete modals
- `MatInputModule` — search bar

**Do NOT use:**
- PrimeNG — the bundle overhead (~200+ KB extra) is not justified for a personal tool using only a fraction of its 80+ components. PrimeNG excels for enterprise dashboards with complex data tables and charts.
- Tailwind CSS only — a viable choice for experienced CSS developers, but pairing it with Angular Material components is common and reduces custom CSS.
- Bootstrap — dated, not signals-aware, no Angular-specific components.

---

### 6. Resizable Split Pane

**Recommendation: `angular-split` v20**

| Property | Value |
|----------|-------|
| npm package | `angular-split` |
| Latest version | 20.0.0 (Jul 2025) |
| Angular support | 19/20 (v20.0.0 released with Angular 19 support confirmed) |
| Confidence | MEDIUM — actively maintained; version 20 resolves prior Angular 19 compatibility bugs |

**Install:**
```bash
npm install angular-split
```

**Why angular-split:**
- CSS Grid-based layout — performant, no absolute positioning hacks.
- Provides a drag handle between the editor and preview panes out of the box.
- Configurable minimum pane sizes (prevent collapsing the editor to zero width).
- Simpler API than building custom drag-resize with Angular CDK.

**Note:** An Angular 19 compatibility bug (`ɵɵStandaloneFeature`) was reported but was resolved in the v20.0.0 release. Verify peer dependency compatibility when upgrading to Angular 21 before settling on this package — the project version nomenclature appears to lag Angular's by one.

**Alternative:** Angular CDK Drag and Drop (`@angular/cdk/drag-drop`) can implement the same behavior with more manual wiring (~30 lines in a directive) if `angular-split` proves incompatible.

---

### 7. localStorage Wrapper

**Recommendation: Custom typed Angular service (no library)**

| Property | Value |
|----------|-------|
| Approach | Custom `StorageService` wrapping `localStorage` |
| Extra npm package | None |
| Confidence | HIGH — Angular official recommendation and community consensus |

**Why no library:**
- `localStorage` is a 5-method browser API. Wrapping it in a service takes ~30 lines and gives you: type safety, JSON serialization/deserialization, error handling, and testability via mocking.
- The popular `ngx-store` and similar libraries are unmaintained or add no meaningful value over a hand-rolled service for this use case.
- Signals + `effect()` provide the reactive layer; the storage service is just the serialization boundary.

**Pattern:**
```typescript
@Injectable({ providedIn: 'root' })
export class StorageService {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }

  set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn('localStorage write failed:', e);
    }
  }

  remove(key: string): void {
    localStorage.removeItem(key);
  }
}
```

---

### 8. Build Tool

**Recommendation: Angular CLI default (esbuild + Vite) — zero extra configuration needed**

| Property | Value |
|----------|-------|
| Tool | Angular CLI with `@angular/build` builder |
| Bundler | esbuild (production builds) |
| Dev server | Vite (HMR in development) |
| Config needed | None — this is the Angular 17+ default |
| Confidence | HIGH — Angular official, verified against Angular 19+ docs |

**Why no custom config:**
- Since Angular 17, the CLI uses esbuild + Vite by default for new projects. Angular 19/20/21 all default to this. Build times are 4–5x faster than Webpack.
- The `@angular/build:application` builder (default in `angular.json`) handles everything: TypeScript compilation, tree-shaking, SCSS/CSS processing, code splitting.
- There is no `vite.config.ts` to write — Vite is encapsulated inside the CLI's dev server. This is intentional; Angular controls the integration.

**angular.json relevant config:**
```json
"build": {
  "builder": "@angular/build:application",
  "options": {
    "outputPath": "dist/marknotes",
    "index": "src/index.html",
    "browser": "src/main.ts",
    "polyfills": ["zone.js"],
    "tsConfig": "tsconfig.app.json",
    "assets": ["public"],
    "styles": [
      "@angular/material/prebuilt-themes/azure-blue.css",
      "node_modules/prismjs/themes/prism-tomorrow.css",
      "src/styles.scss"
    ],
    "scripts": []
  }
}
```

---

## Full Dependency Summary

```bash
# Framework (already in Angular CLI project)
# @angular/core, @angular/common, @angular/forms, @angular/cdk — installed via ng new

# Add Angular Material
ng add @angular/material

# Markdown editor (input pane)
npm install @fsegurai/ngx-codemirror codemirror @codemirror/state @codemirror/view @codemirror/lang-markdown @codemirror/language-data

# Markdown renderer + syntax highlighting (preview pane)
npm install ngx-markdown marked prismjs

# Resizable split pane
npm install angular-split

# No additional packages needed for:
# - State management (Angular Signals — built-in)
# - localStorage (custom service — no library)
# - Build tooling (Angular CLI default)
```

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Editor component | `@fsegurai/ngx-codemirror` + CM6 | Monaco Editor | 2–3 MB bundle, IDE-grade overkill for a personal notepad |
| Editor component | `@fsegurai/ngx-codemirror` + CM6 | `@ctrl/ngx-codemirror` | Officially deprecated |
| Renderer | `ngx-markdown` | Raw `marked` or `markdown-it` | Loses Angular integration layer (sanitization, change detection, pipe/directive API) |
| Syntax highlighting | Prism.js | highlight.js | Larger core, no native ngx-markdown integration |
| State management | Angular Signals + services | `@ngrx/store` | Enterprise-scale overhead for single-user personal app |
| State management | Angular Signals + services | `@ngrx/signals` | Viable upgrade path if app grows; premature for v1 |
| UI library | Angular Material | PrimeNG | Bundle bloat, 80+ components when ~10 are needed |
| Split pane | `angular-split` | Angular CDK drag-drop (manual) | More boilerplate for equivalent result; angular-split is purpose-built |

---

## Confidence Assessment

| Area | Confidence | Basis |
|------|------------|-------|
| Renderer (`ngx-markdown`) | HIGH | Context7 verified; npm shows v21.2.0 released Apr 2026; release cadence tracks Angular exactly |
| Syntax highlighting (Prism.js) | HIGH | Official ngx-markdown integration confirmed via Context7 docs |
| State management (Signals) | HIGH | Angular official docs; Angular 19/20/21 team recommendation |
| Build tooling (Angular CLI) | HIGH | Angular official docs; default since Angular 17 |
| Editor (`@fsegurai/ngx-codemirror`) | MEDIUM | Library is active (v20 released Jun 2025); Angular 21 compatibility unconfirmed — may need manual CM6 wiring as fallback |
| Split pane (`angular-split`) | MEDIUM | v20.0.0 released Jul 2025 targeting Angular 19; Angular 21 compatibility requires verification at project setup |
| UI library (Angular Material) | HIGH | Official Angular team library; version-locked to Angular releases |
| localStorage (custom service) | HIGH | Standard Angular pattern; community consensus in 2025 articles |

---

## Sources

- [ngx-markdown GitHub releases](https://github.com/jfcere/ngx-markdown/releases)
- [ngx-markdown npm](https://www.npmjs.com/package/ngx-markdown)
- [@fsegurai/ngx-codemirror GitHub](https://github.com/fsegurai/ngx-codemirror)
- [acrodata/code-editor GitHub](https://github.com/acrodata/code-editor)
- [CodeMirror official documentation](https://codemirror.net/)
- [angular-split GitHub releases](https://github.com/angular-split/angular-split/releases)
- [Angular Signals guide — angular.dev](https://angular.dev/guide/signals)
- [Angular CLI build system migration — angular.dev](https://angular.dev/tools/cli/build-system-migration)
- [PrimeNG vs Angular Material 2025 — Syncfusion](https://www.syncfusion.com/blogs/post/angular-material-vs-primeng)
- [LocalStorage in Angular 19 with Signals — Medium](https://medium.com/@MichaelVD/localstorage-in-angular-19-clean-reactive-and-signal-based-approaches-b0be8adfd1e8)
- [State Management Showdown: Signals, NgRx, RxJS — DEV Community](https://dev.to/karol_modelski/state-management-showdown-signals-ngrx-rxjs-what-to-choose-and-why-9g4)
- [highlight.js vs Prism discussion — GitHub](https://github.com/highlightjs/highlight.js/issues/3625)
