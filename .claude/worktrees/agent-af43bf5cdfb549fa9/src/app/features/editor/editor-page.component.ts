import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  effect,
  inject,
  signal,
  type WritableSignal
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { NotesService } from '../../core/services/notes.service';
import { NoteToolbarComponent } from './note-toolbar/note-toolbar.component';
import { EditorPaneComponent } from './editor-pane.component';
import { PreviewPaneComponent } from './preview-pane.component';
import { AngularSplitModule } from 'angular-split';
import { CommonModule } from '@angular/common';

export type ViewMode = 'editor-only' | 'preview-only' | 'split';

@Component({
  selector: 'app-editor-page',
  standalone: true,
  imports: [CommonModule, NoteToolbarComponent, EditorPaneComponent, PreviewPaneComponent, AngularSplitModule],
  templateUrl: './editor-page.component.html',
  styleUrl: './editor-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EditorPageComponent implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notes = inject(NotesService);

  private readonly paramMap = toSignal(this.route.paramMap, { requireSync: true });

  readonly activeNote = this.notes.activeNote;
  protected editContent = signal<string>('');
  readonly viewMode = signal<ViewMode>('split');

  constructor() {
    effect(() => {
      const map = this.paramMap();
      const segment = this.route.snapshot.url[1]?.path;

      if (segment === 'new') {
        const created = this.notes.createNote();
        this.router.navigate(['/note', created.id], { replaceUrl: true });
        return;
      }

      const id = map.get('id');
      if (id) this.notes.setActiveNote(id);
    });

    // When active note changes, load its content
    effect(() => {
      const note = this.activeNote();
      if (note) {
        this.editContent.set(note.content || '');
      } else {
        this.editContent.set('');
      }
    });
  }

  onEditorContent(newContent: string): void {
    // Editor → Preview: update local state
    this.editContent.set(newContent);

    // Notify NotesService to debounce-persist the change
    const note = this.activeNote();
    if (note) {
      this.notes.updateNote(note.id, { content: newContent });
    }
  }

  setViewMode(mode: ViewMode): void {
    this.viewMode.set(mode);
  }

  protected isEditorOnly(): boolean {
    return this.viewMode() === 'editor-only';
  }

  protected isPreviewOnly(): boolean {
    return this.viewMode() === 'preview-only';
  }

  protected isSplitView(): boolean {
    return this.viewMode() === 'split';
  }

  ngOnDestroy(): void {
    this.notes.flushPending();
  }
}
