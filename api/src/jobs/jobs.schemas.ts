import { z } from 'zod';
import {
  CLOSE_REASONS,
  JOB_CHANNELS,
  JOB_STATUSES,
  MAX_FOLLOW_UPS,
  WORK_MODES,
} from './job.constants.js';

const text = (max: number) => z.string().trim().min(1).max(max);
/** A calendar day, YYYY-MM-DD. */
const day = z.iso.date();
const salary = z.number().min(0).max(10_000);

const fields = {
  company: text(200),
  role: text(200),
  status: z.enum(JOB_STATUSES),
  channel: z.enum(JOB_CHANNELS).nullable(),
  workMode: z.enum(WORK_MODES).nullable(),
  city: text(120).nullable(),
  location: z
    .strictObject({
      address: text(300),
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
    })
    .nullable(),
  url: z
    .string()
    .trim()
    .max(2000)
    .regex(/^https?:\/\/\S+$/i, 'must be a link starting with http:// or https://')
    .nullable(),
  salaryMinLpa: salary.nullable(),
  salaryMaxLpa: salary.nullable(),
  appliedOn: day.nullable(),
  nextAction: text(200).nullable(),
  nextActionOn: day.nullable(),
  followUps: z.number().int().min(0).max(MAX_FOLLOW_UPS),
  closeReason: z.enum(CLOSE_REASONS).nullable(),
  notes: z.string().trim().max(5000),
};

/** Every field of a job that a client may set. Unknown keys are rejected. */
const jobFieldsSchema = z.strictObject(fields);
export type JobFields = z.infer<typeof jobFieldsSchema>;

/** Only the company and role are required; the rest have defaults. */
export const createJobSchema = z.strictObject({
  ...fields,
  status: fields.status.default('applied'),
  channel: fields.channel.default(null),
  workMode: fields.workMode.default(null),
  city: fields.city.default(null),
  location: fields.location.default(null),
  url: fields.url.default(null),
  salaryMinLpa: fields.salaryMinLpa.default(null),
  salaryMaxLpa: fields.salaryMaxLpa.default(null),
  appliedOn: fields.appliedOn.default(null),
  nextAction: fields.nextAction.default(null),
  nextActionOn: fields.nextActionOn.default(null),
  followUps: fields.followUps.default(0),
  closeReason: fields.closeReason.default(null),
  notes: fields.notes.default(''),
});

export const createJobsSchema = z.strictObject({
  jobs: z.array(createJobSchema).min(1).max(500),
});
export type CreateJobs = z.infer<typeof createJobsSchema>;

/** Any subset of the fields. */
export const updateJobSchema = jobFieldsSchema.partial();
export type UpdateJob = z.infer<typeof updateJobSchema>;

export interface JobResponse extends JobFields {
  id: string;
  timeline: { status: JobFields['status']; at: string }[];
  createdAt: string;
  updatedAt: string;
}
