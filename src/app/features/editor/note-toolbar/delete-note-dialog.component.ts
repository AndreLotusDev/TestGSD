import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

export interface DeleteNoteDialogData {
  title: string;
}

@Component({
  selector: 'app-delete-note-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>Delete note?</h2>
    <mat-dialog-content>
      <p>"{{ data.title || 'Untitled' }}" will be permanently deleted.</p>
      <p class="dnd-hint">This cannot be undone.</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button [mat-dialog-close]="false" data-testid="delete-cancel">
        Cancel
      </button>
      <button
        mat-flat-button
        color="warn"
        [mat-dialog-close]="true"
        data-testid="delete-confirm"
        cdkFocusInitial
      >
        Delete
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    :host { display: block; min-width: 320px; }
    .dnd-hint {
      color: var(--mat-sys-on-surface-variant, #666);
      font-size: 12px;
      margin: 4px 0 0;
    }
  `]
})
export class DeleteNoteDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<DeleteNoteDialogComponent, boolean>,
    @Inject(MAT_DIALOG_DATA) public data: DeleteNoteDialogData
  ) {}
}
