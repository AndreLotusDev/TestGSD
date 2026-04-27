import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'note/new', pathMatch: 'full' },
  {
    path: 'note/new',
    loadComponent: () =>
      import('./features/editor/editor-page.component').then(m => m.EditorPageComponent)
  },
  {
    path: 'note/:id',
    loadComponent: () =>
      import('./features/editor/editor-page.component').then(m => m.EditorPageComponent)
  },
  { path: '**', redirectTo: 'note/new' }
];
