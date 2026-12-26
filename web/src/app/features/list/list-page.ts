import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { JOB_STATUS_LABELS } from '../../core/jobs/job.model';
import { JobsStore } from '../../core/jobs/jobs.store';

@Component({
  selector: 'app-list-page',
  imports: [DatePipe],
  templateUrl: './list-page.html',
  styleUrl: './list-page.scss',
})
export class ListPage {
  protected readonly jobs = inject(JobsStore).jobs;
  protected readonly labels = JOB_STATUS_LABELS;
}
