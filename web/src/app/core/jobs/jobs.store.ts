import { computed, inject, Injectable, signal } from '@angular/core';
import { Job, JOB_STATUSES, JobDraft, updateJob } from './job.model';
import { JobsRepository } from './jobs.repository';

/** Shared job state. Pages read the signals and change data only through these methods. */
@Injectable({ providedIn: 'root' })
export class JobsStore {
  private readonly repository = inject(JobsRepository);
  private readonly items = signal<Job[]>([]);
  private readonly loadState = signal<'loading' | 'ready' | 'error'>('loading');

  readonly jobs = this.items.asReadonly();
  readonly state = this.loadState.asReadonly();
  readonly columns = computed(() =>
    JOB_STATUSES.map((status) => ({
      status,
      jobs: this.items().filter((job) => job.status === status),
    })),
  );

  async load(): Promise<void> {
    this.loadState.set('loading');
    try {
      this.items.set(await this.repository.list());
      this.loadState.set('ready');
    } catch {
      this.loadState.set('error');
    }
  }

  async add(drafts: JobDraft[]): Promise<void> {
    const created = await this.repository.create(drafts);
    this.items.update((jobs) => [...jobs, ...created]);
  }

  /** Shows the change at once and puts the previous job back if saving fails. */
  async update(id: string, changes: Partial<JobDraft>): Promise<void> {
    const previous = this.items().find((job) => job.id === id);
    if (!previous) {
      return;
    }
    this.replace(updateJob(previous, changes, new Date().toISOString()));
    try {
      this.replace(await this.repository.update(id, changes));
    } catch (error) {
      this.replace(previous);
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    await this.repository.remove(id);
    this.items.update((jobs) => jobs.filter((job) => job.id !== id));
  }

  private replace(next: Job): void {
    this.items.update((jobs) => jobs.map((job) => (job.id === next.id ? next : job)));
  }
}
