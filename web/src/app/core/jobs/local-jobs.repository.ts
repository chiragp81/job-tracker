import { Injectable } from '@angular/core';
import { demoJobs } from './demo-jobs';
import { createJob, Job, JobDraft, updateJob, withDefaults } from './job.model';
import { JobsRepository } from './jobs.repository';

const STORAGE_KEY = 'job-tracker.jobs.v1';

/** Keeps jobs in this browser. The first visit starts with the demo jobs. */
@Injectable({ providedIn: 'root' })
export class LocalJobsRepository extends JobsRepository {
  async list(): Promise<Job[]> {
    return this.read() ?? this.create(demoJobs(new Date()));
  }

  async create(drafts: JobDraft[]): Promise<Job[]> {
    const now = new Date().toISOString();
    const created = drafts.map((draft) => createJob(draft, crypto.randomUUID(), now));
    this.write([...(this.read() ?? []), ...created]);
    return created;
  }

  async update(id: string, changes: Partial<JobDraft>): Promise<Job> {
    const jobs = this.read() ?? [];
    const current = jobs.find((job) => job.id === id);
    if (!current) {
      throw new Error(`Job ${id} not found`);
    }
    const updated = updateJob(current, changes, new Date().toISOString());
    this.write(jobs.map((job) => (job.id === id ? updated : job)));
    return updated;
  }

  async remove(id: string): Promise<void> {
    this.write((this.read() ?? []).filter((job) => job.id !== id));
  }

  /** Null means nothing was ever saved. Unreadable data throws, so it is never overwritten by the demo. */
  private read(): Job[] | null {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === null ? null : (JSON.parse(stored) as Job[]).map(withDefaults);
  }

  private write(jobs: Job[]): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
  }
}
