import { Component, inject } from '@angular/core';
import { JOB_STATUS_LABELS } from '../../core/jobs/job.model';
import { JobsStore } from '../../core/jobs/jobs.store';
import { StatusMenu } from '../../ui/status-menu';

@Component({
  selector: 'app-board-page',
  imports: [StatusMenu],
  templateUrl: './board-page.html',
  styleUrl: './board-page.scss',
})
export class BoardPage {
  protected readonly columns = inject(JobsStore).columns;
  protected readonly labels = JOB_STATUS_LABELS;
}
