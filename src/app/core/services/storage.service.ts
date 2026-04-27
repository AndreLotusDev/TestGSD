import { Injectable, signal } from '@angular/core';
import { AppState, createEmptyAppState } from '../models/note.model';

const STORAGE_KEY = 'marknotes_v1';

@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly _quotaExceeded = signal(false);
  readonly quotaExceeded = this._quotaExceeded.asReadonly();

  load(): AppState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createEmptyAppState();
      const parsed = JSON.parse(raw) as AppState;
      // Defensive: ensure shape — if missing fields, fall back to empty
      if (!parsed || parsed.schemaVersion !== 1 || !Array.isArray(parsed.notes)) {
        return createEmptyAppState();
      }
      return {
        schemaVersion: 1,
        notes: parsed.notes ?? [],
        folders: parsed.folders ?? [],
        tags: parsed.tags ?? []
      };
    } catch {
      return createEmptyAppState();
    }
  }

  save(state: AppState): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (this._quotaExceeded()) this._quotaExceeded.set(false);
    } catch (e) {
      if (
        e instanceof DOMException &&
        (e.name === 'QuotaExceededError' || e.code === 22)
      ) {
        this._quotaExceeded.set(true);
        console.error('[StorageService] localStorage quota exceeded', e);
        return;
      }
      console.error('[StorageService] save failed', e);
    }
  }

  clear(): void {
    localStorage.removeItem(STORAGE_KEY);
  }
}
