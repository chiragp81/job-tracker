import { JobFields, UpdateJob } from './jobs.schemas.js';

/** A problem with the job as a whole, or null when it is consistent. */
export function jobProblem(job: Pick<JobFields, 'salaryMinLpa' | 'salaryMaxLpa'>): string | null {
  const { salaryMinLpa: min, salaryMaxLpa: max } = job;
  return min !== null && max !== null && min > max
    ? 'salaryMaxLpa: must not be lower than salaryMinLpa'
    : null;
}

/**
 * Applies an edit. A close reason is kept only while the job is rejected.
 * `statusChanged` tells the caller to add an entry to the job's timeline.
 */
export function applyChanges(
  current: JobFields,
  changes: UpdateJob,
): { job: JobFields; statusChanged: boolean } {
  const job: JobFields = { ...current, ...changes };
  if (job.status !== 'rejected') {
    job.closeReason = null;
  }
  return { job, statusChanged: job.status !== current.status };
}
