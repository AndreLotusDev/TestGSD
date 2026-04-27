import {
  Component,
  OnInit,
  OnDestroy,
  input,
  signal,
  effect,
  ChangeDetectionStrategy
} from '@angular/core';
import { MarkdownComponent } from 'ngx-markdown';

@Component({
  selector: 'app-preview-pane',
  standalone: true,
  imports: [MarkdownComponent],
  templateUrl: './preview-pane.component.html',
  styleUrls: ['./preview-pane.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PreviewPaneComponent implements OnInit, OnDestroy {
  readonly content = input<string>('');
  readonly contentDebounced = signal<string>('');

  private debounceTimer: number | undefined;

  constructor() {
    // Debounce content updates at 250ms to prevent excessive DOM rendering
    effect(() => {
      const newContent = this.content();

      if (this.debounceTimer) {
        clearTimeout(this.debounceTimer);
      }

      this.debounceTimer = window.setTimeout(() => {
        this.contentDebounced.set(newContent);
        this.debounceTimer = undefined;
      }, 250);
    });
  }

  ngOnInit(): void {
    // Initialize with current content if any
  }

  ngOnDestroy(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
  }
}
