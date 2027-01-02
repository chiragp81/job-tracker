import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { JOB_CHANNEL_LABELS } from '../../core/jobs/job.model';
import { JobsStore } from '../../core/jobs/jobs.store';
import { DueBadge } from '../../ui/due-badge';
import { JobFilters } from '../../ui/job-filters';
import { StatusMenu } from '../../ui/status-menu';

@Component({
  selector: 'app-list-page',
  imports: [DatePipe, DueBadge, JobFilters, RouterLink, StatusMenu],
  templateUrl: './list-page.html',
  styleUrl: './list-page.scss',
})
export class ListPage {
  protected readonly jobs = inject(JobsStore).visibleJobs;
  protected readonly channelLabels = JOB_CHANNEL_LABELS;
}
