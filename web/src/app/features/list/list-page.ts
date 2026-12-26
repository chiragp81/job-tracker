import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { JobsStore } from '../../core/jobs/jobs.store';
import { StatusMenu } from '../../ui/status-menu';

@Component({
  selector: 'app-list-page',
  imports: [DatePipe, StatusMenu],
  templateUrl: './list-page.html',
  styleUrl: './list-page.scss',
})
export class ListPage {
  protected readonly jobs = inject(JobsStore).jobs;
}
