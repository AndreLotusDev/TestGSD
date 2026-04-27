# Domain Pitfalls: Angular Markdown Editor Notepad

**Domain:** Personal browser-based markdown notepad (Angular + localStorage)
**Researched:** 2026-04-24
**Overall confidence:** HIGH — most pitfalls verified against official Angular docs and authoritative community sources

---

## Critical Pitfalls

Mistakes that cause security incidents, data loss, or rewrites.

---

### Pitfall 1: XSS via DomSanitizer Bypass (Markdown-to-HTML Rendering)

**What goes wrong:**
Markdown is parsed to raw HTML (by marked.js or similar), then that HTML string must be injected into the DOM. Angular's `[innerHTML]` binding does sanitize — it strips `<script>` tags and `onclick` attributes — but its whitelist is conservative and strips style tags too. Developers who hit that limitation reach for `DomSanitizer.bypassSecurityTrustHtml()` to "make it work." This fully disables Angular's protection for that value, and any `<img onerror="...">`, `<iframe>`, or `<a href="javascript:...">` in user markdown becomes executable.

**Why it happens:**
The Angular docs name the bypass methods "Security Risk" but don't make them hard to call. The mistake is treating DomSanitizer as a sanitizer when it's actually a trust label. Passing a marked.js output through `bypassSecurityTrustHtml` gives Angular a green light without actually cleaning the HTML.

**Consequences:**
For a personal notepad it's a low-risk attack surface (no other users). But notes can contain embedded third-party URLs, and if the app is ever opened from a shared file or synced via another mechanism, stored XSS payloads execute. Also habits carry over to future projects where stakes are higher.

**Prevention:**
Run DOMPurify on the HTML string **before** binding it. DOMPurify is the OWASP-recommended sanitizer. The correct pipeline is:

```typescript
// preview.component.ts
import DOMPurify from 'dompurify';
import { marked } from 'marked';

get sanitizedHtml(): string {
  const raw = marked.parse(this.markdown) as string;
  return DOMPurify.sanitize(raw);
}
```

Then bind with plain `[innerHTML]` — no bypass needed. Angular's built-in sanitizer is redundant at that point but harmless.

**Warning signs:**
- Any call to `bypassSecurityTrustHtml` in the codebase
- Passing `marked.parse()` output directly to `[innerHTML]` without a DOMPurify step

**Build phase:** Phase 1 (preview rendering). Must be baked in from the first render, not retrofitted.

---

### Pitfall 2: Preview Re-renders on Every Keystroke (Performance Death Spiral)

**What goes wrong:**
The editor emits a value change event on every key press. If the preview component calls `marked.parse()` synchronously on each event, and Angular's change detection is using the default strategy (not OnPush), the entire preview tree re-renders on every character typed. With syntax highlighting (Prism.js) added, each re-render also re-runs syntax tokenization for every code block. At ~200 wpm this is 6-10 parses per second; with large notes it becomes visually laggy.

**Why it happens:**
It's the naive first implementation. The connection `editorChange → preview update` feels correct. The debounce step is "obvious in retrospect" but skipped in prototype phase.

**Consequences:**
Noticeable lag on notes with multiple code blocks. CPU spikes visible in DevTools. Perceived quality drops dramatically on any machine that isn't a developer workstation.

**Prevention:**
Two defenses are both required:

1. **Debounce the source signal**, not the render function. Debounce at 150-300ms on the form control or signal before it flows into the preview:

```typescript
// Using RxJS with Angular forms
this.editorControl.valueChanges.pipe(
  debounceTime(250),
  takeUntilDestroyed()
).subscribe(value => this.previewContent.set(value));
```

2. **OnPush change detection** on the preview component. It will only re-render when `previewContent` signal emits, not on parent component cycles.

Virtual scrolling is NOT needed — markdown documents rarely exceed a few thousand lines; virtual scrolling adds complexity without benefit at personal-notepad scale.

**Warning signs:**
- No `debounceTime` in the editor value change pipeline
- Preview component missing `changeDetection: ChangeDetectionStrategy.OnPush`
- Chrome DevTools flame graph showing `marked.parse` called >2/sec during typing

**Build phase:** Phase 1 (editor/preview wiring). Add debounce from the start; retrofitting it changes timing behavior and can introduce race conditions.

---

### Pitfall 3: localStorage Quota Exceeded — Silent Data Loss

**What goes wrong:**
`localStorage.setItem()` throws a `DOMException` with `QuotaExceededError` when the 5MB origin limit is reached. If this exception is not caught, the call silently fails and the note is not saved — but the user sees no error. They close the tab believing their note was persisted. It is gone.

The 5MB limit sounds large, but the entire notes database is serialized as JSON. A few hundred notes with long code examples, or note history accumulated over months, can reach it.

**Why it happens:**
`localStorage` looks synchronous and reliable; developers don't think to wrap it in try-catch the way they would a network call. The `setItem` API returns `undefined` on success and throws on failure — there's no return value to check.

**Consequences:**
Permanent, silent data loss. The worst category of storage bug.

**Prevention:**
- Wrap every `setItem` call in try-catch. Never call raw `localStorage.setItem` — create a `StorageService` that handles errors centrally.
- On `QuotaExceededError`: show a visible toast notification ("Storage full — note not saved"), then offer to delete old notes.
- Track total storage used. A rough estimate: `JSON.stringify(allNotes).length` bytes.
- Additional cross-browser error detection (browsers disagree on error code):

```typescript
function isQuotaExceeded(err: unknown): boolean {
  return err instanceof DOMException && (
    err.code === 22 ||         // most browsers
    err.code === 1014 ||       // Firefox
    err.name === 'QuotaExceededError' ||
    err.name === 'NS_ERROR_DOM_QUOTA_REACHED'
  );
}
```

- Private/incognito mode: `localStorage` may be unavailable or zero-quota. Detect at startup with a test write.

**Warning signs:**
- Direct calls to `localStorage.setItem` without try-catch
- No user-facing feedback on save errors
- Single large JSON blob per save (no incremental updates)

**Build phase:** Phase 1 (persistence layer). The `StorageService` must have error handling before any user-facing feature uses it.

---

### Pitfall 4: Scroll Sync Feedback Loops (Infinite Re-trigger)

**What goes wrong:**
Syncing editor and preview scroll is tempting to implement as: "when editor scrolls, set preview scroll position." The bug is that setting `scrollTop` on the preview programmatically triggers its own `scroll` event — which then tries to scroll the editor — which triggers another scroll event — creating an infinite loop that freezes the pane or produces jittery back-and-forth.

**Why it happens:**
`scrollTop = X` fires a `scroll` event in all browsers. First-time implementations don't anticipate this.

The second, deeper mistake is percentage-based sync (`scrollTopA / scrollHeightA * scrollHeightB`). This produces incorrect positions because the rendered HTML is taller than the source markdown — images, headings with margins, and code blocks all expand. The offset between rendered position and source position grows with document length.

**Consequences:**
Scroll sync is notoriously the feature that either ships broken or gets cut. VS Code's own markdown preview has had open scroll sync bugs for years (issues #19459, #303765, #250707). Joplin had a timer-loop bug where scroll position kept resetting. These are not easy fixes.

**Prevention:**
- Use a **mutual exclusion flag** to break the feedback loop:

```typescript
private isSyncing = false;

onEditorScroll(event: Event) {
  if (this.isSyncing) return;
  this.isSyncing = true;
  this.syncPreviewScroll();
  setTimeout(() => this.isSyncing = false, 50);
}
```

- Use **line-index-based sync**, not percentage. Assign `data-source-line` attributes to preview elements during markdown parsing (custom marked renderer). On editor scroll, find the visible source line and scroll preview to the matching element.
- Apply `data-source-line` to the innermost meaningful element (table rows, list items) not containers — otherwise multi-line tables sync at the container level and feel jumpy.
- Accept imperfect sync. "Close enough" scroll sync is acceptable; a feedback loop is not.

**Warning signs:**
- Scroll handler without a guard flag
- Using raw scroll percentage for sync
- `scrollTop` being set inside a scroll event without a lock

**Build phase:** Phase 2 (polish and UX). Implement as a discrete feature, not woven into the initial editor wiring. Defer if timeline is tight — a notepad without scroll sync is usable; a notepad with broken scroll sync is frustrating.

---

## Moderate Pitfalls

---

### Pitfall 5: Editor Library — CodeMirror 6 Zone.js Pollution

**What goes wrong:**
CodeMirror 6's `EditorView` runs its own event loop, dispatches transactions, and fires DOM events — none of which are aware of Angular's Zone.js. Every keystroke, cursor movement, and selection change fires an Angular change detection cycle because Zone.js patches all browser DOM events. For a full-featured editor, this means hundreds of unnecessary change detection runs per second.

The secondary issue: CodeMirror 6's `EditorView` must be explicitly destroyed with `editorView.destroy()`. If the Angular component is destroyed (route change, conditional rendering) without calling `destroy()`, CodeMirror retains its event listeners and DOM references — a confirmed memory leak (discuss.codemirror.net thread on v6.0.1 leaks).

**Why it happens:**
Zone.js patches `addEventListener` globally. Wrapper libraries like `@ctrl/ngx-codemirror` (CodeMirror 5, unmaintained) don't handle this. `@acrodata/code-editor` (CodeMirror 6) is small and community-maintained — verify it calls `destroy()` in its Angular lifecycle.

**Prevention:**
- Initialize CodeMirror inside `NgZone.runOutsideAngular()` to prevent Zone.js from intercepting editor events
- Trigger Angular change detection manually only when content changes (the value that matters):

```typescript
constructor(private ngZone: NgZone, private cdr: ChangeDetectorRef) {}

ngAfterViewInit() {
  this.ngZone.runOutsideAngular(() => {
    this.editorView = new EditorView({
      extensions: [
        EditorView.updateListener.of(update => {
          if (update.docChanged) {
            this.ngZone.run(() => {
              this.onContentChange(update.state.doc.toString());
            });
          }
        })
      ],
      parent: this.editorContainer.nativeElement
    });
  });
}

ngOnDestroy() {
  this.editorView?.destroy(); // required — not optional
}
```

**Warning signs:**
- No `runOutsideAngular` call around editor initialization
- No `editorView.destroy()` in `ngOnDestroy`
- DevTools profiler showing change detection on every cursor move

**Build phase:** Phase 1 (editor setup). This is foundational — fixing it later requires restructuring the editor component.

---

### Pitfall 6: Signal Mutation Anti-Pattern (State Management)

**What goes wrong:**
Angular Signals are the correct state primitive for a notes app — they integrate with OnPush change detection cleanly. The trap is **mutating signal values in place** rather than replacing them. Pushing to an array or modifying properties of an object held in a signal does not trigger reactivity:

```typescript
// WRONG — does not trigger updates
this.notes.mutate(notes => notes[0].title = 'new title');

// CORRECT — replace with new reference
this.notes.update(notes => notes.map((n, i) => i === 0 ? {...n, title: 'new title'} : n));
```

The secondary trap is using RxJS `BehaviorSubject` for UI state in a modern Angular (v17+) app. It works, but `BehaviorSubject` requires manual subscription management and doesn't natively integrate with OnPush. New Angular projects should default to Signals for synchronous state.

**Why it happens:**
Signals were stabilized in Angular 17 (late 2023). Developers with pre-17 habits reach for `BehaviorSubject` or mutate objects without thinking about reference equality.

**Prevention:**
- Use Signals for all note list state, selected note, folder/tag filters
- Always update with `signal.set(newValue)` or `signal.update(fn)` — never mutate contents of the held value
- Use `toSignal(observable$)` to bridge any RxJS streams (like debounced editor changes) into Signal-land
- Use `takeUntilDestroyed()` (Angular 16+) for any remaining RxJS subscriptions instead of manual `ngOnDestroy` unsubscribes

**Warning signs:**
- `notes.mutate(arr => arr.push(...))` anywhere
- BehaviorSubjects in a component that has `ChangeDetectionStrategy.OnPush`
- Subscriptions stored as `this.sub = observable.subscribe(...)` without `takeUntilDestroyed()`

**Build phase:** Phase 1 (data model and service). State architecture decisions made early are very hard to reverse.

---

### Pitfall 7: localStorage Schema — No Version Field, No Migration

**What goes wrong:**
The app ships with notes stored as `{ id, title, content, createdAt }`. In a later version, tags are added. The app reads old notes without a `tags` field and crashes or renders incorrectly, because the code assumes `note.tags.length` is safe to call.

More broadly: any change to the storage schema between app versions can corrupt reads of existing data. There's no automatic migration mechanism in `localStorage`.

**Why it happens:**
localStorage is treated like a simple key-value store. Schema evolution is a database concern, and "it's just localStorage" makes it feel exempt.

**Prevention:**
- Store a schema version alongside data from day one:

```typescript
interface StorageRoot {
  schemaVersion: number;
  notes: Note[];
  folders: Folder[];
  tags: Tag[];
}
```

- On app startup, read `schemaVersion`, compare to `CURRENT_SCHEMA_VERSION` constant, and run migration functions for each version gap:

```typescript
function migrateV1toV2(data: StorageV1): StorageV2 {
  return {
    ...data,
    notes: data.notes.map(n => ({ ...n, tags: [] })),
    schemaVersion: 2
  };
}
```

- All Note/Folder/Tag interfaces should use optional fields (`tags?: string[]`) and code should use null-coalescing (`note.tags ?? []`) as a cheap secondary defense.

**Warning signs:**
- No `schemaVersion` field in the root storage object
- Code that assumes all optional fields are present after reading from storage
- Schema changes shipping without a migration function

**Build phase:** Phase 1 (persistence layer). Retrofitting migrations onto unversioned data is complex. Add the version field before writing the first note.

---

### Pitfall 8: Bundle Size — Prism.js Loads All Languages

**What goes wrong:**
`ngx-markdown` integrates with Prism.js for syntax highlighting. By default (if Prism is loaded via `angular.json` scripts), **all 297 Prism language definitions load** at startup — ~1.5MB unminified, ~400KB gzipped. This is unnecessary for a personal markdown notepad where the user writes in a handful of languages.

Monaco Editor is an even larger anti-pattern here. Monaco's minimum bundle is ~2MB gzipped. It is a full IDE editor for complex code editing. For a markdown notepad where the "editor" is primarily prose with embedded code blocks, Monaco is massive overkill and cannot be tree-shaken significantly.

**Prevention:**
- Use a plain `<textarea>` or CodeMirror 6 (not Monaco) for the editor pane — both are orders of magnitude smaller
- Load only the Prism languages you need. In `angular.json`:

```json
"scripts": [
  "node_modules/prismjs/prism.js",
  "node_modules/prismjs/components/prism-typescript.min.js",
  "node_modules/prismjs/components/prism-bash.min.js",
  "node_modules/prismjs/components/prism-python.min.js"
]
```

- Or use Prism's dynamic import (lazy loading languages on first use):

```typescript
async highlightCode(code: string, lang: string): Promise<string> {
  if (!Prism.languages[lang]) {
    await import(`prismjs/components/prism-${lang}.js`);
  }
  return Prism.highlight(code, Prism.languages[lang], lang);
}
```

- Use `ngx-markdown` v21+ (current as of 2026-04), which tracks Angular's release cycle and uses marked v17.

**Warning signs:**
- `prismjs` listed as a global script in `angular.json` without specific component files
- `monaco-editor` in package.json for a markdown notes app
- Initial bundle >500KB gzipped

**Build phase:** Phase 1 (setup/scaffold). Library selection and initial configuration determine bundle size. Hard to change Monaco out after features are built on it.

---

## Minor Pitfalls

---

### Pitfall 9: Change Detection — Third-Party Editor Outside Angular Template

**What goes wrong:**
If the editor component uses `nativeElement` to mount a third-party editor (CodeMirror, any WYSIWYG), Angular's `ExpressionChangedAfterItHasBeenCheckedError` can appear in development mode. This happens when a third-party library updates the DOM synchronously during a change detection cycle in a way Angular didn't trigger. It is a symptom of zone pollution (see Pitfall 5) but manifests specifically as a dev-mode error.

**Prevention:**
- Run editor initialization in `ngAfterViewInit`, not `ngOnInit`
- Initialize inside `runOutsideAngular` (covered in Pitfall 5)
- If the error appears, wrap the triggering update in `setTimeout(() => { ... }, 0)` to push it to the next microtask — this is a valid Angular-acknowledged workaround for AfterViewInit synchronous update errors

**Build phase:** Phase 1. Appears during setup.

---

### Pitfall 10: Autosave Race Condition (Debounce + Navigation)

**What goes wrong:**
Autosave debounces at 300ms. The user edits a note and immediately clicks to open a different note before the debounce fires. The pending save is canceled (component destroyed), and the last few characters typed are lost.

**Prevention:**
- Flush the debounce (save immediately) in `ngOnDestroy` of the editor component:

```typescript
ngOnDestroy() {
  if (this.pendingContent !== null) {
    this.notesService.saveNote(this.noteId, this.pendingContent);
  }
}
```

- Or use RxJS `auditTime` instead of `debounceTime` — `auditTime` fires on the trailing edge of the window and can be made to fire on component destruction.

**Warning signs:**
- `debounceTime` used without a flush-on-destroy mechanism
- Navigating between notes rapidly causes content from one note to appear in another

**Build phase:** Phase 1 (autosave wiring). Easy to add during initial implementation, subtle bug to diagnose after the fact.

---

### Pitfall 11: Folder/Tag Filter State Survives Note Deletion

**What goes wrong:**
User deletes a folder. Notes that were in that folder still have `folderId: "deleted-id"` in localStorage (if the deletion doesn't cascade). Filter logic that joins notes by folderId returns zero results but shows the folder filter as active — confusing UI state.

**Prevention:**
- Deletion of a folder must cascade: either delete contained notes or move them to an "Uncategorized" default
- Tag deletion: remove the tag from all notes' `tags` arrays in the same transaction
- On app startup, validate referential integrity: any `folderId` on a note that doesn't match a known folder should be nulled

**Build phase:** Phase 2 (folder/tag management). Not a data loss risk but a correctness issue in the organization features.

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|---|---|---|
| Phase 1: Editor setup | CodeMirror outside NgZone + no `destroy()` | Initialize in `runOutsideAngular`, destroy in `ngOnDestroy` |
| Phase 1: Preview rendering | XSS via `bypassSecurityTrustHtml` | DOMPurify before `[innerHTML]`, no bypass methods |
| Phase 1: Persistence service | Silent data loss on QuotaExceededError | Try-catch wrapper in StorageService from day one |
| Phase 1: Persistence service | Schema breaks on upgrade | `schemaVersion` field in root storage object |
| Phase 1: Preview wiring | Keystroke-level re-renders | `debounceTime(250)` + `OnPush` on preview component |
| Phase 2: Scroll sync | Infinite scroll feedback loop | Mutual exclusion flag + line-index sync (not percentage) |
| Phase 2: Folder/tag features | Orphaned references after deletion | Cascade deletes; integrity check on startup |
| Phase 1: Bundle setup | All Prism languages loaded | Selective Prism component imports in `angular.json` |

---

## Sources

- Angular Security — official docs: https://angular.dev/best-practices/security
- Angular DomSanitizer API: https://angular.dev/api/platform-browser/DomSanitizer
- Angular Zone pollution guide: https://angular.dev/best-practices/zone-pollution
- Angular NgZone API: https://angular.dev/api/core/NgZone
- DOMPurify GitHub (cure53/DOMPurify): https://github.com/cure53/DOMPurify
- Scroll sync implementation (DEV Community): https://dev.to/woai3c/implementing-synchronous-scrolling-in-a-dual-pane-markdown-editor-5d75
- VS Code scroll sync open issues: https://github.com/microsoft/vscode/issues/303765
- localStorage error handling patterns (Matteo Mazzarolo): https://mmazzarolo.com/blog/2022-06-25-local-storage-status/
- MDN Storage quotas and eviction criteria: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- CodeMirror 6 memory leak discussion: https://discuss.codemirror.net/t/codemirror-v6-0-1-leaks/8451
- Angular Signals vs RxJS (offering.solutions): https://offering.solutions/blog/articles/2025/06/14/angular-signals-vs-rxjs/
- ngx-markdown GitHub: https://github.com/jfcere/ngx-markdown
- Angular Zoneless mode (Angular 20): https://angular.dev/guide/zoneless
- RxJS best practices Angular 16+ (InfoQ): https://www.infoq.com/articles/rxjs-angular16-best-practices/
- Preventing XSS in Angular (Pragmatic Web Security): https://pragmaticwebsecurity.com/articles/spasecurity/angular-xss.html
