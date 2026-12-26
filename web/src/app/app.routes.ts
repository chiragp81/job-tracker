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
        loadComponent: () => import('./features/add/add-job-page').then((m) => m.AddJobPage),
      },
      { path: '**', redirectTo: 'board' },
    ],
  },
];
