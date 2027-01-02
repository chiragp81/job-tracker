import { Routes } from '@angular/router';
import { Shell } from './layout/shell';

export const routes: Routes = [
  {
    path: '',
    component: Shell,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'board' },
      {
        path: 'board',
        title: 'Board | Job Tracker',
        loadComponent: () => import('./features/board/board-page').then((m) => m.BoardPage),
      },
      {
        path: 'list',
        title: 'List | Job Tracker',
        loadComponent: () => import('./features/list/list-page').then((m) => m.ListPage),
      },
      {
        path: 'map',
        title: 'Map | Job Tracker',
        loadComponent: () => import('./features/map/map-page').then((m) => m.MapPage),
      },
      {
        path: 'add',
        title: 'Add job | Job Tracker',
        loadComponent: () => import('./features/job-form/job-form-page').then((m) => m.JobFormPage),
      },
      {
        path: 'jobs/:id',
        title: 'Edit job | Job Tracker',
        loadComponent: () => import('./features/job-form/job-form-page').then((m) => m.JobFormPage),
      },
      {
        path: 'account',
        title: 'Account | Job Tracker',
        loadComponent: () => import('./features/account/account-page').then((m) => m.AccountPage),
      },
      {
        path: 'import',
        title: 'Import | Job Tracker',
        loadComponent: () => import('./features/import/import-page').then((m) => m.ImportPage),
      },
      { path: '**', redirectTo: 'board' },
    ],
  },
];
