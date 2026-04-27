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
  ChangeDetectionStrategy
} from '@angular/core';
import { EditorView, BasicSetup } from 'codemirror';
import { markdown } from '@codemirror/lang-markdown';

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

  constructor(private ngZone: NgZone) {
    // When content input changes (from parent), update editor
    effect(() => {
      const newContent = this.content();
      if (this.editorView && !this.ignoreNextUpdate) {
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
          BasicSetup,
          markdown(),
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
