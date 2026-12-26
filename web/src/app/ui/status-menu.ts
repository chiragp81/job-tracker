import { Component, inject, input } from '@angular/core';
import { MatMenuModule } from '@angular/material/menu';
import { Job, JOB_STATUS_LABELS, JOB_STATUSES, JobStatus } from '../core/jobs/job.model';
import { JobsStore } from '../core/jobs/jobs.store';

/** Shows a job's status and changes it in place. */
@Component({
  selector: 'app-status-menu',
  imports: [MatMenuModule],
  templateUrl: './status-menu.html',
  styleUrl: './status-menu.scss',
})
export class StatusMenu {
  readonly job = input.required<Job>();
  private readonly store = inject(JobsStore);
  protected readonly statuses = JOB_STATUSES;
  protected readonly labels = JOB_STATUS_LABELS;

  protected change(status: JobStatus): void {
    if (status !== this.job().status) {
      void this.store.setStatus(this.job().id, status);
    }
  }
}
