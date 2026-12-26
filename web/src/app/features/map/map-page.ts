import { Component, computed, inject } from '@angular/core';
import { JobsStore } from '../../core/jobs/jobs.store';

/** Lists the jobs that have a location. Google Maps is added here later. */
@Component({
  selector: 'app-map-page',
  templateUrl: './map-page.html',
})
export class MapPage {
  private readonly store = inject(JobsStore);
  protected readonly located = computed(() => this.store.jobs().filter((job) => job.location));
}
