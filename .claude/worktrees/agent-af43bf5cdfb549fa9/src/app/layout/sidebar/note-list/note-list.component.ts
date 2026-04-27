import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NotesService } from '../../../core/services/notes.service';
import { Note } from '../../../core/models/note.model';

interface NoteRow {
  id: string;
  title: string;
  snippet: string;
  updatedAt: number;
}

@Component({
  selector: 'app-note-list',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './note-list.component.html',
  styleUrl: './note-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NoteListComponent {
  private readonly notes = inject(NotesService);

  readonly rows = computed<NoteRow[]>(() =>
    this.notes.filteredNotes().map((n: Note) => ({
      id: n.id,
      title: n.title?.trim() || 'Untitled',
      snippet: this.makeSnippet(n.content),
      updatedAt: n.updatedAt
    }))
  );

  readonly activeId = this.notes.activeNoteId;

  trackById = (_: number, row: NoteRow) => row.id;

  private makeSnippet(content: string): string {
    if (!content) return 'No content';
    // Strip markdown syntax noise & newlines, then truncate.
    const stripped = content
      .replace(/[#>*_`~\-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!stripped) return 'No content';
    return stripped.length > 60 ? stripped.slice(0, 60) + '…' : stripped;
  }
}
