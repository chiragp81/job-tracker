import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { JobsStore } from '../core/jobs/jobs.store';

@Component({
  selector: 'app-shell',
  imports: [MatButtonModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly store = inject(JobsStore);
  protected readonly links = [
    { path: '/board', label: 'Board' },
    { path: '/list', label: 'List' },
    { path: '/map', label: 'Map' },
    { path: '/add', label: 'Add job' },
  ];

  constructor() {
    void this.store.load();
  }
}
