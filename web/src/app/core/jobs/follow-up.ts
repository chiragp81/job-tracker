import { addDays } from '../iso-day';
import { Job, JobDraft, MAX_FOLLOW_UPS } from './job.model';

/** Days to wait for a reply before the next step is due. */
export const FOLLOW_UP_AFTER_DAYS = 7;

export type DueState = 'overdue' | 'today' | 'upcoming' | 'none';

/** How urgent the job's next step is. Rejected jobs never have one due. */
export function dueState(job: Pick<Job, 'status' | 'nextActionOn'>, today: string): DueState {
  if (!job.nextActionOn || job.status === 'rejected') {
    return 'none';
  }
  if (job.nextActionOn < today) {
    return 'overdue';
  }
  return job.nextActionOn === today ? 'today' : 'upcoming';
}

/** The first follow-up for a job applied to on the given day. */
export function firstFollowUp(appliedOn: string): Pick<JobDraft, 'nextAction' | 'nextActionOn'> {
  return { nextAction: 'Follow up', nextActionOn: addDays(appliedOn, FOLLOW_UP_AFTER_DAYS) };
}

/**
 * Records a follow-up sent today and plans the next step: one more
 * follow-up, or closing the job once the limit is reached.
 */
export function afterFollowUp(
  job: Pick<Job, 'followUps'>,
  today: string,
): Pick<JobDraft, 'followUps' | 'nextAction' | 'nextActionOn'> {
  const followUps = job.followUps + 1;
  return {
    followUps,
    nextAction: followUps < MAX_FOLLOW_UPS ? 'Follow up again' : 'Close if no reply',
    nextActionOn: addDays(today, FOLLOW_UP_AFTER_DAYS),
  };
}
