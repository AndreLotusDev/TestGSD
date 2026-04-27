import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  effect,
  inject
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { NotesService } from '../../core/services/notes.service';

@Component({
  selector: 'app-editor-page',
  standalone: true,
  imports: [],
  templateUrl: './editor-page.component.html',
  styleUrl: './editor-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EditorPageComponent implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notes = inject(NotesService);

  /** Reactive route param map kept inside the signals graph. */
  private readonly paramMap = toSignal(this.route.paramMap, { requireSync: true });

  readonly activeNote = this.notes.activeNote;

  constructor() {
    // Sync active note id with the :id route param. Handles 'new' too.
    effect(() => {
      const map = this.paramMap();
      const segment = this.route.snapshot.url[1]?.path;

      if (segment === 'new') {
        const created = this.notes.createNote();
        // Replace URL with the real id so refresh keeps the same note.
        this.router.navigate(['/note', created.id], { replaceUrl: true });
        return;
      }

      const id = map.get('id');
      if (id) this.notes.setActiveNote(id);
    });
  }

  ngOnDestroy(): void {
    // NOTES-04: flush any pending debounced content writes before navigation.
    this.notes.flushPending();
  }
}
