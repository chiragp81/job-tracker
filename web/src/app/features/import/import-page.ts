import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { ImportResult, parseImport } from '../../core/import/parse-import';
import { JobsStore } from '../../core/jobs/jobs.store';

/** Files larger than this are almost certainly not a job list. */
const MAX_FILE_BYTES = 2_000_000;

@Component({
  selector: 'app-import-page',
  imports: [MatButtonModule, RouterLink],
  templateUrl: './import-page.html',
  styleUrl: './import-page.scss',
})
export class ImportPage {
  private readonly store = inject(JobsStore);

  protected readonly fileName = signal('');
  protected readonly result = signal<ImportResult | null>(null);
  protected readonly state = signal<'idle' | 'saving' | 'done' | 'failed'>('idle');
  protected readonly imported = signal(0);

  protected async choose(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) {
      return;
    }
    this.state.set('idle');
    this.fileName.set(file.name);
    this.result.set(
      file.size > MAX_FILE_BYTES
        ? { drafts: [], skipped: ['The file is too large.'], warnings: [], duplicates: 0 }
        : parseImport(await file.text(), this.store.jobs()),
    );
  }

  protected async save(): Promise<void> {
    const drafts = this.result()?.drafts ?? [];
    if (drafts.length === 0 || this.state() === 'saving') {
      return;
    }
    this.state.set('saving');
    try {
      await this.store.add(drafts);
    } catch {
      this.state.set('failed');
      return;
    }
    this.imported.set(drafts.length);
    this.result.set(null);
    this.state.set('done');
  }
}
