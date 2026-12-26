import { Job, JobDraft } from './job.model';

/**
 * Where jobs are stored. The app only depends on this class; `app.config.ts`
 * picks the implementation, so an HTTP version can replace the local one.
 */
export abstract class JobsRepository {
  abstract list(): Promise<Job[]>;
  abstract create(drafts: JobDraft[]): Promise<Job[]>;
  abstract update(id: string, changes: Partial<JobDraft>): Promise<Job>;
  abstract remove(id: string): Promise<void>;
}
