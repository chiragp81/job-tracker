import { computed, inject, Injectable, signal } from '@angular/core';
import { toIsoDay } from '../iso-day';
import { Job, JOB_STATUSES, JobDraft, JobStatus, updateJob } from './job.model';
import { JobsRepository } from './jobs.repository';

/** Shared job state. Pages read the signals and change data only through these methods. */
@Injectable({ providedIn: 'root' })
export class JobsStore {
  private readonly repository = inject(JobsRepository);
  private readonly items = signal<Job[]>([]);
  private readonly loadState = signal<'loading' | 'ready' | 'error'>('loading');

  private readonly statusFailed = signal(false);

  readonly jobs = this.items.asReadonly();
  readonly state = this.loadState.asReadonly();
  readonly statusSaveFailed = this.statusFailed.asReadonly();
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

  /** Moves a job along. Leaving "saved" without a date means it was applied to today. */
  async setStatus(id: string, status: JobStatus): Promise<void> {
    const job = this.items().find((item) => item.id === id);
    const applying = status === 'applied' && !job?.appliedOn;
    try {
      await this.update(id, applying ? { status, appliedOn: toIsoDay(new Date()) } : { status });
      this.statusFailed.set(false);
    } catch {
      this.statusFailed.set(true);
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
