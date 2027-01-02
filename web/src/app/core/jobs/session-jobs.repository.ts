import { inject, Injectable } from '@angular/core';
import { AuthStore } from '../auth/auth.store';
import { HttpJobsRepository } from './http-jobs.repository';
import { Job, JobDraft } from './job.model';
import { JobsRepository } from './jobs.repository';
import { LocalJobsRepository } from './local-jobs.repository';

/** Uses the server while someone is signed in, and this browser (demo mode) otherwise. */
@Injectable()
export class SessionJobsRepository extends JobsRepository {
  private readonly auth = inject(AuthStore);
  private readonly local = inject(LocalJobsRepository);
  private readonly remote = inject(HttpJobsRepository);

  private get current(): JobsRepository {
    return this.auth.user() ? this.remote : this.local;
  }

  list(): Promise<Job[]> {
    return this.current.list();
  }

  create(drafts: JobDraft[]): Promise<Job[]> {
    return this.current.create(drafts);
  }

  update(id: string, changes: Partial<JobDraft>): Promise<Job> {
    return this.current.update(id, changes);
  }

  remove(id: string): Promise<void> {
    return this.current.remove(id);
  }
}
