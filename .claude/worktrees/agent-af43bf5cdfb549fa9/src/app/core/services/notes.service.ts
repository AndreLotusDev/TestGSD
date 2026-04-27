import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Note, Folder, Tag, AppState } from '../models/note.model';
import { StorageService } from './storage.service';

const CONTENT_DEBOUNCE_MS = 400;

@Injectable({ providedIn: 'root' })
export class NotesService {
  private readonly storage = inject(StorageService);

  // Internal writable signals
  private readonly _notes = signal<Note[]>([]);
  private readonly _folders = signal<Folder[]>([]);
  private readonly _tags = signal<Tag[]>([]);
  private readonly _activeNoteId = signal<string | null>(null);

  // Read-only public surface
  readonly notes = this._notes.asReadonly();
  readonly folders = this._folders.asReadonly();
  readonly tags = this._tags.asReadonly();
  readonly activeNoteId = this._activeNoteId.asReadonly();

  readonly activeNote = computed<Note | null>(() => {
    const id = this._activeNoteId();
    if (!id) return null;
    return this._notes().find(n => n.id === id) ?? null;
  });

  /** Notes sorted by updatedAt descending (most recently modified first). */
  readonly filteredNotes = computed<Note[]>(() => {
    return [...this._notes()].sort((a, b) => b.updatedAt - a.updatedAt);
  });

  // Pending debounced content write
  private pendingContent: { id: string; content: string; timer: ReturnType<typeof setTimeout> } | null = null;

  constructor() {
    // Hydrate from storage on construction
    const initial = this.storage.load();
    this._notes.set(initial.notes);
    this._folders.set(initial.folders);
    this._tags.set(initial.tags);

    // Single effect — persist on any signal change
    effect(() => {
      const state: AppState = {
        schemaVersion: 1,
        notes: this._notes(),
        folders: this._folders(),
        tags: this._tags()
      };
      this.storage.save(state);
    });
  }

  createNote(): Note {
    const now = Date.now();
    const note: Note = {
      id: crypto.randomUUID(),
      title: '',
      content: '',
      folderId: null,
      tagIds: [],
      createdAt: now,
      updatedAt: now
    };
    this._notes.update(list => [note, ...list]);
    this._activeNoteId.set(note.id);
    return note;
  }

  updateNote(
    id: string,
    patch: Partial<Pick<Note, 'title' | 'content' | 'folderId' | 'tagIds'>>
  ): void {
    // Content updates are debounced; everything else is immediate.
    if ('content' in patch && Object.keys(patch).length === 1) {
      this.scheduleContentUpdate(id, patch.content as string);
      return;
    }
    this.applyPatch(id, patch);
  }

  private scheduleContentUpdate(id: string, content: string): void {
    if (this.pendingContent && this.pendingContent.id === id) {
      clearTimeout(this.pendingContent.timer);
    } else if (this.pendingContent) {
      // Different note — flush previous immediately
      this.flushPending();
    }
    const timer = setTimeout(() => {
      this.applyPatch(id, { content });
      this.pendingContent = null;
    }, CONTENT_DEBOUNCE_MS);
    this.pendingContent = { id, content, timer };
  }

  flushPending(): void {
    if (!this.pendingContent) return;
    clearTimeout(this.pendingContent.timer);
    const { id, content } = this.pendingContent;
    this.pendingContent = null;
    this.applyPatch(id, { content });
  }

  private applyPatch(id: string, patch: Partial<Note>): void {
    const now = Date.now();
    this._notes.update(list =>
      list.map(n => (n.id === id ? { ...n, ...patch, updatedAt: now } : n))
    );
  }

  deleteNote(id: string): void {
    this._notes.update(list => list.filter(n => n.id !== id));
    if (this._activeNoteId() === id) {
      this._activeNoteId.set(null);
    }
    if (this.pendingContent?.id === id) {
      clearTimeout(this.pendingContent.timer);
      this.pendingContent = null;
    }
  }

  setActiveNote(id: string | null): void {
    // Switching notes flushes any pending content write to avoid losing the previous edit.
    this.flushPending();
    this._activeNoteId.set(id);
  }
}
