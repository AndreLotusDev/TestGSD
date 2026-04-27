import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { NotesService } from '../../core/services/notes.service';
import { NoteListComponent } from './note-list/note-list.component';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, NoteListComponent],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SidebarComponent {
  private readonly notes = inject(NotesService);
  private readonly router = inject(Router);

  onCreateNote(): void {
    const note = this.notes.createNote();
    this.router.navigate(['/note', note.id]);
  }
}
