/** The same values the web app uses. Keep the two lists in step. */
export const JOB_STATUSES = ['saved', 'applied', 'interview', 'offer', 'rejected'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const WORK_MODES = ['onsite', 'hybrid', 'remote'] as const;

export const JOB_CHANNELS = [
  'naukri',
  'linkedin',
  'company-site',
  'email',
  'referral',
  'agency',
  'other',
] as const;

export const CLOSE_REASONS = [
  'no-reply',
  'position-filled',
  'not-a-fit',
  'suspicious',
  'withdrew',
] as const;

export const MAX_FOLLOW_UPS = 2;
