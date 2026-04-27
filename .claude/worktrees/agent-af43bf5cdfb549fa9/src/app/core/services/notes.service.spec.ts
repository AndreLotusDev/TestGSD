import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { signal, Signal } from '@angular/core';
import { NotesService } from './notes.service';
import { StorageService } from './storage.service';
import { createEmptyAppState, AppState, Note } from '../models/note.model';

describe('NotesService', () => {
  let service: NotesService;
  let storageMock: {
    load: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    clear: ReturnType<typeof vi.fn>;
    quotaExceeded: Signal<boolean>;
  };

  beforeEach(() => {
    vi.useFakeTimers();

    const _quotaExceeded = signal(false);
    storageMock = {
      load: vi.fn().mockReturnValue(createEmptyAppState()),
      save: vi.fn(),
      clear: vi.fn(),
      quotaExceeded: _quotaExceeded.asReadonly()
    };

    TestBed.configureTestingModule({
      providers: [
        NotesService,
        { provide: StorageService, useValue: storageMock }
      ]
    });

    service = TestBed.inject(NotesService);
    // Run the effect once so initial persistence call is counted
    TestBed.flushEffects();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  // Test 1: Constructor calls storage.load() and seeds signals from result
  it('should call storage.load() on construction and seed notes/folders/tags', () => {
    const seededState: AppState = {
      schemaVersion: 1,
      notes: [{ id: 'n1', title: 'Existing', content: 'Body', folderId: null, tagIds: [], createdAt: 1000, updatedAt: 2000 }],
      folders: [{ id: 'f1', name: 'Folder 1', parentId: null }],
      tags: [{ id: 't1', name: 'Tag1', color: '#ff0000' }]
    };
    storageMock.load.mockReturnValue(seededState);

    // Re-create service with seeded state
    TestBed.resetTestingModule();
    const _quotaExceeded = signal(false);
    const newMock = {
      load: vi.fn().mockReturnValue(seededState),
      save: vi.fn(),
      clear: vi.fn(),
      quotaExceeded: _quotaExceeded.asReadonly()
    };
    TestBed.configureTestingModule({
      providers: [
        NotesService,
        { provide: StorageService, useValue: newMock }
      ]
    });
    const svc = TestBed.inject(NotesService);

    expect(newMock.load).toHaveBeenCalledOnce();
    expect(svc.notes()).toHaveLength(1);
    expect(svc.notes()[0].id).toBe('n1');
    expect(svc.folders()).toHaveLength(1);
    expect(svc.tags()).toHaveLength(1);
  });

  // Test 2: createNote() returns a new Note with expected shape
  it('should create a new Note with crypto.randomUUID id, empty title/content, null folderId, [] tagIds, and matching timestamps', () => {
    const before = Date.now();
    const note = service.createNote();
    const after = Date.now();

    expect(note.id).toBeTruthy();
    expect(note.id.length).toBeGreaterThan(0);
    expect(note.title).toBe('');
    expect(note.content).toBe('');
    expect(note.folderId).toBeNull();
    expect(note.tagIds).toEqual([]);
    expect(note.createdAt).toBeGreaterThanOrEqual(before);
    expect(note.createdAt).toBeLessThanOrEqual(after);
    expect(note.createdAt).toBe(note.updatedAt);
  });

  // Test 3: createNote() prepends to notes signal and sets activeNoteId
  it('should prepend new note to notes signal and set it as activeNoteId', () => {
    const note1 = service.createNote();
    const note2 = service.createNote();

    expect(service.notes()[0].id).toBe(note2.id); // prepended
    expect(service.notes()[1].id).toBe(note1.id);
    expect(service.activeNoteId()).toBe(note2.id);
  });

  // Test 4: updateNote with title patch is immediate (not debounced)
  it('should update title immediately (not debounced)', () => {
    const note = service.createNote();
    service.updateNote(note.id, { title: 'Updated Title' });

    const updated = service.notes().find(n => n.id === note.id);
    expect(updated?.title).toBe('Updated Title');
  });

  // Test 5: updateNote with content patch is debounced at 400ms
  it('should debounce content updates at 400ms and keep only the latest', () => {
    const note = service.createNote();
    const initialContent = service.notes().find(n => n.id === note.id)?.content;

    service.updateNote(note.id, { content: 'First' });
    // Content not applied yet (debounced)
    expect(service.notes().find(n => n.id === note.id)?.content).toBe(initialContent ?? '');

    service.updateNote(note.id, { content: 'Second' });
    // Still not applied
    expect(service.notes().find(n => n.id === note.id)?.content).toBe(initialContent ?? '');

    // Advance timer past debounce
    vi.advanceTimersByTime(400);

    // Only the latest value should be applied
    expect(service.notes().find(n => n.id === note.id)?.content).toBe('Second');
  });

  // Test 6: flushPending() immediately applies any pending debounced content update
  it('should immediately apply pending content update when flushPending() is called', () => {
    const note = service.createNote();
    service.updateNote(note.id, { content: 'Pending Content' });

    // Content not yet applied
    expect(service.notes().find(n => n.id === note.id)?.content).toBe('');

    service.flushPending();

    // Content applied immediately after flush
    expect(service.notes().find(n => n.id === note.id)?.content).toBe('Pending Content');
  });

  // Test 7: deleteNote removes the note and clears activeNoteId if it matched
  it('should remove note from notes signal and clear activeNoteId when the active note is deleted', () => {
    const note = service.createNote();
    expect(service.activeNoteId()).toBe(note.id);

    service.deleteNote(note.id);

    expect(service.notes().find(n => n.id === note.id)).toBeUndefined();
    expect(service.activeNoteId()).toBeNull();
  });

  // Test 8: filteredNotes returns notes sorted by updatedAt descending
  it('should return filteredNotes sorted by updatedAt descending', () => {
    const note1 = service.createNote();
    vi.advanceTimersByTime(1);
    const note2 = service.createNote();
    vi.advanceTimersByTime(1);
    const note3 = service.createNote();

    const filtered = service.filteredNotes();
    // Most recently created (highest updatedAt) should be first
    expect(filtered[0].id).toBe(note3.id);
    expect(filtered[1].id).toBe(note2.id);
    expect(filtered[2].id).toBe(note1.id);
  });

  // Test 9: After any mutation, storage.save() is called with current full AppState
  it('should call storage.save() with the current AppState after a mutation', () => {
    storageMock.save.mockClear();

    service.createNote();
    TestBed.flushEffects();

    expect(storageMock.save).toHaveBeenCalled();
    const savedState: AppState = storageMock.save.mock.calls[storageMock.save.mock.calls.length - 1][0];
    expect(savedState.schemaVersion).toBe(1);
    expect(Array.isArray(savedState.notes)).toBe(true);
    expect(savedState.notes.length).toBe(1);
  });
});
