/**
 * Core data model for MarkNotes.
 * Storage uses a single localStorage key 'marknotes_v1' holding a serialized AppState.
 * IDs are generated via crypto.randomUUID().
 */

export interface Note {
  id: string;
  title: string;
  content: string;
  folderId: string | null;
  tagIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
}

/**
 * Persisted application state. schemaVersion drives migrations — bump when shape changes.
 */
export interface AppState {
  schemaVersion: 1;
  notes: Note[];
  folders: Folder[];
  tags: Tag[];
}

/**
 * Factory for an empty initial AppState. Used by StorageService when no persisted state exists.
 */
export function createEmptyAppState(): AppState {
  return {
    schemaVersion: 1,
    notes: [],
    folders: [],
    tags: []
  };
}
