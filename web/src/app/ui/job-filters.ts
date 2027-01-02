import { Component, inject } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { JOB_CHANNEL_LABELS, JOB_CHANNELS } from '../core/jobs/job.model';
import { JobsStore } from '../core/jobs/jobs.store';

/** Search box and channel filter. They apply to every page that lists jobs. */
@Component({
  selector: 'app-job-filters',
  imports: [MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic">
      <mat-label>Search company or role</mat-label>
      <input matInput type="search" [value]="store.search()" (input)="search($event)" />
    </mat-form-field>

    <mat-form-field appearance="outline" subscriptSizing="dynamic">
      <mat-label>Applied through</mat-label>
      <mat-select
        [value]="store.channelFilter()"
        (selectionChange)="store.channelFilter.set($event.value)"
      >
        <mat-option [value]="null">All channels</mat-option>
        @for (channel of channels; track channel) {
          <mat-option [value]="channel">{{ labels[channel] }}</mat-option>
        }
      </mat-select>
    </mat-form-field>

    <p class="count" role="status">
      {{ store.visibleJobs().length }} of {{ store.jobs().length }} jobs
    </p>
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      margin-bottom: 16px;
    }

    mat-form-field {
      width: 240px;
      max-width: 100%;
    }

    .count {
      margin: 0;
      color: var(--color-muted);
    }
  `,
})
export class JobFilters {
  protected readonly store = inject(JobsStore);
  protected readonly channels = JOB_CHANNELS;
  protected readonly labels = JOB_CHANNEL_LABELS;

  protected search(event: Event): void {
    this.store.search.set((event.target as HTMLInputElement).value);
  }
}
