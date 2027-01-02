export const JOB_STATUSES = ['saved', 'applied', 'interview', 'offer', 'rejected'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  saved: 'Saved',
  applied: 'Applied',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
};

export const WORK_MODES = ['onsite', 'hybrid', 'remote'] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  onsite: 'Office',
  hybrid: 'Hybrid',
  remote: 'Remote',
};

/** Where the application was made. */
export const JOB_CHANNELS = [
  'naukri',
  'linkedin',
  'company-site',
  'email',
  'referral',
  'agency',
  'other',
] as const;
export type JobChannel = (typeof JOB_CHANNELS)[number];

export const JOB_CHANNEL_LABELS: Record<JobChannel, string> = {
  naukri: 'Naukri',
  linkedin: 'LinkedIn',
  'company-site': 'Company site',
  email: 'Email to recruiter',
  referral: 'Referral',
  agency: 'Agency',
  other: 'Other',
};

/** Why a rejected job ended. */
export const CLOSE_REASONS = [
  'no-reply',
  'position-filled',
  'not-a-fit',
  'suspicious',
  'withdrew',
] as const;
export type CloseReason = (typeof CLOSE_REASONS)[number];

export const CLOSE_REASON_LABELS: Record<CloseReason, string> = {
  'no-reply': 'No reply',
  'position-filled': 'Position filled',
  'not-a-fit': 'Not a fit',
  suspicious: 'Suspicious posting',
  withdrew: 'I withdrew',
};

/** After this many follow-ups without a reply, the job should be closed. */
export const MAX_FOLLOW_UPS = 2;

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
  channel: JobChannel | null;
  workMode: WorkMode | null;
  city: string | null;
  location: JobLocation | null;
  url: string | null;
  /** Salary range in lakh rupees per year. */
  salaryMinLpa: number | null;
  salaryMaxLpa: number | null;
  appliedOn: string | null;
  nextAction: string | null;
  nextActionOn: string | null;
  followUps: number;
  closeReason: CloseReason | null;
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

/**
 * Applies an edit. A status change is added to the timeline, and a close
 * reason is kept only while the job is rejected.
 */
export function updateJob(job: Job, changes: Partial<JobDraft>, now: string): Job {
  const updated: Job = { ...job, ...changes, updatedAt: now };
  if (updated.status !== job.status) {
    updated.timeline = [...job.timeline, { status: updated.status, at: now }];
  }
  if (updated.status !== 'rejected') {
    updated.closeReason = null;
  }
  return updated;
}

/** Fills in fields that jobs saved by an earlier version do not have. */
export function withDefaults(stored: Partial<Job> & Pick<Job, 'id'>): Job {
  return {
    channel: null,
    salaryMinLpa: null,
    salaryMaxLpa: null,
    followUps: 0,
    closeReason: null,
    ...stored,
  } as Job;
}
