import { ChangeDetectionStrategy, Component, computed, input, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { NotesService } from '../../../core/services/notes.service';
import { Note } from '../../../core/models/note.model';
import {
  DeleteNoteDialogComponent,
  DeleteNoteDialogData
} from './delete-note-dialog.component';

@Component({
  selector: 'app-note-toolbar',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatDialogModule],
  templateUrl: './note-toolbar.component.html',
  styleUrl: './note-toolbar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NoteToolbarComponent {
  private readonly notes = inject(NotesService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);

  /** Note input — provided by parent via signal input. */
  readonly note = input.required<Note>();

  /** Title to bind imperatively (set as DOM value, never via [(ngModel)] per CLAUDE.md). */
  readonly titleValue = computed(() => this.note().title ?? '');

  onTitleInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.notes.updateNote(this.note().id, { title: value });
  }

  async onDeleteClick(): Promise<void> {
    const ref = this.dialog.open<
      DeleteNoteDialogComponent,
      DeleteNoteDialogData,
      boolean
    >(DeleteNoteDialogComponent, {
      data: { title: this.note().title }
    });

    const confirmed = await firstValueFrom(ref.afterClosed());
    if (confirmed === true) {
      const id = this.note().id;
      this.notes.deleteNote(id);
      // Navigate to a fresh note rather than leaving the user on a dead URL.
      await this.router.navigate(['/note', 'new']);
    }
  }
}
