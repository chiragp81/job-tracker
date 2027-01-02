import { Component, effect, inject, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthStore } from '../core/auth/auth.store';
import { JobsStore } from '../core/jobs/jobs.store';

@Component({
  selector: 'app-shell',
  imports: [MatButtonModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly store = inject(JobsStore);
  protected readonly auth = inject(AuthStore);
  protected readonly links = [
    { path: '/board', label: 'Board' },
    { path: '/list', label: 'List' },
    { path: '/map', label: 'Map' },
    { path: '/add', label: 'Add job' },
    { path: '/import', label: 'Import' },
  ];

  constructor() {
    // Load at the start, and again whenever someone signs in or out.
    effect(() => {
      this.auth.user();
      untracked(() => void this.store.load());
    });
  }
}
