import {
  Component,
  OnInit,
  OnDestroy,
  NgZone,
  input,
  output,
  viewChild,
  ElementRef,
  effect,
  signal,
  ChangeDetectionStrategy,
  inject
} from '@angular/core';
import { EditorView, basicSetup } from 'codemirror';
import { markdown } from '@codemirror/lang-markdown';
import { languages } from '@codemirror/language-data';
import { KeyboardShortcutsService } from './keyboard-shortcuts.service';

@Component({
  selector: 'app-editor-pane',
  standalone: true,
  templateUrl: './editor-pane.component.html',
  styleUrls: ['./editor-pane.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EditorPaneComponent implements OnInit, OnDestroy {
  readonly content = input<string>('');
  readonly contentChange = output<string>();

  private editorContainer = viewChild<ElementRef>('editorContainer');
  private editorView: EditorView | undefined;
  private contentDebounced = signal('');
  private ignoreNextUpdate = false;
  private debounceTimeout: ReturnType<typeof setTimeout> | undefined;
  private keyboardShortcuts = inject(KeyboardShortcutsService);

  constructor(private ngZone: NgZone) {
    // When content input changes (from parent), update editor
    effect(() => {
      const newContent = this.content();
      if (this.editorView && !this.ignoreNextUpdate) {
        const currentContent = this.editorView.state.doc.toString();
        if (currentContent === newContent) {
          this.ignoreNextUpdate = false;
          return;  // content unchanged — do not dispatch; cursor stays in place
        }
        this.editorView.dispatch({
          changes: {
            from: 0,
            to: this.editorView.state.doc.length,
            insert: newContent
          }
        });
      }
      this.ignoreNextUpdate = false;
    });

    // When debounced content changes, emit to parent
    effect(() => {
      const debounced = this.contentDebounced();
      if (debounced !== this.content()) {
        this.contentChange.emit(debounced);
      }
    });
  }

  ngOnInit(): void {
    const container = this.editorContainer()?.nativeElement;
    if (!container) return;

    // Initialize CodeMirror OUTSIDE Angular zone to prevent zone pollution
    this.ngZone.runOutsideAngular(() => {
      this.editorView = new EditorView({
        doc: this.content(),
        extensions: [
          basicSetup,
          markdown({ codeLanguages: languages }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              const newContent = update.state.doc.toString();
              this.ignoreNextUpdate = true;

              // Clear previous debounce timer
              if (this.debounceTimeout) {
                clearTimeout(this.debounceTimeout);
              }

              // Debounce the update (300ms)
              this.debounceTimeout = setTimeout(() => {
                this.contentDebounced.set(newContent);
              }, 300);
            }
          }),
          // Keyboard event handler for custom shortcuts
          EditorView.domEventHandlers({
            keydown: (event, view) => {
              if (event.ctrlKey || event.metaKey) {
                switch (event.key.toLowerCase()) {
                  case 'b':
                    event.preventDefault();
                    this.keyboardShortcuts.wrapSelection(view, '**', '**');
                    return true;
                  case 'i':
                    event.preventDefault();
                    this.keyboardShortcuts.wrapSelection(view, '*', '*');
                    return true;
                  case 'k':
                    event.preventDefault();
                    this.keyboardShortcuts.insertLink(view);
                    return true;
                }
              } else if (event.key === 'Tab') {
                event.preventDefault();
                this.keyboardShortcuts.indentSelection(view);
                return true;
              }
              return false;
            }
          })
        ],
        parent: container
      });
    });
  }

  ngOnDestroy(): void {
    if (this.debounceTimeout) {
      clearTimeout(this.debounceTimeout);
    }

    if (this.editorView) {
      this.ngZone.runOutsideAngular(() => {
        this.editorView?.destroy();
      });
    }
  }
}
