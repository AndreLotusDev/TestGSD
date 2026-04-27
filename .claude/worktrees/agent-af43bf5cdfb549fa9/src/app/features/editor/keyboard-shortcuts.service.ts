import { Injectable } from '@angular/core';
import { EditorView } from 'codemirror';

@Injectable({ providedIn: 'root' })
export class KeyboardShortcutsService {
  /**
   * Wrap selected text with markdown syntax (e.g., **bold**, *italic*, [link](url))
   */
  wrapSelection(view: EditorView, before: string, after: string): void {
    const { state } = view;
    const { from, to } = state.selection.main;

    if (from === to) {
      // No selection — insert placeholder
      const text = `${before}text${after}`;
      view.dispatch({
        changes: {
          from,
          insert: text
        },
        selection: { anchor: from + before.length, head: from + before.length + 4 }
      });
    } else {
      // Wrap selection
      const selectedText = state.sliceDoc(from, to);
      view.dispatch({
        changes: [
          { from, insert: before },
          { from: to, insert: after }
        ],
        selection: { anchor: from + before.length, head: to + before.length }
      });
    }
  }

  /**
   * Insert a markdown link with placeholder
   */
  insertLink(view: EditorView): void {
    const { state } = view;
    const { from, to } = state.selection.main;

    if (from === to) {
      // No selection — insert link placeholder
      view.dispatch({
        changes: {
          from,
          insert: '[text](https://example.com)'
        },
        selection: { anchor: from + 1, head: from + 5 }
      });
    } else {
      // Wrap selection as link text
      const selectedText = state.sliceDoc(from, to);
      view.dispatch({
        changes: {
          from,
          to,
          insert: `[${selectedText}](https://example.com)`
        },
        selection: { anchor: to + 2, head: to + 2 + 20 }
      });
    }
  }

  /**
   * Indent the current line or selection
   */
  indentSelection(view: EditorView): void {
    const { state } = view;
    const { from, to } = state.selection.main;

    // Get line information
    const fromLine = state.doc.lineAt(from);
    const toLine = state.doc.lineAt(to);

    // Build changes: add 2 spaces at the start of each line
    const changes: any[] = [];
    for (let lineNum = fromLine.number; lineNum <= toLine.number; lineNum++) {
      const line = state.doc.line(lineNum);
      changes.push({
        from: line.from,
        insert: '  '
      });
    }

    if (changes.length > 0) {
      view.dispatch({ changes });
    }
  }
}
