export const JOB_STATUSES = ['saved', 'applied', 'interview', 'offer', 'rejected'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  saved: 'Saved',
  applied: 'Applied',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
};

export type WorkMode = 'onsite' | 'hybrid' | 'remote';

export interface JobLocation {
  address: string;
  lat: number;
  lng: number;
}

/**
 * What any source of jobs has to supply: the demo seed today, and later the
 * form, an import or the API. Dates are ISO days (YYYY-MM-DD).
 */
export interface JobDraft {
  company: string;
  role: string;
  status: JobStatus;
  workMode: WorkMode | null;
  city: string | null;
  location: JobLocation | null;
  url: string | null;
  appliedOn: string | null;
  nextAction: string | null;
  nextActionOn: string | null;
  notes: string;
}

export interface StatusChange {
  status: JobStatus;
  at: string;
}

/** A stored job. The repository owns the fields added here. */
export interface Job extends JobDraft {
  id: string;
  timeline: StatusChange[];
  createdAt: string;
  updatedAt: string;
}

export function createJob(draft: JobDraft, id: string, now: string): Job {
  return {
    ...draft,
    id,
    timeline: [{ status: draft.status, at: now }],
    createdAt: now,
    updatedAt: now,
  };
}

/** Applies an edit, recording a timeline entry when the status changes. */
export function updateJob(job: Job, changes: Partial<JobDraft>, now: string): Job {
  const updated: Job = { ...job, ...changes, updatedAt: now };
  if (updated.status !== job.status) {
    updated.timeline = [...job.timeline, { status: updated.status, at: now }];
  }
  return updated;
}
