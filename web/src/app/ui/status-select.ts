import { Component, inject, input } from '@angular/core';
import { Job, JOB_STATUS_LABELS, JOB_STATUSES, JobStatus } from '../core/jobs/job.model';
import { JobsStore } from '../core/jobs/jobs.store';

/** Changes a job's status in place. */
@Component({
  selector: 'app-status-select',
  template: `
    <select [attr.aria-label]="'Status of ' + job().company" (change)="change($event)">
      @for (status of statuses; track status) {
        <option [value]="status" [selected]="status === job().status">{{ labels[status] }}</option>
      }
    </select>
  `,
})
export class StatusSelect {
  readonly job = input.required<Job>();
  private readonly store = inject(JobsStore);
  protected readonly statuses = JOB_STATUSES;
  protected readonly labels = JOB_STATUS_LABELS;

  protected change(event: Event): void {
    const status = (event.target as HTMLSelectElement).value as JobStatus;
    void this.store.setStatus(this.job().id, status);
  }
}
