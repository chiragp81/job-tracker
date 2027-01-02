import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import {
  CLOSE_REASONS,
  JOB_CHANNELS,
  JOB_STATUSES,
  type JobStatus,
  WORK_MODES,
} from './job.constants.js';
import { JobFields, JobResponse } from './jobs.schemas.js';

/** Requests are validated before they reach the database; the rules here are a second check. */
@Schema({ timestamps: true })
export class Job implements JobFields {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ type: String, required: true })
  company: string;

  @Prop({ type: String, required: true })
  role: string;

  @Prop({ type: String, required: true, enum: JOB_STATUSES })
  status: JobStatus;

  @Prop({ type: String, enum: JOB_CHANNELS, default: null })
  channel: JobFields['channel'];

  @Prop({ type: String, enum: WORK_MODES, default: null })
  workMode: JobFields['workMode'];

  @Prop({ type: String, default: null })
  city: string | null;

  @Prop({ type: Object, default: null })
  location: JobFields['location'];

  @Prop({ type: String, default: null })
  url: string | null;

  @Prop({ type: Number, default: null })
  salaryMinLpa: number | null;

  @Prop({ type: Number, default: null })
  salaryMaxLpa: number | null;

  @Prop({ type: String, default: null })
  appliedOn: string | null;

  @Prop({ type: String, default: null })
  nextAction: string | null;

  @Prop({ type: String, default: null })
  nextActionOn: string | null;

  @Prop({ type: Number, default: 0 })
  followUps: number;

  @Prop({ type: String, enum: CLOSE_REASONS, default: null })
  closeReason: JobFields['closeReason'];

  @Prop({ type: String, default: '' })
  notes: string;

  @Prop({ type: [{ status: String, at: Date, _id: false }], default: [] })
  timeline: { status: JobStatus; at: Date }[];

  createdAt: Date;
  updatedAt: Date;
}

export type JobDocument = HydratedDocument<Job>;
export const JobSchema = SchemaFactory.createForClass(Job);

export const JOB_FIELD_NAMES = [
  'company',
  'role',
  'status',
  'channel',
  'workMode',
  'city',
  'location',
  'url',
  'salaryMinLpa',
  'salaryMaxLpa',
  'appliedOn',
  'nextAction',
  'nextActionOn',
  'followUps',
  'closeReason',
  'notes',
] as const satisfies readonly (keyof JobFields)[];

/** The client-settable fields of a stored job. */
export function fieldsOf(job: JobDocument): JobFields {
  return Object.fromEntries(JOB_FIELD_NAMES.map((name) => [name, job[name]])) as JobFields;
}

/** What the API returns: the owner is left out and dates are ISO strings. */
export function toResponse(job: JobDocument): JobResponse {
  return {
    id: job.id as string,
    ...fieldsOf(job),
    timeline: job.timeline.map(({ status, at }) => ({ status, at: at.toISOString() })),
    createdAt: job.createdAt.toISOString(),
    updatedAt: job.updatedAt.toISOString(),
  };
}
