import { CdkDrag, CdkDragDrop, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Job, JOB_CHANNEL_LABELS, JOB_STATUS_LABELS, JobStatus } from '../../core/jobs/job.model';
import { JobsStore } from '../../core/jobs/jobs.store';
import { DueBadge } from '../../ui/due-badge';
import { JobFilters } from '../../ui/job-filters';
import { StatusMenu } from '../../ui/status-menu';

@Component({
  selector: 'app-board-page',
  imports: [CdkDrag, CdkDropList, CdkDropListGroup, DueBadge, JobFilters, RouterLink, StatusMenu],
  templateUrl: './board-page.html',
  styleUrl: './board-page.scss',
})
export class BoardPage {
  private readonly store = inject(JobsStore);
  protected readonly columns = this.store.columns;
  protected readonly empty = computed(() => this.store.jobs().length === 0);
  protected readonly labels = JOB_STATUS_LABELS;
  protected readonly channelLabels = JOB_CHANNEL_LABELS;

  /** Dropping a card in another column changes the job's status. */
  protected drop(event: CdkDragDrop<JobStatus, JobStatus, Job>): void {
    if (event.previousContainer !== event.container) {
      void this.store.setStatus(event.item.data.id, event.container.data);
    }
  }
}
