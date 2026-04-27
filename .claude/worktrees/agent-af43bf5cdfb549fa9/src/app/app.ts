import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { StorageService } from './core/services/storage.service';
import { SidebarComponent } from './layout/sidebar/sidebar.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class App {
  private readonly storage = inject(StorageService);
  private readonly snackBar = inject(MatSnackBar);

  constructor() {
    // Surface localStorage quota errors as a Material snackbar.
    effect(() => {
      if (this.storage.quotaExceeded()) {
        this.snackBar.open(
          'Storage quota exceeded — recent changes may not be saved.',
          'Dismiss',
          { duration: 6000, panelClass: 'mn-snackbar-error' }
        );
      }
    });
  }
}
