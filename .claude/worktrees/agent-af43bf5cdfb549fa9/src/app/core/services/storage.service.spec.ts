import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { StorageService } from './storage.service';
import { AppState, createEmptyAppState } from '../models/note.model';

describe('StorageService', () => {
  let service: StorageService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(StorageService);
  });

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  // Test 1: load() returns createEmptyAppState() when localStorage has no marknotes_v1 key
  it('should return createEmptyAppState() when no persisted key exists', () => {
    const result = service.load();
    expect(result).toEqual(createEmptyAppState());
    expect(result.schemaVersion).toBe(1);
    expect(result.notes).toEqual([]);
    expect(result.folders).toEqual([]);
    expect(result.tags).toEqual([]);
  });

  // Test 2: load() returns parsed AppState when key exists and is valid JSON matching shape
  it('should return parsed AppState when valid JSON is stored', () => {
    const state: AppState = {
      schemaVersion: 1,
      notes: [{ id: '1', title: 'Test', content: 'Content', folderId: null, tagIds: [], createdAt: 1000, updatedAt: 2000 }],
      folders: [],
      tags: []
    };
    localStorage.setItem('marknotes_v1', JSON.stringify(state));

    const result = service.load();
    expect(result.schemaVersion).toBe(1);
    expect(result.notes.length).toBe(1);
    expect(result.notes[0].id).toBe('1');
    expect(result.notes[0].title).toBe('Test');
  });

  // Test 3: load() returns createEmptyAppState() when key exists but JSON is malformed
  it('should return createEmptyAppState() when stored JSON is malformed', () => {
    localStorage.setItem('marknotes_v1', 'not-valid-json{{{');
    const result = service.load();
    expect(result).toEqual(createEmptyAppState());
  });

  // Test 4: save(state) writes JSON.stringify(state) to localStorage under key marknotes_v1
  it('should save state as JSON under the marknotes_v1 key', () => {
    const state: AppState = {
      schemaVersion: 1,
      notes: [],
      folders: [],
      tags: []
    };
    service.save(state);
    const raw = localStorage.getItem('marknotes_v1');
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw!)).toEqual(state);
  });

  // Test 5: save(state) catches QuotaExceededError and sets quotaExceeded signal to true
  it('should catch QuotaExceededError and set quotaExceeded signal to true without throwing', () => {
    const quotaError = new DOMException('QuotaExceededError', 'QuotaExceededError');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw quotaError;
    });

    expect(service.quotaExceeded()).toBe(false);
    expect(() => {
      service.save(createEmptyAppState());
    }).not.toThrow();
    expect(service.quotaExceeded()).toBe(true);
  });

  // Test 6: clear() removes the marknotes_v1 key from localStorage
  it('should remove marknotes_v1 key when clear() is called', () => {
    localStorage.setItem('marknotes_v1', JSON.stringify(createEmptyAppState()));
    expect(localStorage.getItem('marknotes_v1')).toBeTruthy();

    service.clear();
    expect(localStorage.getItem('marknotes_v1')).toBeNull();
  });
});
